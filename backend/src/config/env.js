import "dotenv/config";
import { z } from "zod";

const schema = z
  .object({
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),

    PORT: z.coerce.number().int().positive().default(3000),

    DATABASE_URL: z.string().min(1, "Informe a URL do banco."),

    JWT_SECRET: z.string().min(32, "Use pelo menos 32 caracteres."),

    JWT_EXPIRES_IN: z.string().default("1h"),

    CLIENT_ORIGIN: z.string().default("http://localhost:5173"),

    // Quantidade de proxies na frente da API.
    TRUST_PROXY: z.coerce.number().int().min(0).default(0),

    // Configurações de email.
    EMAIL_DRIVER: z.enum(["console", "resend"]).default("console"),

    EMAIL_FROM: z
      .string()
      .min(1, "Informe o remetente dos emails.")
      .default("NextWaves <onboarding@resend.dev>"),

    EMAIL_VERIFICATION_TTL_HOURS: z.coerce
      .number()
      .int()
      .positive()
      .default(24),

    EMAIL_CHANGE_TTL_HOURS: z.coerce.number().int().positive().default(1),

    PASSWORD_RESET_TTL_HOURS: z.coerce.number().int().positive().default(1),

    RESEND_API_KEY: z.string().default(""),
  })
  .superRefine((data, ctx) => {
    // Se o envio real estiver habilitado, a chave será obrigatória.
    if (data.EMAIL_DRIVER === "resend" && !data.RESEND_API_KEY) {
      ctx.addIssue({
        code: "custom",
        path: ["RESEND_API_KEY"],
        message: "Obrigatória quando EMAIL_DRIVER=resend.",
      });
    }

    // Impede configurações inseguras em produção.
    if (data.NODE_ENV === "production") {
      if (data.EMAIL_DRIVER === "console") {
        ctx.addIssue({
          code: "custom",
          path: ["EMAIL_DRIVER"],
          message:
            "Em produção use resend. O driver console imprime os links nos logs.",
        });
      }

      if (data.EMAIL_FROM.toLowerCase().includes("@resend.dev")) {
        ctx.addIssue({
          code: "custom",
          path: ["EMAIL_FROM"],
          message:
            "Em produção use um remetente de domínio verificado no Resend.",
        });
      }
    }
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
  clientOrigin: e.CLIENT_ORIGIN.replace(/\/+$/, ""),
  jwtSecret: e.JWT_SECRET,
  jwtExpiresIn: e.JWT_EXPIRES_IN,
  trustProxy: e.TRUST_PROXY,

  email: {
    driver: e.EMAIL_DRIVER,
    from: e.EMAIL_FROM,
    verificationTtlHours: e.EMAIL_VERIFICATION_TTL_HOURS,
    emailChangeTtlHours: e.EMAIL_CHANGE_TTL_HOURS,
    passwordResetTtlHours: e.PASSWORD_RESET_TTL_HOURS,
    resendApiKey: e.RESEND_API_KEY,
  },
};
