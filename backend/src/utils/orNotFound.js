import { AppError } from "./appError.js";

/**
 * Para update/delete com where: { id, userId }.
 * Se nenhum registro bater (não existe OU é de outro usuário), o Prisma lança
 * P2025 e devolvemos o MESMO 404 nos dois casos, para ninguém descobrir
 * quais ids existem.
 */
export async function orNotFound(operation, message = "Recurso não encontrado.") {
  try {
    return await operation();
  } catch (err) {
    if (err?.code === "P2025") throw new AppError(404, "NOT_FOUND", message);
    throw err;
  }
}