
import { Resend } from "resend";
import env from "../config/env.js";

let resendClient = null;

function getResendClient() {
  if (!resendClient) {
    resendClient = new Resend(env.email.resendApiKey);
  }

  return resendClient;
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
    const resend = getResendClient();

    const { data, error } = await resend.emails.send({
      from: env.email.from,
      to,
      subject,
      text,
      html,
    });

    if (error) {
      throw new Error(`Falha ao enviar email: ${error.message}`);
    }

    return data;
  }

  throw new Error("Driver de email não suportado.");
}
