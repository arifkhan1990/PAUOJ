import type { LessonVisualConfig } from "@/lib/learning/visual-types";

/**
 * Visual configs for the remaining data & storage topics, communication and
 * reliability. Merged into `systemDesignVisuals` by `system-design.ts`.
 */
export const systemDesignExtraBVisuals: Record<string, LessonVisualConfig> = {
  "system-design/unique-ids": {
    kind: "bits",
    title: "বিট জোড়া দিয়ে id",
    caption:
      "timestamp, machine আর sequence—তিনটে অংশ একসাথে জুড়লে id অদ্বিতীয় হয় আর ক্রমেও সাজে।",
    steps: [
      { label: "auto-increment কোথায় থামে", note: "দুই region-এ একই সংখ্যা ফিরে আসে" },
      { label: "UUIDv7-এ সময় রাখো", note: "শুরুতে ৪৮ বিট timestamp, তাই sortable" },
      { label: "Snowflake-এ তিন ভাগ", note: "৪১ বিট ms + ১০ মেশিন + ১২ sequence" },
      { label: "clock skew সামলাও", note: "ঘড়ি পিছিয়ে গেলে sequence শেষ হওয়া পর্যন্ত অপেক্ষা" },
      { label: "collision মেপে রাখো", note: "একই ms-এ একই মেশিনে sequence বাড়ে" },
    ],
    data: {
      variant: "or",
      labels: ["101010", "001011"],
      values: [42, 11],
    },
  },

  "system-design/cap": {
    kind: "system",
    title: "partition এলে কী ছাড়বে",
    caption:
      "CAP আসলে partition-এর সময়ের প্রশ্ন—consistency ছাড়বে, না availability ছাড়বে।",
    steps: [
      { label: "partition বাস্তবে ঘটে", note: "দুই AZ আলাদা হলে নেট কেটে যায়" },
      { label: "CP বাছলে লেখা আটকে যায়", note: "ledger-এ ভুল উত্তরের চেয়ে অপেক্ষা ভালো" },
      { label: "AP বাছলে পুরোনো ডেটা দেয়", note: "feed আর like-এ সেটা চলে" },
      { label: "PACELC-তে latency যোগ করো", note: "partition না থাকলেও replica-র দূরত্ব দাম নেয়" },
      { label: "প্রতি টেবিলে আলাদা সিদ্ধান্ত", note: "এক ডেটাবেসে দুই নিয়ম চলতে পারে" },
    ],
    data: {
      variant: "replication",
      labels: ["API", "primary", "replica-1", "replica-2", "monitor"],
      nodes: [
        { label: "API", role: "service", tier: 0, note: "CP না AP" },
        { label: "primary", role: "database", tier: 1, note: "ledger, CP" },
        { label: "replica-1", role: "database", tier: 2, note: "feed, AP" },
        { label: "replica-2", role: "database", tier: 2, note: "partition" },
        { label: "monitor", role: "monitor", tier: 3, note: "split alert" },
      ],
    },
  },

  "system-design/consensus": {
    kind: "graph",
    title: "মেজরিটি রাজি হলে সিদ্ধান্ত",
    caption:
      "Raft-এ leader term বাড়িয়ে ভোট চায়, আর ৩/৫ quorum পেলেই সিদ্ধান্ত পাকা হয়।",
    steps: [
      { label: "follower ভোট দেয়", note: "term বাড়লে পুরোনো leader বাদ" },
      { label: "quorum লাগে", note: "৫ node-এ ৩টে রাজি হলেই commit" },
      { label: "log replicate হয়", note: "প্রতি entry term আর index বহন করে" },
      { label: "split brain আটকায়", note: "দুই পক্ষই একসাথে ৩ ভোট পায় না" },
      { label: "etcd আর ZooKeeper এটাই চালায়", note: "lock আর config-এর ভিত্তি" },
    ],
    data: {
      variant: "consensus",
      labels: ["L1", "L2", "L3", "F1", "F2"],
      edges: [
        [0, 1],
        [1, 2],
        [2, 3],
        [3, 4],
        [4, 0],
        [0, 2],
      ],
    },
  },

  "system-design/transactions": {
    kind: "sql",
    title: "BEGIN থেকে COMMIT",
    caption:
      "একই seat-এ দুইজন একসাথে বুক করলে row lock আর transaction-ই ঠিক করে কে জেতে।",
    steps: [
      { label: "BEGIN দিয়ে শুরু করো", note: "ভেতরের সব কাজ একসাথে হয়" },
      { label: "SELECT ... FOR UPDATE দিয়ে lock", note: "পড়ার সময়েই সারি আটকে দাও" },
      { label: "দুই টেবিলে UPDATE", note: "seat আর booking একসাথে" },
      { label: "isolation level বাছো", note: "repeatable read-এ phantom কমে" },
      { label: "fail হলে ROLLBACK", note: "আধা-লেখা ডেটা পড়ে থাকে না" },
    ],
    data: { variant: "dml" },
  },

  "system-design/files": {
    kind: "system",
    title: "ফাইল S3-এ, পথ DB-তে",
    caption:
      "ছবি object storage-এ রাখো, hot row-এ blob নয়—DB হালকা থাকে আর CDN সরাসরি পরিবেশন করে।",
    steps: [
      { label: "presigned URL দিয়ে আপলোড", note: "৫ মিনিটের টোকেন, সার্ভার মাঝখানে নেই" },
      { label: "key DB-তে রাখো", note: "owner, mime, size, checksum" },
      { label: "CDN দিয়ে পরিবেশন করো", note: "একই ছবি বারবার origin-এ যায় না" },
      { label: "scan আর quota বসাও", note: "10MB সীমা, ভাইরাস স্ক্যান async" },
      { label: "lifecycle ঠিক করো", note: "৯০ দিনে cold tier, ১ বছরে delete" },
    ],
    data: {
      variant: "storage",
      labels: ["client", "API", "S3 bucket", "scan worker", "CDN edge"],
      nodes: [
        { label: "client", role: "client", tier: 0, note: "ছবি আপলোড" },
        { label: "API", role: "service", tier: 1, note: "presigned URL" },
        { label: "S3 bucket", role: "storage", tier: 2, note: "২MB original" },
        { label: "scan worker", role: "worker", tier: 3, note: "virus scan" },
        { label: "CDN edge", role: "edge", tier: 2, note: "thumbnail 200KB" },
        { label: "metadata DB", role: "database", tier: 3, note: "key আর owner" },
      ],
    },
  },

  "system-design/apis": {
    kind: "flow",
    title: "চুক্তি আগে, তারপর কোড",
    caption:
      "REST, RPC না GraphQL—যে চুক্তি মোবাইলের payload আর versioning সামলাতে পারে, সেটাই বাছো।",
    steps: [
      { label: "resource আর verb ঠিক করো", note: "GET /rides, POST /rides" },
      { label: "paginate করো", note: "cursor দিলে page বদলায় না" },
      { label: "idempotency key দাও", note: "একই POST দুইবার এলেও এক payment" },
      { label: "version ভাঙো না", note: "/v1 রেখে নতুন field যোগ করো" },
      { label: "mobile payload মাপো", note: "অতিরিক্ত field মানে ডেটা খরচ" },
    ],
    data: {
      labels: ["GET /rides", "JSON", "ETag", "page 2", "mobile"],
    },
  },

  "system-design/pubsub": {
    kind: "system",
    title: "এক ঘটনা, অনেক শ্রোতা",
    caption:
      "এক event publish হলে অনেক consumer group আলাদা করে পড়ে, তাই email আর analytics একসাথে চলে।",
    steps: [
      { label: "topic-এ event পাঠাও", note: "producer জানে না কে শুনছে" },
      { label: "consumer group আলাদা করো", note: "প্রতি group নিজের offset রাখে" },
      { label: "at-least-once ধরে নাও", note: "consumer idempotent না হলে ডাবল হয়" },
      { label: "ordering দরকার হলে key দাও", note: "এক key এক partition-এ থাকে" },
      { label: "retry শেষে DLQ", note: "বারবার fail হলে আলাদা করে রাখো" },
    ],
    data: {
      variant: "queue",
      labels: ["ride API", "ride topic", "email group", "analytics group", "DLQ"],
      nodes: [
        { label: "ride API", role: "service", tier: 0, note: "publish" },
        { label: "ride topic", role: "queue", tier: 1, note: "৩ partition" },
        { label: "email group", role: "worker", tier: 2, note: "offset আলাদা" },
        { label: "analytics group", role: "worker", tier: 2, note: "offset আলাদা" },
        { label: "DLQ", role: "queue", tier: 3, note: "৫ retry পরে" },
      ],
    },
  },

  "system-design/realtime": {
    kind: "pipeline",
    title: "polling থেকে WebSocket",
    caption:
      "২০ মিলিয়ন connection-এ polling টেকে না, WebSocket gateway-ই connection ধরে রাখে।",
    steps: [
      { label: "আগে polling মাপো", note: "২s interval-এ ২০M user = ১০M রিকোয়েস্ট/s" },
      { label: "SSE দিয়ে একমুখী stream", note: "সহজ, কিন্তু ক্লায়েন্ট থেকে পাঠানো যায় না" },
      { label: "WebSocket-এ দুইমুখী", note: "gateway-তে connection ধরে রাখো" },
      { label: "presence আলাদা রাখো", note: "Redis-এ online set, TTL ৩০s" },
      { label: "reconnect-এ backfill দাও", note: "last message id থেকে আবার" },
    ],
    data: {
      variant: "chain",
      labels: ["poll ২s", "long-poll", "SSE", "WS gateway", "presence"],
    },
  },

  "system-design/redundancy": {
    kind: "system",
    title: "একটার মৃত্যুতে সিস্টেম থামে না",
    caption:
      "active-passive-এ standby অপেক্ষা করে, active-active-এ দুই দিকই কাজ নেয়—দুটোতেই প্রাণ health check।",
    steps: [
      { label: "single point খোঁজো", note: "LB, DB, DNS—তিন জায়গাতেই থাকে" },
      { label: "active-passive বসাও", note: "standby সবসময় sync থাকে" },
      { label: "health check সত্যি হোক", note: "/health শুধু ২০০ নয়, DB আর cache-ও দেখে" },
      { label: "failover drill চালাও", note: "মাসে একবার primary মেরে দেখো" },
      { label: "blast radius ছোট রাখো", note: "এক AZ পড়লে সব না পড়ে" },
    ],
    data: {
      variant: "load-balance",
      labels: ["client", "LB active", "LB standby", "api AZ-a", "api AZ-b", "Postgres"],
      nodes: [
        { label: "client", role: "client", tier: 0, note: "একই VIP" },
        { label: "LB active", role: "edge", tier: 1, note: "সব রিকোয়েস্ট" },
        { label: "LB standby", role: "edge", tier: 1, note: "health fail হলে নেয়" },
        { label: "api AZ-a", role: "service", tier: 2, note: "active" },
        { label: "api AZ-b", role: "service", tier: 2, note: "active" },
        { label: "Postgres", role: "database", tier: 3, note: "primary আর standby" },
      ],
    },
  },

  "system-design/rate-limiting": {
    kind: "flow",
    title: "ভদ্রভাবে না বলো",
    caption:
      "token bucket হঠাৎ burst সামলায়, sliding window সীমা কড়া রাখে—শেষে 429 আর Retry-After।",
    steps: [
      { label: "token bucket ভরো", note: "capacity ১০০, প্রতি সেকেন্ডে ২০ যোগ" },
      { label: "leaky bucket দিয়ে সমান করো", note: "বাইরে বেরোনোর হার স্থির" },
      { label: "fixed window-এর ফাঁক দেখো", note: "দুই window-র সন্ধিতে দ্বিগুণ যায়" },
      { label: "sliding window দিয়ে ঠিক করো", note: "গত ৬০ সেকেন্ডের হিসাব" },
      { label: "429-এ Retry-After দাও", note: "ক্লায়েন্ট জানে কখন ফিরবে" },
    ],
    data: {
      labels: ["token bucket", "leaky bucket", "fixed window", "sliding window", "429"],
    },
  },

  "system-design/timeouts-retries": {
    kind: "pipeline",
    title: "timeout ছাড়া retry নয়",
    caption:
      "প্রতি retry-তে backoff আর jitter না থাকলে ছোট outage বড় retry storm হয়ে ফেরে।",
    steps: [
      { label: "প্রতি call-এ timeout দাও", note: "মোট budget ৫০০ms, এক call ২০০ms" },
      { label: "শুধু idempotent আর 5xx retry", note: "POST দুইবার চালালে ডাবল payment" },
      { label: "exponential backoff যোগ করো", note: "১s, ২s, ৪s—সাথে jitter" },
      { label: "retry budget সীমিত রাখো", note: "মোট রিকোয়েস্টের ১০% এর বেশি নয়" },
      { label: "circuit breaker আর bulkhead", note: "এক নির্ভরতা পড়লে সব আটকাবে না" },
    ],
    data: {
      variant: "chain",
      labels: ["timeout ২s", "retry ৩×", "backoff+jitter", "circuit breaker", "bulkhead"],
    },
  },

  "system-design/observability": {
    kind: "complexity",
    title: "মেট্রিক, লগ, ট্রেস",
    caption:
      "লেবেলের কার্ডিনালিটি বাড়লে খরচ O(n²)-এ বাড়ে, তাই SLO-তে alert আর লেবেল ছোট রাখো।",
    steps: [
      { label: "RED আর USE মাপো", note: "rate, error, duration / utilization" },
      { label: "trace দিয়ে hop খোঁজো", note: "কোন সার্ভিসে ৩২০ms লাগছে" },
      { label: "log-এ request id রাখো", note: "একই রিকোয়েস্টের সব লাইন জোড়া লাগে" },
      { label: "লেবেলে user id নয়", note: "কার্ডিনালিটি বিস্ফোরণ, bill-ও বাড়ে" },
      { label: "symptom-এ alert দাও", note: "p99 > ৮০০ms, CPU নয়" },
    ],
    data: {
      labels: ["metrics O(1)", "logs O(n)", "traces O(n log n)", "labels O(n²)"],
    },
  },
};
