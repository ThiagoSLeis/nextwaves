import { Router } from "express";

const router = Router();

router.get("/health", (req, res) => {
  res.status(200).json({
    status: "online",
    message: "API funcionando",
  });
});

export default router;