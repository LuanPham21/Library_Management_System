import type { ReactNode } from "react";
import {
  UserOutlined,
  BookOutlined,
  SafetyCertificateOutlined,
  TeamOutlined,
  AppstoreOutlined,
  ReadOutlined,
} from "@ant-design/icons";

type NavItem = {
  key: string;
  label: string;
  icon: ReactNode;
  path: string;
  adminOnly?: boolean;
};

export const NAV_BAR: NavItem[] = [
  {
    key: "authors",
    label: "Tác giả",
    icon: <UserOutlined />,
    path: "/authors",
    adminOnly: false,
  },
  {
    key: "books",
    label: "Sách",
    icon: <BookOutlined />,
    path: "/books",
    adminOnly: false,
  },
  {
    key: "roles",
    label: "Quyền",
    icon: <SafetyCertificateOutlined />,
    path: "/roles",
    adminOnly: true,
  },
  {
    key: "users",
    label: "Người dùng",
    icon: <TeamOutlined />,
    path: "/users",
    adminOnly: true,
  },
  {
    key: "category",
    label: "Danh mục",
    icon: <AppstoreOutlined />,
    path: "/categories",
  },
  {
    key: "borrow",
    label: "Phiếu mượn sách",
    icon: <ReadOutlined />,
    path: "/borrow",
    adminOnly: true,
  },
];
