import type { LessonVisualConfig } from "@/lib/learning/visual-types";

/**
 * Visual configs for the architecture, security, shipping and whole-system
 * topics of the expanded `system-design` track. Merged by `system-design.ts`.
 */
export const systemDesignExtraCVisuals: Record<string, LessonVisualConfig> = {
  "system-design/microservices": {
    kind: "system",
    title: "সীমানা আগে, সার্ভিস পরে",
    caption:
      "domain boundary ঠিক থাকলে সার্ভিস আলাদা করা সহজ, নাহলে network আর consistency-র দাম বেশি পড়ে।",
    steps: [
      { label: "monolith দিয়েই শুরু করো", note: "এক deploy, এক DB—দ্রুত শেখা" },
      { label: "domain ঠিক করো", note: "booking, payment, notification আলাদা" },
      { label: "নেটওয়ার্কের দাম ধরো", note: "প্রতি call-এ ৫–২০ms যোগ হয়" },
      { label: "consistency ছাড়ো", note: "saga বা outbox দিয়ে শেষ পর্যন্ত" },
      { label: "strangler দিয়ে সরাও", note: "এক endpoint করে কেটে নাও" },
    ],
    data: {
      variant: "microservices",
      labels: ["client", "API gateway", "booking svc", "payment svc", "notification svc"],
      nodes: [
        { label: "client", role: "client", tier: 0, note: "রাইডার অ্যাপ" },
        { label: "API gateway", role: "edge", tier: 1, note: "auth আর routing" },
        { label: "booking svc", role: "service", tier: 2, note: "নিজের DB" },
        { label: "payment svc", role: "service", tier: 2, note: "নিজের DB" },
        { label: "notification svc", role: "worker", tier: 2, note: "queue খায়" },
        { label: "event bus", role: "queue", tier: 3, note: "outbox → topic" },
      ],
    },
  },

  "system-design/service-discovery": {
    kind: "graph",
    title: "কে কোথায় আছে",
    caption:
      "registry-তে নাম লেখা থাকে, ক্লায়েন্ট সেখান থেকেই ঠিকানা নেয়—তাই instance বদলালেও call ভাঙে না।",
    steps: [
      { label: "প্রতিটা instance register হয়", note: "নাম, IP, port, health URL" },
      { label: "heartbeat চালু রাখো", note: "৩০s না এলে entry বাদ" },
      { label: "client-side LB-তে নাম দেখো", note: "instance list নিজেই জেনে নেয়" },
      { label: "DNS বা gateway দিয়েও হয়", note: "সহজ, কিন্তু TTL ধীর" },
      { label: "stale endpoint এড়াও", note: "পুরোনো IP-তে গেলে ৫০২" },
    ],
    data: {
      variant: "bfs",
      labels: ["gw", "api", "db", "reg"],
      edges: [
        [0, 1],
        [1, 2],
        [0, 3],
        [3, 1],
      ],
    },
  },

  "system-design/sagas": {
    kind: "pipeline",
    title: "ব্যর্থ হলে ফিরিয়ে দাও",
    caption:
      "saga-তে প্রতিটা ধাপের একটা compensate আছে, তাই payment হয়ে seat lock ব্যর্থ হলেও টাকা ফেরে।",
    steps: [
      { label: "ধাপ ভাগ করো", note: "booking → payment → seat" },
      { label: "প্রতি ধাপে compensate লেখো", note: "payment হলে refund" },
      { label: "orchestrator না choreography", note: "জটিল flow-এ একজন পরিচালক ভালো" },
      { label: "timeout-এ compensate চালাও", note: "উত্তর না এলে অনুমান নয়, ফেরত" },
      { label: "idempotent রাখো", note: "একই compensate দুইবার এলেও একবার" },
    ],
    data: {
      variant: "chain",
      labels: ["booking", "payment", "seat lock", "confirm", "refund"],
    },
  },

  "system-design/batch-stream": {
    kind: "pipeline",
    title: "ঘণ্টার রিপোর্ট, না সেকেন্ডের অ্যালার্ট",
    caption:
      "batch দিনের শেষে হিসাব করে, stream event আসতেই alert দেয়—watermark দিয়ে দেরিতে আসা event ধরা হয়।",
    steps: [
      { label: "প্রশ্নের সময়সীমা দেখো", note: "দিনের রিপোর্ট নাকি সেকেন্ডের fraud" },
      { label: "batch-এ বড় job চালাও", note: "রাতে ৩ ঘণ্টা, পুরো দিনের ডেটা" },
      { label: "stream-এ window দাও", note: "৫ মিনিট tumbling window" },
      { label: "event time আর processing time আলাদা", note: "দেরিতে আসা event ফেলে দিও না" },
      { label: "backfill আর exactly-once", note: "পুরোনো দিন আবার চালালে ডাবল হবে না" },
    ],
    data: {
      variant: "chain",
      labels: ["events", "window", "aggregate", "watermark", "serve"],
    },
  },

  "system-design/authentication": {
    kind: "flow",
    title: "তুমি কে, প্রমাণ কী",
    caption:
      "password কখনো plain রাখো না—Argon2-এ hash করো, আর token-এ মেয়াদ আর rotation রাখো।",
    steps: [
      { label: "password hash করো", note: "Argon2id, প্রতি user-এ আলাদা salt" },
      { label: "session না JWT ঠিক করো", note: "JWT-এ revoke কঠিন, session-এ সহজ" },
      { label: "OAuth/OIDC দিয়ে third-party", note: "Google login-এ token যাচাই করো" },
      { label: "MFA যোগ করো", note: "TOTP দিয়ে দ্বিতীয় ধাপ" },
      { label: "token মেয়াদ ছোট রাখো", note: "access ১৫ মিনিট, refresh rotate" },
    ],
    data: {
      labels: ["password", "Argon2 hash", "session/JWT", "OAuth", "MFA"],
    },
  },

  "system-design/authorization": {
    kind: "flow",
    title: "কে কী করতে পারবে",
    caption:
      "role থাকলেও object-level check লাগে, নাহলে অন্য tenant-এর ride দেখা যায়।",
    steps: [
      { label: "role আর permission আলাদা করো", note: "RBAC-এ role, permission আলাদা টেবিল" },
      { label: "object-level check করো", note: "ride.owner_id === user.id" },
      { label: "server-এ enforce করো", note: "UI-তে লুকানো মানে সুরক্ষা নয়" },
      { label: "least privilege দাও", note: "support role-এ delete নেই" },
      { label: "tenant boundary টেস্ট করো", note: "দুই tenant দিয়ে cross-read চেষ্টা" },
    ],
    data: {
      labels: ["login", "role", "policy", "object check", "audit"],
    },
  },

  "system-design/encryption": {
    kind: "bits",
    title: "একই key, দুইবার XOR",
    caption:
      "plaintext-এর সাথে keystream XOR করলেই cipher, আবার একই key দিয়ে XOR করলে ফেরা যায়।",
    steps: [
      { label: "transit-এ TLS", note: "সার্টিফিকেট আর TLS 1.3" },
      { label: "rest-এ AES-256", note: "ডিস্ক চুরি হলেও ডেটা পড়া যায় না" },
      { label: "KMS দিয়ে envelope", note: "data key ছোট, master key KMS-এ" },
      { label: "key rotate করো", note: "পুরোনো key রেখে নতুন দিয়ে encrypt" },
      { label: "hash আর encryption আলাদা", note: "password-এ hash, ফাইলে encryption" },
    ],
    data: {
      variant: "xor",
      labels: ["1011", "0110"],
      values: [11, 6],
    },
  },

  "system-design/testing": {
    kind: "pipeline",
    title: "দ্রুত ফিডব্যাকের সিঁড়ি",
    caption:
      "unit সেকেন্ডে চলে, e2e মিনিটে—নিচের ধাপ যত মোটা, উপরে তত কম পরীক্ষা থাকে।",
    steps: [
      { label: "unit দিয়ে logic ঢাকো", note: "এক function, মিলিসেকেন্ডে" },
      { label: "integration-এ DB আর queue", note: "আসল Postgres-এ চালাও" },
      { label: "contract টেস্ট রাখো", note: "API বদলালে ক্লায়েন্ট ভাঙে না" },
      { label: "e2e অল্প রাখো", note: "৫–১০টা মূল flow, বাকিটা unit" },
      { label: "flaky test আলাদা করো", note: "১০% fail মানে সিগন্যাল নয়" },
    ],
    data: {
      variant: "gate",
      labels: ["unit", "integration", "contract", "e2e", "deploy"],
    },
  },

  "system-design/cicd": {
    kind: "pipeline",
    title: "একবার বিল্ড, অনেকবার ডিপ্লয়",
    caption:
      "একই immutable image সব পরিবেশে যায়, তাই staging-এ যা চলেছে প্রোডে-ও সেটাই চলে।",
    steps: [
      { label: "build একবার করো", note: "image tag = git SHA" },
      { label: "migration আলাদা ধাপে", note: "পুরোনো কোডও চলতে থাকে" },
      { label: "blue-green বা canary", note: "৫% রিকোয়েস্ট দিয়ে শুরু" },
      { label: "feature flag দিয়ে খোলো", note: "deploy আর release আলাদা" },
      { label: "rollback এক ক্লিকে", note: "আগের SHA-তে ফেরা" },
    ],
    data: {
      variant: "gate",
      labels: ["test", "build", "sign", "deploy", "canary"],
    },
  },

  "system-design/hld-lld": {
    kind: "system",
    title: "একই সিস্টেম, দুই জুম",
    caption:
      "HLD-তে সার্ভিস আর data flow, LLD-তে class, schema আর API—দুটোই আলাদা প্রশ্নের উত্তর।",
    steps: [
      { label: "HLD-তে বাক্স আঁকো", note: "client, service, DB, queue" },
      { label: "data flow দেখাও", note: "কোন call কোথায় যায়, কে অপেক্ষা করে" },
      { label: "LLD-তে schema খোলো", note: "টেবিল, column, index" },
      { label: "API চুক্তি লেখো", note: "request, response, error" },
      { label: "interview-এ কোন জুম কখন", note: "প্রথমে HLD, পরে এক অংশ LLD" },
    ],
    data: {
      variant: "hld",
      labels: ["client", "gateway", "ride svc", "matching svc", "Postgres", "Redis"],
      nodes: [
        { label: "client", role: "client", tier: 0, note: "HLD স্তর" },
        { label: "gateway", role: "edge", tier: 1, note: "auth, rate limit" },
        { label: "ride svc", role: "service", tier: 2, note: "booking flow" },
        { label: "matching svc", role: "service", tier: 2, note: "driver খোঁজে" },
        { label: "Redis", role: "cache", tier: 3, note: "driver location" },
        { label: "Postgres", role: "database", tier: 4, note: "LLD: schema" },
      ],
    },
  },

  "system-design/design-news-feed": {
    kind: "system",
    title: "ফ্যান-আউটের হিসাব",
    caption:
      "সাধারণ user-এ write-time fan-out, celebrity-তে read-time merge—hybrid না হলে ২০০ms p95 থাকে না।",
    steps: [
      { label: "follow graph পড়ো", note: "কে কাকে ফলো করে" },
      { label: "write-time fan-out করো", note: "post হলেই follower-এর feed-এ লেখো" },
      { label: "celebrity আলাদা রাখো", note: "১০M follower-এ লেখা বিস্ফোরণ" },
      { label: "read-time merge করো", note: "নিজের feed + celebrity list" },
      { label: "cache আর paginate", note: "প্রথম ২০টা Redis-এ, cursor দিয়ে" },
    ],
    data: {
      variant: "feed",
      labels: ["client", "feed API", "fan-out worker", "feed cache", "post DB"],
      nodes: [
        { label: "client", role: "client", tier: 0, note: "feed scroll" },
        { label: "feed API", role: "service", tier: 1, note: "merge + rank" },
        { label: "fan-out worker", role: "worker", tier: 2, note: "followers-এ লেখে" },
        { label: "feed cache", role: "cache", tier: 3, note: "প্রথম ২০টা post" },
        { label: "post DB", role: "database", tier: 3, note: "celebrity list" },
      ],
    },
  },

  "system-design/design-chat": {
    kind: "system",
    title: "২০ মিলিয়ন সংযোগ",
    caption:
      "WebSocket gateway connection ধরে রাখে, queue ক্রম ঠিক রাখে, DB শুধু ইতিহাস রাখে।",
    steps: [
      { label: "gateway-তে connection", note: "প্রতি সার্ভারে ৫০k, ৪০০ সার্ভার" },
      { label: "presence Redis-এ", note: "TTL ৩০s, heartbeat" },
      { label: "message queue দিয়ে ক্রম", note: "এক chat এক partition" },
      { label: "idempotency key", note: "একই message দুইবার এলেও একবার" },
      { label: "offline হলে push", note: "APNs/FCM, পরে sync" },
    ],
    data: {
      variant: "chat",
      labels: ["client", "WS gateway", "message queue", "chat worker", "message DB"],
      nodes: [
        { label: "client", role: "client", tier: 0, note: "মোবাইল socket" },
        { label: "WS gateway", role: "edge", tier: 1, note: "৫০k connection" },
        { label: "message queue", role: "queue", tier: 2, note: "chat_id key" },
        { label: "chat worker", role: "worker", tier: 3, note: "ordering" },
        { label: "message DB", role: "database", tier: 4, note: "শুধু ইতিহাস" },
        { label: "push service", role: "service", tier: 4, note: "ডিভাইস বন্ধ হলে" },
      ],
    },
  },
};
