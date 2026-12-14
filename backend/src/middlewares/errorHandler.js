import { AppError } from "../utils/appError.js";

export function notFound(req, res) {
  res.status(404).json({
    error: { code: "NOT_FOUND", message: "Rota não encontrada." },
  });
}

// O Express só reconhece como tratador de erros uma função com 4 parâmetros,
// por isso o "next" fica aqui mesmo sem ser usado.
export function errorHandler(err, req, res, next) {
  if (err instanceof AppError) {
    return res.status(err.status).json({
      error: { code: err.code, message: err.message, details: err.details },
    });
  }

  // JSON malformado (erro do express.json)
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({
      error: { code: "INVALID_JSON", message: "JSON inválido." },
    });
  }

  // Corpo maior que o limite do express.json
  if (err.type === "entity.too.large") {
    return res.status(413).json({
      error: { code: "PAYLOAD_TOO_LARGE", message: "Corpo da requisição grande demais." },
    });
  }

  // Violação de chave estrangeira em user_id: o token é válido, mas o usuário
  // foi apagado. Trata como não autenticado (e não como erro 500).
  if (
    err.code === "P2003" &&
    String(err.meta?.constraint ?? err.meta?.field_name ?? "").includes("user_id")
  ) {
    return res.status(401).json({
      error: { code: "UNAUTHORIZED", message: "Usuário não encontrado." },
    });
  }

  console.error(err); // log interno; nunca envie o stack ao cliente

  res.status(500).json({
    error: { code: "INTERNAL_ERROR", message: "Erro interno do servidor." },
  });
}