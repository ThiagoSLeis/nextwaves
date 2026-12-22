import { Router } from "express";

import * as tasksController from "../controllers/tasksController.js";
import { authenticate } from "../middlewares/authenticate.js";
import { validate } from "../middlewares/validate.js";
import {
  completeTaskSchema,
  createTaskSchema,
  listTasksQuerySchema,
  taskIdParamsSchema,
  updateTaskSchema,
} from "../validators/taskSchemas.js";

const router = Router();

// Todas as rotas de tarefas exigem login (401 vem antes de qualquer 400)
router.use(authenticate);

router.get("/", validate({ query: listTasksQuerySchema }), tasksController.list);

router.post("/", validate({ body: createTaskSchema }), tasksController.create);

router.get("/:id", validate({ params: taskIdParamsSchema }), tasksController.getById);

router.put(
  "/:id",
  validate({ params: taskIdParamsSchema, body: updateTaskSchema }),
  tasksController.update
);

router.patch(
  "/:id/complete",
  validate({ params: taskIdParamsSchema, body: completeTaskSchema }),
  tasksController.complete
);

router.delete(
  "/:id",
  validate({ params: taskIdParamsSchema }),
  tasksController.remove
);

export default router;