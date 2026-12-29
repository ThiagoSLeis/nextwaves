import axios from 'axios';

const KEY = 'nw_token';
export const getToken = () => sessionStorage.getItem(KEY);
export const setToken = (token) => sessionStorage.setItem(KEY, token);
export const clearToken = () => sessionStorage.removeItem(KEY);

let onExpired = () => {};
export const setExpiredHandler = (fn) => { onExpired = fn; };

// Em login, cadastro etc., passe { auth: false } na requisição.
export const api = axios.create({ baseURL: import.meta.env.VITE_API_URL, timeout: 10000 });

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token && config.auth !== false) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(undefined, (error) => {
  const sent = error.config?.headers?.Authorization;
  // Ignora respostas atrasadas de uma sessão que já foi encerrada.
  if (error.response?.status === 401 && sent && sent === `Bearer ${getToken()}`) onExpired();
  return Promise.reject(error);
});