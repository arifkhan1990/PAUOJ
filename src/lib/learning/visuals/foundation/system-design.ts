import type { LessonVisualConfig } from "@/lib/learning/visual-types";

import { systemDesignExtraAVisuals } from "./system-design-extra-a";
import { systemDesignExtraBVisuals } from "./system-design-extra-b";
import { systemDesignExtraCVisuals } from "./system-design-extra-c";

/**
 * Visual configs for the free `system-design` track: nine chapters, 41 topics.
 * Keys follow the merged `${moduleSlug}/${topicSlug}` convention; every config
 * hands the `system` visual an explicit node/tier architecture. The six
 * original production stories live here, the newer topics are split across
 * `system-design-extra-a/b/c` to keep each file small.
 */
export const systemDesignVisuals: Record<string, LessonVisualConfig> = {
  ...systemDesignExtraAVisuals,
  ...systemDesignExtraBVisuals,
  ...systemDesignExtraCVisuals,
  "system-design/request-lifecycle": {
    kind: "system",
    title: "একটা রিকোয়েস্ট, ছয়টা স্টেশন",
    caption:
      "ক্লায়েন্ট থেকে ডেটাবেস পর্যন্ত প্রতিটা hop সময় যোগ করে, তাই দেরিটা কোথায় সেটা আগে মাপো।",
    steps: [
      { label: "DNS-এ ঠিকানা খোঁজো", note: "২০–১২০ms, প্রথম ভিজিটে বেশি" },
      { label: "TLS আর CDN পার করো", note: "কানেকশন reuse হলে দ্রুত" },
      { label: "লোড ব্যালান্সার ভাগ করে", note: "L7-এ ১–১০ms" },
      { label: "অ্যাপ ক্যাশে দেখে", note: "HIT ১–৫ms, MISS হলে DB" },
      { label: "hop-গুলো যোগ করে SLO মেলাও", note: "p95 < ৫০০ms মানে ডিজাইন ঠিক" },
    ],
    data: {
      variant: "request-path",
      labels: ["client", "DNS + CDN", "load balancer", "API", "Redis", "Postgres"],
      nodes: [
        { label: "client", role: "client", tier: 0, note: "মোবাইল অ্যাপ" },
        { label: "DNS + CDN", role: "edge", tier: 1, note: "edge cache" },
        { label: "load balancer", role: "edge", tier: 2, note: "round robin" },
        { label: "API", role: "service", tier: 3, note: "stateless" },
        { label: "Redis", role: "cache", tier: 4, note: "TTL 60s" },
        { label: "Postgres", role: "database", tier: 4, note: "indexed query" },
      ],
    },
  },

  "system-design/load-balancing": {
    kind: "system",
    title: "এক দরজা, তিন সার্ভার",
    caption:
      "লোড ব্যালান্সার লোড ভাগ করে, আর একটা সার্ভার down হলে বাকিরা কাজ চালিয়ে যায়।",
    steps: [
      { label: "একটা API সার্ভার ভাঙে", note: "রবিবার ৬টায় CPU ১০০%" },
      { label: "দুই সার্ভার বসাও", note: "stateless হলে session কোথায়" },
      { label: "shared session store যোগ করো", note: "Redis-এ session, সার্ভারে নয়" },
      { label: "health check চালু রাখো", note: "down সার্ভার pool থেকে বাদ" },
      { label: "LB নিজেও redundant রাখো", note: "active-standby, একটাই SPOF নয়" },
    ],
    data: {
      variant: "load-balance",
      labels: ["client", "load balancer", "api-1", "api-2", "api-3 down"],
      nodes: [
        { label: "client", role: "client", tier: 0, note: "রাইডার অ্যাপ" },
        { label: "load balancer", role: "edge", tier: 1, note: "nginx upstream" },
        { label: "api-1", role: "service", tier: 2, note: "weight 5" },
        { label: "api-2", role: "service", tier: 2, note: "weight 3" },
        { label: "api-3 down", role: "service", tier: 2, note: "health check fail" },
        { label: "Redis session", role: "cache", tier: 3, note: "shared state" },
        { label: "Postgres", role: "database", tier: 4 },
      ],
    },
  },

  "system-design/caching": {
    kind: "system",
    title: "দ্রুত উত্তর, কম লোড",
    caption:
      "ক্যাশে HIT হলে ১–৫ms, MISS হলে ডেটাবেস—তাই hit rate-ই আসল হিসাব।",
    steps: [
      { label: "ক্যাশে আগে খোঁজো", note: "GET fare:123, HIT হলে এখানেই শেষ" },
      { label: "MISS হলে DB-তে যাও", note: "৫–৫০০ms, ব্যয়বহুল পথ" },
      { label: "উত্তরটা TTL দিয়ে রাখো", note: "SETEX fare:123 60 value" },
      { label: "TTL শেষ হলে নিজেই মুছে যায়", note: "পুরোনো ডেটা সারাজীবন থাকে না" },
      { label: "hit rate মেপে টিউন করো", note: "৯০%+ হলে DB চাপ অনেক কম" },
    ],
    data: {
      variant: "cache",
      labels: ["client", "CDN", "API", "Redis HIT", "Postgres MISS"],
      nodes: [
        { label: "client", role: "client", tier: 0, note: "fare poll" },
        { label: "CDN edge", role: "edge", tier: 1, note: "Cache-Control: max-age" },
        { label: "API", role: "service", tier: 2, note: "cache-aside" },
        { label: "Redis HIT", role: "cache", tier: 3, note: "TTL 60s" },
        { label: "Postgres MISS", role: "database", tier: 4, note: "slow query" },
      ],
    },
  },

  "system-design/database-scaling": {
    kind: "system",
    title: "এক ডেটাবেস থেকে রিংয়ে",
    caption:
      "লেখা primary-তে, পড়া replica-তে, আর বড় টেবিল ভাগ হয় hash ring-এ।",
    steps: [
      { label: "ধীর query খুঁজে বের করো", note: "EXPLAIN ANALYZE, index আগে" },
      { label: "read replica যোগ করো", note: "লেখা primary, পড়া replica" },
      { label: "lag মেপে সতর্ক থাকো", note: "১২০ms lag মানে stale read" },
      { label: "টেবিল বড় হলে shard করো", note: "rider_id দিয়ে ভাগ, hot shard এড়াও" },
      { label: "ring-এ vnode রাখো", note: "নতুন shard যোগে কম key নড়ে" },
    ],
    data: {
      variant: "shard-ring",
      labels: ["shard-0", "shard-1", "shard-2", "shard-3", "shard-4"],
      nodes: [
        { label: "shard-0", role: "database", tier: 1, note: "rider_id % 5 = 0" },
        { label: "shard-1", role: "database", tier: 1, note: "rider_id % 5 = 1" },
        { label: "shard-2", role: "database", tier: 1, note: "rider_id % 5 = 2" },
        { label: "shard-3", role: "database", tier: 1, note: "hot shard" },
        { label: "shard-4", role: "database", tier: 1, note: "rider_id % 5 = 4" },
      ],
    },
  },

  "system-design/async-queues": {
    kind: "system",
    title: "পরে করো, হারিও না",
    caption:
      "ধীর কাজ কিউতে সরালে ইউজার দ্রুত উত্তর পায়, আর retry আর DLQ কাজটা হারাতে দেয় না।",
    steps: [
      { label: "রেসপন্সে শুধু payment লিখো", note: "২০০ OK, ভেতরে email নয়" },
      { label: "বাকি কাজ job হয়ে কিউতে যাক", note: "email, invoice, analytics আলাদা" },
      { label: "worker ব্যাকলগ টেনে নেয়", note: "backlog বাড়লে worker বাড়াও" },
      { label: "fail হলে backoff-এ retry", note: "১s, ২s, ৪s—jitter যোগ করো" },
      { label: "তিনবার fail হলে DLQ", note: "হারায় না, পরে হাতে দেখো" },
    ],
    data: {
      variant: "queue",
      labels: ["API", "email queue", "worker-1", "worker-2", "receipt DLQ"],
      nodes: [
        { label: "API", role: "service", tier: 0, note: "২ms response" },
        { label: "email queue", role: "queue", tier: 1, note: "at-least-once" },
        { label: "worker-1", role: "worker", tier: 2, note: "concurrency 10" },
        { label: "worker-2", role: "worker", tier: 2, note: "idempotent" },
        { label: "receipt DLQ", role: "queue", tier: 3, note: "৩ retry পরে" },
      ],
    },
  },

  "system-design/capstone-url-shortener": {
    kind: "system",
    title: "কোটি লিংক, একটা ডিজাইন",
    caption:
      "CDN, ক্যাশ, রেপ্লিকা আর কিউ—প্রতিটা অংশ এক কাজে, যাতে ৪০ হাজার redirect/s সামলানো যায়।",
    steps: [
      { label: "read path আলাদা করো", note: "GET /:code, 302-এ মেট্রিক্স থাকে" },
      { label: "hot link Redis-এ রাখো", note: "৯৯% read cache HIT" },
      { label: "code prefix দিয়ে shard করো", note: "এক শার্ডে সব ডেটা নয়" },
      { label: "analytics কিউতে পাঠাও", note: "redirect path-এ DB write নয়" },
      { label: "fail drill চালাও", note: "Redis down, replica lag, queue backlog" },
    ],
    data: {
      variant: "capstone",
      labels: ["client", "CDN edge", "load balancer", "URL API", "Redis"],
      nodes: [
        { label: "client", role: "client", tier: 0, note: "ক্যাম্পেইন লিংক" },
        { label: "CDN edge", role: "edge", tier: 1, note: "hot links" },
        { label: "load balancer", role: "edge", tier: 2, note: "TLS শেষ" },
        { label: "URL API", role: "service", tier: 3, note: "base62 decode" },
        { label: "Redis", role: "cache", tier: 4, note: "redirect cache" },
        { label: "Postgres shards", role: "database", tier: 4 },
        { label: "analytics queue", role: "queue", tier: 4, note: "async worker" },
      ],
    },
  },
};
