import type { SeedProblem } from "../../seed-problems";

const RETRY_BACKOFF_PY = `import sys


def main():
    data = sys.stdin.read().split()
    base, max_ms, attempts, jitter = map(int, data[:4])
    delays = []
    for i in range(attempts):
        delay = base * (2 ** i)
        if delay > max_ms:
            delay = max_ms
        if jitter:
            half = delay // 2
            delay = half + (half * ((i * 37) % 100)) // 100
        delays.append(delay)
    print(" ".join(str(d) for d in delays))
    print(f"TOTAL: {sum(delays)}")


main()
`;

const IDEMPOTENCY_PY = `import sys


def main():
    data = sys.stdin.read().split()
    q = int(data[0])
    pos = 1
    seen = set()
    total = 0
    out = []
    for _ in range(q):
        kind = data[pos]
        payment_id = data[pos + 1]
        pos += 2
        amount = 0
        if kind == "PAY":
            amount = int(data[pos])
            pos += 1
        if payment_id in seen:
            out.append(f"DUPLICATE {payment_id}")
            continue
        seen.add(payment_id)
        total += amount
        out.append(f"PROCESSED {payment_id}")
    out.append(f"TOTAL: {total}")
    print("\\n".join(out))


main()
`;

const QUEUE_WORKERS_PY = `import sys


def main():
    data = sys.stdin.read().split()
    workers = int(data[0])
    q = int(data[1])
    pos = 2
    free = [0] * workers
    out = []
    makespan = 0
    for _ in range(q):
        arrival = int(data[pos])
        duration = int(data[pos + 1])
        pos += 2
        pick = 0
        for i in range(1, workers):
            if free[i] < free[pick]:
                pick = i
        start = arrival if arrival > free[pick] else free[pick]
        finish = start + duration
        free[pick] = finish
        if finish > makespan:
            makespan = finish
        out.append(f"{pick} {finish}")
    out.append(f"MAKESPAN: {makespan}")
    print("\\n".join(out))
    print(f"THROUGHPUT: {q / makespan:.2f}")


main()
`;

export const ASYNC_QUEUE_PROBLEMS: SeedProblem[] = [
  {
    slug: "learn-sd-retry-backoff",
    title: "Retry Backoff Schedule",
    statement: `রাইড শেষ হওয়ার পর receipt email পাঠানোর job ব্যর্থ হলো। তাসনিম বলল, সাথে সাথে আবার চেষ্টা করলে ভাঙা mail সার্ভার আরও চাপে পড়বে। তাই মাহিন exponential backoff চাইল: প্রতিটা attempt-এ অপেক্ষার সময় দ্বিগুণ হবে, একটা ছাদের নিচে থাকবে, আর একটু jitter মিশিয়ে দেওয়া হবে যাতে সব worker একসাথে আবার আক্রমণ না করে।

প্রথম attempt-এর নম্বর \`i = 0\`। সীমা মেনে delay \`d = min(max_ms, base_ms * 2^i)\`। \`jitter\` এর মান 0 হলে \`d\`-ই চূড়ান্ত। 1 হলে \`d = d//2 + (d//2 * ((i * 37) % 100))//100\`, অর্থাৎ delay-এর অর্ধেকের মধ্যে থেকে নির্দিষ্ট হারে বাড়তি অংশ যোগ হয়। সব attempt-এর delay এক লাইনে space দিয়ে ছাপো, শেষে যোগফল।`,
    inputFormat: `একটি লাইনে চারটি পূর্ণসংখ্যা: \`base_ms max_ms attempts jitter\`। \`jitter\` এর মান 0 অথবা 1।`,
    outputFormat: `প্রথম লাইনে \`attempts\` টা delay space দিয়ে আলাদা করে।
দ্বিতীয় লাইনে \`TOTAL: <sum>\`।`,
    constraints: `\`1 <= base_ms <= 10000\`
\`base_ms <= max_ms <= 600000\`
\`1 <= attempts <= 10\`
\`0 <= jitter <= 1\``,
    editorial: `## ধারণা
কোনো downstream সার্ভিস সাময়িকভাবে ব্যর্থ হলে সাথে সাথে retry করলে সে আরও চাপে পড়ে, আর সব client একসাথে চেষ্টা করলে thundering herd তৈরি হয়। Exponential backoff এই সমস্যার সহজ সমাধান: প্রথমে কম অপেক্ষা, পরে দ্বিগুণ, শেষে একটা ছাদে থেমে যাওয়া। ছাদ না থাকলে ২-এর ঘাতে সংখ্যাটা দ্রুত বিশাল হয়ে যায়, তাই \`min(max_ms, ...)\` জরুরি।

Jitter যোগ করা হয় যাতে একই সময়ে ব্যর্থ হওয়া হাজারো worker একই মুহূর্তে আবার না আসে। এখানে jitter এলোমেলো নয়, বরং attempt নম্বর দিয়ে নির্দিষ্টভাবে হিসাব করা, যাতে প্রতিবার একই আসে। মনে রাখো, jitter সীমা বসানোর পরে প্রয়োগ হয়; নাহলে ছাদ ভেঙে যাবে।

## ধাপে ধাপে
1. \`base_ms\`, \`max_ms\`, \`attempts\`, \`jitter\` পড়ো।
2. \`i = 0\` থেকে \`attempts - 1\` পর্যন্ত ঘুরো।
3. \`d = base_ms * 2^i\` হিসাব করো, তারপর \`max_ms\` ছাড়ালে \`d = max_ms\` করো।
4. \`jitter == 1\` হলে \`half = d // 2\` নিয়ে \`d = half + (half * ((i * 37) % 100)) // 100\` করো।
5. Delay-টা তালিকায় রাখো।
6. তালিকাটা space দিয়ে ছাপো, তারপর \`TOTAL\` লাইনে যোগফল দাও।

\`\`\`python
${RETRY_BACKOFF_PY}\`\`\`

## কমপ্লেক্সিটি
সময় \`O(attempts)\`, মেমোরি \`O(attempts)\`। \`attempts\` সর্বোচ্চ 10, তাই হিসাব কার্যত ধ্রুবক।

## সাধারণ ভুল
- \`i\` কে 1 থেকে শুরু করা, তখন প্রথম delay-ই দ্বিগুণ হয়ে যায়।
- jitter আগে দিয়ে পরে ছাদ বসানো, তাতে \`max_ms\` ছাড়িয়ে যেতে পারে।
- পূর্ণসংখ্যার ভাগের ক্রম বদলানো, যেমন \`half * p // 100\` এর বদলে \`half * (p // 100)\` লিখে ফেলা।
- \`TOTAL\`-এ jitter-এর আগের delay যোগ করা।
- delay লাইনে কমা বা নতুন লাইন দেওয়া, অথচ ফরম্যাট চায় space।`,
    difficulty: "MEDIUM",
    points: 200,
    timeLimitMs: 1000,
    memoryLimitMb: 256,
    tags: ["System Design", "Retry", "Backoff"],
    tests: [
      {
        input: `100 1000 5 0
`,
        expectedOutput: "100 200 400 800 1000\nTOTAL: 2500\n",
        isSample: true,
      },
      {
        input: `200 2000 4 1
`,
        expectedOutput: "100 274 696 888\nTOTAL: 1958\n",
        isSample: true,
      },
      {
        input: `50 300 6 0
`,
        expectedOutput: "50 100 200 300 300 300\nTOTAL: 1250\n",
        isSample: false,
      },
      {
        input: `10 100 3 1
`,
        expectedOutput: "5 13 34\nTOTAL: 52\n",
        isSample: false,
      },
      {
        input: `1000 60000 3 0
`,
        expectedOutput: "1000 2000 4000\nTOTAL: 7000\n",
        isSample: false,
      },
    ],
    referencePython: RETRY_BACKOFF_PY,
  },
  {
    slug: "learn-sd-idempotency",
    title: "Idempotent Payment Retry",
    statement: `চলো-র payment gateway মোবাইল অ্যাপ থেকে একই বুকিং দুইবার পাঠায়, কারণ প্রথম response টাইমআউট হয়ে গিয়েছিল। ফলাফল: ইউজারের অ্যাকাউন্ট থেকে দুইবার টাকা কাটা যায়। মাহিন বলল, প্রতিটা payment-এর সাথে একটা idempotency key পাঠাও, আর সার্ভার প্রথমবার ছাড়া বাকি সব attempt চুপচাপ ফিরিয়ে দিক।

প্রথম লাইনে \`Q\`। এরপর \`Q\` টা event, প্রতিটা \`PAY id amount\` অথবা \`RETRY id\`। \`PAY\` এলে ওই \`id\` আগে দেখা না গেলে \`PROCESSED id\` ছাপো আর \`amount\` যোগ করো; আগে দেখা গেলে \`DUPLICATE id\` ছাপো। \`RETRY\` মানে একই payment আবার পাঠানো; \`id\` নতুন হলে সেটাও প্রথমবার হিসেবে ধরা হয়, কিন্তু সাথে amount নেই তাই \`TOTAL\`-এ কিছু যোগ হয় না। শেষে \`TOTAL\` ছাপো।`,
    inputFormat: `প্রথম লাইনে \`Q\`। পরের \`Q\` লাইনে \`PAY id amount\` অথবা \`RETRY id\`।`,
    outputFormat: `প্রতি event-এর জন্য এক লাইন: \`PROCESSED <id>\` অথবা \`DUPLICATE <id>\`।
শেষ লাইনে \`TOTAL: <sum>\`।`,
    constraints: `\`1 <= Q <= 200\`
\`0 <= amount <= 10^9\`
\`id\`-তে শুধু ছোট হাতের অক্ষর আর অঙ্ক থাকে
প্রথমে \`PROCESSED\` না হওয়া \`id\`-এর \`RETRY\` এলে সেটা নতুন ধরেই গণ্য হয়`,
    editorial: `## ধারণা
Network-এ at-least-once delivery মানে একই request একাধিকবার পৌঁছাতে পারে। তাই payment-এর মতো কাজে handler-কে idempotent হতে হয়: একই request একবার বা দশবার এলেও ফলাফল একই। উপায় হলো client-এর পাঠানো idempotency key-কে unique constraint দিয়ে database-এ রাখা; প্রথম insert সফল হয়, পরেরগুলো conflict-এ পড়ে আর আগের ফলাফল ফিরিয়ে দেয়।

এখানে একটা set-ই যথেষ্ট: id আগে থাকলে কাজটা আর করো না। \`RETRY\` আর \`PAY\` দুটোই একই idempotency key দেখে, কারণ retry আসলে একই লজিক request-এর আরেকটা ডেলিভারি। \`TOTAL\`-এ কেবল সত্যিকারের প্রসেস হওয়া amount যোগ হয়, নাহলে duplicate চার্জের ভুল হিসাবই দেখাবে।

## ধাপে ধাপে
1. \`Q\` পড়ো।
2. খালি \`seen\` set আর \`total = 0\` রাখো।
3. প্রতিটা লাইনে \`kind\` আর \`id\` নাও; \`PAY\` হলে \`amount\`-ও পড়ো, নাহলে \`amount = 0\`।
4. \`id\` যদি \`seen\`-এ থাকে, \`DUPLICATE <id>\` ছাপিয়ে পরের event-এ যাও।
5. না থাকলে \`seen\`-এ ঢোকাও, \`total\`-এ \`amount\` যোগ করো, \`PROCESSED <id>\` ছাপো।
6. সব event শেষে \`TOTAL: <total>\` ছাপো।

\`\`\`python
${IDEMPOTENCY_PY}\`\`\`

## কমপ্লেক্সিটি
সময় \`O(Q)\`, প্রতিটা event একবার প্রসেস হয়। মেমোরি \`O(U)\`, যেখানে \`U\` আলাদা id-র সংখ্যা।

## সাধারণ ভুল
- \`seen\`-এ যোগ করার আগেই \`TOTAL\` বাড়ানো, তাতে duplicate-ও যোগ হয়ে যায়।
- \`RETRY\`-কে সবসময় \`DUPLICATE\` ধরা, যদিও নতুন id-র retry প্রথমবারই হতে পারে।
- \`RETRY\` লাইনে amount খুঁজতে গিয়ে index ভুলিয়ে ফেলা, ফলে পরের event-এর টোকেন ভুল পড়া।
- \`TOTAL\` লাইনটা প্রতি event-এ ছাপানো।
- id তুলনা case-sensitive না রাখা।`,
    difficulty: "MEDIUM",
    points: 200,
    timeLimitMs: 1000,
    memoryLimitMb: 256,
    tags: ["System Design", "Idempotency", "Payments"],
    tests: [
      {
        input: `4
PAY p1 500
RETRY p1
PAY p2 700
PAY p1 900
`,
        expectedOutput: "PROCESSED p1\nDUPLICATE p1\nPROCESSED p2\nDUPLICATE p1\nTOTAL: 1200\n",
        isSample: true,
      },
      {
        input: `3
PAY a1 250
RETRY a2
RETRY a2
`,
        expectedOutput: "PROCESSED a1\nPROCESSED a2\nDUPLICATE a2\nTOTAL: 250\n",
        isSample: true,
      },
      {
        input: `5
PAY o1 300
PAY o2 0
PAY o3 150
RETRY o3
RETRY o1
`,
        expectedOutput: "PROCESSED o1\nPROCESSED o2\nPROCESSED o3\nDUPLICATE o3\nDUPLICATE o1\nTOTAL: 450\n",
        isSample: false,
      },
      {
        input: `3
PAY z 1000
PAY z 1000
PAY z 500
`,
        expectedOutput: "PROCESSED z\nDUPLICATE z\nDUPLICATE z\nTOTAL: 1000\n",
        isSample: false,
      },
      {
        input: `3
PAY m1 42
RETRY m1
PAY m2 8
`,
        expectedOutput: "PROCESSED m1\nDUPLICATE m1\nPROCESSED m2\nTOTAL: 50\n",
        isSample: false,
      },
    ],
    referencePython: IDEMPOTENCY_PY,
  },
  {
    slug: "learn-sd-queue-workers",
    title: "Queue Worker Assignment",
    statement: `রাতের ব্যাচে receipt email, invoice PDF আর analytics event সব একই queue-তে জমছে। তিনটা worker আছে, কিন্তু তাসনিম দেখল একটা worker কেবল লম্বা job পেয়ে ব্যস্ত আর বাকিরা ফাঁকা। মাহিন বলল, প্রতিটা job arrival order-এ সেই worker-কে দাও যে সবচেয়ে আগে ফাঁকা হবে; সমান হলে lower index জেতে।

\`W\` worker, \`Q\` job। প্রতিটা job-এর \`arrival\` আর \`duration\` জানা। Worker \`w\`-এর ফাঁকা হওয়ার সময় \`free[w]\`; শুরু \`start = max(arrival, free[w])\`, শেষ \`finish = start + duration\`, তারপর \`free[w] = finish\`। শেষে সব job-এর সবচেয়ে বড় finish হলো \`MAKESPAN\`, আর \`THROUGHPUT = Q / makespan\` দুই দশমিক পর্যন্ত।`,
    inputFormat: `প্রথম লাইনে \`W\` আর \`Q\`। পরের \`Q\` লাইনে দুটি পূর্ণসংখ্যা \`arrival duration\`।`,
    outputFormat: `প্রতি job-এর জন্য এক লাইন: \`<worker> <finish>\`।
তারপর \`MAKESPAN: <max finish>\`।
শেষে \`THROUGHPUT: <2dp>\`।`,
    constraints: `\`1 <= W <= 10\`
\`1 <= Q <= 200\`
\`0 <= arrival <= 100000\`
\`1 <= duration <= 100000\`
job-গুলো arrival-এর ঊর্ধ্বক্রমে দেওয়া`,
    editorial: `## ধারণা
Queue থেকে job নেওয়ার সময় সব worker-এর বর্তমান বোঝা জানা থাকলে সবচেয়ে কম ব্যস্ত worker-কে বেছে নেওয়া যায়। এখানে বোঝার মাপ হলো কে আগে ফাঁকা হবে, অর্থাৎ \`free\` সময় সবচেয়ে ছোট যার। এই নিয়মকে list scheduling বলে; এটা সবসময় সবচেয়ে ভালো বণ্টন দেয় না, কিন্তু হিসাব সহজ আর বাস্তবে বেশ কাছাকাছি ফল দেয়।

Job এসে পড়ার আগে worker ফাঁকা থাকলে শুরু হয় arrival-এ, নাহলে free সময়ে; তাই \`start = max(arrival, free)\`। সব job শেষ হওয়ার সময়ই makespan, আর প্রতি সেকেন্ডে কত job শেষ হলো সেটাই throughput। Throughput বাড়াতে worker বাড়ানো যায়, কিন্তু downstream database-ও তত job নিতে পারতে হবে, নাহলে bottleneck সরে যায় মাত্র।

## ধাপে ধাপে
1. \`W\` আর \`Q\` পড়ো, \`free\` অ্যারে শূন্য দিয়ে ভরো।
2. প্রতিটা job-এর \`arrival\` আর \`duration\` নাও।
3. \`free\`-তে সবচেয়ে ছোট মানের index বাছো; সমান হলে সবচেয়ে ছোট index।
4. \`start = max(arrival, free[pick])\` আর \`finish = start + duration\` হিসাব করো।
5. \`free[pick] = finish\` বসাও, \`makespan\` আপডেট করো, আর \`<pick> <finish>\` ছাপো।
6. শেষে \`MAKESPAN\` আর \`Q / makespan\` দুই দশমিকসহ \`THROUGHPUT\` ছাপো।

\`\`\`python
${QUEUE_WORKERS_PY}\`\`\`

## কমপ্লেক্সিটি
প্রতি job-এ সব worker দেখতে হয়, তাই সময় \`O(Q * W)\`, মেমোরি \`O(W)\`। \`W\` ছোট বলে এটা যথেষ্ট দ্রুত; worker অনেক হলে heap ব্যবহার করা যায়।

## সাধারণ ভুল
- Worker বাছার সময় \`finish\` নয়, \`arrival\` তুলনা করা।
- সমান \`free\` হলে বড় index বেছে নেওয়া, অথচ নিয়ম চায় ছোট index।
- \`start\`-এ \`max\` না নিয়ে সবসময় \`free\` ধরা, তাতে ভবিষ্যতের arrival নিয়ে ভুল হয়।
- Throughput-এ \`Q / makespan\` এর বদলে \`makespan / Q\` করা।
- Makespan হিসাবে শেষ job-এর finish ধরা, অথচ অন্য worker আরও দেরিতে শেষ করতে পারে।`,
    difficulty: "MEDIUM",
    points: 200,
    timeLimitMs: 1000,
    memoryLimitMb: 256,
    tags: ["System Design", "Queue", "Scheduling"],
    tests: [
      {
        input: `2 4
0 100
0 50
10 200
60 30
`,
        expectedOutput: "0 100\n1 50\n1 250\n0 130\nMAKESPAN: 250\nTHROUGHPUT: 0.02\n",
        isSample: true,
      },
      {
        input: `3 5
0 10
0 20
0 30
5 5
40 10
`,
        expectedOutput: "0 10\n1 20\n2 30\n0 15\n0 50\nMAKESPAN: 50\nTHROUGHPUT: 0.10\n",
        isSample: true,
      },
      {
        input: `1 3
0 5
10 5
20 5
`,
        expectedOutput: "0 5\n0 15\n0 25\nMAKESPAN: 25\nTHROUGHPUT: 0.12\n",
        isSample: false,
      },
      {
        input: `2 4
5 10
5 10
5 10
5 10
`,
        expectedOutput: "0 15\n1 15\n0 25\n1 25\nMAKESPAN: 25\nTHROUGHPUT: 0.16\n",
        isSample: false,
      },
      {
        input: `3 4
0 100
50 100
60 10
200 5
`,
        expectedOutput: "0 100\n1 150\n2 70\n2 205\nMAKESPAN: 205\nTHROUGHPUT: 0.02\n",
        isSample: false,
      },
    ],
    referencePython: QUEUE_WORKERS_PY,
  },
];
