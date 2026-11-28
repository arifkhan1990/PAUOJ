import type { SeedProblem } from "../../seed-problems";

const LATENCY_BUDGET_PY = `import sys


def main():
    data = sys.stdin.read().split()
    if not data:
        return
    slo = int(data[0])
    q = int(data[1])
    pos = 2
    out = []
    for _ in range(q):
        hit = int(data[pos])
        app = int(data[pos + 1])
        cache = int(data[pos + 2])
        db = int(data[pos + 3])
        pos += 4
        total = app + (cache if hit else db)
        out.append(f"{total} {'OK' if total <= slo else 'SLOW'}")
    for line in out:
        print(line)


main()
`;

const NAPKIN_MATH_PY = `import sys


def main():
    data = sys.stdin.read().split()
    dau, req, peak_factor, server_rps, write_pct, bytes_per_write = map(int, data[:6])
    avg = dau * req / 86400
    peak_rps = -(-(dau * req * peak_factor) // 86400)
    servers = -(-peak_rps // server_rps)
    writes_day = (dau * req * write_pct) // 100
    storage_gb = writes_day * bytes_per_write / 1e9
    print(f"AVG_RPS: {avg:.2f}")
    print(f"PEAK_RPS: {peak_rps}")
    print(f"SERVERS: {servers}")
    print(f"WRITES_PER_DAY: {writes_day}")
    print(f"STORAGE_GB_DAY: {storage_gb:.2f}")


main()
`;

const AVAILABILITY_MATH_PY = `import sys


def main():
    data = sys.stdin.read().split()
    pos = 0
    n = int(data[pos])
    pos += 1
    serial = 1.0
    for _ in range(n):
        serial *= float(data[pos])
        pos += 1
    m = int(data[pos])
    pos += 1
    redundant = 1.0
    for _ in range(m):
        a = float(data[pos])
        k = int(data[pos + 1])
        pos += 2
        redundant *= 1 - (1 - a) ** k
    print(f"SERIAL: {serial * 100:.2f}%")
    print(f"REDUNDANT: {redundant * 100:.2f}%")
    print(f"UPTIME_MIN_YEAR: {redundant * 525600:.2f}")


main()
`;

export const REQUEST_LIFECYCLE_PROBLEMS: SeedProblem[] = [
  {
    slug: "learn-sd-latency-budget",
    title: "Latency Budget Check",
    statement: `চলো-র rider অ্যাপে রবিবার সন্ধ্যায় request বেড়ে যায়, আর নুসরাত দেখে কিছু request ৩০০ ms-এর বাজেট ছাড়িয়ে যাচ্ছে। মাহিন বলল, প্রতিটা request-এর একটা latency বাজেট থাকে: আগে app সার্ভিসের নিজের কাজ, তারপর হয় cache থেকে উত্তর, নাহয় database থেকে। এখন প্রতিটা request-এর মোট সময় বের করে বলো সেটা SLO-র ভেতরে আছে কি না।

প্রথম লাইনে SLO মিলিসেকেন্ডে, দ্বিতীয় লাইনে \`Q\`। পরের \`Q\` লাইনে চারটি সংখ্যা: \`hit app cache db\`। \`hit\` এর মান 1 মানে cache path, 0 মানে database path। মোট সময় \`app + (hit ? cache : db)\`। মোট সময় SLO-র সমান বা কম হলে \`OK\`, বেশি হলে \`SLOW\` ছাপো।`,
    inputFormat: `প্রথম লাইনে একটি পূর্ণসংখ্যা \`SLO\`। দ্বিতীয় লাইনে \`Q\`। এরপর \`Q\` লাইন, প্রতিটিতে চারটি পূর্ণসংখ্যা \`hit\`, \`app\`, \`cache\`, \`db\`।`,
    outputFormat: `প্রতি request-এর জন্য এক লাইন: \`<total> OK\` অথবা \`<total> SLOW\`।`,
    constraints: `\`1 <= Q <= 100\`
\`0 <= hit <= 1\`
\`1 <= app, cache, db <= 5000\`
\`1 <= SLO <= 10000\``,
    editorial: `## ধারণা
একটা request কয় ধাপে কত সময় নেয়, তার যোগফলই তার latency। SLO মানে service level objective, অর্থাৎ সেই সময়ের ঊর্ধ্বসীমা। cache হিট হলে database-এ যেতে হয় না, তাই বাজেট অনেক কমে; মিস হলে পুরো database সময় যোগ হয়। বাজেট ভাঙছে কি না দেখার জন্য প্রতিটা request-এর path ধরে যোগফল বের করে SLO-র সাথে তুলনা করলেই হয়। বাস্তবে এই হিসাব দিয়েই ঠিক করা হয় কত cache hit rate দরকার বা কোন query-তে index বসানো জরুরি। এখানে দুটো path আলাদা, তাই একসাথে cache আর db যোগ করার প্রশ্নই আসে না।

## ধাপে ধাপে
1. প্রথমে \`SLO\` আর \`Q\` পড়ো।
2. প্রতিটি লাইন থেকে \`hit\`, \`app\`, \`cache\`, \`db\` নাও।
3. \`hit\` এর মান 1 হলে cache সময়, 0 হলে db সময় বেছে নাও।
4. \`total = app + chosen\` হিসাব করো।
5. \`total <= SLO\` হলে \`OK\`, নাহলে \`SLOW\` ছাপো।

\`\`\`python
${LATENCY_BUDGET_PY}\`\`\`

## কমপ্লেক্সিটি
সময় \`O(Q)\`, কারণ প্রতিটা request ঠিক একবার দেখা হয়। অতিরিক্ত মেমোরি \`O(1)\`।

## সাধারণ ভুল
- \`hit\` এর মান উল্টো ধরা — 1 মানে cache, 0 মানে database।
- SLO-র ঠিক সমান সময়কে \`SLOW\` ধরা — সমান হলে বাজেটের ভেতরেই আছে।
- cache আর db দুটোই যোগ করা — এক request-এ কেবল একটা path চলে।
- \`app\` সময় বাদ দেওয়া — প্রতিটা request-এ app সার্ভিসের কাজ লাগবেই।`,
    difficulty: "EASY",
    points: 100,
    timeLimitMs: 1000,
    memoryLimitMb: 256,
    tags: ["System Design", "Latency", "SLO"],
    tests: [
      {
        input: `200
2
1 40 25 180
0 40 25 180
`,
        expectedOutput: "65 OK\n220 SLOW\n",
        isSample: true,
      },
      {
        input: `150
2
1 50 20 100
0 50 20 100
`,
        expectedOutput: "70 OK\n150 OK\n",
        isSample: true,
      },
      {
        input: `300
1
0 100 5 200
`,
        expectedOutput: "300 OK\n",
        isSample: false,
      },
      {
        input: `80
3
1 20 10 90
0 20 10 90
1 60 10 5
`,
        expectedOutput: "30 OK\n110 SLOW\n70 OK\n",
        isSample: false,
      },
      {
        input: `250
1
1 120 40 400
`,
        expectedOutput: "160 OK\n",
        isSample: false,
      },
    ],
    referencePython: LATENCY_BUDGET_PY,
  },
  {
    slug: "learn-sd-napkin-math",
    title: "Napkin Math",
    statement: `চলো-র growth meeting-এ তাসনিম জিজ্ঞেস করল, পরের ঈদে কত সার্ভার লাগবে। মাহিন বলল অনুমানের জন্য ভয় পেতে হয় না, কাগজে-কলমে napkin math করলেই হয়। DAU, প্রতি ইউজারের request, peak factor আর এক সার্ভারের ধারণক্ষমতা জানা আছে। এখন গড় RPS, peak RPS, কত সার্ভার, দিনে কত write আর দিনে কত GB storage লাগবে বের করো।

হিসাব: দিনে 86400 সেকেন্ড। \`AVG_RPS = dau * req_per_user / 86400\`। \`PEAK_RPS\` হলো গড় RPS-এর সাথে peak factor গুণ করে ceiling। \`SERVERS\` হলো peak RPS-কে এক সার্ভারের RPS দিয়ে ভাগ করে ceiling। \`WRITES_PER_DAY\` হলো মোট request-এর write_percent ভাগ, floor। \`STORAGE_GB_DAY\` হলো এই write সংখ্যাকে bytes_per_write দিয়ে গুণ করে 1e9 দিয়ে ভাগ, দুই দশমিক পর্যন্ত।`,
    inputFormat: `একটি লাইনে ছয়টি পূর্ণসংখ্যা: \`dau req_per_user peak_factor server_rps write_percent bytes_per_write\`।`,
    outputFormat: `পাঁচটি লাইন:
\`AVG_RPS: <2dp>\`
\`PEAK_RPS: <ceil>\`
\`SERVERS: <ceil>\`
\`WRITES_PER_DAY: <floor>\`
\`STORAGE_GB_DAY: <2dp>\``,
    constraints: `\`1 <= dau <= 10^8\`
\`1 <= req_per_user <= 100\`
\`1 <= peak_factor <= 10\`
\`1 <= server_rps <= 10^6\`
\`0 <= write_percent <= 100\`
\`1 <= bytes_per_write <= 100000\`
\`dau * req_per_user * write_percent\` সব টেস্টে 100 দিয়ে নিঃশেষে বিভাজ্য, তাই write সংখ্যা পূর্ণসংখ্যা।`,
    editorial: `## ধারণা
Capacity planning-এর প্রথম ধাপ হলো অনুমান, আর অনুমানের ভাষা হলো RPS আর বাইট। দিনের মোট request-কে 86400 সেকেন্ড দিয়ে ভাগ করলে গড় load মেলে, কিন্তু লোড কখনো সমান থাকে না; সন্ধ্যায় বা campaign চলাকালীন কয়েক গুণ বাড়ে। তাই গড়ের সাথে peak factor গুণ করে peak ধরা হয়, নাহলে launch-এর দিনেই সার্ভার হাল ছেড়ে দেবে। এরপর এক সার্ভারের ধারণক্ষমতা দিয়ে ভাগ করলে server সংখ্যা আসে, আর write শতাংশ দিয়ে storage-এর দৈনিক বৃদ্ধি। সব হিসাব একই এককে করার অভ্যাসটাই আসল শিক্ষা।

## ধাপে ধাপে
1. ছয়টি সংখ্যা পড়ো।
2. \`avg = dau * req_per_user / 86400\` বের করো। পূর্ণসংখ্যার ভাগে ভুল কমাতে ceiling আলাদাভাবে integer arithmetic দিয়ে করো।
3. \`peak = ceil(dau * req_per_user * peak_factor / 86400)\`।
4. \`servers = ceil(peak / server_rps)\`।
5. \`writes = floor(dau * req_per_user * write_percent / 100)\`।
6. \`storage = writes * bytes_per_write / 1e9\`, 1 GB = 1e9 bytes ধরে।
7. পাঁচটা লাইন নির্দিষ্ট ফরম্যাটে ছাপো, AVG আর STORAGE দুই দশমিক পর্যন্ত।

\`\`\`python
${NAPKIN_MATH_PY}\`\`\`

## কমপ্লেক্সিটি
সময় আর মেমোরি দুটোই \`O(1)\`; কেবল কয়েকটা গুণ, ভাগ আর ceiling।

## সাধারণ ভুল
- 86400-এর জায়গায় 24 বা 1000 দিয়ে ভাগ করা — RPS মানে per second, তাই দিনে 86400 সেকেন্ড।
- ceiling না নিয়ে floor করা — আধা সার্ভার চালানো যায় না, তাই উপরে গোল করতে হয়।
- \`write_percent\` কে ভগ্নাংশ ধরা — এখানে 0 থেকে 100 পর্যন্ত পূর্ণসংখ্যা, তাই 100 দিয়ে ভাগ করতে হয়।
- 1 GB = 1024^3 ধরা — এই সমস্যায় 1 GB = 1e9 bytes ধরা হয়েছে।
- peak factor গুণ করতে ভুলে যাওয়া — গড় load দিয়ে সার্ভার মাপলে peak-এ ধস নামবে।`,
    difficulty: "MEDIUM",
    points: 200,
    timeLimitMs: 1000,
    memoryLimitMb: 256,
    tags: ["System Design", "Capacity Planning", "Estimation"],
    tests: [
      {
        input: `100000 20 3 500 5 2000
`,
        expectedOutput: "AVG_RPS: 23.15\nPEAK_RPS: 70\nSERVERS: 1\nWRITES_PER_DAY: 100000\nSTORAGE_GB_DAY: 0.20\n",
        isSample: true,
      },
      {
        input: `1000000 30 4 800 10 1200
`,
        expectedOutput: "AVG_RPS: 347.22\nPEAK_RPS: 1389\nSERVERS: 2\nWRITES_PER_DAY: 3000000\nSTORAGE_GB_DAY: 3.60\n",
        isSample: true,
      },
      {
        input: `50000 10 2 200 20 500
`,
        expectedOutput: "AVG_RPS: 5.79\nPEAK_RPS: 12\nSERVERS: 1\nWRITES_PER_DAY: 100000\nSTORAGE_GB_DAY: 0.05\n",
        isSample: false,
      },
      {
        input: `200000 12 5 1000 25 800
`,
        expectedOutput: "AVG_RPS: 27.78\nPEAK_RPS: 139\nSERVERS: 1\nWRITES_PER_DAY: 600000\nSTORAGE_GB_DAY: 0.48\n",
        isSample: false,
      },
      {
        input: `86400 10 6 100 4 2500
`,
        expectedOutput: "AVG_RPS: 10.00\nPEAK_RPS: 60\nSERVERS: 1\nWRITES_PER_DAY: 34560\nSTORAGE_GB_DAY: 0.09\n",
        isSample: false,
      },
    ],
    referencePython: NAPKIN_MATH_PY,
  },
  {
    slug: "learn-sd-availability-math",
    title: "Availability Math",
    statement: `চলো-র payment flow তিনটা সার্ভিসকে সিরিয়ালি ডাকে, আর প্রতিটার availability 99.9% হলেও মোট availability কমে যায়। তাসনিম জানতে চায়, সিরিয়াল চেইনের availability কত, আর প্রতিটা সার্ভিসে কয়েকটা replica রাখলে সেটা কত দাঁড়ায়।

প্রথমে \`N\` সিরিয়াল component-এর availability গুণ করে \`SERIAL\` বের করো। এরপর \`M\` সার্ভিসের প্রতিটির \`a k\` নাও, যেখানে \`a\` এক instance-এর availability আর \`k\` replica সংখ্যা। একটা সার্ভিসের কার্যকর availability \`1 - (1 - a)^k\`, আর সব সার্ভিস গুণ করলে \`REDUNDANT\` পাওয়া যায়। শেষে এই redundant availability-কে এক বছরের 525600 মিনিট দিয়ে গুণ করে \`UPTIME_MIN_YEAR\` বের করো।`,
    inputFormat: `প্রথম লাইনে \`N\`। পরের \`N\` লাইনে প্রতিটি সিরিয়াল component-এর availability, দশমিক সংখ্যা হিসেবে। এরপর \`M\`। পরের \`M\` লাইনে দুটি সংখ্যা \`a k\`।`,
    outputFormat: `তিনটি লাইন:
\`SERIAL: <2dp>%\`
\`REDUNDANT: <2dp>%\`
\`UPTIME_MIN_YEAR: <2dp>\``,
    constraints: `\`1 <= N, M <= 10\`
\`0.9 <= a <= 1.0\` প্রতিটি availability-র জন্য
\`1 <= k <= 5\`
উত্তর দুই দশমিক পর্যন্ত।`,
    editorial: `## ধারণা
সিরিয়াল নির্ভরতায় সব ধাপ একসাথে কাজ করতে হয়, তাই availability গুণ হয়: 99.9% আর 99.5% মিলে 99.4%-এর কিছু, অর্থাৎ ঝুঁকি যোগ হয়। Redundancy উল্টো পথে চলে: একটা instance ব্যর্থ হওয়ার সম্ভাবনা \`1 - a\`, আর \`k\` টা একসাথে ব্যর্থ হতে হলে সবগুলোকেই ব্যর্থ হতে হয়, সম্ভাবনা \`(1 - a)^k\`। তাই অন্তত একটা চালু থাকার সম্ভাবনা \`1 - (1 - a)^k\`। এই দুই নিয়ম মিলিয়েই আসল সিস্টেমের availability বের করা হয়। বার্ষিক downtime বোঝার জন্য 525600 মিনিট দিয়ে গুণ করলে সংখ্যাটা বাস্তব হয়ে ওঠে।

## ধাপে ধাপে
1. \`N\` পড়ে প্রতিটি availability গুণ করতে থাকো, এটাই \`SERIAL\`।
2. \`M\` পড়ে প্রতিটি \`a k\` নাও।
3. প্রতি সার্ভিসে \`1 - (1 - a)^k\` হিসাব করে সেগুলো গুণ করো, এটাই \`REDUNDANT\`।
4. \`SERIAL * 100\` আর \`REDUNDANT * 100\` দুই দশমিকসহ শতাংশ হিসেবে ছাপো।
5. \`REDUNDANT * 525600\` দুই দশমিকসহ \`UPTIME_MIN_YEAR\` হিসেবে ছাপো। এখানে redundant মানটাই বছরের মোট availability।

\`\`\`python
${AVAILABILITY_MATH_PY}\`\`\`

## কমপ্লেক্সিটি
সময় \`O(N + M)\`, প্রতিটা ইনপুট একবার পড়া হয়। মেমোরি \`O(1)\`।

## সাধারণ ভুল
- \`(1 - a)^k\` কেই availability ভাবা — এটা ব্যর্থ হওয়ার সম্ভাবনা, availability হলো \`1\` বিয়োগ এটা।
- সিরিয়াল ধাপ আর replica গুলিয়ে ফেলা — সিরিয়ালে গুণ, replica-তে \`1 - (1 - a)^k\`।
- শতাংশে নেওয়ার সময় 100 গুণ করতে ভুলে যাওয়া, অথবা uptime-এ আবার 100 গুণ করা।
- বছরে 365 দিন ধরে 525600 মিনিটের বদলে 52560 লিখে ফেলা।
- প্রতি সার্ভিসের \`k\` আলাদা, অথচ একটা সার্ভিসের \`k\` সব জায়গায় বসিয়ে দেওয়া।`,
    difficulty: "MEDIUM",
    points: 200,
    timeLimitMs: 1000,
    memoryLimitMb: 256,
    tags: ["System Design", "Availability", "Reliability"],
    tests: [
      {
        input: `2
0.999 0.995
1
0.99 2
`,
        expectedOutput: "SERIAL: 99.40%\nREDUNDANT: 99.99%\nUPTIME_MIN_YEAR: 525547.44\n",
        isSample: true,
      },
      {
        input: `1
0.9999
2
0.99 2
0.95 2
`,
        expectedOutput: "SERIAL: 99.99%\nREDUNDANT: 99.74%\nUPTIME_MIN_YEAR: 524233.57\n",
        isSample: true,
      },
      {
        input: `3
0.999 0.999 0.99
1
0.9 2
`,
        expectedOutput: "SERIAL: 98.80%\nREDUNDANT: 99.00%\nUPTIME_MIN_YEAR: 520344.00\n",
        isSample: false,
      },
      {
        input: `1
0.98
1
0.98 2
`,
        expectedOutput: "SERIAL: 98.00%\nREDUNDANT: 99.96%\nUPTIME_MIN_YEAR: 525389.76\n",
        isSample: false,
      },
      {
        input: `2
0.998 0.99
2
0.9 2
0.8 2
`,
        expectedOutput: "SERIAL: 98.80%\nREDUNDANT: 95.04%\nUPTIME_MIN_YEAR: 499530.24\n",
        isSample: false,
      },
    ],
    referencePython: AVAILABILITY_MATH_PY,
  },
];
