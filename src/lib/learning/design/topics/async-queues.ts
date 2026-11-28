import type { LearningTopicDefinition } from "@/lib/learning/types";

const asyncQueuesConcept = `## কেন দরকার

শনিবার রাতে চলো-র এক payment সফল হল, কিন্তু ইউজার ৩০ সেকেন্ড পরেও "Payment failed" দেখছে। লগ খুলে দেখা গেল: payment gateway ২০০ ফেরত দিয়েছে, তারপর একই request-এর ভেতরে receipt email, invoice PDF, loyalty points আর analytics—চারটা কাজ চলছে। email server ধীর ছিল, request timeout হল, gateway আবার retry করল, আর ইউজার দুবার চার্জ হল।

মাহিন বলল, "Payment তো হয়ে গেছে; বাকি কাজগুলো কেন ইউজারের উত্তর আটকে রাখছে?" এই প্রশ্নটাই async architecture-এর শুরু। ইউজারকে দ্রুত "হ্যাঁ, পেমেন্ট নেওয়া হয়েছে" বলে দাও, বাকি কাজ queue-তে পাঠাও, worker পরে করবে। কিন্তু queue যোগ করলেই সমস্যা শেষ নয়—job হারালে, worker crash করলে, একই job দুইবার চললে কী হবে?

এই টপিকে তুমি শিখবে at-least-once delivery, retry with backoff, dead-letter queue, idempotency key আর outbox pattern—যাতে ধীর কাজ রিকোয়েস্টের বাইরে যায়, কিন্তু একটা job-ও হারায় না।

## মূল ধারণা

**Sync কাজ বনাম async কাজ।** Sync মানে ইউজার অপেক্ষা করবে যতক্ষণ সব কাজ শেষ না হয়। Async মানে শুধু মূল কাজ (payment write) শেষ করে ২০০ ফেরত, বাকিটা queue-তে। Email, SMS, invoice, analytics, image resize—এগুলো async-এর আদর্শ প্রার্থী। কিন্তু "পেমেন্ট কেটে নেওয়া" কখনো queue-তে ফেলে দেবে না; সেটা synchronous core থাকবে।

**Queue, producer, consumer।** Producer job পাঠায়, queue রাখে, worker টেনে নিয়ে কাজ করে। Redis list, BullMQ, SQS, RabbitMQ—সবই একই মূল ধারণা। Worker crash করলে job কোথায় থাকবে? Queue-তে unacked থাকলে অন্য worker নেবে; তাই visibility timeout আর ack গুরুত্বপূর্ণ।

**Delivery guarantee তিন ধরনের।** At-most-once: job একবারই যাবে, crash হলে হারাবে। At-least-once: job অন্তত একবার যাবে, কিন্তু duplicate সম্ভব। Exactly-once: কঠিন, সাধারণত at-least-once + idempotent consumer দিয়ে বানানো হয়। চলো-র receipt email at-least-once হলেই চলে, কারণ duplicate email বিরক্তিকর কিন্তু টাকা কাটে না; payment ledger exact-once দরকার।

**Retry with backoff।** fail হলে সাথে সাথে আবার চালালে downstream আরও চাপে পড়ে। Backoff: ১s, ২s, ৪s, ৮s—প্রতিবার দ্বিগুণ, একটা cap পর্যন্ত। Jitter যোগ করো (random ±২০%), নইলে হাজার worker একই সময়ে retry করে thundering herd বানাবে।

**Dead-letter queue।** ৩–৫ বার retry-র পরও fail হলে job-টা DLQ-তে পাঠাও। DLQ মানে "হারিয়ে যায়নি, তবে মানুষের দেখা দরকার"। DLQ না থাকলে poison job চিরকাল retry করে queue আটকে রাখবে।

**Idempotency key।** একই কাজ দুবার এলেও যেন একবারই হয়। Payment request-এ client একটা \`Idempotency-Key\` পাঠায়; server unique constraint দিয়ে প্রথমটা process করে, দ্বিতীয়টা সেই ফলাফলই ফেরত দেয়। Email-এ \`message_id\` দিয়ে dedupe করো।

**Outbox pattern।** DB write আর queue publish একসাথে atomic নয়। তাই একই transaction-এ \`outbox\` টেবিলে event লেখো; একটা worker outbox পড়ে queue-তে পাঠায়, পাঠানোর পরে \`sent_at\` বসায়। DB commit হল কিন্তু queue publish ব্যর্থ হল—outbox worker পরে আবার পাঠাবে; duplicate হলে consumer idempotent।

**Backpressure।** Queue লম্বা হলে worker বাড়াও, কিন্তু downstream DB/email provider-এর সীমা আছে। Queue length, oldest job age, worker lag—এই তিনটা metric দেখে scale করো; শুধু CPU দেখলে queue explode করবে।

**Pub/Sub আর realtime।** Queue মানে এক consumer এক job পায়; pub/sub মানে এক event অনেক subscriber পায়। Chat, live score, notification-এ pub/sub; background job-এ queue। Realtime push-এ SSE/WebSocket ব্যবহার করো; SSE one-way, WebSocket bi-directional।

| Guarantee | মানে | খরচ | কোথায় |
| --- | --- | --- | --- |
| At-most-once | একবার, হারাতে পারে | কম | metrics, logs |
| At-least-once | অন্তত একবার, duplicate | মাঝারি | email, analytics |
| Exactly-once | একবারই, কঠিন | বেশি | payment ledger |

![অ্যাসিংক কিউ: API job পাঠায়, worker retry করে, বারবার fail হলে DLQ-তে যায়](/learning/system-design/queue-retry.svg)

## কোডে দেখি

একটা retry loop, exponential backoff আর jitter দিয়ে:

\`\`\`python
import random
import time

def with_retry(fn, attempts=4, base=0.5, cap=8.0):
    for attempt in range(attempts):
        try:
            return fn()
        except Exception:
            if attempt == attempts - 1:
                raise
            delay = min(cap, base * (2 ** attempt))
            delay = delay / 2 + random.uniform(0, delay / 2)
            time.sleep(delay)
\`\`\`

Idempotency key-র জন্য DB constraint সবচেয়ে শক্তিশালী:

\`\`\`sql
CREATE TABLE payment_requests (
  idempotency_key text PRIMARY KEY,
  amount integer NOT NULL,
  status text NOT NULL,
  response jsonb
);

INSERT INTO payment_requests (idempotency_key, amount, status)
VALUES ($1, $2, 'PROCESSING')
ON CONFLICT (idempotency_key) DO NOTHING
RETURNING id;
\`\`\`

প্রথম insert row ফেরত দেয়; দ্বিতীয়টা \`NULL\`—তখন আগের response পড়ে ফেরত দাও। Outbox-এ event আর business row এক transaction-এ:

\`\`\`sql
BEGIN;
UPDATE rides SET status = 'PAID' WHERE id = $1;
INSERT INTO outbox (topic, payload) VALUES ('ride.paid', $2);
COMMIT;
\`\`\`

একটা worker outbox পড়ে queue-তে publish করে, তারপর \`sent_at\` বসায়। Publish আর mark আলাদা হলেও প্রথমবার duplicate হতে পারে; consumer idempotent হলে সমস্যা নেই।

## ধাপে ধাপে

১. **কোন কাজ async হবে ঠিক করো।** ইউজারের উত্তর যেটার ওপর নির্ভর করে, সেটা sync; বাকিটা queue। Payment authorization sync, receipt email async।

২. **Queue আর worker আলাদা করো।** Producer শুধু job বানায়, worker শুধু কাজ করে। Worker-এ business logic আর retry policy একসাথে রাখো, কিন্তু API-তে নয়।

৩. **Idempotency আগে বসাও।** যেকোনো at-least-once consumer-এর জন্য unique key/constraint দাও; পরে যোগ করলে duplicate data পরিষ্কার করা কঠিন।

৪. **Retry policy লিখো।** কতবার, কত delay, কোন error retryable—সেটা explicit করো। 4xx validation error retry কোরো না; 5xx/timeout করো।

৫. **DLQ আর metric দেখো।** Queue depth, oldest job age, retry count, DLQ size—চারটা dashboard-এ রাখো। DLQ বাড়লে alarm।

## সাধারণ ভুল

- Payment-এর মতো critical write queue-তে ফেলে দিয়ে ইউজারকে ২০০ বলা। Queue ব্যর্থ হলে টাকা কেটে ride confirm হবে না।
- Retry-তে jitter না দেওয়া। সব worker একই সময়ে retry করলে downstream আবার একসাথে ভেঙে পড়ে।
- Idempotency key না রাখা। At-least-once queue-তে duplicate job স্বাভাবিক; key না থাকলে একই email/charge দুবার হবে।
- Poison job চিরকাল retry করা। ৩–৫ বারের পরে DLQ-তে পাঠাও, নইলে পুরো queue আটকে থাকবে।
- DB commit আর queue publish-কে atomic ভাবা। Publish ব্যর্থ হলে event হারাবে; outbox pattern ব্যবহার করো।
- শুধু queue length দেখা, oldest job age না দেখা। Length কম হলেও একটা job ঘণ্টা আটকে থাকলে ইউজার অপেক্ষা করছে।

### ল্যাব: Redis list দিয়ে ছোট queue

একটা producer আর worker চালাও; worker crash করালে job কী হয় দেখো:

\`\`\`bash
redis-cli DEL jobs
redis-cli LPUSH jobs '{"id":1,"task":"send-receipt"}'
redis-cli BRPOP jobs 5          # worker job নিল
redis-cli LLEN jobs             # 0
\`\`\`

এবার worker job নেওয়ার পরে (BRPOP) কাজ শেষ করার আগেই মেরে ফেলো—jobটা আর queue-তে নেই, অর্থাৎ at-most-once আচরণ। BullMQ/SQS-এ visibility timeout থাকে, তাই ack না দিলে job আবার ফিরে আসে; এটাই at-least-once। এই পার্থক্যটা নিজের চোখে দেখলে delivery guarantee আর ভুলবে না।

### চিট শিট

\`\`\`bash
redis-cli LLEN jobs                 # queue depth
redis-cli LRANGE jobs 0 4           # প্রথম job-গুলো
redis-cli BRPOP jobs 5              # worker-এর মতো job নাও
redis-cli DEL dead-letter           # DLQ পরিষ্কার (সাবধানে)
\`\`\`

| প্রশ্ন | উত্তর |
| --- | --- |
| কী async? | email, invoice, analytics, resize |
| কত retry? | ৩–৫, backoff + jitter |
| duplicate এলে? | idempotency key + unique constraint |
| publish হারালে? | outbox pattern |
| queue বাড়লে? | worker scale, তারপর backpressure |

### প্রোডাকশন নোট

Queue যোগ করলে "কিছু সময় পরে" একটা নতুন state আসে—ইউজারকে status দেখাও (PROCESSING → SENT), নইলে অন্ধকারে অপেক্ষা করবে। Payment-এর মতো critical কাজে at-least-once + idempotency ছাড়া এগিয়ো না; exactly-once broker থাকলেও network partition-এ সেটা ভাঙতে পারে। DLQ monitor না করলে job হারানো ধরা পড়ে না, শুধু ইউজার অভিযোগে।

`;

export const asyncQueuesTopic: LearningTopicDefinition = {
  slug: "async-queues",
  title: "Do It Later, Never Lose It",
  titleBn: "পরে করো, হারিও না",
  summary:
    "কিউ, ওয়ার্কার, রিট্রাই আর idempotency দিয়ে ধীর কাজ রিকোয়েস্টের বাইরে নাও—আর কিছু হারিও না।",
  concept: asyncQueuesConcept,
  guidedProblemSlugs: ["learn-sd-retry-backoff", "learn-sd-idempotency"],
  practiceProblemSlugs: { easy: [], medium: [], hard: [] },
  extraProblemSlugs: ["learn-sd-queue-workers"],
};
