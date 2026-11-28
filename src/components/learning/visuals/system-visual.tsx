// Renders the `system` lesson visual: architecture nodes in tier columns with
// an animated packet rail; `shard-ring` swaps the columns for a hash ring.
// Server component: CSS + inline SVG only, all motion via global `lv-*` classes.

import {
  Activity,
  ArrowRight,
  Cpu,
  Database,
  Globe,
  HardDrive,
  ListOrdered,
  Package,
  Server,
  Smartphone,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { CSSProperties } from "react";
import type {
  LessonVisualConfig,
  LessonVisualData,
} from "@/lib/learning/visual-types";
import { cn } from "@/lib/utils";
import { VisualFrame } from "./visual-frame";

type VisualProps = { config: LessonVisualConfig; compact?: boolean };
type SystemNode = NonNullable<LessonVisualData["nodes"]>[number];
type Role = NonNullable<SystemNode["role"]>;

const ROLE_META: Record<Role, { icon: LucideIcon; label: string; tone: string }> = {
  client: { icon: Smartphone, label: "ক্লায়েন্ট", tone: "border-border bg-muted/40 text-muted-foreground" },
  edge: { icon: Globe, label: "edge", tone: "border-warning/40 bg-warning/10 text-foreground" },
  service: { icon: Server, label: "সার্ভিস", tone: "border-primary/35 bg-primary/10 text-foreground" },
  cache: { icon: Cpu, label: "ক্যাশ", tone: "border-warning/40 bg-warning/10 text-foreground" },
  database: { icon: Database, label: "ডেটাবেস", tone: "border-primary/35 bg-primary/10 text-foreground" },
  queue: { icon: ListOrdered, label: "কিউ", tone: "border-warning/40 bg-warning/10 text-foreground" },
  worker: { icon: Cpu, label: "ওয়ার্কার", tone: "border-primary/35 bg-primary/10 text-foreground" },
  storage: { icon: HardDrive, label: "স্টোরেজ", tone: "border-border bg-muted/40 text-foreground" },
  monitor: { icon: Activity, label: "মনিটর", tone: "border-success/40 bg-success/10 text-foreground" },
};

const DEFAULT_NODES: Record<string, SystemNode[]> = {
  "request-path": [
    { label: "client", role: "client", tier: 0, note: "মোবাইল অ্যাপ" },
    { label: "DNS + CDN", role: "edge", tier: 1, note: "edge cache" },
    { label: "load balancer", role: "edge", tier: 2, note: "L7 routing" },
    { label: "API", role: "service", tier: 3, note: "stateless" },
    { label: "Redis", role: "cache", tier: 4, note: "১–৫ms" },
    { label: "Postgres", role: "database", tier: 4, note: "৫–৫০০ms" },
  ],
  "load-balance": [
    { label: "client", role: "client", tier: 0 },
    { label: "load balancer", role: "edge", tier: 1, note: "health check" },
    { label: "api-1", role: "service", tier: 2 },
    { label: "api-2", role: "service", tier: 2 },
    { label: "api-3 down", role: "service", tier: 2, note: "pool থেকে বাদ" },
    { label: "Redis session", role: "cache", tier: 3 },
    { label: "Postgres", role: "database", tier: 4 },
  ],
  cache: [
    { label: "client", role: "client", tier: 0 },
    { label: "CDN", role: "edge", tier: 1, note: "Cache-Control" },
    { label: "API", role: "service", tier: 2 },
    { label: "Redis HIT", role: "cache", tier: 3, note: "TTL 60s" },
    { label: "Postgres MISS", role: "database", tier: 4, note: "slow path" },
  ],
  replication: [
    { label: "API", role: "service", tier: 0, note: "read/write split" },
    { label: "primary", role: "database", tier: 1, note: "সব write" },
    { label: "replica-1", role: "database", tier: 2, note: "lag 40ms" },
    { label: "replica-2", role: "database", tier: 2, note: "lag 120ms" },
    { label: "monitor", role: "monitor", tier: 3, note: "lag alert" },
  ],
  "shard-ring": [
    { label: "shard-0", role: "database", tier: 1, note: "vnode ×100" },
    { label: "shard-1", role: "database", tier: 1, note: "vnode ×100" },
    { label: "shard-2", role: "database", tier: 1, note: "vnode ×100" },
    { label: "shard-3", role: "database", tier: 1, note: "hot shard" },
    { label: "shard-4", role: "database", tier: 1, note: "vnode ×100" },
  ],
  queue: [
    { label: "API", role: "service", tier: 0, note: "২ms-এ 200" },
    { label: "email queue", role: "queue", tier: 1, note: "job payload" },
    { label: "worker-1", role: "worker", tier: 2 },
    { label: "worker-2", role: "worker", tier: 2 },
    { label: "DLQ", role: "queue", tier: 3, note: "৩ retry পরে" },
  ],
  capstone: [
    { label: "client", role: "client", tier: 0 },
    { label: "CDN edge", role: "edge", tier: 1, note: "hot links" },
    { label: "load balancer", role: "edge", tier: 2 },
    { label: "URL API", role: "service", tier: 3 },
    { label: "Redis", role: "cache", tier: 4, note: "redirect cache" },
    { label: "Postgres shards", role: "database", tier: 4 },
    { label: "analytics queue", role: "queue", tier: 4, note: "async worker" },
  ],
};

const RAIL_LABEL: Record<string, string> = {
  "request-path": "client → CDN → LB → API → cache/DB",
  "load-balance": "round robin · down বাদ",
  cache: "HIT ১–৫ms · MISS → DB",
  replication: "replica lag 120ms",
  "shard-ring": "hash(key) % 360 · vnode ×100",
  queue: "retry ×3 → DLQ",
  capstone: "40k redirect/s · p95 < 50ms",
  database: "WAL → memtable → SSTable",
  storage: "presigned S3 → CDN",
  microservices: "domain আলাদা · deploy আলাদা",
  hld: "HLD → LLD zoom",
  feed: "fan-out · p95 200ms",
  chat: "20M WS · ordering",
};

const BADGE_TONE = {
  success: "border-success/40 bg-success/10 text-foreground",
  warning: "border-warning/40 bg-warning/10 text-foreground",
  danger: "border-destructive/50 bg-destructive/10 text-foreground",
  neutral: "border-border bg-muted/50 text-muted-foreground",
} as const;

type Badge = { text: string; tone: keyof typeof BADGE_TONE };

function badgeFor(node: SystemNode, variant: string): Badge | null {
  const text = `${node.label} ${node.note ?? ""}`;
  if (/down|offline|মৃত/i.test(text)) return { text: "down", tone: "danger" };
  if (variant === "cache") {
    if (/miss/i.test(text)) return { text: "MISS", tone: "warning" };
    if (/hit|redis|cache|ক্যাশ/i.test(text))
      return { text: "HIT", tone: "success" };
  }
  if (variant === "queue") {
    if (/dlq|dead|dead-letter/i.test(text))
      return { text: "DLQ", tone: "danger" };
    if (/retry|worker|ওয়ার্কার/i.test(text))
      return { text: "retry ×3", tone: "warning" };
  }
  if (variant === "replication") {
    if (/primary/i.test(text)) return { text: "primary", tone: "success" };
    if (/replica/i.test(text)) return { text: "replica", tone: "warning" };
  }
  if (variant === "capstone" && /queue|analytics/i.test(text))
    return { text: "async", tone: "neutral" };
  if (variant === "shard-ring" && /hot|owner/i.test(text))
    return { text: "hot", tone: "danger" };
  return null;
}

function groupByTier(nodes: SystemNode[]) {
  const groups = new Map<number, SystemNode[]>();
  for (const node of nodes) {
    const tier = Math.min(4, Math.max(0, node.tier ?? 0));
    groups.set(tier, [...(groups.get(tier) ?? []), node]);
  }
  return [...groups.entries()].sort((a, b) => a[0] - b[0]);
}

function NodeCard({
  node,
  index,
  variant,
  ring = false,
}: {
  node: SystemNode;
  index: number;
  variant: string;
  ring?: boolean;
}) {
  const meta = ROLE_META[node.role ?? "service"];
  const Icon = meta.icon;
  const badge = badgeFor(node, variant);
  const down = badge?.text === "down";

  return (
    <div
      className={cn(
        "lv-glow rounded-md border px-1.5 py-1.5",
        meta.tone,
        down && "border-destructive/60 bg-destructive/10",
      )}
      style={{ animationDelay: `${index * 180}ms` } as CSSProperties}
    >
      <div className="flex items-center gap-1">
        <span
          className={cn(
            "grid size-4 shrink-0 place-items-center rounded bg-background/70",
            down && "text-destructive",
          )}
        >
          <Icon className="size-3" aria-hidden="true" />
        </span>
        <span
          className={cn(
            "min-w-0 flex-1 break-words font-mono font-semibold leading-tight text-foreground",
            ring ? "text-[10px]" : "text-[11px]",
          )}
        >
          {node.label}
        </span>
      </div>

      {ring ? null : (
        <>
          <div className="mt-0.5 flex items-center justify-between gap-1">
            <span className="font-mono text-[10px] text-muted-foreground">
              {meta.label}
            </span>
            {badge ? (
              <span
                className={cn(
                  "rounded border px-1 py-px font-mono text-[10px] leading-none",
                  BADGE_TONE[badge.tone],
                )}
              >
                {badge.text}
              </span>
            ) : null}
          </div>
          {node.note ? (
            <p className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-muted-foreground">
              {node.note}
            </p>
          ) : null}
        </>
      )}
    </div>
  );
}

function TierColumns({
  nodes,
  variant,
}: {
  nodes: SystemNode[];
  variant: string;
}) {
  const tiers = groupByTier(nodes);

  return (
    // Phone: a compact 2-column tier grid that fits without horizontal scroll.
    // sm+: the original single-row tier columns with the sweep arrows.
    <div className="lv-scroll pb-1 sm:overflow-x-auto">
      <div className="grid grid-cols-2 gap-1.5 sm:flex sm:min-w-max sm:items-start sm:justify-center">
        {tiers.map(([tier, tierNodes], column) => (
          <div key={tier} className="flex min-w-0 items-start gap-1.5">
            <div className="flex w-full min-w-0 flex-col gap-1.5 sm:w-28">
              <p className="text-center font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
                tier {tier}
              </p>
              <div className="flex flex-col gap-1.5">
                {tierNodes.map((node) => (
                  <NodeCard
                    key={`${tier}-${node.label}`}
                    node={node}
                    index={nodes.indexOf(node)}
                    variant={variant}
                  />
                ))}
              </div>
            </div>
            {column < tiers.length - 1 ? (
              <ArrowRight
                className="lv-sweep mt-8 hidden size-3.5 shrink-0 text-muted-foreground sm:block"
                style={{ "--lv-travel": "5px" } as CSSProperties}
                aria-hidden="true"
              />
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}

function RingLayout({
  nodes,
  variant,
  compact,
}: {
  nodes: SystemNode[];
  variant: string;
  compact: boolean;
}) {
  const ring = nodes.slice(0, 6);

  return (
    <div
      className={cn(
        "relative mx-auto aspect-square w-full",
        compact ? "max-w-56" : "max-w-64 sm:max-w-72",
      )}
    >
      <div className="absolute inset-[13%] rounded-full border border-dashed border-primary/40 lv-pop" />
      <div className="absolute inset-[13%] grid place-items-center">
        <div className="text-center">
          <p className="font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
            hash ring
          </p>
          <p className="font-mono text-[11px] font-semibold text-foreground">
            hash(key) % 360
          </p>
          <p className="text-[10px] text-muted-foreground">vnode ×100</p>
        </div>
      </div>

      {ring.map((node, index) => {
        const angle = (-90 + (360 / ring.length) * index) * (Math.PI / 180);
        return (
          <div
            key={node.label}
            className="absolute w-20 -translate-x-1/2 -translate-y-1/2 sm:w-[74px]"
            style={
              {
                left: `${50 + 36 * Math.cos(angle)}%`,
                top: `${50 + 36 * Math.sin(angle)}%`,
              } as CSSProperties
            }
          >
            <NodeCard node={node} index={index} variant={variant} ring />
          </div>
        );
      })}
    </div>
  );
}

function StatusRail({
  variant,
  compact,
}: {
  variant: string;
  compact: boolean;
}) {
  return (
    <div className="flex items-center gap-2 rounded-md border border-border bg-muted/25 px-2 py-1.5">
      <Package className="size-3 shrink-0 text-primary" aria-hidden="true" />
      <div className="relative h-1 min-w-0 flex-1 overflow-hidden rounded-full bg-border/80">
        <span
          className="lv-sweep absolute left-0 top-1/2 -mt-[3px] size-1.5 rounded-full bg-primary"
          style={
            { "--lv-travel": compact ? "110px" : "180px" } as CSSProperties
          }
        />
        <span
          className="lv-sweep absolute left-0 top-1/2 -mt-[3px] size-1.5 rounded-full bg-success"
          style={
            {
              "--lv-travel": compact ? "110px" : "180px",
              animationDelay: "1.4s",
            } as CSSProperties
          }
        />
      </div>
      <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
        {RAIL_LABEL[variant] ?? "one hop at a time"}
      </span>
    </div>
  );
}

export function SystemVisual({ config, compact = false }: VisualProps) {
  const variant = config.data?.variant ?? "request-path";
  const nodes = config.data?.nodes?.length
    ? config.data.nodes
    : DEFAULT_NODES[variant] ?? DEFAULT_NODES["request-path"];

  return (
    <VisualFrame config={config} compact={compact}>
      <div className="flex h-full flex-col justify-center gap-2">
        {variant === "shard-ring" ? (
          <RingLayout nodes={nodes} variant={variant} compact={compact} />
        ) : (
          <TierColumns nodes={nodes} variant={variant} />
        )}
        <StatusRail variant={variant} compact={compact} />
      </div>
    </VisualFrame>
  );
}
