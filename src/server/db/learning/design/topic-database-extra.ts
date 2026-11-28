import type { SeedProblem } from "../../seed-problems";

const REPLICA_LAG_PY = `import sys


def main():
    data = sys.stdin.read().split()
    lag = int(data[0])
    q = int(data[1])
    pos = 2
    latest = {}
    out = []
    for _ in range(q):
        kind = data[pos]
        key = data[pos + 1]
        t = int(data[pos + 2])
        pos += 3
        if kind == "W":
            latest[key] = t
        elif key not in latest:
            out.append(f"{key} MISSING")
        elif t >= latest[key] + lag:
            out.append(f"{key} FRESH")
        else:
            out.append(f"{key} STALE")
    print("\\n".join(out))


main()
`;

const SHARD_REBALANCE_PY = `import sys


def ring_hash(s):
    return sum((i + 1) * ord(c) for i, c in enumerate(s)) % 360


def build_ring(servers, v):
    entries = []
    for server in servers:
        for i in range(v):
            entries.append((ring_hash(f"{server}#{i}"), server))
    entries.sort()
    return entries


def owner(entries, key):
    h = ring_hash(key)
    for position, server in entries:
        if position >= h:
            return server
    return entries[0][1]


def main():
    data = sys.stdin.read().split()
    pos = 0
    n = int(data[pos])
    pos += 1
    keys = data[pos:pos + n]
    pos += n
    shards = int(data[pos])
    v = int(data[pos + 1])
    modulo = 0
    for key in keys:
        h = ring_hash(key)
        if h % shards != h % (shards + 1):
            modulo += 1
    current = build_ring([f"s{i}" for i in range(shards)], v)
    next_ring = build_ring([f"s{i}" for i in range(shards + 1)], v)
    moved = sum(1 for key in keys if owner(current, key) != owner(next_ring, key))
    print(f"MODULO_MOVED: {modulo}")
    print(f"RING_MOVED: {moved}")


main()
`;

export const DATABASE_SCALING_EXTRA_PROBLEMS: SeedProblem[] = [
  {
    slug: "learn-sd-replica-lag",
    title: "Replica Lag Check",
    statement: `চলো-র trip history সব read replica থেকে পড়া হয়, write যায় primary-তে। ঈদের রাতে replica একটা write ধরতে দেরি করে, তাই ইউজার নিজের সদ্য বুক করা trip তালিকায় দেখতে পায় না। নুসরাত ঠিক করল, প্রতিটা read-এর আগে দেখবে replica ওই key-এর সর্বশেষ write ধরেছে কি না।

প্রথম লাইনে \`lag_ms\`। এরপর \`Q\` আর \`Q\` টা event। \`W k t\` মানে সময় \`t\`-এ key \`k\`-তে write হলো, \`R k t\` মানে সময় \`t\`-এ key \`k\` পড়া হলো। \`k\`-এর সর্বশেষ write যদি \`write_t\` হয়, তাহলে \`t >= write_t + lag_ms\` হলে read \`FRESH\`, আর কম হলে \`STALE\`। \`k\`-তে কখনো write না হলে \`MISSING\`।`,
    inputFormat: `প্রথম লাইনে \`lag_ms\`। দ্বিতীয় লাইনে \`Q\`। পরের \`Q\` লাইনে \`W k t\` অথবা \`R k t\`।`,
    outputFormat: `প্রতি \`R\` event-এর জন্য এক লাইন: \`<k> FRESH\`, \`<k> STALE\` অথবা \`<k> MISSING\`। \`W\` event-এর জন্য কিছু ছাপবে না।`,
    constraints: `\`0 <= lag_ms <= 10000\`
\`1 <= Q <= 200\`
\`0 <= t <= 10^9\`, সব event-এ \`t\` অপরিবর্তনশীল বা বাড়তে থাকা
\`k\`-তে শুধু ছোট হাতের অক্ষর, অঙ্ক আর \`: - _\` থাকে`,
    editorial: `## ধারণা
Read replica মূল database থেকে কিছুটা পিছিয়ে চলে, এই দেরিই replication lag। Write primary-তে সাথে সাথে দেখা গেলেও replica সেটা \`lag_ms\` পরে পায়। তাই replica থেকে পড়া মানে eventual consistency: কিছুক্ষণ পুরনো ডেটা পাওয়ার সম্ভাবনা থাকে। বাস্তবে প্রোফাইল বা trip list-এর মতো জিনিস eventual consistency সইবে, কিন্তু payment status বা নিজের সদ্য করা বুকিং সইবে না; সেগুলো primary থেকে পড়তে হয়।

এখানে প্রতিটা key-এর সর্বশেষ write-এর সময় মনে রাখলেই যথেষ্ট। Read-এর সময় দেখো, write-এর উপর lag যোগ করে সেই সময় পেরিয়ে গেছে কি না। একটা key কখনো লেখা না হলে সেটা stale নয়, একেবারে absent — তাই \`MISSING\` আলাদা।

## ধাপে ধাপে
1. \`lag_ms\` আর \`Q\` পড়ো।
2. প্রতিটা key-এর সর্বশেষ write সময় ধরে রাখার জন্য একটা dictionary রাখো।
3. \`W k t\` এলে \`latest[k] = t\` বসাও।
4. \`R k t\` এলে দেখো \`k\` dictionary-তে আছে কি না; না থাকলে \`MISSING\` ছাপো।
5. থাকলে \`t >= latest[k] + lag_ms\` হলে \`FRESH\`, নাহলে \`STALE\` ছাপো।
6. শুধু read-এ আউটপুট দাও, write-এ চুপ থাকো।

\`\`\`python
${REPLICA_LAG_PY}\`\`\`

## কমপ্লেক্সিটি
সময় \`O(Q)\`, প্রতিটা event একবার দেখা হয়। মেমোরি \`O(D)\`, যেখানে \`D\` আলাদা key-র সংখ্যা।

## সাধারণ ভুল
- \`lag_ms\` দুবার যোগ করা, একবার write সময়ে আর আরেকবার compare-এ।
- সীমারেখায় ভুল করা — ঠিক \`write_t + lag_ms\` সময়ে read হলে সেটা \`FRESH\`, কারণ replica তখন write পেয়ে গেছে।
- কখনো লেখা না হওয়া key-কে \`STALE\` বলা, অথচ উত্তর \`MISSING\`।
- write event-এর জন্যও লাইন ছাপানো, অথচ আউটপুটে শুধু read থাকে।
- আগের write ভুলে নতুন write দিয়ে replace না করা।`,
    difficulty: "MEDIUM",
    points: 200,
    timeLimitMs: 1000,
    memoryLimitMb: 256,
    tags: ["System Design", "Replication", "Eventual Consistency"],
    tests: [
      {
        input: `500
5
W u1 100
R u1 400
R u1 700
R u2 800
W u2 900
`,
        expectedOutput: "u1 STALE\nu1 FRESH\nu2 MISSING\n",
        isSample: true,
      },
      {
        input: `200
6
W k1 0
R k1 100
R k1 200
W k2 250
R k2 300
R k2 450
`,
        expectedOutput: "k1 STALE\nk1 FRESH\nk2 STALE\nk2 FRESH\n",
        isSample: true,
      },
      {
        input: `1000
4
W a 50
R a 900
R a 1050
R b 1050
`,
        expectedOutput: "a STALE\na FRESH\nb MISSING\n",
        isSample: false,
      },
      {
        input: `0
4
W q 10
R q 10
W q 20
R q 20
`,
        expectedOutput: "q FRESH\nq FRESH\n",
        isSample: false,
      },
      {
        input: `300
5
W x 0
W x 100
R x 350
R x 400
R y 400
`,
        expectedOutput: "x STALE\nx FRESH\ny MISSING\n",
        isSample: false,
      },
    ],
    referencePython: REPLICA_LAG_PY,
  },
  {
    slug: "learn-sd-shard-rebalance",
    title: "Shard Rebalance Compare",
    statement: `ট্রিপ টেবিল চারটা shard-এ চলছিল, এখন পাঁচটা করতে হবে। মাহিন জানতে চায়, দুটো পদ্ধতিতে কতগুলো key আসলে জায়গা বদলাবে। প্রথম পদ্ধতি সহজ modulo: key-এর hash-কে shard সংখ্যা দিয়ে ভাগ করে ভাগশেষ দেখে shard বাছা। দ্বিতীয়টা consistent hashing ring, যেখানে সার্ভারের নাম \`s0\` থেকে শুরু।

Hash আগের মতোই \`h(s) = sum((i + 1) * ord(c) for i, c in enumerate(s)) % 360\`। Modulo পদ্ধতিতে key সরেছে যদি \`h(key) % S != h(key) % (S + 1)\` হয়। Ring পদ্ধতিতে \`S\` সার্ভারের (\`s0..s(S-1)\`) আর \`S + 1\` সার্ভারের (\`s0..sS\`) দুটো ring বানাও, প্রতিটায় \`V\` vnode, আর owner বের করার নিয়ম আগের সমস্যার মতোই রাখো। Owner বদলালে key সরেছে ধরো।`,
    inputFormat: `প্রথম লাইনে \`N\` key সংখ্যা। পরের \`N\` লাইনে একটা করে key। শেষ লাইনে \`S\` আর \`V\`।`,
    outputFormat: `দুটি লাইন:
\`MODULO_MOVED: <x>\`
\`RING_MOVED: <y>\``,
    constraints: `\`1 <= N <= 200\`
\`1 <= S <= 6\`
\`1 <= V <= 10\`
key-তে শুধু \`a-z\`, \`A-Z\`, \`0-9\` আর \`: - _ .\` থাকে
key-গুলো আলাদা`,
    editorial: `## ধারণা
Modulo sharding-এ ভাজকটাই shard সংখ্যা। \`S\` থেকে \`S + 1\` হলে প্রায় প্রতিটা key-এর ভাগশেষ বদলে যায়, তাই প্রায় সব key নতুন shard-এ চলে যায় আর cache সব ঠান্ডা হয়ে যায়। Consistent hashing-এ ring-এর অবস্থান বদলায় না, কেবল নতুন সার্ভারের vnode-গুলো যোগ হয়; ফলে শুধু সেই vnode-গুলোর ঠিক আগের অংশের key-গুলো সরে। তাত্ত্বিকভাবে \`S\` থেকে \`S + 1\`-এ গেলে প্রায় \`1 / (S + 1)\` ভাগ key সরে, অর্থাৎ অনেক কম।

দুটো পদ্ধতির owner একই hash আর একই tie-break নিয়মে বের করতে হয়, নাহলে তুলনাটাই অর্থহীন। এখানে hash ছোট পরিসরে (\`0..359\`) কাজ করে, তাই বাস্তব সংখ্যাগুলো তত্ত্বের চেয়ে এলোমেলো দেখাবে; কিন্তু ring-এর সংখ্যা সবসময় modulo-র চেয়ে কম হওয়ার কথা।

## ধাপে ধাপে
1. \`N\` আর key-গুলো পড়ো, শেষে \`S\` আর \`V\` নাও।
2. প্রতিটা key-এর \`h(key)\` বের করে \`% S\` আর \`% (S + 1)\` তুলনা করো, অসমান হলে \`MODULO_MOVED\` বাড়াও।
3. \`s0..s(S-1)\` নামে \`S\` সার্ভারের ring বানাও, প্রতিটায় \`V\` vnode।
4. একই ভাবে \`s0..sS\` নামে \`S + 1\` সার্ভারের ring বানাও।
5. প্রতিটা key-র owner দুটো ring-এ আলাদা করে বের করো, বদলালে \`RING_MOVED\` বাড়াও।
6. দুটো সংখ্যা নির্দিষ্ট ফরম্যাটে ছাপো।

\`\`\`python
${SHARD_REBALANCE_PY}\`\`\`

## কমপ্লেক্সিটি
প্রতি ring-এ \`O(S * V)\` entry, sort \`O(S * V log(S * V))\`। প্রতি key-তে দুটো ring-এ খোঁজা \`O(S * V)\`, মোট \`O(N * S * V)\`। মেমোরি \`O(S * V)\`।

## সাধারণ ভুল
- Modulo হিসাবে \`h(key) % 360\` না করে কাঁচা ord-যোগফল দিয়ে ভাগ করা।
- দুটো ring-এ আলাদা vnode সংখ্যা ব্যবহার করা, তখন তুলনা অর্থহীন।
- নতুন ring-এ কেবল নতুন সার্ভার রাখা, পুরনো সার্ভারগুলো বাদ দেওয়া।
- owner বের করার সময় position সমান হলে tie-break না করা।
- \`S + 1\`-এর জায়গায় \`S\` দিয়েই দুবার ring বানানো।`,
    difficulty: "HARD",
    points: 300,
    timeLimitMs: 1000,
    memoryLimitMb: 256,
    tags: ["System Design", "Sharding", "Rebalancing"],
    tests: [
      {
        input: `6
rider:30
rider:1497
rider:1
trip:9
driver:4
rider:2
4 4
`,
        expectedOutput: "MODULO_MOVED: 6\nRING_MOVED: 2\n",
        isSample: true,
      },
      {
        input: `5
rider:1189
rider:1099
rider:1
trip:9
user:42
2 2
`,
        expectedOutput: "MODULO_MOVED: 3\nRING_MOVED: 2\n",
        isSample: true,
      },
      {
        input: `4
rider:4
rider:10
alpha
trip:9
1 1
`,
        expectedOutput: "MODULO_MOVED: 2\nRING_MOVED: 1\n",
        isSample: false,
      },
      {
        input: `6
rider:1686
rider:1596
rider:1
rider:2
driver:4
user:42
5 3
`,
        expectedOutput: "MODULO_MOVED: 6\nRING_MOVED: 2\n",
        isSample: false,
      },
      {
        input: `5
rider:1686
rider:1677
trip:9
driver:4
rider:2
3 4
`,
        expectedOutput: "MODULO_MOVED: 5\nRING_MOVED: 2\n",
        isSample: false,
      },
    ],
    referencePython: SHARD_REBALANCE_PY,
  },
];
