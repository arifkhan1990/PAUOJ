import type { LearningTopicDefinition } from "@/lib/learning/types";

const designNewsFeedConcept = `## কেন দরকার

ক্রিকেট ফাইনালের সন্ধ্যায় চলো-র ফিড খুলতেই ৯ সেকেন্ড। ইউজাররা অভিযোগ করছে "কিছুই লোড হচ্ছে না", অথচ আপডেট আসছে সেকেন্ডে হাজার হাজার। নুসরাত দেখল, প্রতিটা ইউজারের home feed বানাতে গিয়ে server সব followed account-এর সব post query করছে, তারপর Python-এ sort করছে। ২ কোটি ইউজার, প্রতিজন ৫০০ account follow করে—এই হিসাবে এক request-এ লাখ লাখ row পড়া হচ্ছে।

তাসনিম বলল, "আমাদের ফিড কি সব post দেখাতে হবে?" মাহিন বলল, "না—শেষ ২০০টা, র‍্যাংক করা, ২০০ms-এর মধ্যে।" এই টপিকের মূল প্রশ্ন: **feed লেখার সময় বানাবে, নাকি পড়ার সময়?** উত্তর নির্ভর করে follower সংখ্যা, post frequency আর latency target-এর ওপর। ভুল choice-এ write explode করে বা read ধীর হয়ে যায়।

## মূল ধারণা

**Fan-out on write।** কেউ post করলে সাথে সাথে তার follower-দের feed list-এ post id লিখে দাও। পড়া তখন O(১): \`feed:{user}\` থেকে শেষ ২০০টা id আনো। Write ব্যাপক—২ কোটি follower হলে ২ কোটি write; celebrity-র জন্য অসম্ভব।

**Fan-out on read।** পোস্ট শুধু author-এর timeline-এ রাখো; feed পড়ার সময় follow graph দেখে merge করো। Write হালকা, read ভারী; ৫০০ follow × query + merge—p95 ২০০ms রাখা কঠিন।

**Hybrid।** সাধারণ ইউজার (≤১০k follower) fan-out on write; celebrity-র post ফিডে merge on read। এটাই Instagram/Twitter-ধাঁচের বাস্তব সমাধান। Celebrity list cache করো; ৫০০ সাধারণ + ১০ জন celebrity মানে ৫১০টা source, কিন্তু ৫০০ merge নয়।

**Ranking।** Recency-only ফিড দ্রুত কিন্তু বিরক্তিকর। Score = recency + affinity + engagement + diversity; score বানিয়ে top N heap-এ রাখো। Ranking আলাদা service/offline job-এ রাখলে read path হালকা থাকে।

**Cache আর pagination।** প্রতিটা ইউজারের feed list Redis-এ sorted set (score = timestamp/rank); প্রথম পেজ cache, পরের পেজ cursor (last score/id) দিয়ে। Offset pagination বড় feed-এ ধীর আর duplicate দেখায়।

**Storage estimate।** ২ কোটি ইউজার × ২০০ id × ৮ byte ≈ ৩২GB feed index—এক Redis cluster-এ সম্ভব, কিন্তু replication/memory হিসাব করতে হবে। Post body আলাদা object store/DB-তে; feed-এ শুধু id।

| পদ্ধতি | Read | Write | Celebrity | কখন |
| --- | --- | --- | --- | --- |
| Fan-out write | খুব দ্রুত | ভারী | খারাপ | সাধারণ follower |
| Fan-out read | ধীর | হালকা | ভালো | write কম, follower কম |
| Hybrid | দ্রুত | মাঝারি | ভালো | বাস্তব social feed |
| Ranked cache | দ্রুত | batch | ভালো | engagement-ভিত্তিক feed |

## কোডে দেখি

Fan-out on write-এর ছোট version—post id follower-দের feed sorted set-এ যাচ্ছে:

\`\`\`python
def publish_post(post):
    timeline_key = f"timeline:{post.author_id}"
    redis.zadd(timeline_key, {post.id: post.created_at})
    if post.author_followers <= 10_000:
        for follower_id in follower_ids(post.author_id):
            redis.zadd(f"feed:{follower_id}", {post.id: post.created_at})
    else:
        redis.sadd("celebrity_authors", post.author_id)
\`\`\`

\`\`\`sql
-- read path: normal followee ids + celebrity merge
SELECT post_id FROM feed_items
WHERE user_id = $1
ORDER BY score DESC
LIMIT 200;

-- fallback for celebrity posts
SELECT id FROM posts
WHERE author_id = ANY($2)
ORDER BY created_at DESC
LIMIT 200;
\`\`\`

Hybrid read-এ দুই list merge করে top ২০০ নাও; celebrity list ছোট, তাই খরচ কম। \`ZADD\`/\`ZREVRANGE\` O(log N), কিন্তু ২ কোটি write প্রতিটা post-এ নয়—শুধু সাধারণ author-এর follower-এ।

## ধাপে ধাপে

১. **Requirement।** ২ কোটি DAU, ৫০ লাখ post/দিন, ৫০০ follow, feed p95 < ২০০ms, ২০০ item/page, ranking eventual। Read:write ≈ ১০০০:১।

২. **Fan-out strategy বাছো।** ১০k follower threshold-এ write fan-out; তার ওপরে read merge। Threshold ডেটা দিয়ে ঠিক করো, অনুমানে নয়।

৩. **Feed store।** Redis sorted set-এ post id + score; body আলাদা DB/object store। TTL/retention ২০০–৫০০ item।

৪. **Ranking।** Recency + affinity + engagement; score batch-এ recompute; read path-এ শুধু top N।

৫. **Failure drill।** Redis down → DB timeline fallback; fan-out worker backlog → feed stale কিন্তু readable; celebrity merge ধীর → limit + cache।

## সাধারণ ভুল

- সবার জন্য fan-out on write। Celebrity-র ১ post = কোটি write; system আটকে যাবে।
- সবার জন্য fan-out on read। ৫০০ follow merge করলে p95 ২০০ms রাখা কঠিন।
- Feed-এ পুরো post body রাখা। Duplicate storage আর edit/delete inconsistency; শুধু id রাখো।
- Offset pagination। নতুন post এলে page duplicate/skip করে; cursor ব্যবহার করো।
- Ranking read path-এ করা। প্রতিটা request-এ heavy score computation নয়; batch/cache করো।
- Celebrity threshold অনুমানে ধরা। আসল follower distribution মেপে threshold ঠিক করো।

### ল্যাব: দুই strategy-র খরচ মেলাও

কাগজে ধরো ১,০০০ follower-এর একজন ১০ post/day করে, আর ১০ লাখ follower-এর একজন ১ post/day। প্রথমজনের fan-out write/day = ১০,০০০; দ্বিতীয়জনের = ১০ লাখ। এখন read-এ ৫০০ follow merge করলে কত query? কোনজনকে write fan-out করলে ভালো, কোনজনকে read merge? সংখ্যা দিয়ে উত্তর লেখো।

### চিট শিট

| প্রশ্ন | উত্তর |
| --- | --- |
| Feed কোথায়? | Redis sorted set, শুধু post id |
| Celebrity? | Read merge, write fan-out নয় |
| Pagination? | Cursor (score, id) |
| Ranking? | Batch score, top N |
| Redis down? | DB timeline fallback |

### প্রোডাকশন নোট

Feed-এ post body কপি করো না; শুধু id রাখো, body আলাদা store থেকে batch hydrate করো। Celebrity threshold বদলালে dual-write/backfill দরকার; একবারে switch করলে কিছু ইউজারের feed খালি দেখাবে। Fan-out worker-এ idempotency রাখো—retry করলে একই post দুইবার feed-এ যেন না যায়।

`;

export const designNewsFeedTopic: LearningTopicDefinition = {
  slug: "design-news-feed",
  title: "Design a News Feed",
  titleBn: "নিউজ ফিড ডিজাইন",
  summary:
    "follow graph, fan-out on write/read, hybrid celebrity, ranking আর ২০০ms feed।",
  concept: designNewsFeedConcept,
  contentOnly: true,
  guidedProblemSlugs: [],
  practiceProblemSlugs: { easy: [], medium: [], hard: [] },
  extraProblemSlugs: [],
};
