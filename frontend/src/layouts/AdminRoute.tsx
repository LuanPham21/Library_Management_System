import { Result, Button } from "antd";
import { Outlet, useNavigate } from "react-router-dom";

import { usePermission } from "../hooks/usePermission";

const AdminRoute: React.FC = () => {
  const { isAdmin } = usePermission();
  const navigate = useNavigate();

  if (!isAdmin) {
    return (
      <Result
        status="403"
        title="403"
        subTitle="Bạn không có quyền truy cập trang này."
        extra={
          <Button type="primary" onClick={() => navigate(-1)}>
            Quay lại
          </Button>
        }
      />
    );
  }

  return <Outlet />;
};

export default AdminRoute;
