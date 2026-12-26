import { comparePassword, hashPassword } from "../utils/password.js";
import prisma from "../config/prisma.js";
import { AppError } from "../utils/appError.js";
import { signAccessToken } from "../utils/jwt.js";
import { publicUserFields, toPublicUser } from "../utils/publicUser.js";
import {
  generateVerificationToken,
  queueVerificationEmail,
} from "./emailVerificationService.js";

// Usado quando o email não existe, para o login levar o mesmo tempo
// e não revelar quais emails estão cadastrados.
const DUMMY_HASH = await hashPassword("senha-ficticia");
const EMAIL_TAKEN = "Este email já está cadastrado.";
const USERNAME_TAKEN = "Este username já está em uso.";

// Tratamento dinâmico de conflitos de email e username.
const conflict = (field, message) =>
  new AppError(
    409,
    field === "username" ? "USERNAME_ALREADY_EXISTS" : "EMAIL_ALREADY_EXISTS",
    message,
    [{ field, message }]
  );

export async function register({ name, username, email, password }) {
  // Verificação amigável de email e username duplicados.
  const existing = await prisma.user.findFirst({
    where: { OR: [{ email }, ...(username ? [{ username }] : [])] },
    select: { email: true },
  });

  if (existing) {
    throw existing.email === email
      ? conflict("email", EMAIL_TAKEN)
      : conflict("username", USERNAME_TAKEN);
  }

  const passwordHash = await hashPassword(password);

  // Gera o token de confirmação antes de criar o usuário.
  const { token, tokenHash, expiresAt } = generateVerificationToken();

  try {
    // Cria o usuário e seu token na mesma operação.
    const user = await prisma.user.create({
      data: {
        name,
        username: username ?? null,
        email,
        passwordHash,

        emailVerificationTokens: {
          create: {
            tokenHash,
            expiresAt,
          },
        },
      },
      select: publicUserFields,
    });

    // Solicita o envio do email sem bloquear a resposta do cadastro.
    queueVerificationEmail(user, token);

    return toPublicUser(user);
  } catch (err) {
    // A restrição UNIQUE do banco também protege contra cadastros simultâneos.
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
    select: {
      ...publicUserFields,
      passwordHash: true,
      tokenVersion: true, // novo
    },
  });

  // Continua igual: sempre compara a senha.
  const matches = await comparePassword(
    password,
    user?.passwordHash ?? DUMMY_HASH
  );

  if (!user || !matches) {
    throw new AppError(401, "UNAUTHORIZED", "Credenciais inválidas");
  }

  if (!user.emailVerifiedAt) {
    throw new AppError(
      403,
      "EMAIL_NOT_VERIFIED",
      "Confirme seu email antes de fazer login."
    );
  }

  // Alterado: separa também o tokenVersion, para não ir na resposta.
  const { passwordHash, tokenVersion, ...authenticatedUser } = user;

  return {
    user: toPublicUser(authenticatedUser),
    accessToken: signAccessToken(user.id, tokenVersion), // alterado
  };
}

export async function getUserById(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: publicUserFields,
  });

  // Token válido de um usuário que não existe mais.
  if (!user) {
    throw new AppError(401, "UNAUTHORIZED", "Usuário não encontrado.");
  }

  return toPublicUser(user);
}
