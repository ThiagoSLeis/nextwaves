import * as authService from "../services/authService.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const register = asyncHandler(async (req, res) => {
  const user = await authService.register(req.valid.body);
  res.status(201).json({ message: "Usuário cadastrado com sucesso", user });
});

export const login = asyncHandler(async (req, res) => {
  const { user, accessToken } = await authService.login(req.valid.body);
  res.status(200).json({ message: "Login realizado com sucesso", user, accessToken });
});

export const me = asyncHandler(async (req, res) => {
  const user = await authService.getUserById(req.user.id);
  res.status(200).json({ user });
});