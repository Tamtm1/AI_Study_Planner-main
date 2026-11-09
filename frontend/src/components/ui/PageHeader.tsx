import type { ReactNode } from "react";

export function PageHeader({ title, description, eyebrow, action }: { title: string; description?: ReactNode; eyebrow?: string; action?: ReactNode }) {
  return <div className="page-heading">
    <div className="page-heading-copy">{eyebrow && <span className="eyebrow">{eyebrow}</span>}<h1>{title}</h1>{description && <p>{description}</p>}</div>
    {action && <div className="page-heading-actions">{action}</div>}
  </div>;
}
