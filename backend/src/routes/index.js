import { Router } from "express";

import { noStore } from "../middlewares/noStore.js";
import authRoutes from "./authRoutes.js";
import tasksRoutes from "./tasksRoutes.js";
import userRoutes from "./userRoutes.js";

const router = Router();

router.get("/health", (req, res) => {
  res.status(200).json({
    status: "online",
    message: "API funcionando",
  });
});

router.use("/auth", noStore, authRoutes);
router.use("/tasks", noStore, tasksRoutes);
router.use("/users", noStore, userRoutes);

export default router;