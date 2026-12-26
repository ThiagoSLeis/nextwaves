import prisma from "../config/prisma.js";
import { AppError } from "../utils/appError.js";
import { publicUserFields, toPublicUser } from "../utils/publicUser.js";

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