import { Router } from "express";

import * as usersController from "../controllers/usersController.js";
import { authenticate } from "../middlewares/authenticate.js";
import { validate } from "../middlewares/validate.js";
import { updateNameSchema } from "../validators/userSchemas.js";

const router = Router();

router.patch(
  "/me",
  authenticate,
  validate({ body: updateNameSchema }),
  usersController.updateName
);

export default router;