import type { LearningTopicDefinition } from "@/lib/learning/types";

const uniqueIdsConcept = `## কেন দরকার

শুরুতে চলো-র বুকিং টেবিলের আইডি ছিল auto-increment—১, ২, ৩। ২০ লাখ রাইডের পর মাহিন ডেটা দুই রিজিয়নে ভাগ করলেন, প্রতিটার নিজের counter। ছয় মাস পর সাপোর্টে এল ৭১৪টা টিকিট: "দুইটা রাইড একই আইডি পেয়েছে।" দুই counter ৮,৪০,০০০-এ মিলে গিয়েছিল, conflict-এ ৩,১২০টা বুকিং নীরবে reject, আর ঠিক করতে গিয়ে পুরো টেবিলের আইডি বদলাতে হয়—২২ ঘণ্টা।

এখানে তুমি বুঝবে কোন আইডি কখন দিতে হয়, কেন sort করা যায় এমনটাই দরকার, আর ঘড়ি ভুল থাকলে কী হয়।

## মূল ধারণা

**ভালো আইডির তিন দাবি:** ইউনিক হওয়া, coordination ছাড়া তৈরি হওয়া, সময় অনুযায়ী sort হওয়া। Auto-increment এক জায়গায় ভালো, দুই রিজিয়নে মিলবে। UUIDv4 coordination চায় না, কিন্তু ১২৮ বিট এলোমেলো—database সেটা মাঝের পাতায় ঢুকায়, B-tree page split বাড়ে, "শেষ ৫০টা" query-তে পুরো table sort করতে হয়।

**উত্তর: সময় আগে, random পরে।** UUIDv7 বা ULID-এর প্রথম ৪৮ বিট millisecond timestamp, বাকি ৮০ বিট random। তাই ক্রমানুযায়ী সাজে, index locality থাকে, central service লাগে না—বেশিরভাগ টেবিলের ডিফল্ট এটাই।

**Snowflake: ৬৪ বিটের ঠিকানা।** ৪১ বিট timestamp (ms, প্রায় ৬৯ বছর), ১০ বিট machine id (১,০২৪ নোড), ১২ বিট sequence (প্রতি নোডে প্রতি ms ৪,০৯৬টা)। ৮ বাইট, sort হয়, শার্ডেও চলে। শর্ত একটাই—ঘড়ি পেছনে যায় না; skew ৫ ms ছাড়ালে সেই নোড নতুন আইডি দেওয়া থামায়।

| পদ্ধতি | আকার | Sort | Coordination | কোথায় |
| --- | --- | --- | --- | --- |
| auto-increment | ৮ বাইট | হ্যাঁ | লাগে | এক ডেটাবেস, ছোট স্কেল |
| UUIDv4 | ১৬ বাইট | না | লাগে না | cache key |
| UUIDv7 / ULID | ১৬ বাইট | হ্যাঁ | লাগে না | অধিকাংশ টেবিল |
| Snowflake | ৮ বাইট | হ্যাঁ | node id লাগে | উচ্চ RPS, শার্ডড লগ |

## কোডে দেখি

প্রতি ms sequence বাড়ে, সীমা শেষ হলে পরের ms-এর জন্য অপেক্ষা হয়—ঘড়ি কখনো পিছায় না:

\`\`\`python
import time
EPOCH, NODE = 1_700_000_000_000, 42
last_ms, seq = 0, 0

def next_id():
    global last_ms, seq
    while True:
        now = int(time.time() * 1000)
        if now != last_ms:
            last_ms, seq = now, 0
        elif seq < 4096:
            seq += 1
        else:
            continue                     # wait for next ms
        return ((now - EPOCH) << 22) | (NODE << 12) | seq
\`\`\`

## ধাপে ধাপে

১. **Query আগে, আইডি পরে।** "শেষ ১০০টা" দরকার হলে sortable আইডি বাধ্যতামূলক; শুধু খুঁজে বের করতে হলে UUIDv4-ও চলে।

২. **ডিফল্ট UUIDv7 বা ULID** বসাও—coordination নেই, sort হয়, index ভাঙে না।

৩. **Multi-region বা shard হলে Snowflake**, node id হাতে না বসিয়ে config থেকে দাও, নাহলে দুই নোড একই id পাবে।

৪. **Clock skew মাপো।** বুটের পর NTP sync-এর অপেক্ষা, skew বেশি হলে সেই নোড থেকে আইডি নেওয়া বন্ধ; ভার্চুয়াল মেশিনে ঘড়ি ছড়ায়।

৫. **মাইগ্রেশন দুই ধাপে:** নতুন row-তে নতুন format, পুরনোতে আগেরটাই, foreign key-তে mapping টেবিল।

## সাধারণ ভুল

- শুধু "ইউনিক কি না" দেখা; sort না থাকলে pagination আর index দুটোই ভাঙে।
- Auto-increment ছেড়ে UUIDv4 দিয়ে স্কেল সমাধান ভাবা; random key index write ধীর করে।
- Snowflake-এর machine id হাতে বসানো; দুই নোড এক id পেলেই গোলযোগ।
- Link-এ raw আইডি দেওয়া; পরে বদলালে শেয়ার করা লিংক মরে যায়।
- সিরিয়াল আইডি ইউজারের সামনে রাখা; প্রতিপক্ষ গোনে তুমি কত বড়।

### ল্যাব: দুই নোডের আইডি মেলাও

উপরের ফাংশন NODE ৪২ আর ৪৩ করে দুইবার ১০,০০০ আইডি বানাও; \`set(a) & set(b)\` খালি আসবে। এবার NODE এক করে আবার চালাও—একই ms-এ sequence এক হলেও timestamp আলাদা, তাই মিলবে না। শেষে ঘড়ি পেছনে সরাও; আগের আইডির সাথে টাকরা দেখবে, এটাই clock skew-এর আসল মুখ।

### চিট শিট

\`\`\`text
Snowflake = 41 bit time | 10 bit node | 12 bit seq (4096/ms)
UUIDv7    = 48 bit ms timestamp | 80 bit random
Limit     = 1024 nodes, ~69 years
\`\`\`

| প্রশ্ন | উত্তর |
| --- | --- |
| ১,০২৪ নোড কেন? | ১০ বিট = ২^১০ |
| UUIDv4 কেন ধীর? | random insert → page split |
| Shard-এ auto-increment? | না, দুই counter মিলবে |

### প্রোডাকশন নোট

নতুন টেবিলে UUIDv7, শার্ড বা multi-region-এ Snowflake। আইডি বদলানো সবচেয়ে দামি কাজ, তাই আগেই sortable format বেছে নাও; node id, epoch আর clock policy ডকুমেন্টে লিখে রেখো, নইলে ছয় মাস পর কেউ বুঝবে না সংখ্যাগুলো কেন আছে।`;

export const uniqueIdsTopic: LearningTopicDefinition = {
  slug: "unique-ids",
  title: "Unique IDs at Scale",
  titleBn: "স্কেলে ইউনিক আইডি",
  summary: "auto-increment থেকে Snowflake—এক counter-এ ভিড় নয়।",
  concept: uniqueIdsConcept,
  contentOnly: true,
  guidedProblemSlugs: [],
  practiceProblemSlugs: { easy: [], medium: [], hard: [] },
  extraProblemSlugs: [],
};
