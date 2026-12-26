import prisma from "../config/prisma.js";
import { AppError } from "../utils/appError.js";
import { verifyAccessToken } from "../utils/jwt.js";

const BEARER = /^Bearer\s+(\S+)$/i;

const unauthorized = (message) => new AppError(401, "UNAUTHORIZED", message);

export async function authenticate(req, res, next) {
  const match = BEARER.exec(req.headers.authorization ?? "");

  if (!match) {
    return next(unauthorized("Token não informado ou em formato inválido."));
  }

  let payload;

  try {
    payload = verifyAccessToken(match[1]);
  } catch {
    return next(unauthorized("Token inválido ou expirado."));
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: { tokenVersion: true },
  });

  // Conta excluída ou token emitido antes da troca de senha.
  if (!user || user.tokenVersion !== payload.tv) {
    return next(unauthorized("Token inválido ou expirado."));
  }

  req.user = { id: payload.sub }; // o userId vem SEMPRE daqui
  next();
}