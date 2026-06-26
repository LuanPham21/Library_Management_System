import { Tag } from "antd";
import type { ColumnsType } from "antd/es/table";

import { BorrowStatus } from "../../lib/enum/library";
import type { BorrowRecord } from "../../lib/types/book.type";
import type { DashboardStats } from "../../lib/types/dashboard.type";

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

const initials = (name: string) =>
  name
    .split(" ")
    .map((w) => w[0])
    .slice(-2)
    .join("")
    .toUpperCase();

const STATUS_COLOR: Record<BorrowStatus, string> = {
  [BorrowStatus.BORROWED]: "blue",
  [BorrowStatus.Returned]: "green",
  [BorrowStatus.Overdue]: "red",
};
const STATUS_LABEL: Record<BorrowStatus, string> = {
  [BorrowStatus.BORROWED]: "Đang mượn",
  [BorrowStatus.Returned]: "Đã trả",
  [BorrowStatus.Overdue]: "Quá hạn",
};

export const getStatCards = (stats: DashboardStats) => [
  {
    label: "Tổng sách",
    value: stats.totalBooks,
    icon: "📚",
    cls: "gold",
    sub: "trong hệ thống",
    adminOnly: false,
  },
  {
    label: "Người dùng",
    value: stats.totalUsers,
    icon: "◎",
    cls: "violet",
    sub: "tổng tài khoản",
    adminOnly: false,
  },
  {
    label: "Tác giả",
    value: stats.totalAuthors,
    icon: "✍",
    cls: "gold",
    sub: "trong hệ thống",
    adminOnly: false,
  },
  {
    label: "Danh mục",
    value: stats.totalCategories,
    icon: "⊟",
    cls: "teal",
    sub: "thể loại sách",
    adminOnly: false,
  },
  {
    label: "Đang mượn",
    value: stats.totalBorrowed,
    icon: "↗",
    cls: "teal",
    sub: "lượt đang mượn",
    adminOnly: true,
  },
  {
    label: "Đã trả tháng này",
    value: stats.returnedThisMonth,
    icon: "✓",
    cls: "violet",
    sub: "lượt trả",
    adminOnly: true,
  },
  {
    label: "Quá hạn",
    value: stats.totalOverdue,
    icon: "⚠",
    cls: "rose",
    sub: "cần xử lý",
    adminOnly: true,
  },
];

export const buildRecentColumns = (): ColumnsType<
  NonNullable<BorrowRecord>
> => [
  {
    title: "Sách",
    key: "book",
    render: (_, r) => (
      <div className="db-table__book">
        <div className="db-table__book-title">{r.book?.title}</div>
        <div className="db-table__book-author">{r.book.author?.name}</div>
      </div>
    ),
  },
  {
    title: "Người mượn",
    key: "user",
    render: (_, r) => (
      <div className="db-table__user">
        <div className="db-table__user-av">{initials(r.user.name)}</div>
        {r.user.name}
      </div>
    ),
  },
  {
    title: "Ngày mượn",
    dataIndex: "borrowDate",
    key: "borrowDate",
    width: 120,
    responsive: ["md"],
    render: (v: string) => <span className="db-table__date">{fmtDate(v)}</span>,
  },
  {
    title: "Hạn trả",
    dataIndex: "dueDate",
    key: "dueDate",
    width: 120,
    responsive: ["lg"],
    render: (v: string) => <span className="db-table__date">{fmtDate(v)}</span>,
  },
  {
    title: "Trạng thái",
    dataIndex: "status",
    key: "status",
    width: 130,
    render: (v: BorrowStatus) => (
      <Tag color={STATUS_COLOR[v]}>{STATUS_LABEL[v]}</Tag>
    ),
  },
];
