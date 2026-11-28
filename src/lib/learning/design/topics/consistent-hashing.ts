import type { LearningTopicDefinition } from "@/lib/learning/types";

const consistentHashingConcept = `## কেন দরকার

চলো-র trip data ৪টা shard-এ ভাগ ছিল \`hash(trip_id) % 4\` দিয়ে। ব্ল্যাক ফ্রাইডেতে load বাড়ল, নুসরাত ৫ম shard যোগ করল। তারপর দেখা গেল প্রায় ৮০% key নতুন shard-এ চলে গেছে—cache miss, rebalancing ৬ ঘণ্টা, আর তার মধ্যে ingestion প্রায় বন্ধ। মাহিন বলল, "Shard সংখ্যা বদলালেই সব key নড়ে—এই সমস্যার নাম modulo hashing।"

**Consistent hashing** ring-এ shard আর key বসায়; shard যোগ/বাদ হলে শুধু তার পাশের অংশটুকু নড়ে। ৪ থেকে ৫ shard-এ modulo-তে ~৮০% key move করে, ring-এ সাধারণত ~২০%। এই পার্থক্যই বড় cluster-এ রাতের ঘুম বাঁচায়।

## মূল ধারণা

**Ring।** Hash space 0…2^32-1 একটা বৃত্ত; প্রতিটা shard-এর hash ring-এ একটা point। Key-র hash থেকে ঘড়ির কাঁটার দিকে প্রথম shard-ই owner।

**Virtual node।** একটা shard-এর এক point থাকলে distribution অসম হয়; ১০০–২০০ vnode (shard#1, shard#2…) দিলে ring মসৃণ হয়। vnode বেশি = balance ভালো, metadata বেশি।

**Key movement।** শুধু নতুন shard-এর আগের segment-এর key নতুন shard-এ যায়; বাকিরা থাকে। Shard remove করলে তার segment পরের shard-এ merge হয়।

**Replication।** প্রতিটা key N replica-তে রাখতে ring-এ পরের N-1 distinct shard-এ লিখো; shard down হলে replica থাকে।

**Hot key।** Ring distribution ঠিক হলেও একটা viral key এক shard-এ সব load দিতে পারে; key salting/split hot key আলাদা সমস্যা, ring সমাধান নয়।

**Consistency।** Ring map cache করো; membership change-এ versioned ring; client stale ring-এ ভুল shard-এ যেতে পারে, server redirect/retry।

| পদ্ধতি | Shard add-এ key move | Balance | Implementation |
| --- | --- | --- | --- |
| Modulo | প্রায় সব | ভালো | সহজ |
| Range | সীমিত | hot range | মাঝারি |
| Consistent ring | ~1/N | vnode-এ নির্ভর | মাঝারি |
| Rendezvous | ~1/N | ভালো | সহজ-ish |

## কোডে দেখি

Ring-এ key assignment আর movement মাপা:

\`\`\`python
import bisect

def h(text):
    return sum((i + 1) * ord(c) for i, c in enumerate(text)) % 360

class Ring:
    def __init__(self, shards, vnodes=100):
        self.points = sorted(
            (h(f"{shard}#{v}"), shard)
            for shard in shards for v in range(vnodes)
        )
        self.keys = [point for point, _ in self.points]

    def owner(self, key):
        i = bisect.bisect_left(self.keys, h(key))
        return self.points[i % len(self.points)][1]

before = Ring(["s0", "s1", "s2", "s3"])
after = Ring(["s0", "s1", "s2", "s3", "s4"])
moved = sum(before.owner(f"trip:{i}") != after.owner(f"trip:{i}") for i in range(10000))
print("moved", moved / 100)  # percent
\`\`\`

\`\`\`text
modulo: hash(key) % 4 -> hash(key) % 5, most keys move
ring:   only keys in the new shard's segment move (~1/5)
\`\`\`

## ধাপে ধাপে

১. **Shard সংখ্যা/ring size ঠিক করো।** ৪–৫ shard, প্রতি shard ১০০–২০০ vnode; metadata Redis/DB-তে।

২. **Ring build করো।** Shard+vnode hash, sort, binary search owner; key hash stable (MD5/SHA)।

৩. **Replication।** Ring-এ পরের N-1 distinct shard; quorum W/R; shard failure-এ replica।

৪. **Rebalance।** নতুন shard যোগ করে movement মাপো; dual-write/backfill; traffic সরাও; পুরোনো data expire।

৫. **Client ring।** Versioned ring + cache; stale হলে redirect/retry; membership change event।

## সাধারণ ভুল

- \`hash % N\` দিয়ে shard বাছা। Shard সংখ্যা বদলালেই প্রায় সব key নড়ে; ring ব্যবহার করো।
- vnode কম রাখা। ১ point/shard-এ distribution অসম; ১০০+ vnode ব্যবহার করো।
- Replica ring-এ পরের physical shard না দেখা। একই shard-এর vnode হলে replica একই জায়গায় পড়ে; distinct shard নাও।
- Stale ring-এ client পাঠানো। Membership version/redirect ছাড়া ভুল shard-এ write যাবে।
- Hot key-কে ring দিয়ে সমাধান ভাবা। Viral key আলাদা salt/split দরকার।
- Production-এ দুর্বল hash। \`sum(ord)\` শুধু demo; MD5/SHA ব্যবহার করো।

### ল্যাব: movement মাপো

৪ shard, ১০০ vnode, ১০,০০০ key নিয়ে উপরের code চালাও; ৫ম shard যোগ করে কত % key নড়ল দেখো। এরপর vnode ১ করে আবার চালাও—distribution কত অসম হয়? দুই সংখ্যা তুলনা করো।

### চিট শিট

| প্রশ্ন | উত্তর |
| --- | --- |
| Owner? | clockwise first point |
| vnode? | ১০০–২০০ |
| Add shard? | ~1/N move |
| Replica? | next N-1 shard |
| Hot key? | salt/split |
| Stale ring? | redirect/retry |

### প্রোডাকশন নোট

Ring map-এ shard order/membership version রাখো; deployment-এ ring একসাথে বদলালে client/server mismatch। Rebalance-এ dual-read/write window রাখো, নইলে key হারাবে। Vnode hash ভালো hash function দিয়ে করো; \`sum(ord)\` শুধু শেখার জন্য, production-এ MD5/SHA-256।

`;

export const consistentHashingTopic: LearningTopicDefinition = {
  slug: "consistent-hashing",
  title: "Consistent Hashing",
  titleBn: "কনসিস্টেন্ট হ্যাশিং",
  summary: "ring, virtual node, shard add/remove-এ key movement আর replication।",
  concept: consistentHashingConcept,
  contentOnly: true,
  guidedProblemSlugs: [],
  practiceProblemSlugs: { easy: [], medium: [], hard: [] },
  extraProblemSlugs: [],
};
