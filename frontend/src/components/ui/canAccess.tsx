import React from "react";
import { usePermission } from "../../hooks/usePermission";

interface Props {
  roles: string[];
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

/**
 * Bọc bất kỳ UI nào để show/hide theo role
 *
 * @example
 * <CanAccess roles={[ROLES.ADMIN]}>
 *   <Button danger>Xoá</Button>
 * </CanAccess>
 *
 * <CanAccess roles={[ROLES.ADMIN]} fallback={<Tag>Chỉ đọc</Tag>}>
 *   <Button>Sửa</Button>
 * </CanAccess>
 */
export const CanAccess: React.FC<Props> = ({
  roles,
  children,
  fallback = null,
}) => {
  const { can } = usePermission();
  return can(roles) ? <>{children}</> : <>{fallback}</>;
};
