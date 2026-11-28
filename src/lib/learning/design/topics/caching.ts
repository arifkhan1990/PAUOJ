import type { LearningTopicDefinition } from "@/lib/learning/types";

const cachingConcept = `## কেন দরকার

শুক্রবার রাত ৯টা। চলো-র fare service-এ প্রতি ২ সেকেন্ডে হাজার হাজার poll আসছে—ইউজার রাইড বুক করার আগে দাম দেখছে। প্রতিটা poll সরাসরি PostgreSQL-এ যাচ্ছে, প্রতিটা query ৪৫ms, আর একই শহরের একই route-এর দাম হাজারবার করে 계산 হচ্ছে। p99 ২.১ সেকেন্ড, DB CPU ৯০%। নুসরাত query log খুলে দেখল, একই উত্তর বারবার তৈরি হচ্ছে।

মাহিন বলল, "যে উত্তর বারবার চাইছে, সেটা আবার 계산할 이유 কী? প্রথমবার DB থেকে আনি, পরেরবার কাছে রাখি।" এই "কাছে রাখা"র নাম cache। কিন্তু ক্যাশ মানে শুধু Redis-এ একটা key রাখা নয়; ক্যাশের আসল প্রশ্ন তিনটা: কতক্ষণ রাখব, কখন মুছব, আর একসাথে হাজার রিকোয়েস্ট miss করলে কী হবে?

চলো-র ফার্স্ট ফিক্স ছিল ছোট: fare key-তে ৬০ সেকেন্ড TTL, hit rate ৯৪%, DB read ৯৪% কমে গেল। তারপরই নতুন বিপদ: surge pricing বদলাল, কিন্তু পুরোনো দাম ৬০ সেকেন্ড দেখাচ্ছে। ক্যাশ দ্রুত, কিন্তু ভুল উত্তর দ্রুত হলে সেটা বাগ। এই টপিকে তুমি শিখবে cache-aside, TTL, invalidation, stampede আর CDN—সবটা সঠিক প্রশ্ন করার মতো করে।

## মূল ধারণা

**Cache hit আর miss।** রিকোয়েস্ট এসে প্রথমে ক্যাশে খোঁজে। পাওয়া গেলে hit—১–৫ms, DB-তে যেতে হয় না। না পেলে miss—DB বা upstream-এ যেতে হয়, উত্তরটা ক্যাশে রেখে ফেরত দিতে হয়। Hit rate = hit / (hit + miss)। ৯০% hit rate মানে DB-তে যায় মাত্র ১০% রিকোয়েস্ট; ১০০ RPS-এর জায়গায় ১০ RPS।

**Cache-aside সবচেয়ে সাধারণ।** অ্যাপ নিজে ক্যাশ দেখে, miss হলে DB থেকে এনে ক্যাশে রাখে। DB আর ক্যাশ আলাদা থাকে, তাই ডিজাইন সহজ। Write-through-এ লেখার সময়ই ক্যাশে লেখা হয়; consistency ভালো, কিন্তু লেখা ধীর। Write-behind-এ ক্যাশে লিখে পরে DB-তে flush করা হয়; দ্রুত, কিন্তু crash হলে ডেটা হারাতে পারে।

**TTL হলো মেয়াদ।** প্রতিটা key-তে একটা সময়সীমা দাও; \`SETEX fare:dhaka-gulshan 60 320\` মানে ৬০ সেকেন্ড পরে key নিজেই মুছে যাবে। TTL ছোট হলে ডেটা টাটকা, কিন্তু DB চাপ বেশি; বড় হলে DB হালকা, কিন্তু পুরোনো ডেটা বেশি সময় বাঁচে। fare-এর মতো দ্রুত বদলানো ডেটায় ৩০–৬০ সেকেন্ড, রেস্টুরেন্ট মেনু/সিটি তালিকার মতো ধীর ডেটায় ঘণ্টা বা দিন।

**Invalidation লেখার সময়ও লাগে।** TTL একমাত্র উপায় নয়। surge pricing বদলালে সংশ্লিষ্ট key-টা সাথে সাথে \`DEL\` করো, তারপর পরের read-এ নতুন 값 আসবে। কিন্তু ভুল key মুছলে বা অনেক key একসাথে মুছলে cache stampede হয়—হাজার read একসাথে miss করে DB-তে ঝাঁপ দেয়।

**Stampede প্রতিরোধ: single-flight।** একই key-র জন্য একসাথে অনেক miss এলে একজনই DB-তে যাবে, বাকিরা অপেক্ষা করবে। Redis-এ \`SET lock:fare:... NX PX 3000\` দিয়ে লক নাও; যারা লক পায়নি তারা সামান্য অপেক্ষা করে ক্যাশ থেকে উত্তর নেবে। এতে DB-তে ১টা query, ১,০০০ নয়।

**Hot key আর negative caching।** একটা viral route-এর key সব লোড টানলে সেই এক Redis node-ই গরম হয়ে যায়; key-টা 여러 replica-তে ছড়াও বা local cache-ও রাখো। আর "এই ইউজার নেই" জাতীয় উত্তরও ক্যাশ করো—নাহলে অস্তিত্বহীন id দিয়ে কেউ হাজার request পাঠালে প্রতিবার DB-তে যাবে।

**CDN হলো ক্লায়েন্টের কাছে ক্যাশ।** ছবি, JS, CSS, public API response—সব edge-এ রাখা যায়। \`Cache-Control: public, max-age=300, s-maxage=3600\` মানে ব্রাউজার ৫ মিনিট, shared CDN ১ ঘণ্টা রাখবে। কিন্তু personalized response-এ \`private, no-store\` না দিলে একজনের ডেটা আরেকজনের কাছে যাবে—এটা ক্যাশের সবচেয়ে ভয়ংকর বাগ।

| Strategy | Consistency | Read cost | Write cost | কখন ভালো |
| --- | --- | --- | --- | --- |
| Cache-aside | মাঝারি (TTL) | খুব কম | স্বাভাবিক | পড়া বেশি, লেখা কম |
| Write-through | ভালো | কম | বেশি | লেখার পরেই পড়া দরকার |
| Write-behind | দুর্বল | কম | খুব কম | tolerateable write burst |
| Read-through | মাঝারি | কম | স্বাভাবিক | library-managed cache |

![ক্যাশের পথ: API আগে Redis-এ HIT খোঁজে, MISS হলে PostgreSQL-এ যায়](/learning/system-design/cache-flow.svg)

## কোডে দেখি

Redis দিয়ে cache-aside-এর ছোট implementation। \`get\` miss করলে DB থেকে আনো, TTL দিয়ে রাখো, তারপর ফেরত দাও:

\`\`\`python
import json
import redis

r = redis.Redis(host="127.0.0.1", port=6379, decode_responses=True)

def fare_for(route_id: str) -> dict:
    key = f"fare:{route_id}"
    cached = r.get(key)
    if cached:
        return json.loads(cached)
    row = db_fetch_fare(route_id)
    r.setex(key, 60, json.dumps(row))
    return row

def update_fare(route_id: str, amount: int) -> None:
    db_update_fare(route_id, amount)
    r.delete(f"fare:{route_id}")
\`\`\`

\`setex\` একসাথে value আর TTL বসায়; \`delete\` লেখার পরে পুরোনো উত্তর সরিয়ে দেয়। এখন single-flight: একই key-তে একসাথে অনেক miss এলে একজনকে DB-তে পাঠাও:

\`\`\`python
def fare_single_flight(route_id: str) -> dict:
    key = f"fare:{route_id}"
    cached = r.get(key)
    if cached:
        return json.loads(cached)
    lock = f"lock:{key}"
    if r.set(lock, "1", nx=True, px=3000):
        try:
            row = db_fetch_fare(route_id)
            r.setex(key, 60, json.dumps(row))
            return row
        finally:
            r.delete(lock)
    time.sleep(0.05)
    return fare_single_flight(route_id)
\`\`\`

CDN-এর জন্য response header-টা ঠিক করো। public asset আর private fare আলাদা:

\`\`\`bash
# public asset: browser 5m, CDN 1h
Cache-Control: public, max-age=300, s-maxage=3600

# personalized fare: কোনো shared cache নয়
Cache-Control: private, no-store
\`\`\`

## ধাপে ধাপে

১. **কোন query সবচেয়ে বেশি চলছে মাপো।** Slow query log বা APM-এ top keys দেখো; যেটা সবচেয়ে বেশি পড়া হয়, সেটাই প্রথম ক্যাশের প্রার্থী।

২. **Key design করো।** \`fare:{route_id}:{surge_version}\`-এর মতো নির্দিষ্ট key বানাও। key-তে user id ঢোকালে cache hit rate কমবে; key-তে version ঢোকালে invalidation সহজ হবে।

৩. **TTL বেছে নাও।** ডেটা কত দ্রুত বদলায় দেখো: fare ৩০–৬০s, restaurant menu ১০ মিনিট, city list ২৪ ঘণ্টা। TTL মানে "সর্বোচ্চ কত পুরোনো tolerated"।

৪. **Invalidation লিখো।** যেখানে ডেটা বদলায়, সেখানে \`DEL\` বা version bump করো। TTL-এর ওপর একা ভরসা করলে বড় change-এ পুরোনো দাম থেকে যাবে।

৫. **Hit rate আর p95 মাপো।** ক্যাশ যোগ করার পর DB RPS, hit rate, p95 আর error rate একসাথে দেখো। Hit rate বাড়ল কিন্তু p95 না কমলে ক্যাশের জায়গা ভুল।

## সাধারণ ভুল

- TTL না দিয়ে key রাখা। কোন ডেটা কত পুরোনো, তার মেয়াদ না থাকলে ক্যাশ ধীরে ধীরে সত্য হারায়।
- personalized response-এ public CDN cache। \`private, no-store\` ছাড়া এক ইউজারের ডেটা আরেকজনের কাছে যাবে।
- শুধু TTL-এর ওপর ভরসা করা। দাম বা স্টক লেখার সাথে সাথে invalidate না করলে ৬০ সেকেন্ড ভুল উত্তর চলবে।
- stampede না ভাবা। জনপ্রিয় key একসাথে expire হলে হাজার request DB-তে গিয়ে DB-কে ফেলে দেবে।
- cache hit rate দেখে খুশি হওয়া, p95 না মাপা। hit rate ৯৯% হলেও ধীর miss-গুলো tail latency ঠিক রেখে দিতে পারে।
- Redis down হলে DB capacity না যাচাই করা। ক্যাশ মরে গেলে পুরো লোড DB-তে গিয়ে দ্বিতীয় outage বানাবে।

### ল্যাব: Redis-এ TTL নিজে দেখো

লোকাল Redis চালু করে TTL আর eviction হাতে দেখো:

\`\`\`bash
redis-cli SET fare:dhaka-gulshan 320 EX 5
redis-cli TTL fare:dhaka-gulshan
redis-cli GET fare:dhaka-gulshan
sleep 6
redis-cli GET fare:dhaka-gulshan   # (nil)
\`\`\`

প্রথম \`TTL\` ৫-এর কাছাকাছি দেখাবে, ৬ সেকেন্ড পরে key নেই। এবার \`redis-cli MONITOR\` চালু রেখে অ্যাপের দুটো request পাঠাও—প্রথমটায় \`GET\` miss, \`SETEX\`; দ্বিতীয়টায় শুধু \`GET\` hit। এই পার্থক্যটাই cache-aside-এর পুরো গল্প।

### চিট শিট

\`\`\`bash
redis-cli GET key                 # পড়ো
redis-cli SETEX key 60 value      # TTL দিয়ে লেখো
redis-cli DEL key                 # invalidate
redis-cli TTL key                 # কত সময় বাকি
redis-cli INFO stats | grep keyspace_hits
\`\`\`

| প্রশ্ন | উত্তর |
| --- | --- |
| কত TTL? | ডেটার পরিবর্তনের হার আর tolerable staleness |
| কখন মুছব? | write path-এ DEL বা version bump |
| stampede এলে? | single-flight lock + ছোট retry |
| CDN-এ কী? | public asset, personalized নয় |

### প্রোডাকশন নোট

ক্যাশের সবচেয়ে বড় ঝুঁকি ভুল উত্তর, ধীর নয়। personalized response-এ \`private, no-store\` ছাড়া CDN ব্যবহার করো না; এক ইউজারের ডেটা আরেকজনের কাছে যাওয়া মানে security incident। Redis down হলে অ্যাপ যেন DB-তে পড়ে বেঁচে থাকে—cache-aside-এ সেটা স্বাভাবিক, তবে DB-র capacity আগে যাচাই করো, নইলে ক্যাশ মরে গেলে DB-ও মরে যাবে।`;

export const cachingTopic: LearningTopicDefinition = {
  slug: "caching",
  title: "Fast Answers, Less Load",
  titleBn: "দ্রুত উত্তর, কম লোড",
  summary:
    "ক্যাশ-অ্যাসাইড, TTL, ইনভ্যালিডেশন আর CDN দিয়ে বারবার আসা প্রশ্নের উত্তর কাছে রাখো।",
  concept: cachingConcept,
  guidedProblemSlugs: ["learn-sd-lru-cache", "learn-sd-cache-ttl"],
  practiceProblemSlugs: { easy: [], medium: [], hard: [] },
  extraProblemSlugs: ["learn-sd-cdn-hit-rate"],
};
