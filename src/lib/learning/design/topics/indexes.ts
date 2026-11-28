import type { LearningTopicDefinition } from "@/lib/learning/types";

const indexesConcept = `## কেন দরকার

চলো-র rides টেবিলে ৪০ কোটি রো। সাপোর্ট টিমের একটা রিপোর্ট query-তে ছিল একটাই শর্ত, ইউজারের নাম দিয়ে সব রাইড তুলে আনা। ওই query ১২ সেকেন্ড নিচ্ছিল, প্রতিটা মিনিটে দুইবার চলায় ডাটাবেসের CPU ৯০% ছাড়িয়ে যেত আর replica-তে লেখার পরে পড়া ৩০০ms দেরি হতে থাকত। নুসরাত প্রথমে মনে করলেন RAM বাড়ালেই হবে, কিন্তু মাহিন বললেন, "৪০ কোটি রো নিয়ে প্রতিটা রো পড়া মানে গোদামের সব বাক্স খুলে একটা সামগ্রী খোঁজা। Index মানে উপসংহারের তালিকা।" \`WHERE user_id = ... ORDER BY created_at\`-এর জন্য composite index বসানোর পর query ৮০ms—১৫০ গুণ দ্রুত, আর নতুন হার্ডওয়্যার লাগেনি।

## মূল ধারণা

**B-tree হলো বৃক্ষ-শাখার কাঠামো।** গোছানো key ধরে গভীরতে নামে, প্রতিটা ধাপে দশটা করে শাখা—তাই ৪০ কোটি রো হলেও প্রায় ৪ ধাপেই শেষ (log(N))। একটা পাতা ১৬ KB, তাই কম রো পড়ে। সাধারণত ৩–৪ ধাপ মানে ১–২ ms, আর index-এর ফলে পড়ার রো নামে কোটি থেকে কয়েকশো।

**Composite index-এর ক্রম বিষয় করে।** \`user_id, created_at\` index আগে user_id দিয়ে খুঁজবে, তারপর ওই গোষ্ঠীর ভিতরে সময় ধরে ক্রমবদ্ধ করবে—শর্ত + ORDER BY দুটোই একসাথে মিলে যায়, তাই অতিরিক্ত sort লাগে না। কিন্তু ওল্ট ক্রমে \`created_at, user_id\` হলে সিদ্ধান্তের জন্য created_at দরকার, সেটা আগে নেই—তাই অশেষ স্ক্যান। সাধারণ নিয়ম: equality শর্ত আগে, range/order পরে।

**Covering index হলো ফল নিয়ে ফেরা।** যদি index-এ সব স্তম্ভই থাকে, ডাটাবেস মূল টেবিল ছোঁবেই না—শুধু index পড়ে উত্তর দেবে। এতে heap লুক (১০–১০০ গুণ পড়া) বাদ যায়।

**Selectivity নির্ধারণ করে কে উপকার পায়।** কত রোর মান আলাদা আলাদা? gender মানে ২টা মান, index দিলেও প্রায় অর্ধেক রো আসবে—লাভ নেই। user_id মানে লাখো মান, প্রতি রিকোয়েস্টে ২০টা রো—এখানে index সোনার চামচ।

**Index-এর দাম প্রতিটা লেখায়।** প্রতিটা INSERT/UPDATE-এ index-ও হালনাগাদ হয়, আর নতুন index বানাতে গেলে টেবিল lock করে শুধরাতে হয়। অতিরিক্ত index মানে ধীর লেখা, বেশি ডিস্ক।

| অবস্থা | Index কি করবে | ভুল কোথায় |
| --- | --- | --- |
| equality + order | composite আগে equality | ক্রম ওল্ট করলে sort ফেরত |
| সব স্তম্ভ index-এ | covering, heap লুক নেই | করে index বড় হয় |
| কম selectivity (gender) | প্রায় অর্থহীন | রো কমে না |
| LIKE 'শুরু%' | prefix মিললে কাজ করে | শেষের শব্দ দিলে নয় |
| বহু column sort | partial/specialized index | সাধারণ index ধীর |

## কোডে দেখি

আগে-পরে দেখা যাক EXPLAIN (plan, পরিকল্পনা) দিয়ে:

\`\`\`sql
EXPLAIN ANALYZE
SELECT id, created_at FROM rides
WHERE user_id = 42 ORDER BY created_at DESC LIMIT 20;
-- আগে: Seq Scan on rides  (cost=0..1.2M, actual time 12000 ms)
-- পরে: Index Scan using rides_user_created  (actual time 0.08 ms)
\`\`\`

১২,০০০ ms থেকে ০.০৮ ms—কারণ পড়া হয়েছে ৪০ কোটি রোর বদলে ২০ রো। plan-এ \`Seq Scan\` দেখলে বোঝো index ধরা পড়েনি।

## ধাপে ধাপে

১. **Slow query log খোলো।** ১০০ ms-এর বেশি যে query গুলো, সেগুলোর তালিকা বানাও; প্রথম ৩টাই সাধারণত ৮০% ব্যথা।

২. **EXPLAIN ANALYZE চালাও।** আনুমানিক cost ছাড়া আসল সময় দেখো, আর \`rows=\` কত ভবিষ্যদ্বাণী করে তাও মিলিয়ে দেখো।

৩. **শর্ত অনুযায়ী index সাজাও।** equality আগে, তারপর range, তারপর ORDER BY column; আর প্রয়োজন হলে শুধু প্রয়োজনীয় স্তম্ভ দিয়ে covering বানাও।

৪. **write খরচ মেপে দেখো।** লেখার QPS বেশি টেবিলে ৫–৬টার বেশি index দিলে insert ধীর হবে; প্রতিটি index-এর দাম আলাদা করে হিসাব করো।

## সাধারণ ভুল

- সব স্তম্ভে index বসিয়ে দেওয়া। লেখা ধীর হবে, ডিস্ক বাড়বে, plan এলোমেলো হবে।
- Composite index-এর ক্রম না বুঝে বানানো। শর্ত আর ORDER BY ধরতে পারলে sort বাদ যায়।
- \`SELECT *\` দিয়ে covering-এর লাভ নষ্ট করা। index-এ না থাকা স্তম্ভ চাইলে heap লুক ফিরতে হবে।
- নতুন index প্রোডাকশনে সরাসরি বসানো। online migration ব্যবহার না করলে ঘণ্টার লক আসবে।

### ল্যাব: নিজে যাচাই

নিজের মেশিনে এক লাখ রো দিয়ে পার্থক্য দেখো:

\`\`\`bash
psql -c "create table r(id serial, u int, t timestamp default now()); insert into r(u) select (random()*1000)::int from generate_series(1,100000);"
psql -c "explain analyze select * from r where u=777;"
psql -c "create index on r(u); explain analyze select * from r where u=777;"
\`\`\`

প্রথম স্ক্যান প্রায় সব রো পড়বে, দ্বিতীয়টা মাত্র কয়েকটা। plan-এ \`Seq Scan\` থেকে \`Index Scan\` হওয়াই প্রমাণ।

### চিট শিট

\`\`\`bash
psql -c "\d rides"                      # বিদ্যমান index
psql -c "explain analyze <query>"        # আসল সময়
\`\`\`

| প্রশ্ন | সূত্র/উত্তর |
| --- | --- |
| B-tree গভীরতা | ~log10(N), ৪০ কোটিতে প্রায় ৪ |
| Composite ক্রম | equality আগে, range/order পরে |
| Selectivity | আলাদা মান / মোট রো |
| heap লুক বাঁচে | covering index |
| দাম | প্রতিটি INSERT-এ index হালনাগাদ |

### প্রোডাকশন নোট

Index একটা দামি গয়না—পরিষ্কার সত্যের জন্য দরকার, অলংকরণের জন্য নয়। প্রতিটা index-এর লাভ-খরচ প্রশ্ন করো, slow query log প্রতি সপ্তাহে পড়ো, আর নতুন index staging-এ plan মিলিয়ে সরাসরি প্রোডাকশনে দাঁড় করাও—একটা ভুল index বাইরে গেলে লেখার গতিই মাথায় ওঠে।`;

export const indexesTopic: LearningTopicDefinition = {
  slug: "indexes",
  title: "Indexes",
  titleBn: "ইনডেক্স",
  summary: "একই query ২ সেকেন্ড থেকে ২ মিলিসেকেন্ডে—B-tree কীভাবে কাজ করে।",
  concept: indexesConcept,
  contentOnly: true,
  guidedProblemSlugs: [],
  practiceProblemSlugs: { easy: [], medium: [], hard: [] },
  extraProblemSlugs: [],
};
