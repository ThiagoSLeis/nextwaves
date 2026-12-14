// Erro "esperado" (validação, não autorizado, conflito...).
// O error-handler converte em resposta HTTP no formato padrão da API.
export class AppError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}