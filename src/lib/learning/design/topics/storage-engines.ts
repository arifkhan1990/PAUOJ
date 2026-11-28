import type { LearningTopicDefinition } from "@/lib/learning/types";

const storageEnginesConcept = `## কেন দরকার

চলো-র ড্রাইভার ফোন থেকে প্রতি সেকেন্ডে ৪০ হাজার ইভেন্ট পাঠায়—লোকেশন পিং, স্ট্যাটাস বদল, স্কোর আপডেট। নতুন ইভেন্ট স্টোর দিয়ে লেখার গতি দারুণ, প্রতি সেকেন্ডে কয়েক লাখ রো বসছিল। কিন্তু ছয় সপ্তাহ পর রাত ২:১০-এ p99 লাফ দিল ১২০ms থেকে ৯০০ms-এ, ২৫ মিনিট ধরে ধীর থাকল আর ডিস্কের I/O দাঁড়িয়ে গেল ৯৮%। কারণ ছিল নতুন, ছিল compaction (সংকুচন): ছরা-ছরা ছোট ফাইল মিলিয়ে বড় করার প্রক্রিয়া চলছিল, আর সেই সময় পুরনো ডেটাও পড়তে হচ্ছিল। মাহিন বললেন, "তুমি ডাটাবেস নয়, তুমি স্টোরেজ ইঞ্জিন বেছেছো—তার নিয়মও বুঝতে হবে।" এই টপিক বলে দেয় B-tree আর LSM কেন ভিন্ন, আর কোনটা কোথায় বসে।

## মূল ধারণা

**WAL (Write-Ahead Log, আগে লেখা লগ) হলো জীবনরেখা।** যেকোনো ইঞ্জিনই আগে ছোট append-only লগ-এ লেখে (সিকোয়েনশাল, তাই দ্রুত), তারপর মূল জায়গায় সেটা বসায়। ক্র্যাশ হলে লগ থেকে ফিরে আনা যায়—এটাই durability (টিকে থাকা)। WAL ছাড়া "লেখা হয়েছে" বললেও বিদ্যুৎ গেলে ডেটাও যেতে পারে।

**B-tree: নামলে এক জায়গায়।** গোছানো key-এর পাতা (page, সাধারণত ৮–১৬ KB) রাখে, পড়া অতি দ্রুত এবং ধারাবাহিক (p50 ভালো)। কিন্তু লেখা random: যেখানে জায়গা খালি, সেখানে বসাতে হয়, আর পাতা ভাঙলে নতুন জায়গা খোঁজা। Read amplification কম, write amplification মাঝারি। এখানেই Postgres আর InnoDB; সেইজন্য তাদের random write-এ কিছুটা সীমা।

**LSM tree: আগে লেখো, পরে সাজাও।** নতুন লেখা membuffer-এ (RAM) জমে, পূর্ণ হলে ছরা-ছরা sorted ফাইল (SSTable) হয়ে বের হয়। লেখা পুরোটাই sequential, তাই বিপুল দ্রুত। খরচ এসে পড়ে পরে: compaction-এ একটা রো একাধিকবার নতুন ফাইলে লেখা হয় (write amplification ১০–৩০ গুণ), আর পড়ার সময় একাধিক স্তর খোলা লাগে (read amplification)। RocksDB আর Cassandra এখানের দারোগা।

| দিক | B-tree (Postgres/InnoDB) | LSM (RocksDB/Cassandra) |
| --- | --- | --- |
| লেখা | random, মাঝারি | sequential, খুব দ্রুত |
| পড়া | এক জায়গায়, দ্রুত | একাধিক স্তর খুঁজে |
| Compaction | নেই (বিভাজন আছে) | অবশ্যই, I/O ঝুঁকি |
| Write amplification | কম–মাঝারি | ১০–৩০ গুণ |
| ডিস্ক ব্যবহার | স্থির, দামি | কম শুরুতে, বাড়ে পরে |
| কোথায় বসে | ট্রানজেকশন + রিপোর্ট | ইভেন্ট, লগ, সময়-ধরে |

## কোডে দেখি

একটা ছোট LSM-এর কল্পনা—লেখা সস্তা, পড়ায় মেরামতের দাম:

\`\`\`python
def write_amp(levels):
    return levels * 3

def read_amp(levels):
    return levels

rows, rows_per_file, fanout = 10**9, 10000, 10
total_files = rows // rows_per_file
files, levels = total_files, 1
while files > fanout:
    files //= fanout
    levels += 1
print("files", total_files, "levels", levels, "write_amp", write_amp(levels))
\`\`\`

১০ কোটি রো প্রতি ১০ হাজার করে ভাগ করলে ১ লাখ ফাইল, আর ভাগ ১০ করতে করতে levels দাঁড়াল ৫—মানে একটা লেখা ১৫ বার পুনর্লেখিত হতে পারে। এই হিসাব দিয়েই disk IOPS বাঁচানো যায়।

## ধাপে ধাপে

১. **কাজের ধরন ধরো।** transaction + মিলিয়ে পড়া হলে B-tree; কোটো রিকোর্ড লেখা আর সময়-ধরে পড়া হলে LSM। এক সিদ্ধান্তে সব বান্দিয়ে ফেলো না।

২. **WAL আর backup যাচাই করো।** point-in-time recovery কাজ করে কিনা নিজে মেলে দেখো; ক্র্যাশ-এর পর কত সেকেন্ডের ডেটা আসতে পারে, সেটা লেখা থাকবে।

৩. **Compaction-এর সময়সূচি বুঝো।** কখন চলে, কত দেরি, কত I/O লাগে—এই তিনটা না জানলে ধীরতা এলে শুধু ডাটাকে দোষ দেবে।

৪. **Write burst-এর জন্য জায়গা রাখো।** membuffer, compaction queue আর disk IOPS—তিনটাই লেখার গতি নির্ধারণ করে।

## সাধারণ ভুল

- লেখার বেঞ্চমার্ক দেখেই সিদ্ধান্ত। compaction-এর সময়ের পড়া আলাদা মাপতে হবে।
- Compaction সম্পূর্ণ বন্ধ বা উপেক্ষা করা। ফাইল বাড়তে থাকলে পড়াই ধীর হয়ে যাবে।
- Postgres-এ যে কিছু লেখা যায় ভাবা LSM-এও তার চেয়ে দ্রুত হবে। একই হার্ডওয়্যারে তুলনা করো।
- WAL লগ আলাদা ড্রাইভে না রাখা। একই ডিস্কে চাপ বাড়লে durability-ই ধীর হয়।

### ল্যাব: নিজে যাচাই

একই ডেটায় আগে-পরে মাপো: একটা ফাইলে যাদাত করে লেখা (random) আর শেষে sort করে লেখা (sequential) একই রো সংখ্যায় কত সময় নেয়:

\`\`\`bash
python3 -c "
import time,random
n=200000; d=[(random.random(),'x') for _ in range(n)]
t=time.time()
[open('db.txt','a').write(str(x)) for x in d]
print('append', round(time.time()-t,2))
t=time.time(); d.sort(); open('sorted.txt','w').writelines(map(str,d))
print('sorted', round(time.time()-t,2))"
\`\`\`

append সবসময় দ্রুত; কিন্তু শুধু যোগ করা যায়, মাঝখানেরটা বদলাতে গেলে পুরনো ফাইল সাজাতেই হবে—এটাই B-tree আর LSM-এর পার্থক্যের মূল।

### চিট শিট

\`\`\`bash
pg_stat_activity          # Postgres-এ চলমান query
iostat -x 1               # disk I/O স্যাচুরেশন
\`\`\`

| প্রশ্ন | উত্তর |
| --- | --- |
| Transaction + join | B-tree |
| কোটো রাইট/সেকেন্ড | LSM |
| ধীরতা এলে দেখো | compaction + IOPS |
| ক্র্যাশের নিরাপত্তা | WAL |
| Read amp বেশি | LSM-এর বহু স্তর |

### প্রোডাকশন নোট

ইঞ্জিনের দাম লেখার গতিতে নয়, সবচেয়ে খারাপ মুহূর্তে দেখতে হয়। compaction, ভ্যাকুয়াম বা ইনডেক্স শুধরার সময় আলাদা শিডিউল রাখো, উচ্চতর IOPS-এর ডিস্ক দিয়ে আলাদা করো, আর প্রতিটা স্টোরেজ-এর পড়ার p99 আলাদা মিটারে রাখো—শুধু লেখার মিটার দেখলে ৯০০ms-এর রাতটা ধরা পড়বে না।`;

export const storageEnginesTopic: LearningTopicDefinition = {
  slug: "storage-engines",
  title: "Storage Engines",
  titleBn: "স্টোরেজ ইঞ্জিন",
  summary: "LSM tree বনাম B-tree—লেখা আর পড়ার কোন পথ দ্রুত।",
  concept: storageEnginesConcept,
  contentOnly: true,
  guidedProblemSlugs: [],
  practiceProblemSlugs: { easy: [], medium: [], hard: [] },
  extraProblemSlugs: [],
};
