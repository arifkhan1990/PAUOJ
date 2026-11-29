import type { LessonOutlineHeading } from "./lesson-outline";
import type { LessonTocItem } from "@/features/learning/lesson-toc";

export const LEVELS = [
  { key: "easy", label: "Easy" },
  { key: "medium", label: "Medium" },
  { key: "hard", label: "Hard" },
] as const;

/** Nests `###` under the preceding `##` so the concept note reads as a submenu. */
export function conceptChildren(
  headings: LessonOutlineHeading[],
): LessonTocItem[] {
  const items: LessonTocItem[] = [];
  for (const heading of headings) {
    const item: LessonTocItem = { id: heading.id, label: heading.label };
    if (heading.level === 3 && items.length > 0) {
      const parent = items[items.length - 1];
      parent.children = [...(parent.children ?? []), item];
      continue;
    }
    items.push(heading.level === 2 ? { ...item, children: [] } : item);
  }
  return items.map((item) =>
    item.children && item.children.length > 0
      ? item
      : { id: item.id, label: item.label },
  );
}
