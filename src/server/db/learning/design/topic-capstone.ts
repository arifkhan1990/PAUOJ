import type { SeedProblem } from "../../seed-problems";

const BASE62_PY = `import sys

ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ"


def encode(value):
    if value == 0:
        return "0"
    digits = []
    while value > 0:
        digits.append(ALPHABET[value % 62])
        value //= 62
    return "".join(reversed(digits))


def decode(code):
    value = 0
    for ch in code:
        value = value * 62 + ALPHABET.index(ch)
    return value


def main():
    data = sys.stdin.read().split()
    q = int(data[0])
    pos = 1
    out = []
    for _ in range(q):
        op = data[pos]
        value = data[pos + 1]
        pos += 2
        if op == "E":
            out.append(encode(int(value)))
        else:
            out.append(str(decode(value)))
    print("\\n".join(out))


main()
`;

const SHORTENER_PY = `import sys

ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ"


def encode(value):
    if value == 0:
        return "0"
    digits = []
    while value > 0:
        digits.append(ALPHABET[value % 62])
        value //= 62
    return "".join(reversed(digits))


def main():
    data = sys.stdin.read().split()
    pos = 0
    r = int(data[pos])
    pos += 1
    reserved = set(data[pos:pos + r])
    pos += r
    n = int(data[pos])
    pos += 1
    urls = data[pos:pos + n]
    pos += n
    q = int(data[pos])
    pos += 1
    queries = data[pos:pos + q]
    url_of = {}
    out = []
    next_id = 1
    for url in urls:
        code = encode(next_id)
        while code in reserved:
            next_id += 1
            code = encode(next_id)
        url_of[code] = url
        out.append(f"{url} -> {code}")
        next_id += 1
    for code in queries:
        out.append(url_of.get(code, "NOT_FOUND"))
    print("\\n".join(out))


main()
`;

const HOT_URLS_PY = `import sys
from collections import Counter


def main():
    data = sys.stdin.read().split()
    k = int(data[0])
    n = int(data[1])
    urls = data[2:2 + n]
    counts = Counter(urls)
    ranked = sorted(counts.items(), key=lambda item: (-item[1], item[0]))
    print("\\n".join(f"{url} {count}" for url, count in ranked[:k]))


main()
`;

export const CAPSTONE_PROBLEMS: SeedProblem[] = [
  {
    slug: "learn-sd-base62",
    title: "Base62 Short Codes",
    statement: `চলো Short-এ campaign link বানানোর সময় তাসনিম দেখল numeric id দিয়ে লিংক বানালে সেটা সহজে অনুমান করা যায়, আর অনেক বড়ও হয়। মাহিন বলল base62 ব্যবহার করো: \`0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ\` অ্যালফাবেটে সংখ্যাটাকে ৬২ ভিত্তিক লিখে ফেলো, তাহলে ৬ অক্ষরেই ৫৬ বিলিয়নের বেশি link ধরে।

প্রথম লাইনে \`N\`। পরের \`N\` লাইনে \`E n\` মানে decimal \`n\`-কে base62 কোডে বদলাও, আর \`D code\` মানে base62 কোডকে decimal-এ ফেরাও। \`0\` এর কোড এক অক্ষরের \`0\`। এনকোডে ভাগশেষগুলো উল্টো করে বসাও, ডিকোডে বাঁ থেকে ডানে \`value = value * 62 + index\` হিসাব করো।`,
    inputFormat: `প্রথম লাইনে \`N\`। পরের \`N\` লাইনে \`E n\` অথবা \`D code\`।`,
    outputFormat: `প্রতি লাইনে একটি ফলাফল: এনকোড হলে base62 কোড, ডিকোড হলে decimal সংখ্যা।`,
    constraints: `\`1 <= N <= 200\`
\`0 <= n <= 10^12\`
\`code\`-এ শুধু base62 অ্যালফাবেটের অক্ষর, দৈর্ঘ্য \`1 <= len(code) <= 7\`
সব \`code\` বৈধ, অর্থাৎ decode করলে \`10^12\`-এর মধ্যে থাকে`,
    editorial: `## ধারণা
Base62 হলো ৬২ ভিত্তিক সংখ্যা পদ্ধতি: দশমিক অঙ্কের ১০টা, ছোট হাতের ২৬টা আর বড় হাতের ২৬টা অক্ষর মিলিয়ে ৬২টা চিহ্ন। যেভাবে ১০ ভিত্তিতে প্রতি ঘর ১০ গুণ, এখানে প্রতি ঘর ৬২ গুণ। তাই \`6\` অক্ষরে \`62^6 = 56,800,235,584\` পর্যন্ত কোড হয়, যা ১০ অঙ্কের decimal id-র চেয়ে অনেক ছোট আর URL-এ সুন্দর দেখায়।

এনকোডের সময় সংখ্যাকে বারবার ৬২ দিয়ে ভাগ করে ভাগশেষগুলো নেওয়া হয়; এগুলো ছোট থেকে বড় ঘরে আসে, তাই শেষে উল্টে দিতে হয়। ডিকোড ঠিক উল্টো: বাঁ থেকে প্রতিটা অক্ষরের index নিয়ে \`value = value * 62 + index\`। শূন্যকে খালি স্ট্রিং করলে সমস্যা হয়, তাই \`0\`-কে আলাদা করে এক অক্ষরের \`0\` ধরা হয়েছে।

## ধাপে ধাপে
1. \`N\` পড়ো।
2. প্রতিটা লাইনে অপারেশন আর মান নাও।
3. \`E n\` হলে: \`n == 0\` ফেরত দাও \`0\`, নাহলে \`n % 62\` এর অক্ষর জমিয়ে \`n //= 62\` করো, শেষে জমানো অক্ষরগুলো উল্টাও।
4. \`D code\` হলে: প্রতিটা অক্ষরের অ্যালফাবেট index নিয়ে \`value = value * 62 + index\` চালাও।
5. ফলাফলটা আলাদা লাইনে ছাপো।

\`\`\`python
${BASE62_PY}\`\`\`

## কমপ্লেক্সিটি
একটা সংখ্যার অঙ্ক সংখ্যা \`O(log62 n)\`, যা কার্যত ৭-এর বেশি নয়। মোট সময় \`O(N log n)\`, মেমোরি \`O(1)\` অতিরিক্ত।

## সাধারণ ভুল
- অ্যালফাবেটের ক্রম বদলানো, তাতে encode আর decode দুটোই বদলে যায়।
- \`n == 0\` এর জন্য খালি স্ট্রিং ফেরানো, অথচ দরকার \`0\`।
- এনকোডে ভাগশেষগুলো না উল্টানো, ফলে \`62\` এর কোড \`01\` হয়ে যায়।
- ডিকোডে \`value + index\` লিখে গুণটা বাদ দেওয়া।
- ভাগশেষকে অক্ষর বানানোর আগে ৬২ দিয়ে mod না করা।`,
    difficulty: "EASY",
    points: 100,
    timeLimitMs: 1000,
    memoryLimitMb: 256,
    tags: ["System Design", "Base62", "Encoding"],
    tests: [
      {
        input: `4
E 0
E 61
E 62
D 10
`,
        expectedOutput: "0\nZ\n10\n62\n",
        isSample: true,
      },
      {
        input: `3
E 1000000
D zZ
E 123456789
`,
        expectedOutput: "4c92\n2231\n8m0Kx\n",
        isSample: true,
      },
      {
        input: `3
D 0
E 1
D 1
`,
        expectedOutput: "0\n1\n1\n",
        isSample: false,
      },
      {
        input: `2
D abc
E 3844
`,
        expectedOutput: "39134\n100\n",
        isSample: false,
      },
      {
        input: `2
E 4294967296
D 1000000
`,
        expectedOutput: "4GFfc4\n56800235584\n",
        isSample: false,
      },
    ],
    referencePython: BASE62_PY,
  },
  {
    slug: "learn-sd-shortener",
    title: "Link Shortener Assignment",
    statement: `ক্রিকেট ফাইনালের জন্য চলো Short-এ হাজারো campaign link বানাতে হবে। নুসরাত ঠিক করল, নতুন link এলে ক্রমবর্ধমান id \`1, 2, 3, ...\` নিয়ে base62 কোড বানানো হবে; তবে কিছু কোড আগেই বুক করা আছে (brand নাম, পুরনো campaign), সেগুলো কখনো দেওয়া যাবে না। বুক করা কোড এলে id বাড়িয়ে পরেরটা নাও।

প্রথম লাইনে \`R\`, পরের \`R\` লাইনে বুক করা কোড। তারপর \`N\`, পরের \`N\` লাইনে URL। এরপর \`Q\`, শেষ \`Q\` লাইনে query করা কোড। প্রতিটা URL-এর জন্য পরের বৈধ কোড দাও, তারপর query করা কোডের URL বা \`NOT_FOUND\` ছাপো।`,
    inputFormat: `প্রথম লাইনে \`R\` (বুক করা কোড সংখ্যা), পরের \`R\` লাইনে একটা করে কোড।
তারপর \`N\`, পরের \`N\` লাইনে একটা করে URL।
তারপর \`Q\`, শেষ \`Q\` লাইনে একটা করে query কোড।`,
    outputFormat: `প্রতি URL-এর জন্য এক লাইন: \`<url> -> <code>\`।
তারপর প্রতি query-তে URL, না মিললে \`NOT_FOUND\`।`,
    constraints: `\`0 <= R <= 20\`
\`1 <= N <= 100\`
\`1 <= Q <= 100\`
URL-এ space নেই, দৈর্ঘ্য \`1 <= len <= 100\`
কোড base62 অ্যালফাবেটের, দৈর্ঘ্য \`1 <= len <= 4\`
বুক করা কোড আর URL-এর assigned কোড কখনো এক হয় না`,
    editorial: `## ধারণা
Link shortener-এর মূল কাজ দুটো: নতুন URL-কে ছোট কোড দেওয়া, আর কোড দেখে URL ফেরানো। কোড যদি ক্রমবর্ধমান id থেকে base62 দিয়ে বানানো হয়, তাহলে id বাড়লেই কোড বাড়ে, কিন্তু আগের কোড বদলায় না। এই ক্রমই সবচেয়ে সহজ আর collision-মুক্ত পদ্ধতি, কারণ প্রতিটা id একবারই ব্যবহৃত হয়।

কিছু কোড ব্যবসায়িক কারণে আগেই বুক করা থাকে, যেমন \`help\`, \`app\`, বা কোনো campaign-এর নাম। ওগুলো কখনো assign করা যাবে না, তাই id থেকে কোড বানিয়ে সেটা reserved হলে id বাড়িয়ে আবার চেষ্টা করতে হয়। Query-এর সময় কোড থেকে URL খুঁজতে একটা map রাখলেই যথেষ্ট; না পেলে \`NOT_FOUND\`। বাস্তবে এই map-টা Redis-এ রাখা হয় আর পেছনে database-এ থাকে, যাতে ৪০ হাজার redirect প্রতি সেকেন্ডে সামলানো যায়।

## ধাপে ধাপে
1. \`R\` আর reserved কোডগুলো পড়ে একটা set বানাও।
2. \`N\` আর URL-গুলো পড়ো।
3. \`next_id = 1\` রেখে প্রতিটা URL-এর জন্য base62 কোড বানাও।
4. কোড reserved-এ থাকলে \`next_id\` বাড়িয়ে আবার কোড বানাও, যতক্ষণ না বৈধ হয়।
5. কোড থেকে URL-এর map-এ ঢুকিয়ে \`<url> -> <code>\` ছাপো, তারপর \`next_id\` বাড়াও।
6. প্রতিটা query কোডের জন্য map-এ খোঁজো, না পেলে \`NOT_FOUND\` ছাপো।

\`\`\`python
${SHORTENER_PY}\`\`\`

## কমপ্লেক্সিটি
প্রতি URL-এ কোড বানানো আর reserved চেক মিলিয়ে \`O(N + skip)\`, প্রতিটা query \`O(1)\` গড়ে। মেমোরি \`O(N + R)\`।

## সাধারণ ভুল
- reserved কোড পেলে id না বাড়িয়ে একই কোড দিয়ে দেওয়া।
- reserved চেক করার আগেই map-এ ঢুকিয়ে ফেলা।
- \`next_id\` শুরু করা \`0\` থেকে, যদিও চুক্তি \`1\` থেকে।
- query-তে map না পেলে খালি লাইন ছাপানো, অথচ দরকার \`NOT_FOUND\`।
- reserved কোড আর assigned কোডের তুলনা case-sensitive না রাখা।`,
    difficulty: "MEDIUM",
    points: 200,
    timeLimitMs: 1000,
    memoryLimitMb: 256,
    tags: ["System Design", "URL Shortener", "Base62"],
    tests: [
      {
        input: `2
3
a
4
https://chalo.app/r/1
https://chalo.app/r/2
https://chalo.app/r/3
https://chalo.app/r/4
3
1
4
3
`,
        expectedOutput: "https://chalo.app/r/1 -> 1\nhttps://chalo.app/r/2 -> 2\nhttps://chalo.app/r/3 -> 4\nhttps://chalo.app/r/4 -> 5\nhttps://chalo.app/r/1\nhttps://chalo.app/r/3\nNOT_FOUND\n",
        isSample: true,
      },
      {
        input: `0
2
https://chalo.app/cricket
https://chalo.app/eid
2
1
2
`,
        expectedOutput: "https://chalo.app/cricket -> 1\nhttps://chalo.app/eid -> 2\nhttps://chalo.app/cricket\nhttps://chalo.app/eid\n",
        isSample: true,
      },
      {
        input: `3
1
2
3
2
https://chalo.app/a
https://chalo.app/b
2
4
1
`,
        expectedOutput: "https://chalo.app/a -> 4\nhttps://chalo.app/b -> 5\nhttps://chalo.app/a\nNOT_FOUND\n",
        isSample: false,
      },
      {
        input: `1
9
10
https://chalo.app/p1
https://chalo.app/p2
https://chalo.app/p3
https://chalo.app/p4
https://chalo.app/p5
https://chalo.app/p6
https://chalo.app/p7
https://chalo.app/p8
https://chalo.app/p9
https://chalo.app/p10
2
8
9
`,
        expectedOutput: "https://chalo.app/p1 -> 1\nhttps://chalo.app/p2 -> 2\nhttps://chalo.app/p3 -> 3\nhttps://chalo.app/p4 -> 4\nhttps://chalo.app/p5 -> 5\nhttps://chalo.app/p6 -> 6\nhttps://chalo.app/p7 -> 7\nhttps://chalo.app/p8 -> 8\nhttps://chalo.app/p9 -> a\nhttps://chalo.app/p10 -> b\nhttps://chalo.app/p8\nNOT_FOUND\n",
        isSample: false,
      },
      {
        input: `0
1
https://chalo.app/solo
2
1
Z
`,
        expectedOutput: "https://chalo.app/solo -> 1\nhttps://chalo.app/solo\nNOT_FOUND\n",
        isSample: false,
      },
    ],
    referencePython: SHORTENER_PY,
  },
  {
    slug: "learn-sd-hot-urls",
    title: "Hot URL Ranking",
    statement: `ক্রিকেট ফাইনালের রাতে তাসনিম দেখতে চায় কোন campaign link-গুলো সবচেয়ে বেশি খোলা হচ্ছে, যাতে সেই কয়েকটা link আগে cache-এ রাখা যায়। analytics worker প্রতি মিনিটে URL-এর counter জমা করে, আর এখন top \`K\` বের করতে হবে।

প্রথম লাইনে \`K\`, দ্বিতীয় লাইনে \`N\`, পরের \`N\` লাইনে একটা করে URL (একই URL একাধিকবার আসতে পারে)। প্রতিটা URL কতবার এসেছে গুনে বাছাই করো: সংখ্যা বেশি হলে আগে, সংখ্যা সমান হলে URL-এর অভিধানিক ক্রমে ছোটটা আগে। উপরের \`K\` টা \`<url> <count>\` আকারে ছাপো।`,
    inputFormat: `প্রথম লাইনে \`K\`, দ্বিতীয় লাইনে \`N\`। পরের \`N\` লাইনে একটা করে URL।`,
    outputFormat: `প্রতি লাইনে \`<url> <count>\`, count-এর অবরোহ ক্রমে; সমান count হলে URL-এর ঊর্ধ্বক্রমে।`,
    constraints: `\`1 <= K <= N\`
\`1 <= N <= 200\`
URL-এ space নেই, দৈর্ঘ্য \`1 <= len <= 100\`
আলাদা URL-এর সংখ্যা \`K\`-এর সমান বা বেশি`,
    editorial: `## ধারণা
Hot key বের করার প্রথম ধাপ হলো frequency গোনা, তারপর সাজানো। একটা dictionary দিয়ে প্রতিটা URL-এর count রাখলে এক পাসেই গোনা শেষ। এরপর sort-এর key এমন হতে হবে যাতে count descending হয় আর একই count-এ URL ascending থাকে; Python-এ \`key=lambda item: (-item[1], item[0])\` ঠিক এটাই করে।

তুলনার নিয়মটা নির্দিষ্ট রাখা জরুরি, নাহলে একই ডেটায় দুইবার চালালে ভিন্ন ক্রম আসতে পারে আর cache কোন URL রাখবে সেটা বদলে যায়। বাস্তবে N কোটি হলে পুরো sort না করে size-\`K\` min-heap রাখা হয়, তখন সময় \`O(N log K)\`। এখানে N ছোট, তাই সরাসরি sort-ই যথেষ্ট এবং কোডও পরিষ্কার থাকে।

## ধাপে ধাপে
1. \`K\` আর \`N\` পড়ো।
2. পরের \`N\` লাইনের URL একটা list-এ নাও।
3. \`Counter\` দিয়ে প্রতিটা URL-এর frequency বের করো।
4. জোড়াগুলো \`(-count, url)\` key দিয়ে সাজাও।
5. প্রথম \`K\` টা নিয়ে \`<url> <count>\` ফরম্যাটে ছাপো।

\`\`\`python
${HOT_URLS_PY}\`\`\`

## কমপ্লেক্সিটি
গোনা \`O(N)\`, sort \`O(U log U)\` যেখানে \`U\` আলাদা URL-এর সংখ্যা। মেমোরি \`O(U)\`।

## সাধারণ ভুল
- কেবল count দিয়ে sort করা, ফলে সমান count-এ ক্রম অনির্দিষ্ট হয়ে যায়।
- count ascending-এ সাজিয়ে top নেওয়া।
- \`Counter\` না ব্যবহার করে প্রতিটা URL-এর জন্য আবার পুরো list স্ক্যান করা, তাতে \`O(N^2)\` হয়ে যায়।
- \`K\` এর বেশি লাইন ছাপানো।
- URL আর count-এর মাঝে একাধিক space দেওয়া।`,
    difficulty: "MEDIUM",
    points: 200,
    timeLimitMs: 1000,
    memoryLimitMb: 256,
    tags: ["System Design", "Analytics", "Sorting"],
    tests: [
      {
        input: `2
5
/chalo/r/1
/chalo/r/2
/chalo/r/1
/chalo/r/3
/chalo/r/2
`,
        expectedOutput: "/chalo/r/1 2\n/chalo/r/2 2\n",
        isSample: true,
      },
      {
        input: `3
6
/chalo/a
/chalo/b
/chalo/c
/chalo/b
/chalo/c
/chalo/c
`,
        expectedOutput: "/chalo/c 3\n/chalo/b 2\n/chalo/a 1\n",
        isSample: true,
      },
      {
        input: `1
2
/chalo/z
/chalo/y
`,
        expectedOutput: "/chalo/y 1\n",
        isSample: false,
      },
      {
        input: `3
3
/chalo/m
/chalo/n
/chalo/o
`,
        expectedOutput: "/chalo/m 1\n/chalo/n 1\n/chalo/o 1\n",
        isSample: false,
      },
      {
        input: `2
4
/chalo/final
/chalo/final
/chalo/semi
/chalo/semi
`,
        expectedOutput: "/chalo/final 2\n/chalo/semi 2\n",
        isSample: false,
      },
    ],
    referencePython: HOT_URLS_PY,
  },
];
