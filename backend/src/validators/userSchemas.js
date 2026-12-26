import { z } from "zod";

import { loginSchema, name, password } from "./authSchemas.js";

export const updateNameSchema = z.object({ name }).strict();

export const changePasswordSchema = z
  .object({
    currentPassword: loginSchema.shape.password,
    newPassword: password,
  })
  .strict();