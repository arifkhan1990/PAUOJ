import type { LearningTopicDefinition } from "@/lib/learning/types";

const capstoneConcept = `## কেন দরকার

বৃহস্পতিবার সন্ধ্যা, ক্রিকেট ফাইনাল শুরুর ৩০ মিনিট আগে। চলো Short-এ ৪০ হাজার ক্যাম্পেইন লিংক তৈরি হয়েছে—ম্যাচের বিজ্ঞাপন, রেস্টুরেন্ট অফার, টিকিট রেফারেল। প্রতিটা লিংকে ক্লিক মানে একটা HTTP redirect; peak-এ সেকেন্ডে ৪০ হাজার redirect আসবে, দিনে ১০ কোটি লিংক সামলাতে করতে হবে। ফাইনাল শেষে analytics টিম জানতে চাইবে কোন লিংক কতবার খোলা হল।

নুসরাতের হাতে ৪৫ মিনিট। তাসনিম বলল, "সিম্পল রাখো—একটা টেবিল, একটা endpoint।" মাহিন বলল, "সিম্পল রাখো, কিন্তু ৩টা প্রশ্নের উত্তর দাও: ৪০k/s কীভাবে সামলাবে, Redis মরে গেলে কী হবে, আর analytics redirect-কে ধীর করবে না কীভাবে?" এই ক্যাপস্টোনে আমরা পুরো URL shortener ডিজাইন করব—এক সার্ভার থেকে ৪০ হাজার redirect/s পর্যন্ত।

## মূল ধারণা

**Requirements আগে।** Functional: \`POST /links\` নতুন short link, \`GET /:code\` redirect, expiry, analytics (click count)। Non-functional: ৯৯.৯৯% read availability, p95 redirect < ৫০ms, ১০০M link, ৪০k redirect/s peak, analytics eventual। Write ৪০/s, পড়া ৪০,০০০/s—read:write ≈ ১০০০:১, তাই read path-কে আলাদা করে অপ্টিমাইজ করাই আসল কাজ।

**Napkin math।** ১০০M link × ৫০০ byte metadata ≈ ৫০GB—একটা DB-তে অনায়াসে ধরে। কিন্তু ৪০k/s redirect এক DB-তে যাবে না। ৯৯% cache hit ধরলে DB-তে ৪০০ read/s—একটা replica সহজে সামলাবে। Analytics ৪০k event/s আলাদা queue-তে গেলে redirect path হালকা থাকে।

**কোড কত বড়?** Base62-এ ৭ অক্ষরে ৬২^৭ ≈ ৩.৫ ট্রিলিয়ন combination—১০০M লিংকের জন্য যথেষ্ট। ৬ অক্ষরে ৫৬.৮ বিলিয়ন, তাও চলে; ৭ নিলে ভবিষ্যতে নিরাপদ। Sequential ID-কে base62-তে encode করলে code predictable হয়; abuse এড়াতে random/salt বা scrambled ID ব্যবহার করো।

**API contract।** \`POST /links {url, expiresAt?}\` → \`201 {code, shortUrl}\`; \`GET /:code\` → \`302 Location\` (302 ক্লিক ট্র্যাক করে, 301 ব্রাউজার cache করে analytics হারায়)। \`GET /health\` → 200। \`GET /:code\`-এ \`Cache-Control: public, max-age=60\` দিলে CDN hot link সামলাবে, কিন্তু analytics event তখনও server-এ পাঠাতে হবে—তাই redirect endpoint-এ ছোট async publish।

**Read path আলাদা।** Client → CDN (hot link) → load balancer → redirect API → Redis (\`code → url\`) → miss হলে DB replica → Redis-এ set → 302। CDN ৯৯% hot link সামলালে API-তে চাপ কমে; Redis hit ৯৯% হলে DB-তে প্রায় কিছুই যায় না।

**Write path আলাদা।** \`POST /links\` → API → ID generator (Snowflake/base62) → primary DB → outbox event → analytics queue। Write ৪০/s, তাই primary একাই যথেষ্ট; future-এ shard করা যায় \`code\` prefix দিয়ে।

**Sharding আর replication।** Link table \`code\` দিয়ে shard করলে redirect lookup এক shard-এ শেষ হয়। Read replica analytics আর fallback lookup-এর জন্য। ১০০M row এক shard-এ ধরলেও write ৪০/s—তাই sharding এখনই দরকার নেই; ভবিষ্যতে ১০x হলে \`code\` prefix দিয়ে ভাগ করো।

**Expiry আর abuse।** \`expires_at\` index দিয়ে expired link hourly job-এ মুছে ফেলো; redirect-এ expired হলে 410। Open redirect abuse ঠেকাতে allowlist/denylist, rate limit, captcha on create, আর malware URL scan। প্রতিটা create-এ user/IP quota।

**Observability।** Redirect p95, 5xx rate, Redis hit rate, DB replica lag, queue depth, DLQ size, top hot codes। SLO: ৯৯.৯৯% successful redirects, p95 < ৫০ms। Alert: 5xx > ০.১%, Redis hit < ৯০%, queue oldest > ৩০s।

**Failure drill।** Redis down → API DB replica-তে fallback, hit rate ০ কিন্তু service alive। Replica lag > ২s → read primary-তে fallback for critical codes। Queue backlog → analytics worker scale, redirect unaffected। DB primary down → read-only mode, create 503 but redirects চলবে।

| Requirement | Decision | কেন |
| --- | --- | --- |
| ৪০k redirect/s | CDN + Redis + DB replica | read path আলাদা, DB-তে ৪০০/s |
| ১০০M link | ৭-char base62 + single primary | ৫০GB, write ৪০/s |
| ৯৯.৯৯% read | multi-AZ replica, Redis failover | single point নয় |
| analytics | async queue + outbox | redirect path-এ DB write নয় |
| abuse | rate limit + scan + quota | open redirect ঝুঁকি |
| expiry | expires_at index + hourly sweep | storage ও নিরাপত্তা |

![চলো Short-এর ক্যাপস্টোন আর্কিটেকচার: CDN, load balancer, redirect API, Redis, sharded Postgres আর analytics queue](/learning/system-design/capstone.svg)

## কোডে দেখি

Base62 encode/decode—short code-এর ভিত্তি:

\`\`\`python
ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ"

def encode(number: int) -> str:
    if number == 0:
        return ALPHABET[0]
    out = []
    while number:
        number, rem = divmod(number, 62)
        out.append(ALPHABET[rem])
    return "".join(reversed(out))

def decode(code: str) -> int:
    value = 0
    for char in code:
        value = value * 62 + ALPHABET.index(char)
    return value
\`\`\`

Redirect endpoint-এ cache-aside আর analytics publish:

\`\`\`python
def redirect(code: str) -> Response:
    url = redis.get(f"link:{code}")
    if url is None:
        row = db_replica.fetch_link(code)
        if row is None or row.expires_at < now():
            return Response(status=404)
        url = row.url
        redis.setex(f"link:{code}", 300, url)
    queue.publish("click", {"code": code, "at": now()})
    return Response(status=302, headers={"Location": url})
\`\`\`

Schema-তে \`code\` unique, \`expires_at\` indexed, আর analytics আলাদা:

\`\`\`sql
CREATE TABLE links (
  code text PRIMARY KEY,
  url text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz,
  owner_id uuid
);
CREATE INDEX links_expires_idx ON links (expires_at) WHERE expires_at IS NOT NULL;

CREATE TABLE click_events (
  code text NOT NULL,
  clicked_at timestamptz NOT NULL,
  country text
) PARTITION BY RANGE (clicked_at);
\`\`\`

## ধাপে ধাপে

১. **Requirements লিখো।** Functional/non-functional, read/write ratio, latency SLO, data size, retention—এক লাইনে। এগুলো না লিখে ডিজাইন শুরু করলে সিদ্ধান্ত পক্ষপাতদুষ্ট হয়।

২. **Napkin math করো।** ১০০M × ৫০০B = ৫০GB; peak ৪০k/s; cache ৯৯% হলে DB ৪০০/s। সংখ্যা মিললে ডিজাইন এগোও, না মিললে requirement প্রশ্ন করো।

৩. **Read path আঁকো।** CDN → LB → API → Redis → replica। প্রতিটা hop-এ latency budget বসাও; p95 ৫০ms-এর মধ্যে কোথায় কত আছে দেখো।

৪. **Write path আঁকো।** ID generator → primary → outbox → analytics queue। Write ৪০/s, তাই primary একাই চলে; shard future-এর জন্য রাখো।

৫. **Failure drill চালাও।** Redis বন্ধ, replica lag, queue backlog, primary down—চারটা scenario-তে সিস্টেম কী করবে লিখে ফেলো। যেটায় 5xx আসে, সেটার fallback যোগ করো।

## সাধারণ ভুল

- Redirect path-এ synchronous analytics write। ধীর analytics DB পুরো redirect-কে ধীর করবে; event queue-তে পাঠাও।
- \`301\` ব্যবহার করে analytics আশা করা। ব্রাউজার permanent redirect cache করে, পরের click server-এ আসে না।
- Sequential ID-কে base62 করে predictable code বানানো। কেউ code অনুমান করে private link খুঁজে পাবে; salt/scramble ব্যবহার করো।
- Redis-এ TTL না দেওয়া। hot link চিরকাল থাকলে expired URL-ও redirect হবে, আর memory বাড়বে।
- Open redirect allowlist না রাখা। \`javascript:\` বা internal IP URL ঢুকলে চলো Short phishing/SSRFের হাতিয়ার হবে।
- ১০০M row-এ এখনই sharding করা। Write ৪০/s, এক primary যথেষ্ট; অপ্রয়োজনীয় shard cross-shard complexity বাড়ায়।

### ল্যাব: base62 আর cache নিজে চালাও

Python-এ encode/decode লিখে দেখো, তারপর Redis-এ redirect cache:

\`\`\`bash
python3 - <<'PY'
ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ"
def encode(n):
    if n == 0: return ALPHABET[0]
    out = []
    while n:
        n, r = divmod(n, 62)
        out.append(ALPHABET[r])
    return "".join(reversed(out))
for i in [0, 1, 61, 62, 12345, 100000000]:
    print(i, encode(i))
PY

redis-cli SETEX link:abc123 300 https://example.com/ride
redis-cli GET link:abc123
redis-cli TTL link:abc123
\`\`\`

প্রথম লুপে \`0 → 0\`, \`61 → Z\`, \`62 → 10\` দেখবে—base62-এর ক্যারি। Redis-এ ৩০০ সেকেন্ড TTL দিয়ে hot link cache করলে redirect path-এ DB-তে যেতে হবে না।

### চিট শিট

\`\`\`bash
curl -i -X POST /links -d '{"url":"https://example.com"}'   # তৈরি
curl -i /abc123                                             # 302 redirect
redis-cli GET link:abc123                                   # cache
redis-cli TTL link:abc123                                   # মেয়াদ
\`\`\`

| প্রশ্ন | উত্তর |
| --- | --- |
| কত character? | ৭ base62 ≈ ৩.৫T combination |
| 301 নাকি 302? | 302, analytics ধরে রাখতে |
| cache TTL? | hot link ৫–১০ মিনিট, CDN ৬০s |
| DB shard? | এখন নয়; ১০x হলে code prefix |
| Redis down? | replica fallback, hit ০ কিন্তু alive |

### প্রোডাকশন নোট

Redirect endpoint-এ কোনো synchronous analytics write রাখো না; একটা ধীর analytics DB পুরো redirect path-কে ধীর করবে। \`302\` ব্যবহার করো যদি click count দরকার হয়; \`301\` permanent cache করে analytics হারায়। Open redirect abuse ঠেকাতে URL scheme allowlist (\`http/https\`), private IP block, rate limit আর malware scan—নাহলে চলো Short হয়ে উঠবে phishing লঞ্চপ্যাড। Analytics event-এ PII রাখো না; country-level aggregate যথেষ্ট।

`;

export const capstoneUrlShortenerTopic: LearningTopicDefinition = {
  slug: "capstone-url-shortener",
  title: "Capstone: Short Links at Scale",
  titleBn: "ক্যাপস্টোন: কোটি শর্ট লিংক",
  summary:
    "ক্রিকেট ফাইনালের চাপে চলো Short-এর পুরো ডিজাইন: base62, ক্যাশ, শার্ডিং, রেট লিমিট আর failure drill।",
  concept: capstoneConcept,
  guidedProblemSlugs: ["learn-sd-base62", "learn-sd-shortener"],
  practiceProblemSlugs: { easy: [], medium: [], hard: [] },
  extraProblemSlugs: ["learn-sd-hot-urls"],
};
