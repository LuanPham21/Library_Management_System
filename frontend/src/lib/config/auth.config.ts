import Cookies from "js-cookie";

import type { JwtPayload } from "../types/jwt.type";

const TOKEN_KEY = "access_token";

export const authStorage = {
  getToken: () => Cookies.get(TOKEN_KEY) ?? null,

  setToken: (token: string) => {
    Cookies.set(TOKEN_KEY, token, {
      expires: 7,
      sameSite: "strict",
    });
  },

  removeToken: () => {
    Cookies.remove(TOKEN_KEY);
  },

  isLoggedIn: () => !!authStorage.getToken(),
};

export const decodeToken = (token: string): JwtPayload | null => {
  try {
    const payload = token.split(".")[1];
    return JSON.parse(atob(payload)) as JwtPayload;
  } catch {
    return null;
  }
};

export const getCurrentPayload = (): JwtPayload | null => {
  const token = authStorage.getToken();
  if (!token) return null;
  return decodeToken(token);
};
