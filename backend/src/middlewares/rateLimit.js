
import { rateLimit } from "express-rate-limit";

const tooMany = (message) => ({
  error: { code: "TOO_MANY_REQUESTS", message },
});

const defaults = {
  standardHeaders: true,
  legacyHeaders: false,
};

// Limite geral da API (o health check fica de fora)
export const globalLimiter = rateLimit({
  ...defaults,
  windowMs: 15 * 60 * 1000,
  limit: 300,
  skip: (req) => req.path === "/health",
  message: tooMany("Muitas requisições. Tente novamente mais tarde."),
});

// Mais restrito: só tentativas de login que falharam contam
export const loginLimiter = rateLimit({
  ...defaults,
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  message: tooMany("Muitas tentativas de login. Tente novamente em alguns minutos."),
});

export const registerLimiter = rateLimit({
  ...defaults,
  windowMs: 60 * 60 * 1000,
  limit: 10,
  message: tooMany("Muitos cadastros. Tente novamente mais tarde."),
});

// Limita tentativas de confirmação de email
export const verifyEmailLimiter = rateLimit({
  ...defaults,
  windowMs: 15 * 60 * 1000,
  limit: 10,
  message: tooMany("Muitas tentativas de confirmação. Tente novamente mais tarde."),
});

// Limita solicitações de reenvio de email
export const resendVerificationLimiter = rateLimit({
  ...defaults,
  windowMs: 60 * 60 * 1000,
  limit: 5,
  message: tooMany("Muitas solicitações de reenvio. Tente novamente mais tarde."),
});

// Só tentativas que falham contam
export const changePasswordLimiter = rateLimit({
  ...defaults,
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  message: tooMany("Muitas tentativas. Tente novamente em alguns minutos."),
});

export const emailChangeLimiter = rateLimit ({
  ...defaults,
  windowMs: 60 * 60 * 1000,
  limit: 10,
  message: tooMany("Muitas solicitações, Tente novamente mais tarde."),
});

export const confirmEmailChangeLimiter = rateLimit({
  ...defaults,
  windowMs: 15 * 60 * 1000,
  limit: 10,
  message: tooMany("Muitas tentativas. Tente novamente mais tarde."),
});

export const deleteAccountLimiter = rateLimit({
  ...defaults,
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  message: tooMany("Muitas tentativas. Tente novamente em alguns minutos."),
});

export const forgotPasswordLimiter = rateLimit({
  ...defaults,
  windowMs: 60 * 60 * 1000,
  limit: 5,
  message: tooMany("Muitas solicitações. Tente novamente mais tarde."),
});

export const resetPasswordLimiter = rateLimit({
  ...defaults,
  windowMs: 15 * 60 * 1000,
  limit: 10,
  message: tooMany("Muitas tentativas. Tente novamente mais tarde."),
});