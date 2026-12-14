import jwt from "jsonwebtoken";

import env from "../config/env.js";

const ALGORITHM = "HS256";
const ISSUER = "NextWaves";

export function signAccessToken(userId) {
  return jwt.sign({}, env.jwtSecret, {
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

  if (typeof payload.sub !== "string") {
    throw new Error("Token sem identificador de usuário.");
  }

  return payload;
}