import prisma from "../config/prisma.js";
import { AppError } from "../utils/appError.js";
import { publicUserFields, toPublicUser } from "../utils/publicUser.js";
import { signAccessToken } from "../utils/jwt.js";
import { comparePassword, hashPassword } from "../utils/password.js";

export async function updateName(userId, { name }) {
  try {
    const user = await prisma.user.update({
      where: { id: userId },
      data: { name },
      select: publicUserFields,
    });

    return toPublicUser(user);
  } catch (err) {
    if (err.code === "P2025") {
      throw new AppError(401, "UNAUTHORIZED", "Usuário não encontrado.");
    }

    throw err;
  }
}

export async function changePassword(userId, { currentPassword, newPassword }) {
  const expired = () =>
    new AppError(401, "UNAUTHORIZED", "Sessão expirada. Faça login novamente.");

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { passwordHash: true },
  });

  if (!user) throw expired();

  if (!(await comparePassword(currentPassword, user.passwordHash))) {
    throw new AppError(400, "INVALID_CURRENT_PASSWORD", "Senha atual incorreta.");
  }

  const passwordHash = await hashPassword(newPassword);

  try {
    // As operações acontecem juntas ou nenhuma acontece.
    // Mesma ordem das outras transações (evita deadlock).
    const [, , { tokenVersion }] = await prisma.$transaction([
      prisma.emailChangeToken.deleteMany({ where: { userId } }),
      prisma.passwordResetToken.deleteMany({ where: { userId } }),
      prisma.user.update({
        where: { id: userId, passwordHash: user.passwordHash },
        data: { passwordHash, tokenVersion: { increment: 1 } },
        select: { tokenVersion: true },
      }),
    ]);

    return signAccessToken(userId, tokenVersion);
  } catch (err) {
    if (err.code === "P2025") throw expired();
    throw err;
  }
}

export async function deleteAccount(userId, currentPassword) {
  const expired = () =>
    new AppError(401, "UNAUTHORIZED", "Sessão expirada. Faça login novamente.");

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { passwordHash: true },
  });

  if (!user) throw expired();

  if (!(await comparePassword(currentPassword, user.passwordHash))) {
    throw new AppError(400, "INVALID_CURRENT_PASSWORD", "Senha atual incorreta.");
  }

  try {
    // Só exclui se a senha não mudou desde a verificação.
    await prisma.user.delete({
      where: { id: userId, passwordHash: user.passwordHash },
      select: { id: true },
    });
  } catch (err) {
    if (err.code === "P2025") throw expired();
    throw err;
  }
}
