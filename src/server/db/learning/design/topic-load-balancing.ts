import type { SeedProblem } from "../../seed-problems";

const WEIGHTED_RR_PY = `import sys


def main():
    data = sys.stdin.read().split()
    pos = 0
    n = int(data[pos])
    pos += 1
    names = []
    weights = []
    total = 0
    for _ in range(n):
        names.append(data[pos])
        weights.append(int(data[pos + 1]))
        total += weights[-1]
        pos += 2
    q = int(data[pos])
    current = [0] * n
    out = []
    for _ in range(q):
        for i in range(n):
            current[i] += weights[i]
        best = 0
        for i in range(1, n):
            if current[i] > current[best]:
                best = i
        current[best] -= total
        out.append(names[best])
    print(" ".join(out))


main()
`;

const LEAST_CONNECTIONS_PY = `import sys
import heapq


def main():
    data = sys.stdin.read().split()
    pos = 0
    n = int(data[pos])
    pos += 1
    names = data[pos:pos + n]
    pos += n
    q = int(data[pos])
    pos += 1
    active = [0] * n
    ending = []
    out = []
    for _ in range(q):
        t = int(data[pos])
        duration = int(data[pos + 1])
        pos += 2
        while ending and ending[0][0] <= t:
            _, index = heapq.heappop(ending)
            active[index] -= 1
        best = 0
        for i in range(1, n):
            if active[i] < active[best]:
                best = i
        active[best] += 1
        heapq.heappush(ending, (t + duration, best))
        out.append(names[best])
    for line in out:
        print(line)


main()
`;

const TOKEN_BUCKET_PY = `import sys


def main():
    data = sys.stdin.read().split()
    capacity = int(data[0])
    rate = int(data[1])
    q = int(data[2])
    pos = 3
    tokens = capacity * 1000
    last = 0
    out = []
    for _ in range(q):
        needed = int(data[pos])
        t = int(data[pos + 1])
        pos += 2
        tokens = min(capacity * 1000, tokens + rate * (t - last))
        last = t
        if tokens >= needed * 1000:
            tokens -= needed * 1000
            out.append(f"ALLOW {tokens // 1000}")
        else:
            out.append(f"DENY {tokens // 1000}")
    for line in out:
        print(line)


main()
`;

export const LOAD_BALANCING_PROBLEMS: SeedProblem[] = [
  {
    slug: "learn-sd-weighted-round-robin",
    title: "Weighted Round Robin",
    statement: `চলো-র তিনটা API সার্ভার সমান শক্তির নয়: বড় মেশিনে বেশি request নিতে পারে। নুসরাত চায় request গুলো weight অনুযায়ী ভাগ হোক, কিন্তু একই সার্ভার পরপর অনেকবার না পড়ুক। মাহিন nginx-এর smooth weighted round-robin দেখাল: প্রতি round-এ প্রতিটা সার্ভারের current মানে তার weight যোগ হয়, তারপর যে সার্ভারের current সবচেয়ে বেশি সে request পায়; সমান হলে আগের index জেতে। এরপর সেই সার্ভারের current থেকে সব weight-এর যোগফল বিয়োগ হয়।

এখন \`Q\` টা request-এর জন্য কোন সার্ভার বেছে নেওয়া হবে, সেই নামগুলো ক্রমে ছাপো।`,
    inputFormat: `প্রথম লাইনে \`N\`। পরের \`N\` লাইনে \`name weight\`। এরপর একটি লাইনে \`Q\`।`,
    outputFormat: `এক লাইনে বেছে নেওয়া সার্ভারের নামগুলো স্পেস দিয়ে আলাদা করে ক্রমে ছাপো।`,
    constraints: `\`1 <= N <= 10\`
\`1 <= weight <= 100\`
\`1 <= Q <= 1000\`
সার্ভারের নাম ছোট হাতের অক্ষর, সংখ্যা আর \`-\` দিয়ে গঠিত এবং অনন্য।`,
    editorial: `## ধারণা
সাধারণ weighted round-robin-এ একই সার্ভার পরপর weight সংখ্যকবার আসে, তাই বড় সার্ভার একসাথে অনেক request পায় আর ছোটগুলো তখন বসে থাকে। Smooth weighted round-robin এই ঝাঁকুনি মেটায়: প্রতিটা সার্ভারের একটা চলমান current স্কোর থাকে, প্রতি ধাপে নিজের weight যোগ করে, সবচেয়ে বেশি স্কোরের সার্ভার request পায়, তারপর তার স্কোর থেকে মোট weight বিয়োগ করে। ফলে request গুলো weight অনুপাতে ছড়িয়ে যায়, কোনো সার্ভার পরপর অনেকবার পড়ে না। nginx-এর \`upstream\` ব্লকেও এই হিসাবই চলে।

## ধাপে ধাপে
1. \`N\` পড়ে প্রতিটা সার্ভারের নাম, weight আর মোট weight রাখো।
2. \`current\` অ্যারে শূন্য দিয়ে শুরু করো।
3. প্রতিটি request-এ সব সার্ভারের \`current[i]\` এ \`weight[i]\` যোগ করো।
4. সবচেয়ে বড় \`current\` খোঁজো; সমান হলে সবচেয়ে ছোট index রাখো, কারণ তুলনা কেবল তখনই বদলায় যখন মান কঠোরভাবে বড়।
5. নির্বাচিত সার্ভারের নাম লিখে রাখো এবং তার \`current\` থেকে মোট weight বিয়োগ করো।
6. সব request শেষে নামগুলো এক লাইনে স্পেস দিয়ে ছাপো।

\`\`\`python
${WEIGHTED_RR_PY}\`\`\`

## কমপ্লেক্সিটি
প্রতি request-এ সব সার্ভার দেখা হয়, তাই সময় \`O(N * Q)\`। মেমোরি \`O(N)\`।

## সাধারণ ভুল
- আগের current যোগ না করে শুধু weight দেখে বাছা — তাতে smooth-ness হারিয়ে যায়।
- টাই হলে বড় index নেওয়া — নিয়মে আগের index জেতে।
- current থেকে মোট weight বাদ দিতে ভুলে যাওয়া — তখন একই সার্ভার বারবার জিতে যাবে।
- weight-এর যোগফল আলাদা না রেখে প্রতিবার নতুন করে যোগ করা, যদিও ফল একই; ভুল হওয়ার ঝুঁকি বাড়ে।
- এক লাইনের বদলে প্রতি নাম আলাদা লাইনে ছাপা — ফরম্যাট ভেঙে যাবে।`,
    difficulty: "MEDIUM",
    points: 200,
    timeLimitMs: 1000,
    memoryLimitMb: 256,
    tags: ["System Design", "Load Balancing", "Round Robin"],
    tests: [
      { input: `3
api1 5
api2 1
api3 1
7
`,
        expectedOutput: "api1 api1 api2 api1 api3 api1 api1\n",
        isSample: true },
      { input: `2
web-a 1
web-b 1
4
`,
        expectedOutput: "web-a web-b web-a web-b\n",
        isSample: true },
      { input: `1
only 3
3
`,
        expectedOutput: "only only only\n",
        isSample: false },
      { input: `2
a 2
b 3
5
`,
        expectedOutput: "b a b a b\n",
        isSample: false },
      { input: `4
a 1
b 2
c 1
d 2
6
`,
        expectedOutput: "b d a c b d\n",
        isSample: false },
    ],
    referencePython: WEIGHTED_RR_PY,
  },
  {
    slug: "learn-sd-least-connections",
    title: "Least Connections",
    statement: `চলো-র প্রতিটা request সমান সময় নেয় না: কেউ 10 ms-এ ফুরায়, কেউ 100 ms ধরে চলে। শুধু পালা করে দিলে এমন সার্ভারে request পড়তে পারে, যেখানে আগের ভারী request এখনো চলছে। তাই মাহিন least-connections নিয়ম শিখাল: request আসার সময় যেসব request শেষ হয়ে গেছে সেগুলো আগে সরাও, তারপর যে সার্ভারে এই মুহূর্তে active request সবচেয়ে কম সেখানে নতুন request দাও; সমান হলে আগের index বেছে নাও।

প্রতিটা সার্ভারের নাম ছাপো যে সার্ভারটা ওই request পেল। ধরো, request গুলো সময় অনুযায়ী সাজানো এবং \`t\` কখনো কমে না।`,
    inputFormat: `প্রথম লাইনে \`N\`। পরের \`N\` লাইনে একটা একটা সার্ভারের নাম। এরপর \`Q\`। পরের \`Q\` লাইনে \`t duration\` — request আসার সময় (ms) আর কত সময় ধরে চলবে।`,
    outputFormat: `প্রতি request-এর জন্য এক লাইন: যে সার্ভার request পেল তার নাম।`,
    constraints: `\`1 <= N <= 10\`
\`1 <= Q <= 1000\`
\`0 <= t <= 10^6\`, \`1 <= duration <= 10^5\`
\`t\` অ-হ্রাসমান (non-decreasing)।`,
    editorial: `## ধারণা
Least-connections লোড ব্যালান্সার সার্ভারের সংখ্যা নয়, বর্তমান কাজের চাপ দেখে সিদ্ধান্ত নেয়। একটা ধীর request অনেকক্ষণ একটা slot দখল করে রাখে, তাই যেখানে সবচেয়ে কম request চলছে সেখানে নতুনটা পাঠানো মানে কাজ সমানভাবে ভাগ হওয়া। বাস্তবে করতে হয় দুটো কাজ: সময় \`t\` এ পৌঁছে যেসব request শেষ হয়েছে সেগুলোর গণনা কমানো, আর active সংখ্যা সবচেয়ে কম এমন সার্ভার খোঁজা। শেষ হওয়ার সময়গুলো একটা min-heap-এ রাখলে প্রতিটা request একবারই সরানো হয়, তাই ব্যয় কম। এখানে সার্ভার সংখ্যা ছোট, তাই সব সার্ভার স্ক্যান করলেও চলে।

## ধাপে ধাপে
1. \`N\` আর নামগুলো পড়ো।
2. প্রতিটা সার্ভারের জন্য \`active\` গণনা শূন্য করো, আর শেষ হওয়ার সময়ের জন্য একটা min-heap খোলো।
3. প্রতিটি request-এ \`t\` আর \`duration\` নাও।
4. heap-এর শীর্ষে যেসব request-এর শেষ সময় \`<= t\`, সেগুলো সরিয়ে সেই সার্ভারের \`active\` এক কমাও। একই সময়ে শেষ হওয়া একাধিক request থাকতে পারে।
5. সবচেয়ে কম \`active\` সার্ভার বাছো; সমান হলে সবচেয়ে ছোট index, কারণ তুলনা কেবল কঠোরভাবে কম হলে বদলায়।
6. নির্বাচিত সার্ভারের \`active\` এক বাড়াও, \`t + duration\` heap-এ ঢোকাও, নামটা আউটপুটে রাখো।
7. শেষে প্রতি লাইনে একটা নাম ছাপো।

\`\`\`python
${LEAST_CONNECTIONS_PY}\`\`\`

## কমপ্লেক্সিটি
সময় \`O(Q log Q + N * Q)\`, কারণ প্রতিটা request একবার heap-এ ঢোকে ও বেরোয় এবং প্রতি request-এ \`N\` সার্ভার স্ক্যান হয়। মেমোরি \`O(N + Q)\`।

## সাধারণ ভুল
- \`<= t\` এর বদলে \`< t\` ধরা — ঠিক \`t\` এ শেষ হওয়া request আর active নয়।
- একই সময়ে একাধিক request শেষ হলে কেবল একটাকে সরানো।
- টাই হলে বড় index নেওয়া — নিয়মে আগের index জেতে।
- heap-এ শুধু শেষ সময় রাখা, সার্ভারের index না রাখা — তখন গণনা কমানো যায় না।
- input-এর ক্রম না ধরে সময় অনুযায়ী নিজে সাজানো — এখানে ইনপুট আগেই সাজানো।`,
    difficulty: "MEDIUM",
    points: 200,
    timeLimitMs: 1000,
    memoryLimitMb: 256,
    tags: ["System Design", "Load Balancing", "Scheduling"],
    tests: [
      { input: `2
api1
api2
4
0 100
10 50
70 30
100 20
`,
        expectedOutput: "api1\napi2\napi2\napi1\n",
        isSample: true },
      { input: `3
a
b
c
3
0 10
0 10
0 10
`,
        expectedOutput: "a\nb\nc\n",
        isSample: true },
      { input: `2
a
b
3
0 10
0 10
0 10
`,
        expectedOutput: "a\nb\na\n",
        isSample: false },
      { input: `3
x
y
z
5
0 30
0 10
5 10
15 5
40 5
`,
        expectedOutput: "x\ny\nz\ny\nx\n",
        isSample: false },
      { input: `2
x
y
4
0 5
5 5
10 5
15 5
`,
        expectedOutput: "x\nx\nx\nx\n",
        isSample: false },
    ],
    referencePython: LEAST_CONNECTIONS_PY,
  },
  {
    slug: "learn-sd-token-bucket",
    title: "Token Bucket",
    statement: `বিজয় দিবসের campaign-এ চলো-র public API-তে একই IP থেকে হাজার হাজার request আসছে। নুসরাত চায় burst সামলাতে পারে এমন rate limit: একটা বালতিতে টোকেন জমে, প্রতি সেকেন্ডে কিছু টোকেন যোগ হয়, আর প্রতিটা request কিছু টোকেন খায়। বালতি শুরুতে পুরো ভরা থাকে।

টোকেন fractional হতে পারে, তাই সব হিসাব milli-token-এ করো: \`capacity * 1000\`, প্রতি elapsed ms-এ \`refill_per_sec * elapsed_ms\` যোগ, দরকার \`needed * 1000\`। যোগ করার পর বালতি \`capacity * 1000\` ছাড়াবে না। টোকেন যথেষ্ট থাকলে request allowed, টোকেন বিয়োগ করো; নাহলে denied, টোকেন অপরিবর্তিত থাকে।`,
    inputFormat: `প্রথম লাইনে \`capacity refill_per_sec\`। দ্বিতীয় লাইনে \`Q\`। পরের \`Q\` লাইনে \`needed t_ms\`; \`t_ms\` অ-হ্রাসমান এবং প্রথম request-এর \`t_ms\` শূন্য নাও হতে পারে।`,
    outputFormat: `প্রতি request-এর জন্য এক লাইন: \`ALLOW <tokens>\` অথবা \`DENY <tokens>\`, যেখানে tokens হলো সিদ্ধান্তের পরে বালতিতে থাকা পূর্ণ টোকেনের সংখ্যা (milli-token-কে 1000 দিয়ে ভাগ করে floor)।`,
    constraints: `\`1 <= capacity <= 1000\`
\`1 <= refill_per_sec <= 1000\`
\`1 <= Q <= 1000\`
\`1 <= needed <= capacity\`
\`0 <= t_ms <= 10^7\`, অ-হ্রাসমান।`,
    editorial: `## ধারণা
Token bucket দুটো জিনিস একসাথে দেয়: গড় rate সীমা আর ছোট burst অনুমতি। বালতির আকারই বলে দেয় একসাথে সর্বোচ্চ কত request যেতে পারে, আর refill rate বলে দেয় দীর্ঘমেয়াদে গতি কত। বালতি ভরা থাকলে হঠাৎ 20 টা request চলে যেতে পারে, কিন্তু তারপর rate-এ আটকে যায়। এখানে টোকেন পূর্ণসংখ্যা নয়, কারণ 2.5 টোকেন/সেকেন্ডের মতো rate-ও হতে পারে। তাই milli-token ব্যবহার করা হয়: এক টোকেন = 1000 milli-token। মজার ব্যাপার, rate টোকেন/সেকেন্ড আর সময় মিলিসেকেন্ডে নিলে \`rate * elapsed_ms\` সরাসরি milli-token দেয়, আলাদা করে 1000 দিয়ে ভাগ করতে হয় না।

## ধাপে ধাপে
1. \`capacity\` আর \`refill_per_sec\` পড়ো, \`tokens = capacity * 1000\` দিয়ে শুরু করো, \`last = 0\` রাখো।
2. প্রতিটি request-এ \`needed\` আর \`t\` নাও।
3. \`tokens = min(capacity * 1000, tokens + rate * (t - last))\` — আগের request থেকে এতটুকু সময়ে যা জমেছে তা যোগ করো, তবে বালতির বেশি নয়।
4. \`last = t\` করো।
5. \`tokens >= needed * 1000\` হলে টোকেন বিয়োগ করে \`ALLOW\`, নাহলে কিছু না বিয়োগ করে \`DENY\`।
6. দুটো ক্ষেত্রেই বাকি টোকেনের floor(\`tokens / 1000\`) ছাপো।

\`\`\`python
${TOKEN_BUCKET_PY}\`\`\`

## কমপ্লেক্সিটি
সময় \`O(Q)\`, প্রতিটা request একবার প্রসেস হয়। মেমোরি \`O(1)\`।

## সাধারণ ভুল
- refill-এ 1000 দিয়ে গুণ বা ভাগ করা — \`rate\` টোকেন/সেকেন্ড আর \`elapsed_ms\` মিলেই milli-token আসে।
- বালতির উপরে টোকেন জমতে দেওয়া — \`capacity * 1000\` এ cap করতে হয়।
- deny করার সময়ও টোকেন বিয়োগ করা — তাতে ভুল হিসাব হয়, deny-তে বালতি অপরিবর্তিত থাকে।
- \`last\` আপডেট না করা — পরের request-এ পুরো সময়টাই আবার যোগ হয়ে যাবে।
- শেষ টোকেন ভগ্নাংশ হিসেবে ছাপা — আউটপুটে floor করা পূর্ণ টোকেন চায়।`,
    difficulty: "MEDIUM",
    points: 200,
    timeLimitMs: 1000,
    memoryLimitMb: 256,
    tags: ["System Design", "Rate Limiting", "Token Bucket"],
    tests: [
      { input: `10 2
4
10 0
1 500
1 500
1 1500
`,
        expectedOutput: "ALLOW 0\nALLOW 0\nDENY 0\nALLOW 1\n",
        isSample: true },
      { input: `5 1
3
5 0
3 1000
3 3000
`,
        expectedOutput: "ALLOW 0\nDENY 1\nALLOW 0\n",
        isSample: true },
      { input: `2 10
4
1 0
1 50
1 100
1 100
`,
        expectedOutput: "ALLOW 1\nALLOW 0\nALLOW 0\nDENY 0\n",
        isSample: false },
      { input: `3 1
4
1 0
1 0
1 0
1 0
`,
        expectedOutput: "ALLOW 2\nALLOW 1\nALLOW 0\nDENY 0\n",
        isSample: false },
      { input: `4 2
4
4 0
2 500
1 1000
2 2000
`,
        expectedOutput: "ALLOW 0\nDENY 1\nALLOW 1\nALLOW 1\n",
        isSample: false },
    ],
    referencePython: TOKEN_BUCKET_PY,
  },
];
