import { Input, Button } from "antd";

import { ROLES } from "../../hooks/usePermission";
import { CanAccess } from "./canAccess";

type Props = {
  placeholder: string;
  searchInput: string;
  btnTitle: string;
  onSearchInputChange: (value: string) => void;
  onSearch: (value: string) => void;
  onCreate: () => void;
  onClear: () => void;
};

export const Toolbar = ({
  placeholder,
  searchInput,
  btnTitle,
  onSearchInputChange,
  onSearch,
  onCreate,
  onClear,
}: Props) => {
  return (
    <div className="content__header">
      <Input.Search
        placeholder={placeholder}
        value={searchInput}
        onChange={(e) => onSearchInputChange(e.target.value)}
        onSearch={onSearch}
        allowClear
        onClear={onClear}
      />

      <CanAccess roles={[ROLES.ADMIN]}>
        <Button onClick={onCreate}>{btnTitle}</Button>
      </CanAccess>
    </div>
  );
};
