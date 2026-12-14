import "dotenv/config";
import { z } from "zod";

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().min(1, "Informe a URL do banco."),
  JWT_SECRET: z.string().min(32, "Use pelo menos 32 caracteres."),
  JWT_EXPIRES_IN: z.string().default("1h"),
  CLIENT_ORIGIN: z.string().default("http://localhost:5173"),
  // Quantos proxies existem na frente da API (Render = 1; local = 0)
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  const problems = parsed.error.issues
    .map((issue) => `- ${issue.path.join(".")}: ${issue.message}`)
    .join("\n");
  throw new Error(`Variáveis de ambiente inválidas:\n${problems}`);
}

const e = parsed.data;

export default {
  nodeEnv: e.NODE_ENV,
  port: e.PORT,
  clientOrigin: e.CLIENT_ORIGIN,
  jwtSecret: e.JWT_SECRET,
  jwtExpiresIn: e.JWT_EXPIRES_IN,
  trustProxy: e.TRUST_PROXY,
};