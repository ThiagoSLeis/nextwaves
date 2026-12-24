
import * as authService from "../services/authService.js";
import * as emailVerificationService from "../services/emailVerificationService.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const register = asyncHandler(async (req, res) => {
  const user = await authService.register(req.valid.body);

  res.status(201).json({
    message: "Cadastro realizado. Verifique seu email para ativar sua conta.",
    user,
  });
});

export const login = asyncHandler(async (req, res) => {
  const { user, accessToken } = await authService.login(req.valid.body);

  res.status(200).json({
    message: "Login realizado com sucesso",
    user,
    accessToken,
  });
});

export const me = asyncHandler(async (req, res) => {
  const user = await authService.getUserById(req.user.id);

  res.status(200).json({ user });
});

export const verifyEmail = asyncHandler(async (req, res) => {
  await emailVerificationService.verifyEmail(req.valid.body.token);

  res.status(200).json({
    message: "Email confirmado com sucesso. Você já pode fazer login.",
  });
});

export const resendVerification = asyncHandler(async (req, res) => {
  await emailVerificationService.resendVerification(req.valid.body.email);

  res.status(200).json({
    message:
      "Se o email estiver cadastrado e ainda não confirmado, você receberá uma nova mensagem.",
  });
});
