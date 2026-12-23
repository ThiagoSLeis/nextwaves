import { z } from "zod";

const email = z
  .string({ message: "Informe o email." })
  .trim()
  .toLowerCase()
  .max(254, "O email é longo demais.")
  .email("Email inválido.");

// Opcional: ausente ou string vazia = não informado.
// Salvo em minúsculas para "Thiago" e "thiago" não virarem contas diferentes.
const username = z.preprocess(
  // Operador ternário dentro da arrow function para poder transformar string vazia em undefined e não barrar registro caso o user digite espaços em branco.
  (value) => typeof value === "string" && value.trim() === "" ? undefined : value,
  z
    .string({ message: "Username inválido." })
    .trim()
    .toLowerCase()
    .min(3, "O username precisa ter pelo menos 3 caracteres.")
    .max(30, "O username pode ter no máximo 30 caracteres.")
    .regex(/^[a-z0-9_.]+$/, "Use apenas letras, números, _ e .")
    .optional()
);

export const registerSchema = z.object({
  name: z
    .string({ message: "Informe o nome." })
    .trim()
    .min(2, "O nome precisa ter pelo menos 2 caracteres.")
    .max(80, "O nome pode ter no máximo 80 caracteres."),
  username,
  email,
  password: z
    .string({ message: "Informe a senha." })
    .min(8, "A senha precisa ter pelo menos 8 caracteres.")
    // o bcrypt ignora tudo que passa de 72 bytes
    .refine((v) => Buffer.byteLength(v) <= 72, "A senha é longa demais (máximo de 72 bytes)."),
});

export const loginSchema = z.object({
  email,
  password: z
    .string({ message: "Informe a senha." })
    .min(1, "Informe a senha.")
    .refine(
      (v) => Buffer.byteLength(v) <= 72, "Senha inválida."
    ),
});