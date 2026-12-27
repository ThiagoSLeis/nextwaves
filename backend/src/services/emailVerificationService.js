
import { escapeHtml } from "../utils/escapeHtml.js";
import { generateToken, hashToken } from "../utils/token.js"

import env from "../config/env.js";
import prisma from "../config/prisma.js";
import { AppError } from "../utils/appError.js";
import { sendMail } from "./emailService.js";

const TTL_MS = env.email.verificationTtlHours * 60 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;

/**
 * Gera um token aleatório e seguro.
 * O token original será enviado por email.
 * Apenas seu hash será armazenado no banco.
 */
export function generateVerificationToken() {
  return generateToken(TTL_MS)
}

/**
 * Monta o conteúdo do email de confirmação.
 */
function buildVerificationEmail(user, token) {
  const link = `${env.clientOrigin}/verify-email?token=${token}`;
  const hours = env.email.verificationTtlHours;
  const name = escapeHtml(user.name);

  const text =
    `Olá, ${user.name}!\n\n` +
    `Confirme seu email para ativar sua conta:\n${link}\n\n` +
    `O link vale por ${hours} horas. ` +
    `Se você não criou esta conta, ignore este email.`;

  const html =
    `<div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;color:#1f2937">` +
    `<h2 style="margin-bottom:8px">Confirme seu email</h2>` +
    `<p>Olá, ${name}!</p>` +
    `<p>Clique no botão abaixo para ativar sua conta:</p>` +
    `<p><a href="${link}" style="display:inline-block;padding:12px 20px;background:#2563eb;` +
    `color:#ffffff;text-decoration:none;border-radius:6px">Confirmar meu email</a></p>` +
    `<p style="font-size:13px;color:#6b7280">Se o botão não funcionar, copie e cole este link no navegador:<br>${link}</p>` +
    `<p style="font-size:13px;color:#6b7280">O link vale por ${hours} horas. ` +
    `Se você não criou esta conta, ignore este email.</p>` +
    `</div>`;

  return {
    subject: "Confirme seu email",
    text,
    html,
  };
}

/**
 * Envia o email sem bloquear a resposta da API.
 * Se o envio falhar, registra o erro e permite que o usuário solicite outro.
 */
export function queueVerificationEmail(user, token) {
  const { subject, text, html } = buildVerificationEmail(user, token);

  sendMail({
    to: user.email,
    subject,
    text,
    html,
  }).catch((err) => {
    console.error("Falha ao enviar email de verificação:", err.message);
  });
}

/**
 * Valida o token e confirma o email do usuário.
 */
export async function verifyEmail(token) {
  const invalid = () =>
    new AppError(
      400,
      "INVALID_TOKEN",
      "Link inválido ou já utilizado. Se sua conta já foi confirmada, faça login."
    );

  const record = await prisma.emailVerificationToken.findUnique({
    where: {
      tokenHash: hashToken(token),
    },
  });

  if (!record) {
    throw invalid();
  }

  if (record.expiresAt <= new Date()) {
    throw new AppError(
      400,
      "TOKEN_EXPIRED",
      "O link expirou. Solicite um novo email de confirmação."
    );
  }

  await prisma.$transaction(async (tx) => {
    // Garante que o token só possa ser utilizado uma vez.
    const { count } = await tx.emailVerificationToken.deleteMany({
      where: {
        id: record.id,
      },
    });

    if (count === 0) {
      throw invalid();
    }

    // Marca o email como confirmado.
    await tx.user.update({
      where: {
        id: record.userId,
      },
      data: {
        emailVerifiedAt: new Date(),
      },
    });

    // Remove outros tokens pendentes do mesmo usuário.
    await tx.emailVerificationToken.deleteMany({
      where: {
        userId: record.userId,
      },
    });
  });
}

/**
 * Solicita um novo email de confirmação.
 */
export async function resendVerification(email) {
  const user = await prisma.user.findUnique({
    where: {
      email,
    },
    select: {
      id: true,
      name: true,
      email: true,
      emailVerifiedAt: true,
    },
  });

  // Não revela se o email existe ou se já foi confirmado.
  if (!user || user.emailVerifiedAt) {
    return;
  }

  const last = await prisma.emailVerificationToken.findFirst({
    where: {
      userId: user.id,
    },
    orderBy: {
      createdAt: "desc",
    },
    select: {
      createdAt: true,
    },
  });

  // Impede reenvios em intervalos menores que 60 segundos.
  if (
    last &&
    Date.now() - last.createdAt.getTime() < RESEND_COOLDOWN_MS
  ) {
    return;
  }

  const { token, tokenHash, expiresAt } = generateVerificationToken();

  // Remove os tokens antigos e cria um novo.
  await prisma.$transaction([
    prisma.emailVerificationToken.deleteMany({
      where: {
        userId: user.id,
      },
    }),

    prisma.emailVerificationToken.create({
      data: {
        tokenHash,
        expiresAt,
        userId: user.id,
      },
    }),
  ]);

  queueVerificationEmail(user, token);
}

// Enviado ao email NOVO, apenas como aviso.
function queueChangedNotice(user) {
  sendMail({
    to: user.email,
    subject: "Seu email foi alterado",
    text: `Olá, ${user.name}!\n\nEste agora é o email da sua conta no NextWaves.`,
    html:
      `<p>Olá, ${escapeHtml(user.name)}!</p>` +
      `<p>Este agora é o email da sua conta no NextWaves.</p>`,
  }).catch((err) => {
    console.error("Falha ao enviar aviso de troca:", err.message);
  });
}

export async function confirmEmailChange(token) {
  const invalid = () =>
    new AppError(400, "INVALID_TOKEN", "Link inválido ou já utilizado.");

  const tokenHash = hashToken(token);

  const record = await prisma.emailChangeToken.findUnique({
    where: { tokenHash },
  });

  if (!record) throw invalid();

  if (record.expiresAt <= new Date()) {
    throw new AppError(
      400,
      "TOKEN_EXPIRED",
      "O link expirou. Faça uma nova solicitação."
    );
  }

  let user;

  try {
    user = await prisma.$transaction(async (tx) => {
      // Uso único. O hash é conferido porque um novo pedido reutiliza o id.
      const { count } = await tx.emailChangeToken.deleteMany({
        where: { id: record.id, tokenHash },
      });

      if (count === 0) throw invalid();

      return tx.user.update({
        where: { id: record.userId },
        data: {
          email: record.newEmail,
          tokenVersion: { increment: 1 }, // encerra as sessões antigas
        },
        select: { name: true, email: true },
      });
    });
  } catch (err) {
    // Outra conta cadastrou o email depois da solicitação.
    if (err.code === "P2002") {
      throw new AppError(
        409,
        "EMAIL_ALREADY_EXISTS",
        "Este email já está cadastrado."
      );
    }

    throw err;
  }

  queueChangedNotice(user);
}