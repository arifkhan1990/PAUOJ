import type { LearningTopicDefinition } from "@/lib/learning/types";

const apisConcept = `## কেন দরকার

চলো-র mobile home screen-এ ১২টা API call হচ্ছিল: rider profile, upcoming ride, wallet, nearby drivers, promo, notifications… প্রতিটা call-এ ৩G-তে ৩০০ms latency, total ৩ সেকেন্ড। Websocket update-ও ছিল না। নুসরাত দেখল, একই screen-এর data চারটা endpoint-এ ছড়ানো; mobile-এ প্রতিটা round-trip দামি। তারপর সে একটা aggregate endpoint বানাল, কিন্তু response-এ ৪০টা field পাঠাল—যার ৮০% UI ব্যবহার করে না।

**API design** মানে শুধু URL নয়; client-এর দরকার, payload size, latency, versioning, error contract। REST, RPC (gRPC), GraphQL—তিনটারই জায়গা আছে; ধর্ম নয়, trade-off।

## মূল ধারণা

**REST।** Resource + HTTP verb: \`GET /rides/{id}\`, \`POST /rides\`, \`PATCH\`. Cacheable GET, stateless, widely understood। কিন্তু multiple client view-এ over/under-fetching; chatty mobile।

**RPC/gRPC।** Procedure call, protobuf binary, HTTP/2; internal service-to-service-এ দ্রুত, typed, streaming। Public browser-এ gRPC-web/compat দরকার; human-debuggable নয়।

**GraphQL।** Client query-তে field বেছে নেয়; over-fetching কম, এক call-এ multiple resource। কিন্তু nested query cost, N+1, caching কঠিন, authorization per field; complexity budget দরকার।

**Pagination।** Offset (\`?page=2\`) সহজ, কিন্তু deep page ধীর, insert-এ duplicate। Cursor (\`?after=id\`) scalable, stable; UI infinite scroll-এ ভালো।

**Idempotency।** \`POST\` retry-তে duplicate; \`Idempotency-Key\` header + server store। \`PUT\` idempotent, \`PATCH\` নয়; payment-এ key বাধ্যতামূলক।

**Versioning/error।** URL \`/v1\`, breaking change-এ নতুন version; additive field safe। Error: stable code + human message + request_id; HTTP status semantics ঠিক।

| চাহিদা | REST | gRPC | GraphQL |
| --- | --- | --- | --- |
| Public/browser | ভালো | দুর্বল | ভালো |
| Mobile payload | মাঝারি | ভালো | ভালো |
| Streaming | SSE/WS | ভালো | subscription |
| Cache | সহজ | কঠিন | কঠিন |
| Internal RPC | মাঝারি | সেরা | কম |

## কোডে দেখি

Cursor pagination আর idempotent POST:

\`\`\`http
GET /v1/rides?limit=20&after=ride_01J...
Idempotency-Key: 7f4c2a...

POST /v1/rides
{ "pickup": "...", "drop": "..." }
\`\`\`

\`\`\`python
def list_rides(cursor, limit=20):
    rows = db.fetch(
        "SELECT id, created_at FROM rides WHERE (created_at, id) < ($1, $2) "
        "ORDER BY created_at DESC, id DESC LIMIT $3",
        (cursor.created_at, cursor.id, limit + 1),
    )
    return rows[:limit], rows[limit - 1].id if len(rows) > limit else None
\`\`\`

\`\`\`graphql
query Home {
  me { id name wallet }
  upcomingRide { id status driver { name } }
}
\`\`\`

GraphQL-এ client exact field চায়; server-এ depth limit, query cost, per-field auth লাগবে।

## ধাপে ধাপে

১. **Client/channel ঠিক করো।** Public web/mobile REST/GraphQL; internal service gRPC; realtime SSE/WS।

২. **Contract লিখো।** Resource/Procedure, request/response schema, error code, pagination, idempotency.

৩. **Mobile budget।** Screen অনুযায়ী aggregate/BFF endpoint; response <100KB; compression; cache header.

৪. **Version/backward compat।** Additive field, \`/v1\`; deprecation timeline; client telemetry.

৫. **Failure contract।** 4xx vs 5xx, retryable, request_id, rate limit 429; docs/example।

## সাধারণ ভুল

- প্রতিটা screen-এ ১০–১২টা REST call। Mobile-এ round-trip দামি; BFF/aggregate endpoint ভাবো।
- GraphQL-এ depth/cost limit না দেওয়া। একটা nested query DB মেরে দেবে।
- Offset pagination deep page-এ। Cursor ব্যবহার করো; insert-এ duplicate এড়াবে।
- POST retry-তে idempotency key না থাকা। Payment/booking-এ duplicate হবে।
- Breaking field বদলে version না বাড়ানো। Additive field রাখো, deprecation timeline দাও।
- Error-এ stack/DB detail leak। Stable code + request_id + safe message।

### ল্যাব: এক screen-এর call গোনো

একটা mobile home screen-এর ৬টা data block লেখো। প্রতিটার জন্য REST call ধরলে কত round-trip, কত payload? GraphQL-এ এক query-তে কত? BFF/aggregate endpoint-এ কত? 3G latency 300ms ধরে total time মেলাও।

### চিট শিট

| প্রশ্ন | উত্তর |
| --- | --- |
| Public API? | REST/GraphQL |
| Internal? | gRPC |
| Mobile? | BFF/aggregate |
| Pagination? | cursor |
| Retry? | Idempotency-Key |
| Breaking? | /v2 + deprecation |

### প্রোডাকশন নোট

Response-এ internal field/DB column leak করো না; serializer/allowlist। GraphQL depth/cost limit না দিলে একটা query DB মেরে দেবে। Public API-তে version/deprecation policy, OpenAPI schema, rate limit—সব এক জায়গায় document করো।

`;

export const apisTopic: LearningTopicDefinition = {
  slug: "apis",
  title: "REST, RPC & GraphQL",
  titleBn: "REST, RPC ও GraphQL",
  summary: "REST/gRPC/GraphQL, pagination, idempotency, versioning আর mobile payload।",
  concept: apisConcept,
  contentOnly: true,
  guidedProblemSlugs: [],
  practiceProblemSlugs: { easy: [], medium: [], hard: [] },
  extraProblemSlugs: [],
};
