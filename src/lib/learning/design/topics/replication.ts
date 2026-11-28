import type { LearningTopicDefinition } from "@/lib/learning/types";

const replicationConcept = `## কেন দরকার

ড্রাইভার রফিক নিজের ফোন নম্বর বদলালেন, আর সাপোর্ট হেল্পডেস্কে এলেন সিদ্ধান্ত দিতে। নুসরাত ড্যাশবোর্ড থেকে পুরনো নম্বরই দেখলেন আর OTP (একবারের কোড) পুরনো নম্বরেই পাঠালেন—প্রায় ২০ মিনিট লাগল বুঝতে, এবং ৪৭ জন ড্রাইভারের ক্ষেত্রে এই ধরনের অভিজ্ঞতা হয়েছিল। কারণ ছিল নতুন, ছিল replication lag: ড্যাশবোর্ড যে replica (প্রতিলিপি, পড়ার জন্য আলাদা কপি) থেকে পড়ছিল, সেখানে লেখাটা এখনো পৌঁছায়নি—সেই মুহূর্তে বিলম্ব ১২০ms, কিন্তু batch চলাকালে ১২ সেকেন্ড। মাহিন বললেন, "লেখাটা primary-এ হয়ে গেছে, কিন্তু যে পড়ছে সে সেখানে পৌঁছায়নি। read-your-own-write ধরা দরকার।" এই টপিক replication-এর ঠিক এই দুই দিকে—কপি কীভাবে চলে, আর কপি না থাকলে বা ভাঙলে কী হয়।

## মূল ধারণা

**Primary লেখে, replica পড়ে।** Primary (মূল সার্ভার) সব লেখা নেয়, WAL/binlog stream করে replica-তে পাঠায়; replica থেকে পড়ার চাপ আলাদা হওয়ায় primary হালকা থাকে। ১ primary + ২ replica হলে read scale ৩ গুণ এবং একটা মরলেও পড়া চলতে থাকে।

**Sync বনাম async: দুটোই দাম দেয়।** Sync (সমকালীন) মানে commit-এর আগে replica থেকে হ্যাঁ ফেরত—দুই জায়গায় লেখা নিশ্চিত, কিন্তু প্রতিটা লেখায় নেটওয়ার্কের দাম যোগ হয়; একটা replica বন্ধ হলে লেখাই আটকে যায়। Async (অসমকালীন) দ্রুত, কিন্তু primary মরলে শেষ কয়েক মিলিসেকেন্ডের লেখা হারাতে পারে, আর lag সবসময় থাকে। বেশিরভাগ অ্যাপ async বেছে নেয়, তাই lag সমস্যাটাই নিজেকে সামলাতে হয়।

**Read-your-write সমাধান তিনটা।** (১) লেখার পরে ২ সেকেন্ড সেই ইউজারকে primary থেকে পড়া (session pinning), (২) replica-তে লেখার সময় হিসাব করে শুধু ওই সময়ের পরের ডেটাই দেখা, (৩) গুরুত্বপূর্ণ ফল (যেমন পেমেন্ট status) সবসময় primary থেকে।

**Failover আর split brain।** Primary মরলে replica প্রোমোশন পায়—এখানে দুটো ঝুঁকি। এক, promotion-এর আগে যত লেখা replica-তে আসেনি সেগুলো হারায় (data loss); দুই, পুরনো primary আবার ফিরে এলে দুটো সার্ভারই নিজেকে একমাত্র বলে লেখে চলে—এটাই split brain (বিভাজিত মস্তিষ্ক), যা দুই দিকের ডেটা একে অপরকে কাটে। এর বাইরের কোনো লেখার অনুমতি না দেওয়াই সমাধান (fencing)।

| বিষয় | Sync | Async |
| --- | --- | --- |
| Commit নিশ্চয়তা | দুই জায়গায় নিশ্চিত | primary-এ নিশ্চিত, replica-য় নিশ্চিত নয় |
| লেখার গতি | ধীর | দ্রুত |
| Replica বন্ধ হলে | লেখা আটকতে পারে | লেখা চলতে থাকে |
| লাগে যা পড়ায় | কম বিলম্ব | ১২০ms–১২s পর্যন্ত |
| উপযুক্ত | লেজার, স্টক লেজার | প্রায় সব অ্যাপ |

## কোডে দেখি

Lag ধরা আর ভুল পড়া রোধের ছোট নমুনা:

\`\`\`python
import time
primary, replica, lag = {}, {}, 0.12

def write(k, v):
    primary[k] = v
    return time.time()

def read(user, k, since):
    return primary[k] if time.time() - since < 5 else replica.get(k, primary[k])

t = write("phone", "+880171111111")
replica["phone"] = "+880171111111"   # ১২০ms পর পৌঁছাল
print(read("rakib", "phone", t))     # লেখার সাথে সাথে primary থেকে
\`\`\`

৫ সেকেন্ডের ভিতরে ইউজার যাকে লিখেছে, সে primary থেকে পড়ে—lag থাকলেও নিজের লেখা দেখতে পায়।

## ধাপে ধাপে

১. **replica আর lag মাপো।** \`replication lag\` metric ছাড়া সমস্যা অদৃশ্য; p95 lag ১ সেকেন্ড ছাড়ালেই অ্যালার্ট।

২. **কোন পড়া কোথায় যাবে ঠিক করো।** রিপোর্ট ও timeline replica-তে, কিন্তু লেখার পরের পড়া, পেমেন্ট ও সীমিত সিদ্ধান্ত primary-এ।

৩. **লেখার পরে পড়ার নিয়ম বসাও।** গুরুত্বপূর্ফ ফ্লোতে ২ সেকেন্ড primary pin, বা সময়-ভিত্তিক শর্ত।

৪. **Failover খেলা চালাও।** staging-এ primary বন্ধ করে দেখো কত সেকেন্ডে replica উঠল, কত লেখা হারাল, আর পুরনো primary ফিরে এলে কী হয়—আগেই বোঝা দরকার।

## সাধারণ ভুল

- সব পড়া replica-তে পাঠিয়ে দেওয়া। লেখার পরের পড়া ভুল ফল দেবে, তাতে ইউজারই দোষী হবে।
- Replication lag-কে "নিছক ms" ভাবা। batch বা ব্যাকফিলে সেটি ১২ সেকেন্ড পর্যন্ত যায়।
- Failover-এর পর পুরনো primary-কে স্বয়ংক্রিয়ভাবে লেখার অনুমতি ফেরত দেওয়া। split brain হলে দুই ডেটা একে অপরকে কাটবে।
- একটাই replica রেখে দেওয়া। ওটি মরলে আর কোনো ফলব্যাক নেই, আর রিড্রেন করতেও যায় না।

### ল্যাব: নিজে যাচাই

Postgres-এ দুই টার্মিনালে লাগ-দেখা অনুশীলন করো:

\`\`\`bash
psql -c "show wal_receiver_status;"
psql -c "select pg_last_wal_receive_lsn(), pg_last_wal_replay_lsn();"
\`\`\`

এরপর এক দিকে দ্রুত ১০০০ রো INSERT চালাও, অন্য দিকে \`pg_last_wal_replay_lsn()\` বারবার দেখো—শেষ LSN-টা কত দেরিতে বাড়ল, সেটাই তোমার lag। বন্ধ করে দিলে কত ঘণ্টা পরে মিলবে সেটাও হিসেব করো।

### চিট শিট

\`\`\`bash
psql -c "select now() - pg_last_xact_replay_timestamp();"   # lag
psql -c "select * from pg_stat_replication;"                # কারা কাছে আছে
\`\`\`

| প্রশ্ন | উত্তর |
| --- | --- |
| কম বিলম্ব | Sync বা primary-এ পড়া |
| Read-your-write | ২ সেকেন্ড primary pin |
| Failover আগে | Fencing + quorum |
| Data loss | শেষ flush না হলে async-এ |
| Split brain | পুরনো primary-এর লেখা বন্ধ |

### প্রোডাকশন নোট

Replication মানে উপায়, নিশ্চয়তা নয়—লেখার পরে পড়ার নিয়ম আলাদা করে লেখা ছাড়া সুবিধা অর্ধেক। প্রতিটা ইউজারের সামনের পড়া কোথায় যাবে তা ফ্লো ধরে তালিকা বানাও, lag-এর জন্য অ্যালার্ট রাখো, আর failover মাসে একবার staging-এ অভ্যাস করো—যেদিন আসল প্রাইমারি মরবে, সেদিন প্রথমবার চেষ্টা করা যাবে না।`;

export const replicationTopic: LearningTopicDefinition = {
  slug: "replication",
  title: "Replication",
  titleBn: "রেপ্লিকেশন",
  summary: "primary-replica, lag আর failover—কপি রাখলে যা লাভ, যা ঝুঁকি।",
  concept: replicationConcept,
  contentOnly: true,
  guidedProblemSlugs: [],
  practiceProblemSlugs: { easy: [], medium: [], hard: [] },
  extraProblemSlugs: [],
};
