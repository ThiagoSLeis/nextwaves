import env from "../config/env.js";
import prisma from "../config/prisma.js";
import { AppError } from "../utils/appError.js";
import { escapeHtml } from "../utils/escapeHtml.js";
import { generateToken } from "../utils/token.js";
import { sendMail } from "./emailService.js";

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

export async function requestEmailChange(userId, newEmail) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      name: true,
      email: true,
      emailChangeToken: { select: { createdAt: true } },
    },
  });

  if (!user) {
    throw new AppError(401, "UNAUTHORIZED", "Usuário não encontrado.");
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