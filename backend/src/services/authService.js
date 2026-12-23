import bcrypt from "bcrypt";

import prisma from "../config/prisma.js";
import { AppError } from "../utils/appError.js";
import { signAccessToken } from "../utils/jwt.js";

const SALT_ROUNDS = 12;

// Usado quando o email não existe, para o login levar o mesmo tempo
// e não revelar quais emails estão cadastrados.
const DUMMY_HASH = await bcrypt.hash("senha-ficticia", SALT_ROUNDS);

// Únicos campos que saem da API (o passwordHash nunca entra aqui)
const publicUserFields = { id: true, name: true, username: true, email: true };

const EMAIL_TAKEN = "Este email já está cadastrado.";
const USERNAME_TAKEN = "Este username já está em uso.";

// Foi aplicado um operador ternário para poder a validação de email e username de forma dinâmica
const conflict = (field, message) =>
  new AppError(
    409,
    field === "username" ? "USERNAME_ALREADY_EXISTS" : "EMAIL_ALREADY_EXISTS",
    message,
    [{ field, message }]);

export async function register({ name, username, email, password }) {
  // Verificação amigável (evita gastar bcrypt à toa)...
  const existing = await prisma.user.findFirst({
    where: { OR: [{ email }, ...(username ? [{ username }] : [])] },
    select: { email: true },
  });

  if (existing) {
    throw existing.email === email
      ? conflict("email", EMAIL_TAKEN)
      : conflict("username", USERNAME_TAKEN);
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  try {
    return await prisma.user.create({
      data: { name, username: username ?? null, email, passwordHash },
      select: publicUserFields,
    });
  } catch (err) {
    // ...e a garantia real: a restrição UNIQUE do banco, que vale
    // mesmo para dois cadastros simultâneos.
    if (err.code === "P2002") {
      throw String(err.meta?.target ?? "").includes("username")
        ? conflict("username", USERNAME_TAKEN)
        : conflict("email", EMAIL_TAKEN);
    }
    throw err;
  }
}

export async function login({ email, password }) {
  const user = await prisma.user.findUnique({
    where: { email },
    select: { ...publicUserFields, passwordHash: true },
  });

  // Sempre compara (com hash falso se o usuário não existir)
  const matches = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);

  // Mesma mensagem para email inexistente e senha errada
  if (!user || !matches) {
    throw new AppError(401, "UNAUTHORIZED", "Credenciais inválidas");
  }

  const { passwordHash, ...publicUser } = user;
  return { user: publicUser, accessToken: signAccessToken(user.id) };
}

export async function getUserById(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: publicUserFields,
  });

  // Token válido de um usuário que não existe mais
  if (!user) throw new AppError(401, "UNAUTHORIZED", "Usuário não encontrado.");

  return user;
}