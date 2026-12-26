// Campos públicos do usuário.
export const publicUserFields = {
  id: true,
  name: true,
  username: true,
  email: true,
  emailVerifiedAt: true,
};

// Converte emailVerifiedAt em um booleano para a resposta da API.
export function toPublicUser(user) {
  const { emailVerifiedAt, ...publicUser } = user;

  return {
    ...publicUser,
    emailVerified: Boolean(emailVerifiedAt),
  };
}