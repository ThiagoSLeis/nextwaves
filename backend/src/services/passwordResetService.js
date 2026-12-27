import env from "../config/env.js";
import prisma from "../config/prisma.js";
import { AppError } from "../utils/appError.js";
import { escapeHtml } from "../utils/escapeHtml.js";
import { hashPassword } from "../utils/password.js";
import { generateToken, hashToken } from "../utils/token.js";
import { sendMail } from "./emailService.js";

const TTL_MS = env.email.passwordResetTtlHours * 60 * 60 * 1000;
const COOLDOWN_MS = 60 * 1000;

function queueResetEmail(user, token) {
  const link = `${env.clientOrigin}/reset-password?token=${token}`;
  const hours = env.email.passwordResetTtlHours;
  const note = "Se não foi você, ignore este email. Sua senha continua a mesma.";

  sendMail({
    to: user.email,
    subject: "Redefina sua senha",
    text:
      `Olá, ${user.name}!\n\n` +
      `Para criar uma nova senha, acesse:\n${link}\n\n` +
      `O link vale por ${hours} hora(s). ${note}`,
    html:
      `<p>Olá, ${escapeHtml(user.name)}!</p>` +
      `<p><a href="${link}">Criar uma nova senha</a></p>` +
      `<p>O link vale por ${hours} hora(s). ${note}</p>`,
  }).catch((err) => {
    console.error("Falha ao enviar email de redefinição:", err.message);
  });
}

function queueChangedNotice(user) {
  const warning = "Se não foi você, redefina sua senha novamente agora.";

  sendMail({
    to: user.email,
    subject: "Sua senha foi alterada",
    text: `Olá, ${user.name}!\n\nA senha da sua conta foi redefinida. ${warning}`,
    html:
      `<p>Olá, ${escapeHtml(user.name)}!</p>` +
      `<p>A senha da sua conta foi redefinida. ${warning}</p>`,
  }).catch((err) => {
    console.error("Falha ao enviar aviso de senha:", err.message);
  });
}

export async function requestPasswordReset(email) {
  const user = await prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      name: true,
      email: true,
      passwordResetToken: { select: { createdAt: true } },
    },
  });

  if (!user) return;

  const last = user.passwordResetToken?.createdAt;

  if (last && Date.now() - last.getTime() < COOLDOWN_MS) return;

  const { token, tokenHash, expiresAt } = generateToken(TTL_MS);

  // Um pedido pendente por usuário: o novo invalida o link anterior.
  await prisma.passwordResetToken.upsert({
    where: { userId: user.id },
    create: { tokenHash, expiresAt, userId: user.id },
    update: { tokenHash, expiresAt, createdAt: new Date() },
  });

  queueResetEmail(user, token);
}

export async function resetPassword({ token, newPassword }) {
  const invalid = () =>
    new AppError(400, "INVALID_TOKEN", "Link inválido ou já utilizado.");

  const tokenHash = hashToken(token);

  const record = await prisma.passwordResetToken.findUnique({
    where: { tokenHash },
    include: { user: { select: { emailVerifiedAt: true } } },
  });

  if (!record) throw invalid();

  if (record.expiresAt <= new Date()) {
    throw new AppError(
      400,
      "TOKEN_EXPIRED",
      "O link expirou. Faça uma nova solicitação."
    );
  }

  const passwordHash = await hashPassword(newPassword);
  const { userId } = record;

  const user = await prisma.$transaction(async (tx) => {
    // Mesma ordem das outras operações (evita deadlock).
    await tx.emailChangeToken.deleteMany({ where: { userId } });

    // Uso único. Se falhar, a transação inteira é desfeita.
    const { count } = await tx.passwordResetToken.deleteMany({
      where: { id: record.id, tokenHash },
    });

    if (count === 0) throw invalid();

    await tx.emailVerificationToken.deleteMany({ where: { userId } });

    return tx.user.update({
      where: { id: userId },
      data: {
        passwordHash,
        tokenVersion: { increment: 1 }, // encerra todas as sessões
        // Quem abriu o link provou que controla o email.
        emailVerifiedAt: record.user.emailVerifiedAt ?? new Date(),
      },
      select: { name: true, email: true },
    });
  });

  queueChangedNotice(user);
}