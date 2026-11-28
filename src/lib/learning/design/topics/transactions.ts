import type { LearningTopicDefinition } from "@/lib/learning/types";

const transactionsConcept = `## কেন দরকার

ঈদের সিট বুকিং ফিচার তাসনিম ছয় দিনে চাইছিলেন। কোড ছিল সহজ: সিট খালি আছে কি না দেখো, থাকলে INSERT করো। রাত ১১টার ভিড়ে ১২,৪০০টা সিট দুইবার বুক হলো—দুটো রিকোয়েস্ট প্রায় একই মিলিসেকেন্ডে দুটোই একই সিট খালি দেখেছিল। ৪৭টা বাসে আসলের চেয়ে বেশি মানুষ ওঠার সিদ্ধান্তে চলোকে দিতে হয় ৳৮,৪০,০০০ refund। পরদিন মাহিন দুটো জিনিস বসালেন—\`SELECT ... FOR UPDATE\` আর একটা unique constraint—তারপর থেকে একই ভুল আর হয়নি।

এই টপিকে তুমি দেখবে database transaction কী দিয়ে দাবি করে, isolation level কম হলে ঠিক কোন ভুলটা আসে, আর lock আর version—কোনটা কখন ব্যবহার করবে।

## মূল ধারণা

**ACID চার শব্দ, চার দাবি।** Atomicity মানে সব কাজ বা কোনোটাই নয়—১০ টাকার কাজ ৭ হয়ে থাকবে না। Consistency মানে constraint যেমন unique, foreign key ভাঙা যাবে না। Isolation মানে একসাথে চলা দুটো ট্রানজেকশন যেন একটার মতো দেখায়। Durability মানে COMMIT পাওয়ার পরই ডিস্কে—ওয়াল না থাকলে পাওয়ার হারিয়ে গেলে সব উধাও।

**Isolation কম হলে যা আসে:** dirty read হলো আরেকজনের commit না হওয়া মান পড়া; non-repeatable read হলো একই row দুইবার পড়ে মান বদলে যাওয়া; phantom হলো একই query-তে row সেট বদলে যাওয়া (নতুন বুকিং ঢুকে গেছে)। যে লেভেলে চলছ, সেটার ফাঁক থেকেই এগুলো ঢোকে।

**কোন লেভেল, কোন কাজে:** Read Committed হলো বেশিরভাগ অ্যাপের ডিফল্ট—commit দেখলেই পড়ে, কিন্তু একই query দুইবার দিলে ফাঁক থাকতে পারে। Repeatable Read-এ একটা snapshot ধরে রাখে, তাই পড়া স্থির থাকে; PostgreSQL-এ এই লেভেল gap lock দিয়ে phantom-ও থামায়। Serializable-এ টানা কাজ সাজিয়ে দেয়—ভুল অসম্ভব, কিন্তু ধীরতম আর কাজ না চাপলেও কখনো কখনো fail হয় (একটাকে retry দিতে হয়)।

**Lock, deadlock, আর বিকল্প:** \`FOR UPDATE\` row ধরে রাখে, তাই দুই রিকোয়েস্ট একসাথে লেখতে পারে না। কিন্তু দুজনে A→B আর B→A করলে deadlock হয়; database একটাকে বেছে নিয়ে kill করে (PostgreSQL-এ \`deadlock_timeout\` ডিফল্ট ১ সেকেন্ড), আর তার code অর্থাৎ retry করতে হয়। Pessimistic মানে আগেই lock; optimistic মানে row-তে একটা \`version\` থাকে, লেখার সময় মিলিয়ে দেখো version একই আছে কি না, না হলে retry—read বেশি write কম এমন জায়গায় এটাই ভালো।

| লেভেল | যা থামে | যা থামে না | কোথায় |
| --- | --- | --- | --- |
| Read Committed | dirty read | non-repeatable, phantom | সাধারণ API |
| Repeatable Read | দুটোই | কিছু gap (বাইরের DB) | রিপোর্ট, গণনা |
| Serializable | সব একসাথে লেখার ভুল | — | আর্থিক হিসাব |

## কোডে দেখি

সঠিক সিট বুকিং—লক, গণনা, তারপর শেষ প্রহরে constraint:

\`\`\`sql
BEGIN;
SELECT seats_left FROM trips WHERE id = 42 FOR UPDATE;
UPDATE trips SET seats_left = seats_left - 1
 WHERE id = 42 AND seats_left > 0;
INSERT INTO bookings (trip_id, seat_no, user_id) VALUES (42, '7B', 913);
COMMIT;
\`\`\`

সাথে \`ALTER TABLE bookings ADD CONSTRAINT one_seat UNIQUE (trip_id, seat_no);\` একবার দিয়ে রাখো। Lock ভুলে গেলেও constraint দ্বিতীয় প্রহরে রক্ষা করবে—দুটোই লাগে, একটা নয়।

## ধাপে ধাপে

১. **Isolation level জেনে বসাও।** \`SHOW transaction_isolation\` দেখো; ডিফল্টের ফাঁক কোথায়, সেটা লেখো—অন্ধে ধরা মানে না ধরা।

২. **Lock এর ক্রম এক রাখো।** সব জায়গায় row id-র ক্রমে ধরো, তাহলে দুই পক্ষ বিপরীত ক্রমে ধরবে না, deadlock নামে যাবে।

৩. **Transaction ছোট রাখো।** নেটওয়ার্ক কল বা বাইরের API-এর সময় lock ধরে রেখো না—প্রতি সেকেন্ডে হাজার রিকোয়েস্ট একটা লক ধরলেই লাইন লাম্বা হবে।

৪. **Constraint-ই শেষ প্রহর।** Race ধরার জন্য unique, check, foreign key দিয়ে রাখো; লক সব ধরতে পারে না।

৫. **Deadlock আর write conflict-এ retry দাও।** ছয়বারের বেশি নয়, exponential backoff দিয়ে, আর idempotent করে—নইলে দুইবার বুকিং আবার ফিরে আসবে।

## সাধারণ ভুল

- Read Committed-এ চলে "একই জিনিস দুইবার পড়লে একই মান" ভাবা। Snapshot ছাড়া গ্যারান্টি নেই।
- SELECT আর UPDATE-এর মাঝে gap-এ কাজ করা lock ছাড়া; সেই গ্যাপেই রেস বসে থাকে।
- বড় ট্রানজেকশন রাখা। Idle-in-transaction থাকলে vacuum আটকে যায়, পুরো ডেটাবেস ধীর হয়।
- Optimistic বসিয়ে conflict-এর retry না রাখা। ৯৯% চলবে, বাকি ১%-ই তো bug।
- পুরো টেবিল লক করা (\`FOR UPDATE OF\` না লিখে)। Row নির্দিষ্ট করে ধরো।

### ল্যাব: দুটো টার্মিনালে deadlock

দুটো psql খোলো। প্রথমে \`BEGIN; SELECT * FROM trips WHERE id = 42 FOR UPDATE;\`, দ্বিতীয়ে \`BEGIN; SELECT * FROM trips WHERE id = 43 FOR UPDATE;\`, তারপর প্রথমটি \`SELECT * FROM trips WHERE id = 43 FOR UPDATE;\` আর দ্বিতীয়টি id = 42 দিন। দুটোই আটকে যাবে, ঠিক ১ সেকেন্ড পর একটি \`deadlock detected\` দিয়ে বাদ পড়বে। এবার ক্রম এক করে (দুটোতেই আগে 42, পরে 43) দেখো—লক ধরে নিঃশব্দে শেষ হয়। এটাই ধাপ ২-এর ব্যবহারিক প্রমাণ।

### চিট শিট

\`\`\`sql
SHOW transaction_isolation;
BEGIN; ... COMMIT;  -- ROLLBACK ব্যর্থতায়
SELECT ... FOR UPDATE;   -- পংক্তি লক
UPDATE t SET v = v + 1 WHERE id = 1 AND version = 5;  -- optimistic
\`\`\`

| ভুল | নাম | সমাধান |
| --- | --- | --- |
| আনকমিট পড়া | dirty read | Read Committed+ |
| দুইবার পড়ে ভিন্ন | non-repeatable | Repeatable Read |
| সেটে নতুন row | phantom | gap lock / snapshot |
| দুজন অপেক্ষা | deadlock | এক ক্রম + retry |

### প্রোডাকশন নোট

শুরু করো দুটো জিনিস দিয়ে: row lock আর unique constraint—৯০% রেস এতেই মরে। Isolation level বদলানোর আগে আসল load test চালাও, কারণ সবচেয়ে ধীর লেভেল প্রতিদিনের p95-এ বসে যায়। Transaction কত দেরি ধরে আছে সেটা মাপো (\`idle in transaction\` query), আর প্রতি ঘণ্টায় deadlock কতটা—এই দুই সংখ্যা না থাকলে lock নিয়ে আলোচনা অনুমানেই থেমে যায়।`;

export const transactionsTopic: LearningTopicDefinition = {
  slug: "transactions",
  title: "Transactions & Isolation",
  titleBn: "ট্রানজেকশন ও আইসোলেশন",
  summary: "দুই ইউজার একই seat—isolation level আর row lock।",
  concept: transactionsConcept,
  contentOnly: true,
  guidedProblemSlugs: [],
  practiceProblemSlugs: { easy: [], medium: [], hard: [] },
  extraProblemSlugs: [],
};
