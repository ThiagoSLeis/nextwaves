import { z } from "zod";

import {
  email,
  loginSchema,
  name,
  password,
  verifyEmailSchema,
} from "./authSchemas.js";

export const updateNameSchema = z.object({ name }).strict();

export const changePasswordSchema = z
  .object({
    currentPassword: loginSchema.shape.password,
    newPassword: password,
  })
  .strict();

export const requestEmailChangeSchema = z
  .object({
    newEmail: email,
    currentPassword: loginSchema.shape.password,
  })
  .strict();

export const confirmEmailChangeSchema = verifyEmailSchema;

export const deleteAccountSchema = z
  .object({
    currentPassword: loginSchema.shape.password,
    // Sem trim nem toLowerCase: a frase precisa ser exata.
    confirmation: z.literal("APAGAR MINHA CONTA", {
      message: "Digite exatamente: APAGAR MINHA CONTA",
    }),
  })
  .strict();