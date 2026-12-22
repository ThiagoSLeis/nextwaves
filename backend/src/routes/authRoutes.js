import { Router } from "express";

import * as authController from "../controllers/authController.js";
import { authenticate } from "../middlewares/authenticate.js";
import { loginLimiter, registerLimiter } from "../middlewares/rateLimit.js";
import { validate } from "../middlewares/validate.js";
import { loginSchema, registerSchema } from "../validators/authSchemas.js";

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

export default router;