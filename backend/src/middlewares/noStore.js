// Respostas com dados do usuário ou token nunca devem ser cacheadas
export function noStore(req, res, next) {
  res.set("Cache-Control", "no-store");
  next();
}