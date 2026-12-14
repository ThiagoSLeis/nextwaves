import cors from "cors";
import express from "express";
import helmet from "helmet";

import env from "./config/env.js";
import { errorHandler, notFound } from "./middlewares/error-handler.js";
import { globalLimiter } from "./middlewares/rate-limit.js";
import routes from "./routes/index.js";

const app = express();

// Atrás de proxy (Render), sem isso todos os usuários parecem ter o mesmo IP
app.set("trust proxy", env.trustProxy);

app.use(helmet());
app.use(cors({ origin: env.clientOrigin }));
app.use(express.json({ limit: "10kb" }));

app.use("/api", globalLimiter, routes);

app.use(notFound);
app.use(errorHandler); // sempre por último

export default app;