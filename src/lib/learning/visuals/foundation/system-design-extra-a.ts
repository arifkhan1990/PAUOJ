import type { LessonVisualConfig } from "@/lib/learning/visual-types";

/**
 * Visual configs for the first 11 expanded `system-design` topics: foundations,
 * scaling and the first half of data & storage. Keys stay merged into
 * `systemDesignVisuals`; this split only keeps each file well under 400 lines.
 */
export const systemDesignExtraAVisuals: Record<string, LessonVisualConfig> = {
  "system-design/latency-throughput": {
    kind: "complexity",
    title: "লোড বাড়লে লেটেন্সির বাঁক",
    caption:
      "লেটেন্সি লোডের সাথে সোজা লাইনে বাড়ে না—CPU ৮০% পেরোলে p99 হঠাৎ খাড়া হয়।",
    steps: [
      { label: "avg নয়, p95 আর p99 দেখো", note: "ধীর ৫% রিকোয়েস্টই ইউজার হারায়" },
      { label: "Little's Law মেলাও", note: "in-flight = RPS × latency" },
      { label: "কিউয়ের দৈর্ঘ্য মাপো", note: "২০০ RPS × ০.২s মানে ৪০টা রিকোয়েস্ট একসাথে" },
      { label: "থ্রুপুট আর লেটেন্সি আলাদা করো", note: "batch-এ থ্রুপুট বাড়ে, reply দেরি করে" },
      { label: "৮০%-এ alert বসাও", note: "১০০% CPU-তে পৌঁছানোর আগেই p99 ফাটে" },
    ],
    data: {
      labels: ["খালি O(1)", "ওয়ার্ম O(log n)", "ব্যস্ত O(n)", "কিউ O(n²)"],
    },
  },

  "system-design/napkin-math": {
    kind: "flow",
    title: "কাগজে তিনটা গুণ",
    caption:
      "DAU থেকে RPS, RPS থেকে সার্ভার, row থেকে স্টোরেজ—তিনটা গুণেই ডিজাইনের মাপ ঠিক হয়।",
    steps: [
      { label: "DAU-কে RPS-এ ভাঙো", note: "২M × ১২ রিকোয়েস্ট ÷ ৮৬৪০০ ≈ ২৮ RPS" },
      { label: "peak factor বসাও", note: "সন্ধ্যায় ×৫ ধরলে ১৪০ RPS" },
      { label: "সার্ভার গোনো", note: "প্রতি সার্ভার ৫০ RPS → ceil(১৪০/৫০) = ৩" },
      { label: "স্টোরেজ আর ক্যাশ মাপো", note: "row × bytes × দিন, ক্যাশে ২০% hot data" },
      { label: "মাসিক খরচ মিলিয়ে দেখো", note: "প্রতি সার্ভার আর প্রতি GB-র দাম যোগ করো" },
    ],
    data: {
      labels: ["DAU", "avg RPS", "peak RPS", "servers", "storage"],
    },
  },

  "system-design/vertical-horizontal": {
    kind: "system",
    title: "একটা বড় মেশিন, না অনেক ছোট",
    caption:
      "scale up সহজ কিন্তু একটা সিলিং আছে, আর scale out প্রায় অসীম—শর্ত শুধু stateless থাকা।",
    steps: [
      { label: "প্রথমে scale up দেখো", note: "৬৪ core, ২৫৬GB—সবচেয়ে কম কাজে দ্রুত ফল" },
      { label: "সিলিং-এ পৌঁছালে থামে", note: "বড় মেশিনের দাম বেশি, বদলাতে downtime লাগে" },
      { label: "scale out-এ stateless চাই", note: "session Redis-এ সরালে যেকোনো সার্ভার চলে" },
      { label: "load balancer আর shared state যোগ করো", note: "নাহলে একটা সার্ভারই bottleneck" },
      { label: "খরচ আর জটিলতা মিলাও", note: "৪টা ছোট সার্ভার ১টা বড়ের চেয়ে সস্তা পড়ে" },
    ],
    data: {
      variant: "load-balance",
      labels: ["client", "load balancer", "api-small ×4", "api-big 64 core", "Postgres"],
      nodes: [
        { label: "client", role: "client", tier: 0, note: "রাইডার অ্যাপ" },
        { label: "load balancer", role: "edge", tier: 1, note: "round robin" },
        { label: "api-small ×4", role: "service", tier: 2, note: "scale out, ৮ core" },
        { label: "api-big 64 core", role: "service", tier: 2, note: "scale up, এক মেশিন" },
        { label: "Redis session", role: "cache", tier: 3, note: "shared state" },
        { label: "Postgres", role: "database", tier: 4, note: "একই DB" },
      ],
    },
  },

  "system-design/stateless": {
    kind: "system",
    title: "সার্ভারে কিছু জমে না",
    caption:
      "state বাইরে সরালে যেকোনো সার্ভার যেকোনো রিকোয়েস্ট নিতে পারে, আর deploy হয় ঘুষিতে।",
    steps: [
      { label: "session Redis-এ সরাও", note: "api-1 আর api-2 একই session দেখে" },
      { label: "রিকোয়েস্ট idempotent করো", note: "একই POST দুইবার এলেও একই ফল" },
      { label: "লোকাল ফাইল বা cache-এ ভরসা নয়", note: "container বদলালেই ওই state হারায়" },
      { label: "sticky session-কে সাময়িক ঠেকনা ভাবো", note: "দ্রুত patch, স্থায়ী সমাধান নয়" },
      { label: "rolling deploy চালাও", note: "একটা একটা করে replace, downtime নেই" },
    ],
    data: {
      variant: "load-balance",
      labels: ["client", "load balancer", "api-1", "api-2", "Redis session", "Postgres"],
      nodes: [
        { label: "client", role: "client", tier: 0, note: "যেকোনো সার্ভারে" },
        { label: "load balancer", role: "edge", tier: 1, note: "sticky নেই" },
        { label: "api-1", role: "service", tier: 2, note: "local state নেই" },
        { label: "api-2", role: "service", tier: 2, note: "হুবহু একই image" },
        { label: "Redis session", role: "cache", tier: 3, note: "TTL ৩০ মিনিট" },
        { label: "Postgres", role: "database", tier: 4, note: "একটাই সত্য" },
      ],
    },
  },

  "system-design/content-delivery": {
    kind: "system",
    title: "ইউজারের পাশে একটা কপি",
    caption:
      "CDN edge থেকে ২MB ছবি আসে ২০ms-এ, আর origin-এ হিট পড়ে মাত্র ১–২%।",
    steps: [
      { label: "Cache-Control ঠিক করো", note: "max-age=86400, immutable" },
      { label: "TTL মেয়াদে edge-এ রাখো", note: "HIT হলে origin-এ যেতে হয় না" },
      { label: "origin shield বসাও", note: "কয়েকটা edge একসাথে origin চাপে না" },
      { label: "private ফাইলে signed URL", note: "টোকেন ছাড়া কেউ ফাইল পড়তে পারে না" },
      { label: "tag দিয়ে purge করো", note: "ভুল কপি থাকলে এক ক্লিকে invalidate" },
    ],
    data: {
      variant: "cache",
      labels: ["client", "CDN edge", "origin shield", "API", "object store"],
      nodes: [
        { label: "client", role: "client", tier: 0, note: "ঢাকার মোবাইল" },
        { label: "CDN edge", role: "edge", tier: 1, note: "TTL ১ দিন, HIT ২০ms" },
        { label: "origin shield", role: "edge", tier: 2, note: "একবারই origin-এ" },
        { label: "API", role: "service", tier: 3, note: "signed URL" },
        { label: "S3 ছবি", role: "storage", tier: 4, note: "২MB original" },
      ],
    },
  },

  "system-design/sql-nosql": {
    kind: "sql",
    title: "JOIN লাগবে, না শুধু key",
    caption:
      "access pattern আগে ঠিক করো, তারপর ডেটাবেস বাছো—নইলে JOIN বা schema-র অভাবে আটকাবে।",
    steps: [
      { label: "access pattern লিস্ট করো", note: "কোন query দিনে কতবার চলবে" },
      { label: "relational-এ JOIN আর transaction", note: "একই সত্য এক জায়গায় থাকে" },
      { label: "document-এ পুরো object একসাথে", note: "পড়া দ্রুত, আপডেট জটিল" },
      { label: "key-value আর wide-column", note: "session, counter, time-series" },
      { label: "একই সিস্টেমে দুটোই চলতে পারে", note: "ledger Postgres, feed Cassandra" },
    ],
    data: { variant: "join", labels: ["orders", "users"] },
  },

  "system-design/indexes": {
    kind: "tree",
    title: "৪০ কোটি row, তিনটা page",
    caption:
      "B-tree-তে root থেকে leaf পর্যন্ত ৩–৪ page পড়েই key মেলে, তাই ১২s query নামে ৮০ms-এ।",
    steps: [
      { label: "WHERE আর ORDER BY দেখো", note: "index ওই column-এর উপরই পড়ে" },
      { label: "composite index-এ ক্রম মানো", note: "আগে সমতা, পরে range—উল্টালে কাজে লাগে না" },
      { label: "covering index বানাও", note: "সব column index-এ থাকলে heap-এ যেতে হয় না" },
      { label: "selectivity মাপো", note: "আলাদা মান কম হলে index কম কাজে দেয়" },
      { label: "EXPLAIN দিয়ে যাচাই করো", note: "Seq Scan থাকলে index উঠছে না" },
    ],
    data: {
      variant: "walk",
      labels: ["32", "16", "48", "8", "24", "40", "56"],
    },
  },

  "system-design/storage-engines": {
    kind: "system",
    title: "WAL, memtable, SSTable",
    caption:
      "LSM লেখা দ্রুত করে append দিয়ে, B-tree পড়া দ্রুত করে page-এ জায়গামতো লিখে।",
    steps: [
      { label: "লেখা আগে WAL-এ যাক", note: "crash হলেও লেখা হারায় না" },
      { label: "memtable-এ sorted রাখো", note: "RAM-এ থাকা অবস্থায় পড়া দ্রুত" },
      { label: "ভরে গেলে SSTable-এ flush", note: "disk-এ immutable ফাইল" },
      { label: "compaction চালাও", note: "ছোট ফাইল merge, পুরোনো copy বাদ" },
      { label: "ব্যবহার দেখে বাছো", note: "Postgres B-tree, Cassandra আর RocksDB LSM" },
    ],
    data: {
      variant: "database",
      labels: ["API", "WAL", "memtable", "SSTable", "compaction"],
      nodes: [
        { label: "API", role: "service", tier: 0, note: "write path" },
        { label: "WAL", role: "storage", tier: 1, note: "append-only log" },
        { label: "memtable", role: "cache", tier: 1, note: "RAM-এ sorted" },
        { label: "SSTable", role: "storage", tier: 2, note: "disk-এ immutable" },
        { label: "B-tree page", role: "storage", tier: 2, note: "in-place update" },
        { label: "compaction", role: "worker", tier: 3, note: "merge করে" },
      ],
    },
  },

  "system-design/replication": {
    kind: "system",
    title: "এক লেখক, অনেক পাঠক",
    caption:
      "সব write primary-তে যায়, replica-রা পড়া সামলায়—তবে ১২০ms lag মানে পুরোনো উত্তরও আসতে পারে।",
    steps: [
      { label: "write primary-তে রাখো", note: "একটাই সত্যের সোর্স" },
      { label: "replica-তে পড়া ভাগাও", note: "read-heavy হলে ৩–৪ replica" },
      { label: "sync না async ঠিক করো", note: "sync নিরাপদ, কিন্তু write ধীর" },
      { label: "lag মেপে read-your-write ঠিক করো", note: "নিজের লেখা পড়তে primary-তে যাও" },
      { label: "failover আর split brain ভাবো", note: "পুরোনো primary ফিরলে দুই লেখক" },
    ],
    data: {
      variant: "replication",
      labels: ["API", "primary", "replica-1", "replica-2", "monitor"],
      nodes: [
        { label: "API", role: "service", tier: 0, note: "read/write split" },
        { label: "primary", role: "database", tier: 1, note: "সব write" },
        { label: "replica-1", role: "database", tier: 2, note: "lag ৪০ms" },
        { label: "replica-2", role: "database", tier: 2, note: "lag ১২০ms" },
        { label: "monitor", role: "monitor", tier: 3, note: "lag alert" },
      ],
    },
  },

  "system-design/sharding": {
    kind: "system",
    title: "এক টেবিল, পাঁচ টুকরা",
    caption:
      "shard key ঠিক না হলে একটা shard গরম হয়ে বাকিরা খালি বসে থাকে।",
    steps: [
      { label: "shard key বাছো", note: "rider_id—প্রায় সব query-তে থাকে" },
      { label: "range না hash ঠিক করো", note: "range-এ scan সহজ, hash-এ বণ্টন সমান" },
      { label: "hot shard খোঁজো", note: "এক শার্ডে ৪০% লেখা মানে key খারাপ" },
      { label: "cross-shard JOIN এড়াও", note: "fan-out query ধীর আর ভঙ্গুর" },
      { label: "rebalance-এ ডাবল রাইট", note: "নতুন শার্ডে copy, তারপর পুরোনো বন্ধ" },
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

  "system-design/consistent-hashing": {
    kind: "system",
    title: "রিং-এ চারটে থেকে পাঁচ",
    caption:
      "modulo-তে শার্ড বাড়ালে প্রায় সব key নড়ে, রিং-এ নড়ে মাত্র ১/৫ অংশ।",
    steps: [
      { label: "modulo কেন ভাঙে দেখো", note: "৪ → ৫ শার্ডে ৮০% key নতুন জায়গায়" },
      { label: "key আর node-কে রিং-এ বসাও", note: "hash(key) % 360" },
      { label: "virtual node দিয়ে ভার সমান করো", note: "প্রতি শার্ডে ১০০ vnode" },
      { label: "নতুন শার্ড যোগ করো", note: "শুধু প্রতিবেশী key গুলো নড়ে" },
      { label: "replica রাখো", note: "ring-এ পরের node-ই ব্যাকআপ" },
    ],
    data: {
      variant: "shard-ring",
      labels: ["shard-0", "shard-1", "shard-2", "shard-3", "shard-4"],
      nodes: [
        { label: "shard-0", role: "database", tier: 1, note: "vnode ×100" },
        { label: "shard-1", role: "database", tier: 1, note: "vnode ×100" },
        { label: "shard-2", role: "database", tier: 1, note: "নতুন যোগ" },
        { label: "shard-3", role: "database", tier: 1, note: "vnode ×100" },
        { label: "shard-4", role: "database", tier: 1, note: "vnode ×100" },
      ],
    },
  },
};
