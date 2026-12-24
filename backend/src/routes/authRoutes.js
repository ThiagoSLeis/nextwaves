
import { Router } from "express";

import * as authController from "../controllers/authController.js";
import { authenticate } from "../middlewares/authenticate.js";

import {
  loginLimiter,
  registerLimiter,
  verifyEmailLimiter,
  resendVerificationLimiter,
} from "../middlewares/rateLimit.js";

import { validate } from "../middlewares/validate.js";

import {
  loginSchema,
  registerSchema,
  verifyEmailSchema,
  resendVerificationSchema,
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

export default router;
