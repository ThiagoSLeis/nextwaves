import * as usersService from "../services/usersService.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import * as emailChangeService from "../services/emailChangeService.js";

export const requestEmailChange = asyncHandler(async (req, res) => {
  await emailChangeService.requestEmailChange(req.user.id, req.valid.body.newEmail);

  res.status(200).json({
    message: "Enviamos um link de confirmação para o seu email atual.",
  });
});

export const updateName = asyncHandler(async (req, res) => {
  const user = await usersService.updateName(req.user.id, req.valid.body);

  res.status(200).json({ message: "Nome atualizado com sucesso.", user });
});

export const changePassword = asyncHandler(async (req, res) => {
  const accessToken = await usersService.changePassword(
    req.user.id,
    req.valid.body
  );

  res.status(200).json({ message: "Senha alterada com sucesso.", accessToken });
});

export const confirmEmailChange = asyncHandler(async (req, res) => {
  await emailChangeService.confirmEmailChange(req.valid.body.token);

  res.status(200).json({
    message: "Email alterado com sucesso. Faça login novamente.",
  });
});

export const deleteAccount = asyncHandler(async (req, res) => {
  await usersService.deleteAccount(req.user.id, req.valid.body.currentPassword);

  res.status(204).end();
});