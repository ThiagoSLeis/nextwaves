import crypto from "node:crypto";
import { Resend } from "resend";
import env from "../config/env.js";

const RETRY_DELAY_MS = 5000;

let resendClient = null;

function getResendClient() {
  if (!resendClient) {
    resendClient = new Resend(env.email.resendApiKey);
  }

  return resendClient;
}

// Sem resposta, limite de requisições ou erro no servidor do Resend.
function isTemporary(error) {
  return !error.statusCode || error.statusCode === 429 || error.statusCode >= 500;
}

async function sendWithResend(message) {
  const resend = getResendClient();

  // A mesma chave nas duas tentativas evita email duplicado.
  const options = { idempotencyKey: crypto.randomUUID() };

  let { data, error } = await resend.emails.send(message, options);

  if (error && isTemporary(error)) {
    console.warn("Falha temporária no envio, tentando novamente:", error.message);

    await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
    ({ data, error } = await resend.emails.send(message, options));
  }

  if (error) {
    throw new Error(`Falha ao enviar email: ${error.message}`);
  }

  return data;
}

export async function sendMail({ to, subject, text, html }) {
  if (env.email.driver === "console") {
    console.log("\n========== EMAIL DE DESENVOLVIMENTO ==========");
    console.log("Destinatário:", to);
    console.log("Assunto:", subject);
    console.log("Conteúdo:");
    console.log(text);
    console.log("==============================================\n");

    return;
  }

  if (env.email.driver === "resend") {
    return sendWithResend({ from: env.email.from, to, subject, text, html });
  }

  throw new Error("Driver de email não suportado.");
}