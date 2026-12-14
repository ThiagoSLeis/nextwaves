// Encaminha erros de funções async para o error-handler
// (funciona no Express 4 e no 5).
export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);