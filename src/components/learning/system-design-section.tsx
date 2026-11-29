import { GitBranch, Network, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { LearningModuleSummary } from "@/lib/learning/types";
import { ModuleCard } from "./module-card";

/**
 * Free system-design masterclass. One track, six production stories and a
 * capstone; rendered only when the track is registered so the page is
 * unchanged while the content is being authored.
 */
export function SystemDesignSection({
  modules,
  signedIn,
}: {
  modules: LearningModuleSummary[];
  signedIn: boolean;
}) {
  if (modules.length === 0) return null;

  return (
    <section
      id="system-design"
      aria-labelledby="system-design-title"
      className="mt-10 scroll-mt-24"
    >
      <div className="flex flex-col gap-4 border-b border-border pb-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 font-mono text-[10.5px] font-medium uppercase tracking-[0.2em] text-primary">
            <Network className="size-3.5 shrink-0" aria-hidden="true" />
            Master class
          </p>
          <h2
            id="system-design-title"
            className="mt-1 text-xl font-semibold tracking-tight sm:text-2xl"
          >
            System design, from one server to millions
          </h2>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Follow নুসরাত at চলো through nine chapters and 41 topics: measure a
            slow request, balance traffic, cache hot data, split a database,
            queue slow work, then design a URL shortener, a news feed and a chat
            system under real constraints.
          </p>
        </div>
        <Badge variant="success" className="self-start lg:self-auto">
          <Sparkles className="size-3" aria-hidden="true" />
          Free · no paywall
        </Badge>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <ul aria-label="System design masterclass" className="grid gap-4">
          {modules.map((module) => (
            <ModuleCard
              key={module.slug}
              module={module}
              signedIn={signedIn}
            />
          ))}
        </ul>

        <div className="rounded-xl border border-border bg-muted/20 p-5">
          <p className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-primary">
            <GitBranch className="size-3.5 shrink-0" aria-hidden="true" />
            How it works
          </p>
          <ol className="mt-3 space-y-3 text-sm leading-relaxed text-muted-foreground">
            <li className="flex gap-2.5">
              <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-primary/10 font-mono text-[11px] font-semibold text-foreground">
                1
              </span>
              <span>
                <span className="font-medium text-foreground">
                  Start with the incident.
                </span>{" "}
                A real Sunday-night failure, with users, latency and numbers.
              </span>
            </li>
            <li className="flex gap-2.5">
              <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-primary/10 font-mono text-[11px] font-semibold text-foreground">
                2
              </span>
              <span>
                <span className="font-medium text-foreground">
                  See the diagram, then the code.
                </span>{" "}
                An animated architecture, the trade-off table and a runnable
                snippet.
              </span>
            </li>
            <li className="flex gap-2.5">
              <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-primary/10 font-mono text-[11px] font-semibold text-foreground">
                3
              </span>
              <span>
                <span className="font-medium text-foreground">
                  Defend a design.
                </span>{" "}
                Every topic has a design practice with a rubric and a lab. The
                21 code drills stay in the problem archive, and a 45-minute
                capstone checkpoint remains for the badge.
              </span>
            </li>
          </ol>
          <p
            lang="bn"
            className="mt-4 border-t border-border pt-3 text-xs leading-relaxed text-muted-foreground"
          >
            নয়টি অধ্যায়ে ৪১টি টপিক। প্রতিটা টপিকে ডিজাইন প্র্যাকটিস,
            অ্যানিমেটেড ভিজ্যুয়াল, কোড আর ল্যাব আছে; ২১টি কোড ড্রিল
            problem archive-এ থাকছে, শেষে ক্যাপস্টোন চেকপয়েন্ট।
          </p>
        </div>
      </div>
    </section>
  );
}
