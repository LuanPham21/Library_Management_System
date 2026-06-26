import { App, Spin, Table, Typography } from "antd";
import { useNavigate } from "react-router-dom";

import {
  useDashboardStats,
  useRecentBorrows,
  useTopBooks,
  useTopCategories,
} from "../../hooks/useDashboard";
import { CanAccess } from "../../components/ui/canAccess";
import type { BorrowRecord } from "../../lib/types/book.type";
import { ROLES, usePermission } from "../../hooks/usePermission";
import { buildRecentColumns, getStatCards } from "./dashboard.columns";

const BOOK_EMOJIS = ["📗", "📘", "📙", "📕", "📒"];
const { Text } = Typography;

const DashboardPage = () => {
  const navigate = useNavigate();
  const { isAdmin } = usePermission();

  const { data: stats, isLoading: statsLoading } = useDashboardStats();
  const { data: records = [], isLoading: recordsLoading } = useRecentBorrows({
    enabled: isAdmin,
  });
  const { data: topBooks = [] } = useTopBooks();
  const { data: topCategories = [] } = useTopCategories();

  return (
    <App>
      <div className="db-root">
        <div className="db-content">
          {statsLoading ? (
            <div style={{ textAlign: "center", padding: 40 }}>
              <Spin />
            </div>
          ) : stats ? (
            <div className="db-stats">
              {getStatCards(stats).map(
                (s, i) =>
                  (!s.adminOnly || isAdmin) && (
                    <div className="db-stat" key={i}>
                      <div className="db-stat__top">
                        <span className="db-stat__label">{s.label}</span>
                        <div
                          className={`db-stat__icon db-stat__icon--${s.cls}`}
                        >
                          {s.icon}
                        </div>
                      </div>
                      <div className="db-stat__value">
                        {(s.value ?? 0).toLocaleString()}
                      </div>
                      <div className="db-stat__sub">{s.sub}</div>
                    </div>
                  ),
              )}
            </div>
          ) : null}

          <div className={"db-row" + (isAdmin ? " admin" : "")}>
            <CanAccess roles={[ROLES.ADMIN]}>
              <div className="db-section">
                <div className="db-section__header">
                  <div>
                    <div className="db-section__title">Lượt mượn gần đây</div>
                    <div className="db-section__subtitle">
                      {records.length} bản ghi
                    </div>
                  </div>
                  <button
                    className="db-section__action"
                    onClick={() => navigate("/borrow")}
                  >
                    Xem tất cả →
                  </button>
                </div>

                <Table<BorrowRecord>
                  rowKey="id"
                  dataSource={records}
                  columns={buildRecentColumns()}
                  loading={recordsLoading}
                  pagination={false}
                  size="small"
                  locale={{ emptyText: "Chưa có lượt mượn nào" }}
                  scroll={{ x: 800 }}
                />
              </div>
            </CanAccess>

            <div className="db__left">
              <div className="db-panel">
                <div className="db-panel__header">
                  <div className="db-panel__title">Top sách mượn nhiều</div>
                </div>
                <div className="db-panel__list">
                  {topBooks.map((b, i) => (
                    <div className="db-panel__item" key={b.id}>
                      <span className="db-panel__rank">#{i + 1}</span>
                      <div className="db-panel__cover">
                        {BOOK_EMOJIS[i % BOOK_EMOJIS.length]}
                      </div>
                      <div className="db-panel__info">
                        <Text
                          className="db-panel__info-title"
                          ellipsis={{ tooltip: true }}
                        >
                          {b.title}
                        </Text>
                        <Text
                          className="db-panel__info-meta"
                          ellipsis={{ tooltip: true }}
                        >
                          {b.author?.name}
                        </Text>
                      </div>
                      <span className="db-panel__count">
                        {b.borrowRecordCount}×
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="db-panel">
                <div className="db-panel__header">
                  <div className="db-panel__title">Danh mục</div>
                </div>
                <div className="db-panel__list">
                  {topCategories.map((c) => (
                    <div className="db-panel__cat" key={c.id}>
                      <Text
                        className="db-panel__cat-name"
                        ellipsis={{ tooltip: true }}
                      >
                        {c.name}
                      </Text>
                      <div className="db-panel__cat-bar-wrap">
                        <div
                          className="db-panel__cat-bar"
                          style={{ width: `${c.pct}%` }}
                        />
                      </div>
                      <span className="db-panel__cat-pct">{c.pct}%</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </App>
  );
};

export default DashboardPage;
