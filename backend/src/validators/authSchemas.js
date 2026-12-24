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
    .superRefine((value, ctx) => {
      // Não executa os demais requisitos se a senha estiver vazia
      if (value.length === 0) {
        ctx.addIssue ({
          code: "custom",
          message: "Informe a senha.",
        });

        return;
      }
      
      const requirements = [
        {
          condition: value.length >= 8,
          message: "A senha precisa ter pelo menos 8 caracteres.",
        },
        {
          condition: /[a-z]/.test(value),
          message: "A senha precisa conter pelo menos uma letra minúscula.",
        },
        {
          condition: /[A-Z]/.test(value),
          message: "A senha precisa conter pelo menos uma letra maiúscula.", 
        },
        {
          condition: /[0-9]/.test(value),
          message: "A senha precisa conter pelo menos um número.",
        },
        {
          condition: /[^A-Za-z0-9]/.test(value),
          message: "A senha precisa ter pelo menos um caractere especial.",
        },
        {
          condition: Buffer.byteLength(value, "utf8") <= 72,
          message: "A senha é longa demais (máximo de 72 bytes).",
        },
      ];

      for (const requirement of requirements){
        if (!requirement.condition) {
          ctx.addIssue({
            code: "custom",
            message: requirement.message,
          });
        }
      }
    }),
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