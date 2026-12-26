// Evita que caracteres especiais sejam interpretados como HTML.
export const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);