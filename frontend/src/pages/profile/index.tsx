import React, { useState } from "react";
import {
  App,
  Avatar,
  Button,
  Card,
  Descriptions,
  Divider,
  Form,
  Input,
  Select,
  Skeleton,
  Space,
  Table,
  Tag,
  Typography,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import {
  BookOutlined,
  EditOutlined,
  KeyOutlined,
  LockOutlined,
  MailOutlined,
  SaveOutlined,
  UserOutlined,
} from "@ant-design/icons";

import {
  useProfile,
  useUpdateProfile,
  useChangePassword,
} from "../../hooks/useProfile";
import type {
  UpdateProfilePayload,
  ChangePasswordPayload,
} from "../../lib/types/auth.type";
import { BorrowStatus } from "../../lib/enum/library";
import type { BorrowRecord } from "../../lib/types/book.type";
import { useBorrowRecordByUserId } from "../../hooks/useBorrowRecord";

const { Title, Text } = Typography;
const BORROW_LIMIT = 5;

// ─── Helpers ──────────────────────────────────────────────────────────────────
const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

const fmtDateTime = (iso: string) =>
  new Date(iso).toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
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

// ─── Shared card style ────────────────────────────────────────────────────────
const cardStyle = {
  background: "#13131a",
  border: "1px solid rgba(255,255,255,0.07)",
  borderRadius: 12,
} as const;

const highlightCardStyle = {
  ...cardStyle,
  border: "1px solid rgba(212,168,67,0.3)",
} as const;

// ─── Borrow history section ───────────────────────────────────────────────────
const BorrowHistory: React.FC<{ userId: string }> = ({ userId }) => {
  const [page, setPage] = useState(1);
  const [statusFilter, setStatus] = useState<BorrowStatus | undefined>();

  const { data, isLoading } = useBorrowRecordByUserId(userId, {
    page,
    pageSize: BORROW_LIMIT,
    ...(statusFilter ? { status: statusFilter } : {}),
  });

  const records = data?.data ?? [];
  const total = data?.meta.total ?? 0;

  const columns: ColumnsType<BorrowRecord> = [
    {
      title: "Sách",
      key: "book",
      render: (_, r) => (
        <div>
          <Text strong style={{ color: "#ede9e0", fontSize: 13 }}>
            {r.book?.title ?? "—"}
          </Text>
          {r.book?.author?.name && (
            <div style={{ color: "#6b6860", fontSize: 11, marginTop: 2 }}>
              {r.book.author.name}
            </div>
          )}
        </div>
      ),
    },
    {
      title: "Ngày mượn",
      dataIndex: "borrowDate",
      key: "borrowDate",
      width: 110,
      responsive: ["sm"],
      render: (v: string) => (
        <Text
          style={{
            color: "#6b6860",
            fontSize: 12,
            fontFamily: "JetBrains Mono, monospace",
          }}
        >
          {fmtDate(v)}
        </Text>
      ),
    },
    {
      title: "Hạn trả",
      dataIndex: "dueDate",
      key: "dueDate",
      width: 110,
      responsive: ["md"],
      render: (v: string) => (
        <Text
          style={{
            color: "#6b6860",
            fontSize: 12,
            fontFamily: "JetBrains Mono, monospace",
          }}
        >
          {fmtDate(v)}
        </Text>
      ),
    },
    {
      title: "Ngày trả",
      dataIndex: "returnDate",
      key: "returnDate",
      width: 110,
      responsive: ["lg"],
      render: (v: string | null) =>
        v ? (
          <Text
            style={{
              color: "#4ade80",
              fontSize: 12,
              fontFamily: "JetBrains Mono, monospace",
            }}
          >
            {fmtDate(v)}
          </Text>
        ) : (
          <Text style={{ color: "#6b6860", fontSize: 12 }}>—</Text>
        ),
    },
    {
      title: "Trạng thái",
      dataIndex: "status",
      key: "status",
      width: 120,
      render: (v: BorrowStatus) => (
        <Tag color={STATUS_COLOR[v]}>{STATUS_LABEL[v]}</Tag>
      ),
    },
  ];

  // Summary badges
  const borrowingCount = records.filter(
    (r) => r.status === BorrowStatus.BORROWED,
  ).length;
  const overdueCount = records.filter(
    (r) => r.status === BorrowStatus.Overdue,
  ).length;

  return (
    <Card
      title={
        <Space>
          <BookOutlined style={{ color: "#d4a843" }} />
          <Text style={{ color: "#ede9e0" }}>Lịch sử mượn sách</Text>
          {total > 0 && <Tag style={{ marginLeft: 4 }}>{total} lượt</Tag>}
        </Space>
      }
      style={cardStyle}
      styles={{ body: { padding: "12px 0 0" } }}
      extra={
        // Quick summary badges
        <Space size={6}>
          {borrowingCount > 0 && (
            <Tag color="blue">{borrowingCount} đang mượn</Tag>
          )}
          {overdueCount > 0 && <Tag color="red">{overdueCount} quá hạn</Tag>}
        </Space>
      }
    >
      {/* Filter bar */}
      <div style={{ padding: "0 16px 12px" }}>
        <Select
          allowClear
          placeholder="Lọc trạng thái"
          style={{ width: 160 }}
          value={statusFilter}
          onChange={(v) => {
            setStatus(v);
            setPage(1);
          }}
          options={[
            {
              value: BorrowStatus.BORROWED,
              label: <Tag color="blue">Đang mượn</Tag>,
            },
            {
              value: BorrowStatus.Returned,
              label: <Tag color="green">Đã trả</Tag>,
            },
            {
              value: BorrowStatus.Overdue,
              label: <Tag color="red">Quá hạn</Tag>,
            },
          ]}
        />
      </div>

      <Table<BorrowRecord>
        rowKey="id"
        dataSource={records}
        columns={columns}
        loading={isLoading}
        size="small"
        scroll={{ x: 500 }}
        locale={{
          emptyText: statusFilter
            ? `Không có lượt mượn "${STATUS_LABEL[statusFilter]}"`
            : "Chưa có lượt mượn nào",
        }}
        pagination={{
          current: page,
          pageSize: BORROW_LIMIT,
          total,
          onChange: (p) => setPage(p),
          showTotal: (t) => `${t} lượt mượn`,
          showSizeChanger: false,
          size: "small",
        }}
      />
    </Card>
  );
};

// ─── Main Page ────────────────────────────────────────────────────────────────
const ProfilePage: React.FC = () => {
  const { notification } = App.useApp();

  const [editingName, setEditingName] = useState(false);
  const [changingPwd, setChangingPwd] = useState(false);

  const [nameForm] = Form.useForm<UpdateProfilePayload>();
  const [passwordForm] = Form.useForm<
    ChangePasswordPayload & { confirmPassword: string }
  >();

  const { data: profile, isLoading } = useProfile();
  const { mutate: updateProfile, isPending: updating } = useUpdateProfile();
  const { mutate: changePassword, isPending: changingPassword } =
    useChangePassword();

  const openEditName = () => {
    nameForm.setFieldsValue({ name: profile?.name });
    setEditingName(true);
  };

  const handleUpdateName = () => {
    nameForm.validateFields().then(({ name }) => {
      updateProfile(
        { name },
        {
          onSuccess: () => {
            notification.success({ message: "Cập nhật tên thành công" });
            setEditingName(false);
          },
          onError: () => notification.error({ message: "Cập nhật thất bại" }),
        },
      );
    });
  };

  const handleChangePassword = () => {
    passwordForm.validateFields().then(({ currentPassword, newPassword }) => {
      changePassword(
        { currentPassword, newPassword },
        {
          onSuccess: () => {
            notification.success({ message: "Đổi mật khẩu thành công" });
            setChangingPwd(false);
            passwordForm.resetFields();
          },
          onError: (err: any) => {
            const msg = err?.response?.data?.message ?? "Đổi mật khẩu thất bại";
            notification.error({ message: msg });
          },
        },
      );
    });
  };

  const roleName = profile?.role?.name;

  return (
    <div
      style={{
        padding: "24px 32px",
        maxWidth: 800,
        margin: "0 auto",
        display: "flex",
        flexDirection: "column",
        gap: 20,
      }}
    >
      {/* ── Avatar + tên ── */}
      <Card style={cardStyle} styles={{ body: { padding: "28px 28px 20px" } }}>
        {isLoading ? (
          <Skeleton avatar active paragraph={{ rows: 2 }} />
        ) : (
          <Space
            align="center"
            size={20}
            style={{ width: "100%", flexWrap: "wrap" }}
          >
            <Avatar
              size={72}
              style={{
                background: "linear-gradient(135deg, #d4a843, #fb7185)",
                fontSize: 26,
                fontWeight: 700,
                flexShrink: 0,
              }}
            >
              {initials(profile?.name ?? "?")}
            </Avatar>

            <div style={{ flex: 1, minWidth: 0 }}>
              <Title level={4} style={{ color: "#ede9e0", margin: "0 0 4px" }}>
                {profile?.name}
              </Title>
              <Text style={{ color: "#6b6860", fontSize: 13 }}>
                <MailOutlined style={{ marginRight: 6 }} />
                {profile?.email}
              </Text>
              <div style={{ marginTop: 8 }}>
                {roleName ? (
                  <Tag color="purple">{roleName}</Tag>
                ) : (
                  <Tag color="default">Chưa có quyền</Tag>
                )}
              </div>
            </div>

            <Button
              icon={<EditOutlined />}
              onClick={openEditName}
              style={{ flexShrink: 0 }}
            >
              Sửa tên
            </Button>
          </Space>
        )}
      </Card>

      {/* ── Edit name ── */}
      {editingName && (
        <Card
          title={<Text style={{ color: "#ede9e0" }}>Chỉnh sửa tên</Text>}
          style={highlightCardStyle}
          styles={{ body: { padding: "16px 20px" } }}
        >
          <Form form={nameForm} layout="vertical">
            <Form.Item
              name="name"
              label={<Text style={{ color: "#9c9890" }}>Họ tên</Text>}
              rules={[{ required: true, message: "Tên không được để trống" }]}
            >
              <Input
                prefix={<UserOutlined style={{ color: "#6b6860" }} />}
                placeholder="Nhập tên mới…"
                autoFocus
                onPressEnter={handleUpdateName}
              />
            </Form.Item>
            <Space>
              <Button
                type="primary"
                icon={<SaveOutlined />}
                loading={updating}
                onClick={handleUpdateName}
                style={{
                  background: "#d4a843",
                  borderColor: "#d4a843",
                  color: "#0c0c10",
                }}
              >
                Lưu
              </Button>
              <Button onClick={() => setEditingName(false)}>Huỷ</Button>
            </Space>
          </Form>
        </Card>
      )}

      {/* ── Thông tin + Bảo mật — 2 cột ── */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        {/* Thông tin tài khoản */}
        <Card
          title={<Text style={{ color: "#ede9e0" }}>Thông tin tài khoản</Text>}
          style={cardStyle}
          styles={{ body: { padding: "0 20px 16px" } }}
        >
          {isLoading ? (
            <Skeleton
              active
              paragraph={{ rows: 4 }}
              style={{ padding: "16px 0" }}
            />
          ) : (
            <Descriptions column={1} size="small" style={{ marginTop: 8 }}>
              <Descriptions.Item label="Họ tên">
                <Text strong style={{ color: "#ede9e0" }}>
                  {profile?.name}
                </Text>
              </Descriptions.Item>
              <Descriptions.Item label="Email">
                <Text style={{ color: "#9c9890", fontSize: 12 }}>
                  {profile?.email}
                </Text>
              </Descriptions.Item>
              <Descriptions.Item label="Quyền">
                {roleName ? (
                  <Tag color="purple">{roleName}</Tag>
                ) : (
                  <Text type="secondary">—</Text>
                )}
              </Descriptions.Item>
              <Descriptions.Item label="Ngày tạo">
                <Text
                  style={{
                    color: "#9c9890",
                    fontFamily: "JetBrains Mono, monospace",
                    fontSize: 11,
                  }}
                >
                  {profile?.createdAt ? fmtDateTime(profile.createdAt) : "—"}
                </Text>
              </Descriptions.Item>
              <Descriptions.Item label="Cập nhật">
                <Text
                  style={{
                    color: "#9c9890",
                    fontFamily: "JetBrains Mono, monospace",
                    fontSize: 11,
                  }}
                >
                  {profile?.updatedAt ? fmtDateTime(profile.updatedAt) : "—"}
                </Text>
              </Descriptions.Item>
            </Descriptions>
          )}
        </Card>

        {/* Bảo mật */}
        <Card
          title={
            <Space>
              <KeyOutlined style={{ color: "#d4a843" }} />
              <Text style={{ color: "#ede9e0" }}>Bảo mật</Text>
            </Space>
          }
          style={cardStyle}
          styles={{ body: { padding: "16px 20px 20px" } }}
          extra={
            !changingPwd && (
              <Button
                icon={<LockOutlined />}
                size="small"
                onClick={() => setChangingPwd(true)}
              >
                Đổi mật khẩu
              </Button>
            )
          }
        >
          {changingPwd ? (
            <Form form={passwordForm} layout="vertical">
              <Form.Item
                name="currentPassword"
                label={
                  <Text style={{ color: "#9c9890", fontSize: 12 }}>
                    Mật khẩu hiện tại
                  </Text>
                }
                rules={[{ required: true, message: "Nhập mật khẩu hiện tại" }]}
              >
                <Input.Password placeholder="••••••••" size="small" />
              </Form.Item>
              <Divider
                style={{
                  borderColor: "rgba(255,255,255,0.06)",
                  margin: "8px 0",
                }}
              />
              <Form.Item
                name="newPassword"
                label={
                  <Text style={{ color: "#9c9890", fontSize: 12 }}>
                    Mật khẩu mới
                  </Text>
                }
                rules={[{ required: true, message: "Nhập mật khẩu mới" }]}
              >
                <Input.Password placeholder="••••••••" size="small" />
              </Form.Item>
              <Form.Item
                name="confirmPassword"
                label={
                  <Text style={{ color: "#9c9890", fontSize: 12 }}>
                    Xác nhận mật khẩu
                  </Text>
                }
                dependencies={["newPassword"]}
                rules={[
                  { required: true, message: "Xác nhận mật khẩu" },
                  ({ getFieldValue }) => ({
                    validator(_, value) {
                      if (!value || getFieldValue("newPassword") === value)
                        return Promise.resolve();
                      return Promise.reject(new Error("Mật khẩu không khớp"));
                    },
                  }),
                ]}
              >
                <Input.Password placeholder="••••••••" size="small" />
              </Form.Item>
              <Space>
                <Button
                  type="primary"
                  size="small"
                  icon={<SaveOutlined />}
                  loading={changingPassword}
                  onClick={handleChangePassword}
                  style={{
                    background: "#d4a843",
                    borderColor: "#d4a843",
                    color: "#0c0c10",
                  }}
                >
                  Lưu
                </Button>
                <Button
                  size="small"
                  onClick={() => {
                    setChangingPwd(false);
                    passwordForm.resetFields();
                  }}
                >
                  Huỷ
                </Button>
              </Space>
            </Form>
          ) : (
            <Text style={{ color: "#6b6860", fontSize: 12, lineHeight: 1.6 }}>
              Để bảo mật tài khoản, hãy sử dụng mật khẩu mạnh và không chia sẻ
              với người khác.
            </Text>
          )}
        </Card>
      </div>

      {/* ── Lịch sử mượn sách ── */}
      {profile?.id && <BorrowHistory userId={profile.id} />}
    </div>
  );
};

export default ProfilePage;
