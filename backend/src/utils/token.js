import crypto from "node:crypto";

export const hashToken = (token) =>
  crypto.createHash("sha256").update(token).digest("hex");

// O token original vai por email; só o hash vai para o banco.
export function generateToken(ttlMs) {
  const token = crypto.randomBytes(32).toString("base64url");

  return {
    token,
    tokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + ttlMs),
  };
}