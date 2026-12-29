const MESSAGES = {
  VALIDATION_ERROR: 'Confira os campos destacados.',
  UNAUTHORIZED: 'Não autorizado. Confira seus dados e tente novamente.',
  TOO_MANY_REQUESTS: 'Muitas tentativas. Aguarde um pouco e tente novamente.',
  NOT_FOUND: 'Não encontramos o que você procura.',
  INTERNAL_ERROR: 'O servidor falhou. Tente novamente em instantes.',
  NETWORK_ERROR: 'Sem conexão com o servidor. Verifique sua internet.',
  TIMEOUT: 'O servidor demorou demais para responder.',
};

export function parseError(error) {
  const body = error.response?.data?.error;
  let code = body?.code;
  if (['ECONNABORTED', 'ETIMEDOUT'].includes(error.code)) code = 'TIMEOUT';
  else if (!error.response) code = 'NETWORK_ERROR';
  else if (error.response.status === 429) code = 'TOO_MANY_REQUESTS';

  const fields = Object.fromEntries((body?.details ?? []).map((d) => [d.field, d.message]));
  return { code: code ?? 'INTERNAL_ERROR', message: MESSAGES[code] ?? MESSAGES.INTERNAL_ERROR, fields };
}

// Mesmo formato de "fields" para a validação local com Zod.
export const zodFields = (zodError) =>
  Object.fromEntries(zodError.issues.map((i) => [i.path.join('.'), i.message]));