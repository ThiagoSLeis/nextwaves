export function notFound(req, res) {
  res.status(404).json({
    error: { code: "NOT_FOUND", message: "Rota não encontrada." },
  });
}

// O Express só reconhece como tratador de erros uma função com 4 parâmetros,
// por isso o "next" fica aqui mesmo sem ser usado.
export function errorHandler(err, req, res, next) {
  console.error(err); // log interno; nunca envie o stack ao cliente

  res.status(500).json({
    error: { code: "INTERNAL_ERROR", message: "Erro interno do servidor." },
  });
}