import type { LearningTopicDefinition } from "@/lib/learning/types";

const hldLldConcept = `## কেন দরকার

সোমবার ডিজাইন রিভিউ। নুসরাত সাদা বোর্ডে ছয়টা বাক্স এঁকেছে—API, Redis, Postgres, Queue, Worker, CDN—তারপর বলল, "আর্কিটেকচার রেডি।" মাহিন জিজ্ঞেস করল, "পেমেন্ট fail হলে কোন বাক্সে retry হবে? rider আর driver একই ride-এ কীভাবে মিলবে? seat double-book হলে কোন লেয়ারে আটকাবে?" নুসরাতের কাছে বাক্স ছিল, কিন্তু উত্তর ছিল না।

কারণ সে HLD আর LLD মিশিয়ে ফেলেছিল। **HLD (High-Level Design)** পুরো সিস্টেমের মানচিত্র: কোন সার্ভিস, কীভাবে data flow, কোথায় cache/queue, কী SLO। **LLD (Low-Level Design)** এক সার্ভিসের ভিতর: class/module, API contract, DB schema, index, lock, algorithm। একটা বাক্স আঁকা HLD নয়; বাক্সগুলোর মধ্যে কী ঘটে সেটাই HLD। আর "API, Redis, Postgres" লেখা LLD নয়; ওই সার্ভিসের ভিতরের সিদ্ধান্তই LLD।

এই টপিকের লক্ষ্য: একই সিস্টেমকে দুই zoom-এ দেখতে শেখা, যাতে রিভিউতে "কী" আর "কীভাবে" দুটোরই উত্তর থাকে।

## মূল ধারণা

**HLD-র প্রশ্নগুলো।** কে ইউজার, কোন request path, read/write ratio, data size, peak RPS, consistency চাহিদা, failure mode, deployment boundary। HLD-তে service map, data flow, storage choice, cache, queue, CDN, SLO আর capacity estimate থাকে। এখানে কোড নয়, সংখ্যা আর trade-off।

**LLD-র প্রশ্নগুলো।** এক service-এর API contract, request/response schema, DB table/column/index, transaction boundary, lock/version, retry/idempotency, class/function দায়িত্ব, algorithm complexity। LLD-তে কোড, schema আর edge case থাকে।

**দুই zoom-এর সংযোগ।** HLD বলে "booking service একটি seat lock রাখবে"; LLD বলে "\`SELECT ... FOR UPDATE\` অথবা unique constraint দিয়ে ২০০ms-এর মধ্যে lock, fail হলে 409"। HLD-র প্রতিটি বাক্সের জন্য LLD-তে অন্তত একটা সিদ্ধান্ত থাকা দরকার; নাহলে বাক্সটা শুধু ছবি।

**Interview-এ কী দেখাবে।** প্রথমে requirement + estimate (৫ মিনিট), তারপর HLD (১০ মিনিট), তারপর এক-দুই service-এর LLD (১০ মিনিট), শেষে failure/trade-off (৫ মিনিট)। সব service-এর class লিখতে যেও না; যেটা সবচেয়ে ঝুঁকিপূর্ণ, সেটার LLD দেখাও।

**রিডিং অর্ডার।** HLD আগে, LLD পরে। উল্টো করলে তুমি ছোট optimization-এ আটকে পুরো সিস্টেমের bottleneck ভুলে যাবে। আবার শুধু HLD করলে "কীভাবে" প্রশ্নে পাস করবে না।

| প্রশ্ন | HLD | LLD |
| --- | --- | --- |
| কত সার্ভিস? | হ্যাঁ | না |
| DB schema? | শুধু storage choice | হ্যাঁ, column/index |
| API contract? | শুধু boundary | হ্যাঁ, full schema |
| Lock/transaction? | নীতি | হ্যাঁ, exact query |
| Capacity estimate? | হ্যাঁ | শুধু local limit |
| Failure drill? | হ্যাঁ | হ্যাঁ, service-level |

## কোডে দেখি

HLD-র একটা service boundary আর LLD-র এক টেবিল—একই feature-এর দুই zoom:

\`\`\`text
HLD: client -> API gateway -> booking service -> Postgres (seat)
                               |-> payment service -> gateway
                               |-> queue: booking.confirmed -> worker

LLD (booking service):
  POST /rides/{id}/book
  body: { seatId }
  1. BEGIN
  2. INSERT INTO bookings (ride_id, seat_id, rider_id, status)
     VALUES (...) ON CONFLICT (ride_id, seat_id) DO NOTHING
  3. if inserted = 0 -> 409 SEAT_TAKEN
  4. INSERT INTO outbox (topic, payload) VALUES ('booking.confirmed', ...)
  5. COMMIT
\`\`\`

\`\`\`sql
CREATE TABLE bookings (
  id uuid PRIMARY KEY,
  ride_id uuid NOT NULL,
  seat_id uuid NOT NULL,
  rider_id uuid NOT NULL,
  status text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (ride_id, seat_id)
);
CREATE INDEX bookings_rider_idx ON bookings (rider_id, created_at DESC);
\`\`\`

Unique constraint-ই double booking আটকায়; application-এ check-then-insert করলে দুটি concurrent request একসাথে পাস করতে পারে। HLD-তে "booking service" লেখা আর LLD-তে unique key লেখা—দুটো একসাথে লাগে।

## ধাপে ধাপে

১. **Requirement লিখো।** Functional: ride book, seat lock, payment, confirm। Non-functional: 99.9%, booking p95 < 300ms, double booking শূন্য, payment eventual।

২. **HLD আঁকো।** Client → gateway → booking/payment/driver service; Postgres, Redis, queue, worker। প্রতিটা তীরে কী data যায় লেখো।

৩. **Capacity মেলাও।** ২ লাখ DAU, peak ৩,০০০ booking/মিনিট ≈ ৫০ RPS; এক DB যথেষ্ট, কিন্তু payment retry-র জন্য outbox দরকার।

৪. **ঝুঁকিপূর্ণ service বাছো।** Booking-এ double booking সবচেয়ে ভয়ংকর; তার LLD দেখাও—unique constraint, transaction, 409, idempotency key।

৫. **Failure drill চালাও।** Payment timeout, worker crash, Redis down, DB failover—প্রতিটায় user কী দেখবে, data কী হবে, কে retry করবে।

## সাধারণ ভুল

- শুধু বাক্স এঁকে HLD বলা। তীর, data flow, SLO আর capacity estimate ছাড়া বাক্সগুলো কোনো সিদ্ধান্ত বলে না।
- HLD-তে DB schema/index লেখা। এটা LLD; HLD-তে storage choice আর access pattern যথেষ্ট।
- LLD-তে সব service-এর class লেখা। যেটা সবচেয়ে ঝুঁকিপূর্ণ, তার LLD-ই interview-এ দেখাও।
- Double booking-এর মতো race application-এর check-এর ওপর ছাড়া। DB unique constraint/transaction-ই শেষ রক্ষা।
- Failure path না লেখা। কেবল happy path-এর ডিজাইন প্রোডাকশনে অর্ধেক; timeout, retry আর duplicate লাগবে।

### ল্যাব: ১৫ মিনিটে দুই zoom

একটা ride-booking সিস্টেম নাও। কাগজে HLD-তে ৫টা বাক্স আর ৬টা তীর আঁকো; প্রতিটা তীরে data type লেখো। তারপর শুধু booking service-এর LLD-তে ৩টা জিনিস লেখো: API, table + unique key, failure response। সময় শেষে নিজেকে প্রশ্ন করো—HLD-র কোন বাক্সের LLD এখনো নেই, আর সেখানে কী ভুল হতে পারে?

### চিট শিট

| ধাপ | সময় | আউটপুট |
| --- | --- | --- |
| Requirement + estimate | ৫ মিন | সংখ্যা, SLO |
| HLD | ১০ মিন | service map, data flow |
| LLD | ১০ মিন | API, schema, lock |
| Failure/trade-off | ৫ মিন | fallback, bottleneck |

### প্রোডাকশন নোট

ডিজাইন ডকুমেন্টে HLD আর LLD আলাদা Section রাখো। HLD-র প্রতিটা বাক্সের নিচে LLD-র লিংক/ADR দাও; নাহলে কোড বদলালে মানচিত্র মিথ্যা হয়ে যাবে। রিভিউতে "এই service-এ double booking কীভাবে আটকাবে" জাতীয় একটা প্রশ্ন করো—উত্তর না মিললে বাক্সটা এখনো Design নয়, শুধু Box।

`;

export const hldLldTopic: LearningTopicDefinition = {
  slug: "hld-lld",
  title: "HLD & LLD",
  titleBn: "HLD ও LLD",
  summary:
    "একই সিস্টেম দুই zoom—service map আর এক service-এর API, schema, lock ও algorithm।",
  concept: hldLldConcept,
  contentOnly: true,
  guidedProblemSlugs: [],
  practiceProblemSlugs: { easy: [], medium: [], hard: [] },
  extraProblemSlugs: [],
};
