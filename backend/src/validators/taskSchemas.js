import { z } from "zod";

export const taskIdParamsSchema = z.object({
  id: z
    .string({ message: "Informe o id da tarefa." })
    .uuid("O id da tarefa é inválido."),
});

const title = z
  .string({ message: "Informe o título." })
  .trim()
  .min(1, "Título obrigatório.")
  .max(100, "O título pode ter no máximo 100 caracteres.");

// Opcional. String vazia vira null (sem descrição).
const description = z
  .string({ message: "Descrição inválida." })
  .trim()
  .max(500, "A descrição pode ter no máximo 500 caracteres.")
  .transform((value) => (value === "" ? null : value))
  .nullable()
  .optional();

// Opcional. ISO 8601 com fuso (Z ou +03:00); null remove o vencimento.
const dueDate = z
  .string({ message: "Data inválida." })
  .datetime({ offset: true, message: "Use uma data ISO 8601, ex.: 2026-12-28T18:00:00.000Z." })
  .transform((value) => new Date(value))
  .nullable()
  .optional();

// .strict(): rejeita campos desconhecidos (userId, id, completed, createdAt...)
export const createTaskSchema = z.object({ title, description, dueDate }).strict();

// PUT substitui os três campos editáveis (description/dueDate ausentes = null)
export const updateTaskSchema = z.object({ title, description, dueDate }).strict();

export const completeTaskSchema = z
  .object({
    completed: z.boolean({ message: "Informe true ou false." }), // booleano estrito
  })
  .strict();

export const listTasksQuerySchema = z.object({
  status: z
    .enum(["all", "pending", "completed"], {
      message: "Use all, pending ou completed.",
    })
    .default("all"),
  page: z.coerce
    .number({ message: "Página inválida." })
    .int("Página inválida.")
    .min(1, "A página deve ser maior que zero.")
    .max(10000, "Página fora do limite.")
    .default(1),
  limit: z.coerce
    .number({ message: "Limite inválido." })
    .int("Limite inválido.")
    .min(1, "O limite deve ser maior que zero.")
    .max(50, "O limite máximo é 50.")
    .default(20),
});