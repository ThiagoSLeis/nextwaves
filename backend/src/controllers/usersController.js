import * as usersService from "../services/usersService.js";
import { asyncHandler } from "../utils/asyncHandler.js";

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