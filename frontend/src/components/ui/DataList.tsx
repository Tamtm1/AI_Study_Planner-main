import { Fragment, type HTMLAttributes, type ReactNode } from "react";
import { Empty, Typography, theme } from "antd";

interface DataListProps<T> {
  dataSource: T[];
  renderItem: (item: T, index: number) => ReactNode;
  locale?: { emptyText?: ReactNode };
  size?: "small" | "default" | "large";
  style?: HTMLAttributes<HTMLUListElement>["style"];
}

function DataList<T>({ dataSource, renderItem, locale, size = "default", style }: DataListProps<T>) {
  if (!dataSource.length) return <div className="data-list-empty">{locale?.emptyText ?? <Empty description="Chưa có dữ liệu" />}</div>;
  return <ul className="data-list" data-size={size} role="list" style={style}>
    {dataSource.map((item, index) => {
      const row = item as { id?: string; topic_id?: string; subject_id?: string };
      return <Fragment key={row.id ?? row.topic_id ?? row.subject_id ?? index}>{renderItem(item, index)}</Fragment>;
    })}
  </ul>;
}

function Item({ actions, children, style, className = "", ...props }: HTMLAttributes<HTMLLIElement> & { actions?: ReactNode[] }) {
  const { token } = theme.useToken();
  return <li {...props} className={`data-list-item ${className}`} style={{ borderColor: token.colorSplit, ...style }}>
    <div className="data-list-content">{children}</div>
    {actions?.length ? <div className="data-list-actions">{actions.map((action, index) => <Fragment key={index}>{action}</Fragment>)}</div> : null}
  </li>;
}

function Meta({ title, description, avatar }: { title?: ReactNode; description?: ReactNode; avatar?: ReactNode }) {
  return <div className="data-list-meta">
    {avatar ? <div>{avatar}</div> : null}
    <div style={{ minWidth: 0 }}>
      {title ? <Typography.Text strong style={{ display: "block" }}>{title}</Typography.Text> : null}
      {description ? <Typography.Text type="secondary" style={{ display: "block" }}>{description}</Typography.Text> : null}
    </div>
  </div>;
}

Item.Meta = Meta;
DataList.Item = Item;
export { DataList };
