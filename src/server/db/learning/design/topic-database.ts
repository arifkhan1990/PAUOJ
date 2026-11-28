import type { SeedProblem } from "../../seed-problems";
import { DATABASE_SCALING_EXTRA_PROBLEMS } from "./topic-database-extra";

const CONSISTENT_HASHING_PY = `import sys


def ring_hash(s):
    return sum((i + 1) * ord(c) for i, c in enumerate(s)) % 360


def main():
    data = sys.stdin.read().split()
    if not data:
        return
    pos = 0
    n = int(data[pos])
    pos += 1
    servers = data[pos:pos + n]
    pos += n
    v = int(data[pos])
    pos += 1
    k = int(data[pos])
    pos += 1
    keys = data[pos:pos + k]
    entries = []
    for server in servers:
        for i in range(v):
            entries.append((ring_hash(f"{server}#{i}"), server))
    entries.sort()
    out = []
    for key in keys:
        h = ring_hash(key)
        owner = entries[0][1]
        for position, server in entries:
            if position >= h:
                owner = server
                break
        out.append(f"{key} -> {owner}")
    print("\\n".join(out))


main()
`;

export const DATABASE_SCALING_PROBLEMS: SeedProblem[] = [
  {
    slug: "learn-sd-consistent-hashing",
    title: "Consistent Hashing Ring",
    statement: `চলো-র trips টেবিল ৪০ কোটি row ছাড়িয়েছে, তাই মাহিন টেবিলটা কয়েকটা সার্ভারে ভাগ করার কথা বলল। প্রথম পরিকল্পনায় ছিল \`hash(key) % N\`, কিন্তু একটা সার্ভার যোগ করলেই প্রায় সব key নতুন জায়গায় চলে যেত, আর cache-ও ভেঙে পড়ত। সমাধান হলো consistent hashing ring: প্রতিটা সার্ভারকে ring-এ কয়েকটা virtual node দিয়ে বসাও, তারপর key-এর hash থেকে ঘড়ির কাঁটার দিকে এগিয়ে প্রথম যে vnode পাও তার সার্ভারেই key-টা রাখো।

Hash হলো \`h(s) = sum((i + 1) * ord(c) for i, c in enumerate(s)) % 360\`। সার্ভার \`s\`-এর \`v\`-তম vnode-এর নাম \`s#v\`, আর ring-এর entryগুলো \`(h(s#v), s)\` জোড়া হিসেবে position-এর ঊর্ধ্বক্রমে সাজাও; position সমান হলে সার্ভারের নামের ঊর্ধ্বক্রমে রাখো। কোনো key-এর \`h(key)\`-এর সমান বা তার চেয়ে বড় প্রথম entry-র সার্ভারই owner; এমন entry না থাকলে ring ঘুরে প্রথম entry-তে ফিরে যাও।`,
    inputFormat: `প্রথম লাইনে \`N\` সার্ভার সংখ্যা, পরের \`N\` লাইনে একটা করে সার্ভারের নাম। এরপর \`V\` (প্রতি সার্ভারের vnode সংখ্যা), তারপর \`K\` (key সংখ্যা)। শেষ \`K\` লাইনে একটা করে key।`,
    outputFormat: `প্রতি key-এর জন্য এক লাইন: \`<key> -> <server>\`।`,
    constraints: `\`1 <= N <= 10\`
\`1 <= V <= 20\`
\`1 <= K <= 200\`
সার্ভারের নাম আর key-তে শুধু \`a-z\`, \`A-Z\`, \`0-9\` আর \`: - _ .\` থাকে
সার্ভারের নামগুলো আলাদা, key-গুলোও আলাদা`,
    editorial: `## ধারণা
\`hash % N\` দিয়ে ভাগ করলে N বদলালেই প্রায় প্রতিটা key-এর owner বদলে যায়, কারণ ভাজকটাই বদলেছে। Consistent hashing-এ সার্ভার আর key দুটোকেই একই বৃত্তে বসানো হয়। একটা key তার hash থেকে ঘড়ির কাঁটার দিকে এগিয়ে প্রথম যে vnode পায়, তার সার্ভারই owner হয়। নতুন সার্ভার যোগ করলে কেবল তার vnode-গুলোর ঠিক আগের অংশটুকু পুরনো সার্ভার থেকে নতুনটার কাছে যায়, বাকি ring অটুট থাকে। এক সার্ভারকে অনেকগুলো vnode দিলে ring-এ তার অবস্থান ছড়িয়ে যায়, ফলে load সমান হয়। এখানে hash ইচ্ছাকৃতভাবে ছোট, তাই পরীক্ষার ডেটাতেও ring-এর আচরণ স্পষ্ট দেখা যায়।

## ধাপে ধাপে
1. \`N\` আর সার্ভারের নামগুলো পড়ো।
2. প্রতিটা সার্ভারের \`V\` টা vnode বানিয়ে \`h(s#v)\` হিসাব করো।
3. \`(position, server)\` জোড়াগুলো সাজাও; একই position হলে সার্ভারের নাম দিয়ে tie ভাঙো।
4. প্রতিটা key-এর \`h(key)\` বের করো।
5. তালিকায় \`h(key)\`-এর সমান বা বড় প্রথম entry নাও; না পেলে তালিকার প্রথমটা নাও।
6. সেই entry-র সার্ভার নাম \`<key> -> <server>\` ফরম্যাটে ছাপো।

\`\`\`python
${CONSISTENT_HASHING_PY}\`\`\`

## কমপ্লেক্সিটি
Ring বানাতে \`O(N * V)\` hash লাগে, sort লাগে \`O(N * V log(N * V))\`। প্রতি key-তে line-by-line খুঁজলে \`O(N * V)\`, তাই মোট \`O(K * N * V)\`। মেমোরি \`O(N * V)\`।

## সাধারণ ভুল
- \`s#v\`-এর বদলে শুধু \`s\` hash করা, তখন এক সার্ভারের সব vnode একই জায়গায় বসে যায়।
- position সমান হলে tie-break না করা — তখন output নির্ভর করে sort-এর ভেতরের ক্রমের উপর।
- key সবচেয়ে বড় position-এর পরেও পড়লে ring না ঘুরিয়ে খালি ফল দেওয়া।
- \`%\` ভুল জায়গায় করা, অর্থাৎ প্রতিটা অক্ষরের ord আলাদাভাবে mod করে ফেলা।
- vnode-এর নামে \`#\` আর নম্বর বাদ দেওয়া, তাতে সব position বদলে যায়।`,
    difficulty: "HARD",
    points: 300,
    timeLimitMs: 1000,
    memoryLimitMb: 256,
    tags: ["System Design", "Sharding", "Consistent Hashing"],
    tests: [
      {
        input: `3
api-east-1
api-west-1
api-north-1
3
5
rider:1
rider:2
trip:9
driver:4
user:42
`,
        expectedOutput: "rider:1 -> api-west-1\nrider:2 -> api-west-1\ntrip:9 -> api-east-1\ndriver:4 -> api-north-1\nuser:42 -> api-north-1\n",
        isSample: true,
      },
      {
        input: `2
api-west-1
shard-eu-1
2
4
rider:1
trip:9
driver:4
order:7
`,
        expectedOutput: "rider:1 -> api-west-1\ntrip:9 -> shard-eu-1\ndriver:4 -> shard-eu-1\norder:7 -> api-west-1\n",
        isSample: true,
      },
      {
        input: `1
db-1
1
3
alpha
beta
gamma
`,
        expectedOutput: "alpha -> db-1\nbeta -> db-1\ngamma -> db-1\n",
        isSample: false,
      },
      {
        input: `4
api-east-1
api-west-1
api-north-1
api-south-1
4
6
rider:1
rider:2
trip:9
trip:1001
url:1
user:42
`,
        expectedOutput: "rider:1 -> api-west-1\nrider:2 -> api-west-1\ntrip:9 -> api-south-1\ntrip:1001 -> api-south-1\nurl:1 -> api-east-1\nuser:42 -> api-north-1\n",
        isSample: false,
      },
      {
        input: `3
cache-node-a
cache-node-b
cache-node-c
3
6
url:1
rider:18
rider:39
rider:79
rider:49
url:2
`,
        expectedOutput: "url:1 -> cache-node-a\nrider:18 -> cache-node-b\nrider:39 -> cache-node-c\nrider:79 -> cache-node-c\nrider:49 -> cache-node-c\nurl:2 -> cache-node-a\n",
        isSample: false,
      },
    ],
    referencePython: CONSISTENT_HASHING_PY,
  },
  ...DATABASE_SCALING_EXTRA_PROBLEMS,
];
