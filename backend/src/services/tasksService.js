import { Prisma } from "@prisma/client";
import prisma from "../config/prisma.js";
import { AppError } from "../utils/appError.js";
import { orNotFound } from "../utils/orNotFound.js";

// Únicos campos que saem da API (o userId não é exposto)
const taskFields = {
  id: true,
  title: true,
  description: true,
  completed: true,
  dueDate: true,
  createdAt: true,
  updatedAt: true,
};

const TASK_NOT_FOUND = "Tarefa não encontrada.";

export async function createTask(userId, { title, description, dueDate }) {
  try {
    return await prisma.task.create({
      data: {
        title,
        description: description ?? null,
        dueDate: dueDate ?? null,
        userId, // sempre do token, nunca do body
      },
      select: taskFields,
    });
  } catch (err) {
    // A única chave estrangeira de tasks é user_id: o token é válido,
    // mas o usuário foi apagado. É falha de autenticação, não erro 500.
    if (err?.code === "P2003") {
      throw new AppError(401, "UNAUTHORIZED", "Usuário não encontrado.");
    }
    throw err;
  }
}

export async function listTasks(userId, { status, page, limit }) {
  const where = { userId };
  if (status === "pending") where.completed = false;
  if (status === "completed") where.completed = true;

  // RepeatableRead: as duas consultas usam o MESMO snapshot do banco.
  // Sem isso (Read Committed, padrão do PostgreSQL), uma exclusão ou criação
  // concorrente poderia deixar meta.total e tasks inconsistentes entre si.
  const [groups, tasks] = await prisma.$transaction(
    [
      prisma.task.groupBy({
        by: ["completed"],
        where: { userId }, // totais gerais, independentes do filtro
        _count: { _all: true },
      }),
      prisma.task.findMany({
        where,
        select: taskFields,
        // pendentes primeiro, vencimento mais próximo, mais recentes.
        // O id desempata para a paginação ser estável.
        orderBy: [
          { completed: "asc" },
          { dueDate: { sort: "asc", nulls: "last" } },
          { createdAt: "desc" },
          { id: "asc" },
        ],
        skip: (page - 1) * limit,
        take: limit,
      }),
    ],
    { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead }
  );

  const countOf = (completed) =>
    groups.find((group) => group.completed === completed)?._count._all ?? 0;

  const pending = countOf(false);
  const completed = countOf(true);
  const summary = { total: pending + completed, pending, completed };

  const total = status === "all" ? summary.total : summary[status];

  return {
    tasks,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    summary, // indicadores do Dashboard
  };
}

export async function getTask(userId, id) {
  const task = await prisma.task.findFirst({
    where: { id, userId },
    select: taskFields,
  });

  if (!task) throw new AppError(404, "NOT_FOUND", TASK_NOT_FOUND);
  return task;
}

// PUT: substitui título, descrição e vencimento (ausente ou null = remove).
// Para mudar só o estado, existe o PATCH /:id/complete.
export async function updateTask(userId, id, { title, description, dueDate }) {
  return orNotFound(
    () =>
      prisma.task.update({
        where: { id, userId }, // checa o dono e atualiza em UMA query
        data: {
          title,
          description: description ?? null,
          dueDate: dueDate ?? null,
        },
        select: taskFields,
      }),
    TASK_NOT_FOUND
  );
}

export async function setTaskCompleted(userId, id, completed) {
  return orNotFound(
    () =>
      prisma.task.update({
        where: { id, userId },
        data: { completed },
        select: taskFields,
      }),
    TASK_NOT_FOUND
  );
}

export async function deleteTask(userId, id) {
  await orNotFound(
    () =>
      prisma.task.delete({
        where: { id, userId },
        select: { id: true },
      }),
    TASK_NOT_FOUND
  );
}