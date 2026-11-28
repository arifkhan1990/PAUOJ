import type { LearningTopicDefinition } from "@/lib/learning/types";

const contentDeliveryConcept = `## কেন দরকার

চলো-র রাইড সার্ভার ঢাকায়, আর চট্টগ্রাম থেকে ফোনে পুরনো রাইডের রসিদ খুলতে গেলে পুরো ছবি ঢাকা থেকেই আসতে হচ্ছিল। নুসরাত মাপলেন p95 ৪.২ সেকেন্ড, আর রোজ প্রায় ৬০ GB ডেটা শহরের বাইরে বের হচ্ছিল—মাসে ই গ্রেসের বিল এসেছিল ১,১০০ ডলার। তাসনিম হিসাব করলেন যে প্রতি রিকোয়েস্টে ২ MB ছবি আনা হচ্ছে, অথচ API-র জন্য যথেষ্ট ২ KB। মাহিন বললেন, "একই ডেটা বারবার আনা মানে প্রতিবারই ঢাকা থেকে দৌড়। CDN (Content Delivery Network, বিতরণ নেটওয়ের্ক) মানে সেই ডেটা আগেই এনে দেওয়া শহরের পাশে।" CDN চালুর পর p95 নেমে এল ১৯০ms-এ, ই গ্রেস বিল দাঁড়াল ১৮০ ডলারে।

## মূল ধারণা

**Edge (প্রান্তিক) হলো তোমার শহরের কাছের ক্যাশ।** CDN-এর বিশ্বজুড়ে edge node থাকে; ব্রাউজার যে শহরে আছে, সেই কাছের node-এ প্রশ্ন যায়। প্রথমবার ফাইল সেখানে না থাকলে origin থেকে নিয়ে আসে (cache miss), তারপর TTL (Time To Live, ক্যাশ টিকে থাকার সময়) পর্যন্ত থাকে। \`Cache-Control: max-age=86400\` মানে এক দিন ধরে একই edge ফাইল দেখাবে, origin-কে ছোঁও যাবে না।

**ছবি ২ MB, API ২ KB—একই ব্যবস্থা নয়।** ছবি, ভিডিও, font আর bundle হলো cacheable: কনটেন্ট বদলালে নাম বদলে যায় (\`photo-v3.jpg\`), তাই অনন্ত TTL ঠিক করে রাখা যায়। অথচ বুকিং status-এর JSON cacheable নয়—এক সেকেন্ডের পুরনো উত্তরও ভুল। তাই প্রতিটি response-এ ঠিক করো কেটা immutable, কেটা \`no-store\`।

**Origin shield হলো origin-এর রক্ষাকবচ।** কোটো edge miss করলে একসাথে origin-এ গেলে origin ভেঙে পড়বে। Shield layer মাঝখানে বসে: হাজারো edge নয়, ১–২টা shield cache origin-এ যায়। Origin-এর load ১০ গুণ কমে, আর p99 ধরা পড়ে।

**Invalidation (অচল করা) আর signed URL।** ভুল ছবি সরাতে \`invalidation\` নির্দেশ পাঠাও—এক মিনিটের মধ্যে edge থেকে মুছে যায়। আর ব্যক্তিগত ফাইলের জন্য presigned/signed URL ব্যবহার করো: লিংক কিছুক্ষণের জন্য বৈধ, তাই লিংক ছড়ালেও সবাই খুলতে পারবে না।

| কনটেন্ট | TTL | কেন |
| --- | --- | --- |
| গাড়ির ছবি | ১ বছর + নাম বদল | immutable, আপলোডের পরে বদলায় না |
| JS/CSS bundle | ১ বছর (hash সহ) | বিল্ডেই নাম বদলায় |
| API JSON | no-store | সবসময় সতেজ দরকার |
| Route-এর ম্যাপ tile | ১ ঘণ্টা | পুরনো হলেও ক্ষতি নেই |
| রসিদ PDF | ৫ মিনিট | সরাসরি জেনারেট হয় |

## কোডে দেখি

nginx কনফিগে immutable ছবি আর নয়-ক্যাশযোগ্য API আলাদা করা:

\`\`\`nginx
location /img/ {
  expires 365d;
  add_header Cache-Control "public, immutable";
}
location /api/ {
  add_header Cache-Control "no-store";
}
\`\`\`

এই দুই লাইনের পার্থক্য দেখে দাও: \`/img/\`-এর রিকোয়েস্ট edge থেকেই উত্তর, \`/api/\` প্রতিবারই origin-এ যাবে—যেটা ঠিক, কারণ বুকিং status এক সেকেন্ড পরেও বদলাতে পারে।

## ধাপে ধাপে

১. **কোন ফাইল কতটা বড় মাপো।** এক দিনের access log দিয়ে bytes × hit count বের করো; শীর্ষ ৫টা ফাইলই সাধারণত ৮০% বোঝা বহন করে।

২. **Cache-Control লেখো।** immutable জিনিসে দীর্ঘ TTL + নামে ভার্সন, সতেজ জিনিসে \`no-store\` বা ছোট max-age। একটাই ভুল হলে ইউজার দুই দিন পুরনো ছবি দেখবে।

৩. **Origin shield আর gzip/brotli চালু করো।** ২ MB ছবি ২০০ KB-তে নামলে ই গ্রেস আর গতি দুটোই উপকৃত।

৪. **Invalidation-এর পথ বানাও।** আপলোডের সাথে সাথে purge hook, আর দরকার হলে key বদলে দাও—purge অপেক্ষার চেয়ে নাম বদলানো নির্ভরযোগ্য।

৫. **ব্যক্তিগত ফাইলে signed URL।** TTL ৫ মিনিটের মতো ছোট রাখো, আর referrer বা IP শর্ত দিলে আরও জোরালো হয়।

## সাধারণ ভুল

- সবকিছুই CDN-এ দিয়ে \`max-age=0\` লেখা। অর্থাৎ খরচ কমলেও ক্যাশ লাভ নেই।
- \`no-cache\` আর \`no-store\` এক বলে ভাবা। প্রথমটা validate করতে বলে, দ্বিতীয়টা ক্যাশেই রাখতে বলে না।
- Signed URL-এর TTL বহু দিন রাখা। ছড়িয়ে পড়লে যে কেউ ব্যক্তিগত ফাইল খুলতে পারবে।
- Purge-এর নিয়ম না রাখা। ভুল ছবি পুরো দেশে দুই দিন ঘুরতে থাকবে।

### ল্যাব: নিজে যাচাই

একটা ছবি দুইবার ফেতে edge কাজ করে কিনা দেখো:

\`\`\`bash
curl -sI https://cdn.example/img/logo.png | grep -iE "cache|age|x-cache"
curl -sI https://cdn.example/img/logo.png | grep -iE "cache|age|x-cache"
\`\`\`

দ্বিতীয় কলে \`age\` বাড়বে আর \`x-cache: HIT\` দেখাবে। এরপর \`no-store\` ওয়ালা API endpoint-এ একই করে দেখো—সেখানে HIT আসবে না, যেটাই আশা করা হয়।

### চিট শিট

\`\`\`bash
curl -sI URL | grep -i cache-control    # TTL দেখো
aws cloudfront create-invalidation --paths "/img/*"   # purge
\`\`\`

| প্রশ্ন | উত্তর |
| --- | --- |
| immutable ফাইল | নামে hash, TTL ১ বছর |
| সতেজ JSON | no-store |
| Origin বাঁচানো | Origin shield + TTL |
| ব্যক্তিগত ফাইল | Signed URL, TTL ৫ মিনিট |
| ভুল ক্যাশ মোছা | Invalidation বা নাম বদল |

### প্রোডাকশন নোট

প্রথমে বোঝো কোন বোঝা কোথায় যাচ্ছে—২ MB ছবি আর ২ KB JSON এক রাস্তায় যেতে পারে না। immutable কনটেন্টে দীর্ঘ TTL, সতেজ ডেটায় no-store, আর প্রতিটা deploy-এ বোঝার দিক পরিমাপ করো; ই গ্রেস বিল কাটা অর্থাৎ সরাসরি মার্জিন ফিরে পাওয়া।`;

export const contentDeliveryTopic: LearningTopicDefinition = {
  slug: "content-delivery",
  title: "Content Delivery",
  titleBn: "কনটেন্ট ডেলিভারি",
  summary: "CDN, edge cache আর region দিয়ে ইউজারের কাছে ফাইল পৌঁছে দাও।",
  concept: contentDeliveryConcept,
  contentOnly: true,
  guidedProblemSlugs: [],
  practiceProblemSlugs: { easy: [], medium: [], hard: [] },
  extraProblemSlugs: [],
};
