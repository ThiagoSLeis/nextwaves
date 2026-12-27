import { Router } from "express";

import * as usersController from "../controllers/usersController.js";
import { authenticate } from "../middlewares/authenticate.js";
import {
  changePasswordLimiter,
  confirmEmailChangeLimiter,
  deleteAccountLimiter,
  emailChangeLimiter,
} from "../middlewares/rateLimit.js";
import { validate } from "../middlewares/validate.js";
import {
  changePasswordSchema,
  confirmEmailChangeSchema,
  deleteAccountSchema,
  requestEmailChangeSchema,
  updateNameSchema,
} from "../validators/userSchemas.js";

const router = Router();

router.patch(
  "/me",
  authenticate,
  validate({ body: updateNameSchema }),
  usersController.updateName
);

router.patch(
  "/me/password",
  changePasswordLimiter,
  authenticate,
  validate({ body: changePasswordSchema }),
  usersController.changePassword
);

router.post(
  "/me/email-change",
  emailChangeLimiter,
  authenticate,
  validate({ body: requestEmailChangeSchema }),
  usersController.requestEmailChange
);

router.post(
  "/me/email-change/confirm",
  confirmEmailChangeLimiter,
  validate({ body: confirmEmailChangeSchema }),
  usersController.confirmEmailChange
);

router.delete(
  "/me",
  deleteAccountLimiter,
  authenticate,
  validate({ body: deleteAccountSchema }),
  usersController.deleteAccount
);

export default router;