import * as tasksService from "../services/tasksService.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const create = asyncHandler(async (req, res) => {
  const task = await tasksService.createTask(req.user.id, req.valid.body);
  res.status(201).json({ task });
});

export const list = asyncHandler(async (req, res) => {
  const result = await tasksService.listTasks(req.user.id, req.valid.query);
  res.status(200).json(result);
});

export const getById = asyncHandler(async (req, res) => {
  const task = await tasksService.getTask(req.user.id, req.valid.params.id);
  res.status(200).json({ task });
});

export const update = asyncHandler(async (req, res) => {
  const task = await tasksService.updateTask(
    req.user.id,
    req.valid.params.id,
    req.valid.body
  );
  res.status(200).json({ task });
});

export const complete = asyncHandler(async (req, res) => {
  const task = await tasksService.setTaskCompleted(
    req.user.id,
    req.valid.params.id,
    req.valid.body.completed
  );
  res.status(200).json({ task });
});

export const remove = asyncHandler(async (req, res) => {
  await tasksService.deleteTask(req.user.id, req.valid.params.id);
  res.status(204).end();
});