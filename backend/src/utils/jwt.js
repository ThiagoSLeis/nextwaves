import jwt from "jsonwebtoken";

import env from "../config/env.js";

const ALGORITHM = "HS256";
const ISSUER = "NextWaves";

export function signAccessToken(userId, tokenVersion) {
  return jwt.sign({ tv: tokenVersion }, env.jwtSecret, {
    algorithm: ALGORITHM,
    issuer: ISSUER,
    subject: userId, // claim padrão "sub"
    expiresIn: env.jwtExpiresIn,
  });
}

// Lança erro se a assinatura, o emissor ou a expiração forem inválidos.
export function verifyAccessToken(token) {
  const payload = jwt.verify(token, env.jwtSecret, {
    algorithms: [ALGORITHM], // impede troca de algoritmo
    issuer: ISSUER,
  });

  if (typeof payload.sub !== "string" || !Number.isInteger(payload.tv)) {
    throw new Error("Token incompleto.");
  }

  return payload;
}