import { useMemo } from "react";
import { getCurrentPayload } from "../lib/config/auth.config";

export const ROLES = {
  ADMIN: "Admin",
  USER: "User",
} as const;

export type RoleName = (typeof ROLES)[keyof typeof ROLES];

export const usePermission = () => {
  const payload = useMemo(() => getCurrentPayload(), []);

  const role = payload?.role ?? null;
  const isAdmin = role === ROLES.ADMIN;
  const isUser = role === ROLES.USER;

  const can = (allowedRoles: string[]) => !!role && allowedRoles.includes(role);

  return { role, isAdmin, isUser, can };
};
