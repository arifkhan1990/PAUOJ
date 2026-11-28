import type { LearningTopicDefinition } from "@/lib/learning/types";

const databaseScalingConcept = `## কেন দরকার

মঙ্গলবার সকালে চলো-র analytics ড্যাশবোর্ড খুলতেই ১২ সেকেন্ড। \`trips\` টেবিলে তখন ৪২ কোটি row, প্রতিদিন ৩ লাখ নতুন trip। নুসরাত query log খুলে দেখল, "গত ৭ দিনে এই route-এ কত ride" query পুরো টেবিল স্ক্যান করছে। কোনো index নেই, তাই PostgreSQL প্রতিবার ৪২ কোটি row পড়ছে।

মাহিন বলল, "প্রথমে index, তারপর replica, শেষে shard।" নুসরাত index বসাল, query ১২ সেকেন্ড থেকে ৮০ms-এ এল। কিন্তু পরের সপ্তাহে read traffic তিন গুণ বাড়ল; primary-র CPU আবার ৮৫%। এবার read replica যোগ হল—লেখা primary-তে, পড়া replica-তে। ড্যাশবোর্ড ঠিক হল, কিন্তু নতুন অভিযোগ: ride বুক করার পরেও কিছু ইউজার "trip নেই" দেখছে। কারণ replica lag—লেখা primary-তে পৌঁছেছে, replica-তে এখনো পৌঁছায়নি।

এই টপিকের লক্ষ্য: ডেটাবেস কখন একা যথেষ্ট নয়, আর replica/shards যোগ করলে কী কী নতুন সমস্যা আসে—সেটা সংখ্যা দিয়ে বোঝা।

## মূল ধারণা

**Index হলো বইয়ের সূচি।** \`WHERE rider_id = ? ORDER BY created_at DESC\` query-র জন্য \`(rider_id, created_at)\` composite index থাকলে PostgreSQL পুরো টেবিল নয়, শুধু দরকারি row পড়ে। Index লেখা ধীর করে (প্রতি insert-এ B-tree update), তাই সব column-এ index নয়—যে query সবচেয়ে বেশি চলে, তার জন্য index।

**Read replica = পড়ার স্কেল।** Primary সব write নেয়, replica-গুলো primary-র WAL/binlog replay করে। Read-heavy workload-এ replica অনেক সাহায্য করে। কিন্তু replication asynchronous হলে replica কয়েকশ ms পিছিয়ে থাকতে পারে; সেই window-এ read করলে পুরোনো ডেটা দেখাবে। একে replication lag বলে।

**Strong বনাম eventual consistency।** Strong consistency মানে লেখার পরে যেকোনো read নতুন মান দেখবে—দেরি বেশি, complexity বেশি। Eventual consistency মানে কিছুক্ষণ পরে সবাই একমত হবে—দ্রুত, কিন্তু মাঝখানে stale read সম্ভব। Ride booking-এর "trip confirmed" strong দরকার; "গত সপ্তাহের ride count" eventual হলেও চলে।

**Sharding = ডেটা ভাগ।** একটা টেবিল এক মেশিনে না ধরলে ভাগ করো। \`rider_id\` দিয়ে shard করলে একই rider-এর সব trip এক shard-এ থাকে, তাই rider timeline সহজ। কিন্তু "সব rider-এর আজকের ride" query সব shard-এ যাবে—cross-shard query ব্যয়বহুল। \`trip_id\` দিয়ে shard করলে write ছড়াবে, কিন্তু এক rider-এর ইতিহাস অনেক shard-এ ছড়াবে। Shard key ব্যবসার প্রশ্ন, শুধু প্রযুক্তির নয়।

**Hot shard।** শার্ড সমান হলেও একজন viral rider বা একটা বড় শহর সব traffic টানতে পারে। \`rider_id\`-এর বদলে \`hash(rider_id)\` ব্যবহার করলে বিতরণ ভালো হয়, কিন্তু range query হারায়। আবার SaaS-এ tenant_id shard key হলে বড় tenant-ই hot shard বানায়—তাকে আলাদা shard-এ রাখো।

**Consistent hashing।** \`hash(key) % N\` দিয়ে shard বাছলে shard সংখ্যা বদলালেই প্রায় সব key নতুন shard-এ চলে যায়। Consistent hash ring-এ প্রতিটা shard-এর অনেক virtual node থাকে; একটা shard যোগ করলে শুধু তার পাশের অংশটুকু নড়ে। ৪ shard থেকে ৫ shard-এ গেলে modulo-তে প্রায় ৮০% key নড়ে, ring-এ সাধারণত ২০%—এটাই ring-এর সুবিধা।

**CAP আর PACELC।** Network partition হলে consistency আর availability-র মধ্যে একটা বেছে নিতে হয় (CAP)। Partition না থাকলেও latency আর consistency-র trade-off থাকে (PACELC)। চলো-র payment ledger strong, feed eventual—একই সিস্টেমে দুই ধরনের চাহিদা থাকতে পারে।

**Unique ID এক counter-এ নয়।** Auto-increment এক ডেটাবেসে আটকে যায়; distributed-এ Snowflake-এর মতো \`timestamp + machine_id + sequence\` দিয়ে ৬৪-bit ID বানাও। ID-তে সময় থাকলে sortable হয়, কিন্তু machine_id ভুল হলে collision—তাই deployment-এ machine id সাবধানে দাও।

| পদ্ধতি | কী সমাধান করে | কী নতুন সমস্যা |
| --- | --- | --- |
| Index | এক query-র scan কমায় | write ধীর, storage বাড়ে |
| Read replica | read throughput | lag, stale read |
| Sharding | data/write scale | cross-shard query, rebalance |
| Consistent hashing | rebalance-এ কম key নড়ে | ring management, vnode tuning |
| Connection pool | DB connection সীমা | pool exhaustion, timeout |

![ডেটাবেস স্কেলিং: primary, read replica আর consistent hash ring-এ shard](/learning/system-design/database-scaling.svg)

## কোডে দেখি

প্রথমে index-এর পার্থক্য দেখো। \`EXPLAIN ANALYZE\` বলবে query plan আর আসল সময়:

\`\`\`sql
-- আগে: full scan
EXPLAIN ANALYZE
SELECT count(*) FROM trips
WHERE rider_id = 'r-1042' AND created_at >= now() - interval '7 days';

-- index
CREATE INDEX CONCURRENTLY trips_rider_created_idx
  ON trips (rider_id, created_at DESC);

-- পরে: index scan
EXPLAIN ANALYZE
SELECT count(*) FROM trips
WHERE rider_id = 'r-1042' AND created_at >= now() - interval '7 days';
\`\`\`

\`CONCURRENTLY\` production-এ table lock এড়ায়; index তৈরি হতে বেশি সময় নেয়, কিন্তু query চলতে থাকে। এখন consistent hash ring-এর ছোট implementation:

\`\`\`python
import bisect

def h(text: str) -> int:
    return sum((i + 1) * ord(c) for i, c in enumerate(text)) % 360

class Ring:
    def __init__(self, shards, vnodes=100):
        self.points = []
        for shard in shards:
            for v in range(vnodes):
                self.points.append((h(f"{shard}#{v}"), shard))
        self.points.sort()
        self.keys = [point for point, _ in self.points]

    def owner(self, key: str) -> str:
        index = bisect.bisect_left(self.keys, h(key))
        if index == len(self.keys):
            index = 0
        return self.points[index][1]

ring = Ring(["shard-0", "shard-1", "shard-2", "shard-3"])
print(ring.owner("rider:1042"))
\`\`\`

Ring-এ vnode বাড়ালে বিতরণ মসৃণ হয়; ১০০ vnode সাধারণত ভালো শুরু। Shard যোগ করলে শুধু তার পাশের keyগুলো নতুন shard-এ যায়—এটাই rebalance-এর আসল লাভ।

## ধাপে ধাপে

১. **প্রথমে query মাপো।** \`pg_stat_statements\` বা slow log-এ top query দেখো; ১২ সেকেন্ডের query index ছাড়া ঠিক করা যায় কি না, সেটাই প্রথম প্রশ্ন।

২. **Index যোগ করো, write cost মাপো।** \`EXPLAIN ANALYZE\` দিয়ে before/after নাও; insert/update latency বাড়ছে কি না দেখো। অপ্রয়োজনীয় index মুছে ফেলো।

৩. **Read replica দাও, lag monitor করো।** replica lag বেশি হলে read-your-write দরকারি path primary-তে পাঠাও; analytics eventual replica-তে থাকুক।

৪. **Shard দরকার কি না যাচাই করো।** এক মেশিনে ডেটা ধরছে কিন্তু write CPU ১০০%? তাহলে shard;শুধু read বাড়লে replica-ই যথেষ্ট। Shard key এমন বেছে নাও যাতে সবচেয়ে বেশি query এক shard-এ শেষ হয়।

৫. **Rebalance plan করো।** Shard যোগ করার আগে key movement মাপো, dual-write/backfill করে তারপর traffic সরাও। একবারে সব key সরালে outage।

## সাধারণ ভুল

- Index না দিয়ে টেবিল বড় করা। ৪২ কোটি row-এ full scan প্রতিবার ১২ সেকেন্ড; index ছাড়া scale করা অসম্ভব।
- Read replica যোগ করে সব read replica-তে পাঠানো। payment বা "trip confirmed" read stale হলে ইউজার ভুল দেখবে; read-your-write path primary-তে রাখো।
- \`hash(key) % N\` দিয়ে shard বাছা। shard সংখ্যা বদলালেই প্রায় সব key নড়ে; consistent ring ব্যবহার করো।
- Shard key ব্যবসার query না বুঝে বাছা। cross-shard join রাখলে shard করার পর সিস্টেম আরও ধীর হবে।
- \`CREATE INDEX\` production-এ lock নিয়ে চালানো। \`CONCURRENTLY\` ব্যবহার করো, নইলে লেখা আটকে যাবে।
- Lag না মেপে replica-কে সত্য ভাবা। lag dashboard-এ না থাকলে stale read কখনো ধরা পড়বে না।

### ল্যাব: index আর replica lag দেখো

লোকাল PostgreSQL-এ একটা টেবিল বানিয়ে index-এর পার্থক্য মাপো:

\`\`\`bash
psql "$DATABASE_URL" -c "CREATE TABLE IF NOT EXISTS demo_trips (id serial, rider_id text, created_at timestamptz);"
psql "$DATABASE_URL" -c "INSERT INTO demo_trips (rider_id, created_at) SELECT 'r-' || (g % 1000), now() - (g || ' seconds')::interval FROM generate_series(1, 200000) g;"
psql "$DATABASE_URL" -c "EXPLAIN ANALYZE SELECT count(*) FROM demo_trips WHERE rider_id = 'r-42';"
psql "$DATABASE_URL" -c "CREATE INDEX demo_trips_rider_idx ON demo_trips (rider_id);"
psql "$DATABASE_URL" -c "EXPLAIN ANALYZE SELECT count(*) FROM demo_trips WHERE rider_id = 'r-42';"
\`\`\`

প্রথম plan-এ \`Seq Scan\`, দ্বিতীয়তে \`Index Only Scan\` বা \`Bitmap Index Scan\` দেখবে; execution time কয়েকগুণ কমবে। এবার replica lag দেখতে primary-তে \`SELECT pg_current_wal_lsn();\`, replica-তে \`SELECT pg_last_wal_replay_lsn();\` মিলিয়ে দেখো—দুটো LSN-এর দূরত্বই lag।

### চিট শিট

\`\`\`bash
psql -c "EXPLAIN (ANALYZE, BUFFERS) SELECT ...;"   # plan + সময়
psql -c "SELECT * FROM pg_stat_replication;"       # replica lag
psql -c "SELECT pg_size_pretty(pg_database_size(current_database()));"
\`\`\`

| প্রশ্ন | উত্তর |
| --- | --- |
| ধীর query? | আগে EXPLAIN, তারপর index |
| read বাড়ছে? | replica, lag monitor |
| write বাড়ছে? | shard, তারপর rebalance |
| শার্ড key? | যে key-তে সবচেয়ে বেশি query মেলে |
| ID? | Snowflake-style, এক counter নয় |

### প্রোডাকশন নোট

Replica যোগ করলে অ্যাপকে read/write split শিখতে হয়; ভুল path-এ read পাঠালে stale data ব্যবহারকারীর কাছে ভুল দেখাবে। Shard করার আগে সব query-র access pattern লিখে ফেলো—cross-shard join থাকলে shard করলে সিস্টেম আরও ধীর হবে। Index \`CONCURRENTLY\` দিয়ে বানাও, আর প্রতিটা নতুন index-এর write latency প্রোডাকশনে মাপো।

`;

export const databaseScalingTopic: LearningTopicDefinition = {
  slug: "database-scaling",
  title: "When One Database Isn't Enough",
  titleBn: "ডেটাবেস যখন একা যথেষ্ট নয়",
  summary:
    "রেপ্লিকা, শার্ডিং আর consistent hashing দিয়ে ডেটা আর রাইট বাড়াও—consistency-র দাম জেনে।",
  concept: databaseScalingConcept,
  guidedProblemSlugs: [
    "learn-sd-consistent-hashing",
    "learn-sd-replica-lag",
  ],
  practiceProblemSlugs: { easy: [], medium: [], hard: [] },
  extraProblemSlugs: ["learn-sd-shard-rebalance"],
};
