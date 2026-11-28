import type { SeedProblem } from "../../seed-problems";

const CHECK_AVAILABILITY_PY = `import sys


def main():
    data = sys.stdin.read().split()
    reps = int(data[0])
    pos = 1
    availability = 1.0
    for _ in range(reps):
        a = float(data[pos + 1])
        k = int(data[pos + 2])
        pos += 3
        availability *= 1 - (1 - a) ** k
    print(f"AVAILABILITY: {availability * 100:.2f}%")
    print(f"DOWNTIME_MIN_YEAR: {525600 * (1 - availability):.2f}")


main()
`;

const CHECK_BOTTLENECK_PY = `import sys


def main():
    data = sys.stdin.read().split()
    n = int(data[0])
    pos = 1
    best_name = ""
    best_capacity = None
    latency_sum = 0
    for _ in range(n):
        name = data[pos]
        capacity = int(data[pos + 1])
        latency = int(data[pos + 2])
        pos += 3
        latency_sum += latency
        if best_capacity is None or capacity < best_capacity:
            best_capacity = capacity
            best_name = name
    print(f"BOTTLENECK: {best_name}")
    print(f"MAX_RPS: {best_capacity}")
    print(f"P95_MS: {latency_sum}")


main()
`;

const CHECK_CAPACITY_PY = `import sys


def main():
    data = sys.stdin.read().split()
    (dau, req, peak_factor, server_rps, hit_pct,
     db_rps, avg_kb, objects) = map(int, data[:8])
    peak = -(-(dau * req * peak_factor) // 86400)
    app_servers = -(-peak // server_rps)
    db_read = -(-(peak * (100 - hit_pct)) // 100)
    cache_gb = dau * objects * avg_kb / 1e6
    print(f"PEAK_RPS: {peak}")
    print(f"APP_SERVERS: {app_servers}")
    print(f"DB_READ_RPS: {db_read}")
    print(f"DB_OK: {'YES' if db_read <= db_rps else 'NO'}")
    print(f"CACHE_GB: {cache_gb:.2f}")


main()
`;

export const SYSTEM_DESIGN_CHECKPOINT_PROBLEMS: SeedProblem[] = [
  {
    slug: "learn-sd-check-availability",
    title: "Checkpoint: Availability Audit",
    statement: `চেকপয়েন্টে মাহিন চলো-র payment pipeline-এর design review চায়। প্রতিটা স্টেজের এক instance-এর availability আর কতগুলো replica আছে তা দেওয়া। এখন পুরো pipeline-এর মোট availability আর বছরে কত মিনিট downtime হবে বের করো।

প্রতিটা স্টেজের কার্যকর availability \`1 - (1 - a)^k\`; স্টেজগুলো সিরিয়ালি চলায় সবগুলো গুণ করতে হবে। মোট availability \`A\` হলে বছরের downtime \`525600 * (1 - A)\` মিনিট, কারণ এক বছরে 525600 মিনিট।`,
    inputFormat: `প্রথম লাইনে \`R\` — স্টেজ সংখ্যা। পরের \`R\` লাইনে \`name a k\`; \`a\` এক instance-এর availability, \`k\` replica সংখ্যা।`,
    outputFormat: `দুটি লাইন:
\`AVAILABILITY: <2dp>%\`
\`DOWNTIME_MIN_YEAR: <2dp>\``,
    constraints: `\`1 <= R <= 10\`
\`0.9 <= a <= 1.0\`
\`1 <= k <= 5\`
উত্তর দুই দশমিক পর্যন্ত।`,
    editorial: `## ধারণা
Availability মানে সিস্টেম কত ভাগ সময় কাজ করে। একাধিক replica থাকলে একটা ব্যর্থ হলেও সেবা চালু থাকে; সবগুলো একসাথে ব্যর্থ হওয়ার সম্ভাবনা \`(1 - a)^k\`, তাই অন্তত একটা চালু থাকার সম্ভাবনা \`1 - (1 - a)^k\`। কিন্তু স্টেজগুলো সিরিয়ালি ডাকাডাকি করলে সব স্টেজকেই কাজ করতে হয়, তাই তাদের কার্যকর availability গুণ হয়ে ছোট হতে থাকে। এই দুই নিয়ম মিলিয়ে পুরো pipeline-এর \`A\` পাওয়া যায়। এরপর \`525600 * (1 - A)\` দিলে বছরে কত মিনিট সেবা বন্ধ থাকবে তা মেলে, যা 99.9% আর 99.99%-এর পার্থক্য বোঝার সবচেয়ে সহজ মাপ।

## ধাপে ধাপে
1. \`R\` পড়ো, \`A = 1.0\` দিয়ে শুরু করো।
2. প্রতিটি \`name a k\` লাইনে \`1 - (1 - a)^k\` হিসাব করো।
3. সেটা \`A\` এর সাথে গুণ করো; \`name\` শুধু লেবেল, হিসাবে লাগে না।
4. \`A * 100\` দুই দশমিকসহ \`AVAILABILITY\` হিসেবে ছাপো।
5. \`525600 * (1 - A)\` দুই দশমিকসহ \`DOWNTIME_MIN_YEAR\` হিসেবে ছাপো।

\`\`\`python
${CHECK_AVAILABILITY_PY}\`\`\`

## কমপ্লেক্সিটি
সময় \`O(R)\`, মেমোরি \`O(1)\`।

## সাধারণ ভুল
- \`(1 - a)^k\` কে availability ভাবা — এটা ব্যর্থতার সম্ভাবনা।
- স্টেজগুলো সমান্তরাল ভেবে গুণ না করা — এখানে সিরিয়াল, তাই সব গুণ হয়।
- \`A\`-কে শতাংশ ধরে downtime-এ আবার 100 দিয়ে গুণ বা ভাগ করা।
- এক বছরে 525600 মিনিটের বদলে 365 বা 8760 ব্যবহার করা।
- \`name\` পড়তে গিয়ে লাইন অফসেট গুলিয়ে ফেলা।`,
    difficulty: "MEDIUM",
    points: 200,
    timeLimitMs: 1000,
    memoryLimitMb: 256,
    tags: ["System Design", "Availability", "Reliability"],
    tests: [
      {
        input: `2
api 0.99 2
db 0.95 2
`,
        expectedOutput: "AVAILABILITY: 99.74%\nDOWNTIME_MIN_YEAR: 1366.43\n",
        isSample: true,
      },
      {
        input: `1
gateway 0.999 1
`,
        expectedOutput: "AVAILABILITY: 99.90%\nDOWNTIME_MIN_YEAR: 525.60\n",
        isSample: true,
      },
      {
        input: `3
web 0.98 2
app 0.97 2
db 0.99 2
`,
        expectedOutput: "AVAILABILITY: 99.86%\nDOWNTIME_MIN_YEAR: 735.58\n",
        isSample: false,
      },
      {
        input: `1
cache 0.9 3
`,
        expectedOutput: "AVAILABILITY: 99.90%\nDOWNTIME_MIN_YEAR: 525.60\n",
        isSample: false,
      },
      {
        input: `2
edge 0.95 2
core 0.9 2
`,
        expectedOutput: "AVAILABILITY: 98.75%\nDOWNTIME_MIN_YEAR: 6556.86\n",
        isSample: false,
      },
    ],
    referencePython: CHECK_AVAILABILITY_PY,
  },
  {
    slug: "learn-sd-check-bottleneck",
    title: "Checkpoint: Bottleneck",
    statement: `চেকপয়েন্টে নুসরাত পুরো request path-এর capacity মাপতে চায়। প্রতিটা tier-এর নাম, তার capacity (RPS) আর latency দেওয়া। যেকোনো একটা tier-এর পেছনে পড়লে পুরো সিস্টেম আটকে যায়, তাই সবচেয়ে কম capacity-র tier-টাই bottleneck। এখন bottleneck tier, সিস্টেমের সর্বোচ্চ RPS আর মোট latency বের করো।

Bottleneck নির্বাচনে capacity সমান হলে আগে আসা tier জেতে। \`MAX_RPS\` হলো সেই সবচেয়ে কম capacity। সরল মডেলে \`P95_MS\` হলো সব tier-এর latency-র যোগফল।`,
    inputFormat: `প্রথম লাইনে \`N\`। পরের \`N\` লাইনে \`name capacity_rps latency_ms\`।`,
    outputFormat: `তিনটি লাইন:
\`BOTTLENECK: <name>\`
\`MAX_RPS: <capacity>\`
\`P95_MS: <latency sum>\``,
    constraints: `\`1 <= N <= 100\`
\`1 <= capacity_rps <= 10^7\`
\`0 <= latency_ms <= 10^5\`
capacity সমান হলে প্রথম tier-কে bottleneck ধরা হয়।`,
    editorial: `## ধারণা
একটা request একাধিক tier পেরোয়, আর প্রতিটা tier-এর একটা সর্বোচ্চ throughput থাকে। সিরিয়াল path-এ সবচেয়ে ধীর tier-ই গোটা সিস্টেমের গতি ঠিক করে, কারণ সেটার সামনে সারি জমে। অন্য tier যত দ্রুতই হোক, লাভ নেই; তাই bottleneck খুঁজে বের করাই capacity planning-এর প্রথম কাজ। মজার ব্যাপার, bottleneck প্রায়ই সবচেয়ে ধীর latency-র tier নয়, বরং সবচেয়ে কম capacity-র tier। আর ব্যবহারকারীর অনুভূত latency সব tier-এর সময় যোগ করলেই পাওয়া যায়, যদিও এখানে একে সরল মডেলে P95 বলা হচ্ছে।

## ধাপে ধাপে
1. \`N\` পড়ো, \`best_name\` আর \`best_capacity\` খালি রাখো, \`latency_sum = 0\`।
2. প্রতিটি \`name capacity latency\` নাও।
3. \`latency_sum\` এ latency যোগ করো।
4. \`best_capacity\` না থাকলে বা নতুন capacity কঠোরভাবে ছোট হলে bottleneck আপডেট করো; সমান হলে আগেরটাই থাকে।
5. শেষে তিনটি লাইন নির্দিষ্ট ফরম্যাটে ছাপো।

\`\`\`python
${CHECK_BOTTLENECK_PY}\`\`\`

## কমপ্লেক্সিটি
সময় \`O(N)\`, মেমোরি \`O(1)\`।

## সাধারণ ভুল
- সবচেয়ে বেশি latency-র tier-কে bottleneck ধরা — মাপকাঠি capacity, latency নয়।
- capacity সমান হলে শেষটা ধরা — নিয়মে প্রথমটা জেতে।
- \`MAX_RPS\`-এ যোগফল বা গড় ছাপা — এটা সর্বনিম্ন capacity।
- \`P95_MS\`-এ গড় নেওয়া — এখানে সরল মডেলে যোগফল।
- নাম আর capacity-র ক্রম গুলিয়ে ফেলা।`,
    difficulty: "MEDIUM",
    points: 200,
    timeLimitMs: 1000,
    memoryLimitMb: 256,
    tags: ["System Design", "Performance", "Bottleneck"],
    tests: [
      {
        input: `3
edge 5000 5
api 800 40
db 1200 20
`,
        expectedOutput: "BOTTLENECK: api\nMAX_RPS: 800\nP95_MS: 65\n",
        isSample: true,
      },
      {
        input: `1
solo 100 10
`,
        expectedOutput: "BOTTLENECK: solo\nMAX_RPS: 100\nP95_MS: 10\n",
        isSample: true,
      },
      {
        input: `2
a 500 3
b 500 7
`,
        expectedOutput: "BOTTLENECK: a\nMAX_RPS: 500\nP95_MS: 10\n",
        isSample: false,
      },
      {
        input: `4
lb 20000 1
auth 2000 15
trips 1500 60
payments 1500 45
`,
        expectedOutput: "BOTTLENECK: trips\nMAX_RPS: 1500\nP95_MS: 121\n",
        isSample: false,
      },
      {
        input: `2
cdn 9000 2
origin 3000 30
`,
        expectedOutput: "BOTTLENECK: origin\nMAX_RPS: 3000\nP95_MS: 32\n",
        isSample: false,
      },
    ],
    referencePython: CHECK_BOTTLENECK_PY,
  },
  {
    slug: "learn-sd-check-capacity",
    title: "Checkpoint: Capacity Plan",
    statement: `চেকপয়েন্টের শেষ ধাপে তাসনিম ঈদের campaign-এর জন্য পুরো capacity plan চায়। DAU, প্রতি ইউজারের request, peak factor, এক app সার্ভারের RPS, cache hit percentage, database-এর read capacity, গড় object size আর প্রতি ইউজারের object সংখ্যা দেওয়া আছে। এখন peak RPS, কত app সার্ভার, database-এ কত read যাবে, database টিকবে কি না আর cache-এ কত GB লাগবে বের করো।

হিসাব: দিনে 86400 সেকেন্ড। \`PEAK_RPS = ceil(dau * req_per_user * peak_factor / 86400)\`। \`APP_SERVERS = ceil(PEAK_RPS / server_rps)\`। \`DB_READ_RPS = ceil(PEAK_RPS * (100 - cache_hit_pct) / 100)\`। \`DB_READ_RPS <= db_rps\` হলে \`DB_OK: YES\`, নাহলে \`NO\`। \`CACHE_GB = dau * objects_per_user * avg_object_kb / 1e6\`, দুই দশমিক পর্যন্ত।`,
    inputFormat: `একটি লাইনে আটটি পূর্ণসংখ্যা: \`dau req_per_user peak_factor server_rps cache_hit_pct db_rps avg_object_kb objects_per_user\`।`,
    outputFormat: `পাঁচটি লাইন:
\`PEAK_RPS: <ceil>\`
\`APP_SERVERS: <ceil>\`
\`DB_READ_RPS: <ceil>\`
\`DB_OK: YES|NO\`
\`CACHE_GB: <2dp>\``,
    constraints: `\`1 <= dau <= 10^8\`
\`1 <= req_per_user <= 100\`
\`1 <= peak_factor <= 10\`
\`1 <= server_rps <= 10^6\`
\`0 <= cache_hit_pct <= 100\`
\`1 <= db_rps <= 10^7\`
\`1 <= avg_object_kb <= 1024\`
\`1 <= objects_per_user <= 1000\``,
    editorial: `## ধারণা
Capacity plan মানে একগুচ্ছ অনুমানকে একসাথে জোড়া দেওয়া। প্রথমে গড় load থেকে peak load, তারপর peak থেকে app সার্ভার সংখ্যা। কিন্তু app সার্ভার বাড়ালেই কাজ শেষ নয়: cache যত ভালো কাজ করে, database-এ তত কম read যায়। তাই \`cache_hit_pct\` দিয়ে বের করতে হয় database-এ কতটা লোড পৌঁছাবে, আর সেই সংখ্যা \`db_rps\`-এর মধ্যে আছে কি না। সবশেষে cache-এ সব object ধরে রাখতে কত জায়গা লাগবে তা দেখলে বোঝা যায় cost কত। এই পাঁচটি সংখ্যা একসাথে দেখলেই বোঝা যায় কোথায় টাকা লাগবে আর কোথায় সিস্টেম ভাঙবে।

## ধাপে ধাপে
1. আটটি সংখ্যা পড়ো।
2. \`peak = ceil(dau * req * peak_factor / 86400)\`; integer arithmetic-এ \`-(-x // y)\` দিয়ে ceiling করো।
3. \`app_servers = ceil(peak / server_rps)\`।
4. \`db_read = ceil(peak * (100 - hit_pct) / 100)\`।
5. \`db_read <= db_rps\` হলে \`YES\`, নাহলে \`NO\`।
6. \`cache_gb = dau * objects * avg_kb / 1e6\`, দুই দশমিকসহ ছাপো; 1 GB = 1e6 KB।
7. পাঁচটি লাইন ঠিক ক্রমে ছাপো।

\`\`\`python
${CHECK_CAPACITY_PY}\`\`\`

## কমপ্লেক্সিটি
সময় আর মেমোরি দুটোই \`O(1)\`।

## সাধারণ ভুল
- গড় RPS-কে peak ভাবা — peak factor গুণ করতে হয়।
- cache hit percentage ভুল দিকে লাগানো — DB-তে যায় বাকি \`(100 - hit)\` ভাগ।
- \`ceil\` এর জায়গায় \`floor\` — আধা সার্ভার বা আধা read ধরা যায় না।
- \`DB_OK\` তুলনায় \`<\` আর \`<=\` গুলিয়ে ফেলা — সমান হলে database ঠিকই টিকবে।
- \`CACHE_GB\`-তে 1e6-এর বদলে 1024 দিয়ে ভাগ করা; এখানে 1 GB = 1e6 KB ধরা হয়েছে।`,
    difficulty: "HARD",
    points: 300,
    timeLimitMs: 1000,
    memoryLimitMb: 256,
    tags: ["System Design", "Capacity Planning", "Estimation"],
    tests: [
      {
        input: `100000 20 3 500 80 300 200 50
`,
        expectedOutput: "PEAK_RPS: 70\nAPP_SERVERS: 1\nDB_READ_RPS: 14\nDB_OK: YES\nCACHE_GB: 1000.00\n",
        isSample: true,
      },
      {
        input: `1000000 30 4 800 90 5000 150 20
`,
        expectedOutput: "PEAK_RPS: 1389\nAPP_SERVERS: 2\nDB_READ_RPS: 139\nDB_OK: YES\nCACHE_GB: 3000.00\n",
        isSample: true,
      },
      {
        input: `2000000 25 5 1000 95 100 300 10
`,
        expectedOutput: "PEAK_RPS: 2894\nAPP_SERVERS: 3\nDB_READ_RPS: 145\nDB_OK: NO\nCACHE_GB: 6000.00\n",
        isSample: false,
      },
      {
        input: `50000 10 2 200 0 500 40 100
`,
        expectedOutput: "PEAK_RPS: 12\nAPP_SERVERS: 1\nDB_READ_RPS: 12\nDB_OK: YES\nCACHE_GB: 200.00\n",
        isSample: false,
      },
      {
        input: `300000 15 6 1200 68 900 7 123
`,
        expectedOutput: "PEAK_RPS: 313\nAPP_SERVERS: 1\nDB_READ_RPS: 101\nDB_OK: YES\nCACHE_GB: 258.30\n",
        isSample: false,
      },
    ],
    referencePython: CHECK_CAPACITY_PY,
  },
];
