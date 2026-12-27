import env from "../config/env.js";
import prisma from "../config/prisma.js";
import { AppError } from "../utils/appError.js";
import { escapeHtml } from "../utils/escapeHtml.js";
import { generateToken, hashToken } from "../utils/token.js";
import { sendMail } from "./emailService.js";
import { comparePassword } from "../utils/password.js";

const TTL_MS = env.email.emailChangeTtlHours * 60 * 60 * 1000;
const COOLDOWN_MS = 60 * 1000;

// Enviado ao email ANTIGO. Não bloqueia a resposta da API.
function queueConfirmationEmail(user, newEmail, token) {
  const link = `${env.clientOrigin}/confirm-email-change?token=${token}`;
  const hours = env.email.emailChangeTtlHours;
  const warning =
    "Se não foi você, não abra o link e altere sua senha imediatamente.";

  const text =
    `Olá, ${user.name}!\n\n` +
    `Pediram para trocar o email da sua conta para: ${newEmail}\n\n` +
    `Para confirmar, acesse:\n${link}\n\n` +
    `O link vale por ${hours} hora(s). ${warning}`;

  const html =
    `<p>Olá, ${escapeHtml(user.name)}!</p>` +
    `<p>Pediram para trocar o email da sua conta para: ` +
    `<strong>${escapeHtml(newEmail)}</strong></p>` +
    `<p><a href="${link}">Confirmar troca de email</a></p>` +
    `<p>O link vale por ${hours} hora(s). ${warning}</p>`;

  sendMail({
    to: user.email,
    subject: "Confirme a troca de email",
    text,
    html,
  }).catch((err) => {
    console.error("Falha ao enviar email de troca:", err.message);
  });
}

export async function requestEmailChange(userId, { newEmail, currentPassword }) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      name: true,
      email: true,
      passwordHash: true,
      emailChangeToken: { select: { createdAt: true } },
    },
  });

  if (!user) {
    throw new AppError(401, "UNAUTHORIZED", "Usuário não encontrado.");
  }

  if (!(await comparePassword(currentPassword, user.passwordHash))) {
    throw new AppError(400, "INVALID_CURRENT_PASSWORD", "Senha atual incorreta.");
  }

  if (newEmail === user.email) {
    throw new AppError(400, "SAME_EMAIL", "Informe um email diferente do atual.");
  }

  const taken = await prisma.user.findUnique({
    where: { email: newEmail },
    select: { id: true },
  });

  if (taken) {
    throw new AppError(409, "EMAIL_ALREADY_EXISTS", "Este email já está cadastrado.");
  }

  const last = user.emailChangeToken?.createdAt;

  if (last && Date.now() - last.getTime() < COOLDOWN_MS) {
    throw new AppError(
      429,
      "TOO_MANY_REQUESTS",
      "Aguarde 1 minuto antes de fazer uma nova solicitação."
    );
  }

  const { token, tokenHash, expiresAt } = generateToken(TTL_MS);
  const data = { tokenHash, newEmail, expiresAt };

  // Substitui o pedido anterior, o que invalida o link antigo.
  await prisma.emailChangeToken.upsert({
    where: { userId },
    create: { ...data, userId },
    update: { ...data, createdAt: new Date() },
  });

  queueConfirmationEmail(user, newEmail, token);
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

      // Links de senha enviados ao email antigo deixam de valer.
      await tx.passwordResetToken.deleteMany({
        where: { userId: record.userId },
      });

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