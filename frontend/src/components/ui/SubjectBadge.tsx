import { subjectAppearance } from "@/lib/subjectAppearance";

export function SubjectMark({ name, small = false }: { name: string; small?: boolean }) {
  const { icon, tone } = subjectAppearance(name);
  return <span className={`subject-mark ${small ? "subject-mark-small" : ""}`} data-tone={tone} aria-hidden="true">{icon}</span>;
}

export function SubjectBadge({ name }: { name: string }) {
  const { icon, tone } = subjectAppearance(name);
  return <span className="subject-badge" data-tone={tone}>{icon}{name}</span>;
}
