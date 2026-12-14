import { AppError } from "../utils/appError.js";
import { verifyAccessToken } from "../utils/jwt.js";

const BEARER = /^Bearer\s+(\S+)$/i;

export function authenticate(req, res, next) {
  const match = BEARER.exec(req.headers.authorization ?? "");

  if (!match) {
    return next(
      new AppError(401, "UNAUTHORIZED", "Token não informado ou em formato inválido.")
    );
  }

  try {
    const payload = verifyAccessToken(match[1]);
    req.user = { id: payload.sub }; // o userId vem SEMPRE daqui, nunca do body
    next();
  } catch {
    next(new AppError(401, "UNAUTHORIZED", "Token inválido ou expirado."));
  }
}