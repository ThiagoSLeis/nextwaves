import { Router } from "express";

import * as authController from "../controllers/authController.js";
import { authenticate } from "../middlewares/authenticate.js";

import {
  loginLimiter,
  registerLimiter,
  verifyEmailLimiter,
  resendVerificationLimiter,
  forgotPasswordLimiter,
  resetPasswordLimiter,
} from "../middlewares/rateLimit.js";

import { validate } from "../middlewares/validate.js";

import {
  loginSchema,
  registerSchema,
  verifyEmailSchema,
  resendVerificationSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from "../validators/authSchemas.js";

const router = Router();

router.post(
  "/register",
  registerLimiter,
  validate({ body: registerSchema }),
  authController.register
);

router.post(
  "/login",
  loginLimiter,
  validate({ body: loginSchema }),
  authController.login
);

router.get("/me", authenticate, authController.me);

// Confirma o endereço de email utilizando o token recebido.
router.post(
  "/verify-email",
  verifyEmailLimiter,
  validate({ body: verifyEmailSchema }),
  authController.verifyEmail
);

// Solicita um novo email de confirmação.
router.post(
  "/resend-verification",
  resendVerificationLimiter,
  validate({ body: resendVerificationSchema }),
  authController.resendVerification
);

// Envia o link de redefinição de senha.
router.post(
  "/forgot-password",
  forgotPasswordLimiter,
  validate({ body: forgotPasswordSchema }),
  authController.forgotPassword
);

// Cria a nova senha usando o token do link.
router.post(
  "/reset-password",
  resetPasswordLimiter,
  validate({ body: resetPasswordSchema }),
  authController.resetPassword
);

export default router;
