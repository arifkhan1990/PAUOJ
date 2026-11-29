import { Clock3, ListChecks, PenLine } from "lucide-react";
import type { DesignPractice } from "@/lib/learning/design/practice-types";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

/**
 * Open design exercise shown inside a masterclass lesson. It is deliberately
 * not a judge submission: the learner writes a short design, then compares it
 * with the rubric. This keeps the course practice subject-specific instead of
 * turning system design into competitive programming.
 */
export function DesignPracticeCard({
  practice,
}: {
  practice: DesignPractice;
}) {
  return (
    <Card
      data-design-practice="true"
      className="overflow-hidden border-primary/20 p-0"
    >
      <div className="border-b border-border bg-primary/[0.04] px-5 py-4 sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-primary">
              <PenLine className="size-3.5" aria-hidden="true" />
              Design practice
            </p>
            <h3 className="mt-1 text-base font-semibold leading-snug sm:text-lg">
              {practice.title}
            </h3>
          </div>
          <Badge variant="outline" className="shrink-0">
            <Clock3 className="size-3" aria-hidden="true" />
            {practice.minutes} min
          </Badge>
        </div>
        <p
          lang="bn"
          className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground"
        >
          {practice.scenario}
        </p>
      </div>

      <div className="grid gap-5 p-5 sm:grid-cols-2 sm:p-6">
        <div className="min-w-0">
          <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            <ListChecks className="size-3.5" aria-hidden="true" />
            তোমার কাজ
          </h4>
          <ol className="mt-2 space-y-2.5">
            {practice.tasks.map((task, index) => (
              <li key={task} className="flex gap-2.5 text-sm leading-relaxed">
                <span
                  aria-hidden="true"
                  className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-primary/10 font-mono text-[11px] font-semibold text-foreground"
                >
                  {index + 1}
                </span>
                <span lang="bn">{task}</span>
              </li>
            ))}
          </ol>
        </div>

        <div className="min-w-0 rounded-lg border border-dashed border-border bg-muted/20 p-4">
          <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            ভালো উত্তরে কী থাকবে
          </h4>
          <ul lang="bn" className="mt-2 space-y-1.5 text-sm leading-relaxed">
            {practice.rubric.map((item) => (
              <li key={item} className="flex gap-2">
                <span
                  aria-hidden="true"
                  className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary/70"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Card>
  );
}
