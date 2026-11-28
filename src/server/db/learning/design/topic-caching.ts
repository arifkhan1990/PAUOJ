import type { SeedProblem } from "../../seed-problems";

const LRU_CACHE_PY = `import sys


def main():
    data = sys.stdin.read().split()
    pos = 0
    capacity = int(data[pos])
    pos += 1
    q = int(data[pos])
    pos += 1
    order = []
    values = {}
    lines = []
    for _ in range(q):
        op = data[pos]
        pos += 1
        if op == "GET":
            key = data[pos]
            pos += 1
            if key in values:
                order.remove(key)
                order.append(key)
                lines.append("HIT " + values[key])
            else:
                lines.append("MISS")
        else:
            key = data[pos]
            value = data[pos + 1]
            pos += 2
            if key in values:
                values[key] = value
                order.remove(key)
                order.append(key)
            else:
                if len(order) >= capacity:
                    old = order.pop(0)
                    del values[old]
                values[key] = value
                order.append(key)
    if order:
        lines.append("CACHE: " + ",".join(f"{key}={values[key]}" for key in order))
    else:
        lines.append("CACHE: empty")
    for line in lines:
        print(line)


main()
`;

const CACHE_TTL_PY = `import sys


def main():
    data = sys.stdin.read().split()
    ttl = int(data[0])
    q = int(data[1])
    pos = 2
    store = {}
    out = []
    for _ in range(q):
        op = data[pos]
        pos += 1
        if op == "SET":
            key = data[pos]
            value = data[pos + 1]
            t = int(data[pos + 2])
            pos += 3
            store[key] = (value, t)
        else:
            key = data[pos]
            t = int(data[pos + 1])
            pos += 2
            if key not in store:
                out.append("MISS")
            else:
                value, set_time = store[key]
                if t - set_time >= ttl:
                    del store[key]
                    out.append("EXPIRED")
                else:
                    out.append("HIT " + value)
    for line in out:
        print(line)


main()
`;

const CDN_HIT_RATE_PY = `import sys


def main():
    data = sys.stdin.read().split()
    capacity = int(data[0])
    q = int(data[1])
    pos = 2
    caches = {}
    out = []
    hits = 0
    for _ in range(q):
        region = data[pos]
        asset = data[pos + 1]
        pos += 2
        order = caches.setdefault(region, [])
        if asset in order:
            order.remove(asset)
            order.append(asset)
            out.append("HIT")
            hits += 1
        else:
            if len(order) >= capacity:
                order.pop(0)
            order.append(asset)
            out.append("MISS")
    out.append(f"ORIGIN: {q - hits}")
    out.append(f"HIT_RATE: {hits / q * 100:.2f}%")
    for line in out:
        print(line)


main()
`;

export const CACHING_PROBLEMS: SeedProblem[] = [
  {
    slug: "learn-sd-lru-cache",
    title: "LRU Cache",
    statement: `চলো-র fare service একই rider-এর চলমান trip বারবার পড়ে, তাই নুসরাত মেমোরিতে একটা ছোট cache বসাল। কিন্তু cache ভরে গেলে কোনটা বাদ দেবে? মাহিন বলল LRU নিয়ম: সবচেয়ে কম সম্প্রতি ব্যবহৃত key-টা যাবে। এখন \`capacity\` আর একগুচ্ছ \`GET\`/\`PUT\` অপারেশন দেখে প্রতিটা \`GET\`-এর ফল আর শেষে cache-এর অবস্থা বের করো।

নিয়ম: \`GET key\` হিট হলে মান ছাপো এবং key-টাকে সবচেয়ে সম্প্রতি ব্যবহৃত করো; মিস হলে \`MISS\`। \`PUT key value\` নতুন key হলে জায়গা না থাকলে সবচেয়ে কম সম্প্রতি ব্যবহৃত key বাদ দাও; আগের key হলে মান বদলাও আর সেটাকে সাম্প্রতিক করো। শেষ লাইনে \`CACHE: k=v,...\` — সবচেয়ে কম থেকে সবচেয়ে সম্প্রতি ব্যবহৃত ক্রমে, cache খালি হলে \`CACHE: empty\`।`,
    inputFormat: `প্রথম লাইনে \`capacity\`। দ্বিতীয় লাইনে \`Q\`। পরের \`Q\` লাইনে \`GET key\` অথবা \`PUT key value\`।`,
    outputFormat: `প্রতিটা \`GET\`-এর জন্য এক লাইন: \`HIT <value>\` অথবা \`MISS\`। শেষে এক লাইন \`CACHE: <k=v,...>\` অথবা \`CACHE: empty\`।`,
    constraints: `\`1 <= capacity <= 100\`
\`1 <= Q <= 1000\`
key আর value ছোট হাতের অক্ষর ও সংখ্যা দিয়ে গঠিত, স্পেস ছাড়া।`,
    editorial: `## ধারণা
LRU মানে least recently used। ধারণাটা সরল: ভবিষ্যতে কোন key আবার লাগবে তা জানা নেই, তাই অনুমান করা হয় যে সবচেয়ে পুরোনো ব্যবহারের key-টাই আর লাগবে না। এজন্য key গুলোকে একটা ব্যবহার-ক্রমে রাখতে হয়, আর প্রতিটা hit বা update-এ key-টাকে শেষে সরাতে হয়। নতুন key ঢোকার সময় জায়গা না থাকলে একেবারে প্রথম key-টা বাদ পড়ে। Python-এ list দিয়ে ক্রম রাখা যায়, তবে আসল production-এ hash map আর doubly linked list মিলিয়ে \`O(1)\` করা হয়। এখানে ইনপুট ছোট, তাই list-এর \`remove\` আর \`append\` যথেষ্ট।

## ধাপে ধাপে
1. \`capacity\` আর \`Q\` পড়ো। একটা list \`order\` (কম সম্প্রতি থেকে বেশি) আর একটা dict \`values\` রাখো।
2. \`GET\`-এ key dict-এ থাকলে list থেকে সরিয়ে শেষে append করো, তারপর \`HIT value\` ছাপো। না থাকলে \`MISS\`।
3. \`PUT\`-এ key আগে থাকলে মান বদলাও, list থেকে সরিয়ে শেষে append করো।
4. নতুন key হলে list-এর দৈর্ঘ্য \`capacity\`-তে পৌঁছেছে কি না দেখো; পৌঁছালে প্রথম key বাদ দিয়ে dict থেকেও মুছো।
5. নতুন key-টা dict-এ রাখো আর list-এর শেষে যোগ করো।
6. শেষে list-এর ক্রমে \`key=value\` জোড়া কমা দিয়ে জুড়ে \`CACHE:\` লাইনে ছাপো।

\`\`\`python
${LRU_CACHE_PY}\`\`\`

## কমপ্লেক্সিটি
list-এ \`remove\` \`O(capacity)\`, তাই মোট সময় \`O(Q * capacity)\`; মেমোরি \`O(capacity)\`।

## সাধারণ ভুল
- hit হওয়া key-কে সাম্প্রতিক না করা — তখন ভুল key evict হবে।
- \`PUT\`-এ আগের key-এর মান বদলে ক্রম না বদলানো।
- জায়গা আছে কি না \`>\` দিয়ে দেখা — \`capacity\`-তে পৌঁছালেই নতুন key ঢোকানোর আগে একটা বাদ দিতে হয়।
- শেষ ক্রম উল্টো ছাপা — \`CACHE\` লাইনে সবচেয়ে কম সম্প্রতি ব্যবহৃত key আগে।
- evict করার সময় dict থেকে key মুছতে ভুলে যাওয়া।`,
    difficulty: "MEDIUM",
    points: 200,
    timeLimitMs: 1000,
    memoryLimitMb: 256,
    tags: ["System Design", "Caching", "LRU"],
    tests: [
      { input: `2
5
PUT a 1
PUT b 2
GET a
PUT c 3
GET b
`,
        expectedOutput: "HIT 1\nMISS\nCACHE: a=1,c=3\n",
        isSample: true },
      { input: `1
4
PUT x 10
PUT y 20
GET y
GET x
`,
        expectedOutput: "HIT 20\nMISS\nCACHE: y=20\n",
        isSample: true },
      { input: `2
4
PUT a 1
PUT a 9
GET a
GET b
`,
        expectedOutput: "HIT 9\nMISS\nCACHE: a=9\n",
        isSample: false },
      { input: `3
7
PUT a 1
PUT b 2
PUT c 3
GET a
PUT d 4
GET b
GET c
`,
        expectedOutput: "HIT 1\nMISS\nHIT 3\nCACHE: a=1,d=4,c=3\n",
        isSample: false },
      { input: `2
4
GET p
GET q
PUT p 5
GET q
`,
        expectedOutput: "MISS\nMISS\nMISS\nCACHE: p=5\n",
        isSample: false },
    ],
    referencePython: LRU_CACHE_PY,
  },
  {
    slug: "learn-sd-cache-ttl",
    title: "Cache TTL",
    statement: `চলো-র fare cache-এ পুরোনো দাম আটকে থাকলে rider ভুল ভাড়া দেখে। তাই নুসরাত প্রতিটা entry-তে একটা TTL বসাল: নির্দিষ্ট সময় পার হলে entry আর বৈধ নয়। এখন \`SET\` আর \`GET\`-এর ধারা দেখে বলো কোন পড়া হিট, কোনটা মিস, আর কোনটা মেয়াদোত্তীর্ণ।

নিয়ম: \`SET k v t\` মানে সময় \`t\`-এ key \`k\`-তে \`v\` রাখা, আগের মান থাকলে সেটা বদলে যায়। \`GET k t\`-এ key না থাকলে \`MISS\`। থাকলে \`t - setTime >= ttl_ms\` হলে entry মুছে দিয়ে \`EXPIRED\`, নাহলে \`HIT v\`। সময় অ-হ্রাসমান।`,
    inputFormat: `প্রথম লাইনে \`ttl_ms\`। দ্বিতীয় লাইনে \`Q\`। পরের \`Q\` লাইনে \`SET k v t\` অথবা \`GET k t\`।`,
    outputFormat: `প্রতিটা \`GET\`-এর জন্য এক লাইন: \`HIT <value>\`, \`MISS\` অথবা \`EXPIRED\`।`,
    constraints: `\`1 <= ttl_ms <= 10^6\`
\`1 <= Q <= 1000\`
\`0 <= t <= 10^6\`, অ-হ্রাসমান
key আর value স্পেসবিহীন ছোট শব্দ।`,
    editorial: `## ধারণা
TTL (time to live) cache-কে সতেজ রাখার সবচেয়ে সরল হাতিয়ার। প্রতিটা entry-র সাথে লেখার সময়টা রাখা হয়, আর পড়ার সময় দেখা হয় কত সময় পার হয়েছে। সীমা ছাড়ালে entry-টা আর ব্যবহারযোগ্য নয়, মুছে ফেলা হয়। এতে cache আর database-এর মধ্যে পুরোনো ডেটা চিরকাল আটকে থাকে না। সীমারেখায় সতর্ক থাকতে হয়: ঠিক \`ttl_ms\` পার হওয়াও মেয়াদ শেষ, তাই তুলনা \`>=\`। এখানে সময় কখনো পেছনে যায় না, তাই প্রতিটা entry-র শেষ বৈধ মুহূর্ত একটা মাত্র। বাস্তবে Redis-এর \`SETEX\` বা \`EXPIRE\` এই কাজটাই করে, আর পাশাপাশি lazy expiry-তে পড়ার সময়েও মেয়াদ যাচাই হয়।

## ধাপে ধাপে
1. \`ttl_ms\` আর \`Q\` পড়ো। \`store\` dict-এ key → \`(value, set_time)\` রাখো।
2. \`SET\`-এ key, value, \`t\` নিয়ে সরাসরি store-এ বসাও; পুরোনো entry থাকলে সেটা প্রতিস্থাপিত হয়।
3. \`GET\`-এ key store-এ না থাকলে \`MISS\`।
4. থাকলে \`t - set_time\` বের করো।
5. এই পার্থক্য \`>= ttl_ms\` হলে entry মুছে \`EXPIRED\` ছাপো, নাহলে \`HIT\` এর সাথে মান।
6. \`EXPIRED\` হলে পরে ওই key আবার \`MISS\` হবে, কারণ entry মুছে গেছে।

\`\`\`python
${CACHE_TTL_PY}\`\`\`

## কমপ্লেক্সিটি
প্রতিটা অপারেশন গড়ে \`O(1)\`, তাই মোট \`O(Q)\`। মেমোরি \`O(Q)\` পর্যন্ত।

## সাধারণ ভুল
- \`>\` আর \`>=\` গুলিয়ে ফেলা — ঠিক TTL সময়ে entry মেয়াদোত্তীর্ণ।
- \`EXPIRED\`-এর পর entry না মোছা — পরের পড়া ভুল করে আবার \`HIT\` দেখাবে।
- \`SET\`-এ \`set_time\` না রাখা, বা পুরোনো সময় ধরে রাখা।
- মেয়াদোত্তীর্ণ key-তে ইনকামিং \`SET\` আটকে দেওয়া — নতুন \`SET\` সবসময় বৈধ।
- \`GET\`-এর সময় \`t\` আর \`SET\`-এর সময় \`t\` উল্টে ফেলা।`,
    difficulty: "MEDIUM",
    points: 200,
    timeLimitMs: 1000,
    memoryLimitMb: 256,
    tags: ["System Design", "Caching", "TTL"],
    tests: [
      { input: `1000
4
SET a 1 0
GET a 500
GET a 1000
GET a 1001
`,
        expectedOutput: "HIT 1\nEXPIRED\nMISS\n",
        isSample: true },
      { input: `500
5
SET k v 0
SET j w 100
GET k 499
GET j 600
GET j 700
`,
        expectedOutput: "HIT v\nEXPIRED\nMISS\n",
        isSample: true },
      { input: `100
4
SET x 7 10
GET x 109
GET x 110
GET x 110
`,
        expectedOutput: "HIT 7\nEXPIRED\nMISS\n",
        isSample: false },
      { input: `200
5
SET a 1 0
SET a 2 150
GET a 300
GET a 350
GET a 400
`,
        expectedOutput: "HIT 2\nEXPIRED\nMISS\n",
        isSample: false },
      { input: `1000
3
SET u 9 0
GET u 999
GET u 1000
`,
        expectedOutput: "HIT 9\nEXPIRED\n",
        isSample: false },
    ],
    referencePython: CACHE_TTL_PY,
  },
  {
    slug: "learn-sd-cdn-hit-rate",
    title: "CDN Hit Rate",
    statement: `চলো-র campaign banner ছবি ঢাকা, চট্টগ্রাম আর লন্ডন থেকে আসে। প্রতিটা region-এ একটা edge cache আছে, আর প্রতিটার আকার আলাদা নয় — একই \`cache_size\`। কেউ ছবিটা চাইলে সেই region-এর cache-এ থাকলে edge থেকেই যায়, নাহলে origin পর্যন্ত যেতে হয়। নুসরাত জানতে চায় origin-এ কতবার যেতে হলো আর hit rate কত।

প্রতিটা region-এর cache আলাদা LRU: \`cache_size\` এর বেশি asset রাখা যায় না, জায়গা না থাকলে সেই region-এর সবচেয়ে পুরোনো asset বাদ পড়ে। একই asset আবার চাইলে সেটা সাম্প্রতিক হয়। শেষে মোট miss-ই origin request।`,
    inputFormat: `প্রথম লাইনে \`cache_size\`। দ্বিতীয় লাইনে \`Q\`। পরের \`Q\` লাইনে \`region asset\`।`,
    outputFormat: `প্রতিটা request-এর জন্য এক লাইন: \`HIT\` অথবা \`MISS\`। তারপর দুটি লাইন:
\`ORIGIN: <miss count>\`
\`HIT_RATE: <2dp>%\``,
    constraints: `\`1 <= cache_size <= 100\`
\`1 <= Q <= 1000\`
region আর asset নাম স্পেসবিহীন ছোট শব্দ।`,
    editorial: `## ধারণা
CDN-এর পুরো লাভ edge-এ রাখা copy-তে। পুরো পৃথিবীর প্রতিটা region-এর জন্য আলাদা cache থাকে, কারণ লন্ডনের ইউজারের কাছে ঢাকার edge লাভজনক নয়। প্রতিটা region-এর cache ছোট, তাই LRU দিয়ে ঠিক করতে হয় কোন asset থাকবে। যে request cache-এ মিলল সেটা hit, বাকি সব origin-এ যায়। Hit rate হলো hit ভাগ মোট request, শতাংশে। এই সংখ্যাটাই বলে দেয় origin-এর লোড কতটা কমছে; hit rate 90% মানে origin-এ দশ ভাগের এক ভাগ লোড যাচ্ছে। এখানে region গুলো সম্পূর্ণ স্বাধীন, এক region-এর eviction অন্য region-কে প্রভাবিত করে না।

## ধাপে ধাপে
1. \`cache_size\` আর \`Q\` পড়ো। প্রতি region-এর জন্য একটা list রাখো, যেখানে কম সম্প্রতি থেকে বেশি সম্প্রতি asset থাকে।
2. প্রতিটা \`region asset\` জোড়ায় সেই region-এর list নাও।
3. asset list-এ থাকলে সেটা সরিয়ে শেষে দাও, \`HIT\` ছাপো, hit গণনা বাড়াও।
4. না থাকলে list পূর্ণ হলে প্রথম asset বাদ দাও, নতুনটা শেষে যোগ করো, \`MISS\` ছাপো।
5. শেষে \`ORIGIN: Q - hits\` আর \`HIT_RATE: hits / Q * 100\` দুই দশমিকসহ শতাংশে ছাপো।

\`\`\`python
${CDN_HIT_RATE_PY}\`\`\`

## কমপ্লেক্সিটি
প্রতি request-এ list খোঁজা \`O(cache_size)\`, তাই মোট \`O(Q * cache_size)\`। মেমোরি \`O(regions * cache_size)\`।

## সাধারণ ভুল
- সব region-এর জন্য একটা cache রাখা — প্রতিটা region আলাদা।
- hit হলেও asset-কে সাম্প্রতিক না করা, ফলে ভুল eviction হয়।
- \`ORIGIN\`-এ hit গণনা করা — origin মানে miss।
- \`HIT_RATE\`-এ ভাগ করতে ভুলে যাওয়া বা শতাংশে 100 গুণ না করা।
- \`cache_size\` ছোট হলে eviction বাদ দেওয়া — একটার বেশি asset ঢুকে পড়বে।`,
    difficulty: "MEDIUM",
    points: 200,
    timeLimitMs: 1000,
    memoryLimitMb: 256,
    tags: ["System Design", "CDN", "Caching"],
    tests: [
      { input: `1
5
dhaka logo.png
dhaka logo.png
dhaka promo.png
dhaka logo.png
ctg logo.png
`,
        expectedOutput: "MISS\nHIT\nMISS\nMISS\nMISS\nORIGIN: 4\nHIT_RATE: 20.00%\n",
        isSample: true },
      { input: `2
4
dhaka a
dhaka b
dhaka a
dhaka b
`,
        expectedOutput: "MISS\nMISS\nHIT\nHIT\nORIGIN: 2\nHIT_RATE: 50.00%\n",
        isSample: true },
      { input: `1
4
dhaka a
ctg a
dhaka a
ctg a
`,
        expectedOutput: "MISS\nMISS\nHIT\nHIT\nORIGIN: 2\nHIT_RATE: 50.00%\n",
        isSample: false },
      { input: `2
6
eu x
eu y
eu x
eu z
eu y
eu x
`,
        expectedOutput: "MISS\nMISS\nHIT\nMISS\nMISS\nMISS\nORIGIN: 5\nHIT_RATE: 16.67%\n",
        isSample: false },
      { input: `3
1
us a
`,
        expectedOutput: "MISS\nORIGIN: 1\nHIT_RATE: 0.00%\n",
        isSample: false },
    ],
    referencePython: CDN_HIT_RATE_PY,
  },
];
