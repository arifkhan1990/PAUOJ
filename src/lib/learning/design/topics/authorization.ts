import type { LearningTopicDefinition } from "@/lib/learning/types";

const authorizationConcept = `## কেন দরকার

একটা ছোট bug ধরা পড়ল: রাইড বিবরণ দেখানো API-তে \`/rides/10412\` ধরে ১০৪১৩, ১০৪১৪ করে পড়লেই অন্যের রাইড, ঠিকানা আর ভাড়ার তথ্য চলে আসছিল। ৪ ঘণ্টায় পড়া হয়েছিল ১,৯০০টা রেকর্ড, সব হয়েছিল login করে—মানে authentication ঠিক কাজ করেছে, শুধু অনুমতি দেখা হয়নি।

মাহিন বললেন, "Authentication হলো দরজায় দাঁড়ানো, Authorization হলো ভেতরে কোন রুম খুলবে। 'সে লগইন করেছে, তাই সব দেখবে'—এই ধারণাটাই পুরো বাড়ি খুলে দেয়।" তাসনিম তিন শর্ত দিলেন: প্রতিটা GET-এ মালিক যাচাই, tenant filter বাধ্যতামূলক, যাচাই ছাড়া endpoint merge হবে না।

## মূল ধারণা

**RBAC ভূমিকা দিয়ে, ABAC শর্ত দিয়ে।** RBAC-এ তুমি rider, driver বা admin—ভূমিকার নামেই সিদ্ধান্ত। ABAC-এ যোগ হয় শর্ত: "driver শুধু নিজের শহরের ride দেখবে", "শুধু অনুমোদিত সময়ে payout edit"। বেশিরভাগ সিস্টেমে RBAC দিয়ে শুরু, শর্তগুলো ABAC হিসেবে বসাও।

**Object-level check হলো আসল কাজ।** ভূমিকা যাচাই বলে "driver কি রাইড দেখতে পারে"; object check বলে "এই রাইডটা কি এই driver-এর"। প্রথমটা ধরলেও দ্বিতীয়টা না ধরলেই ওপরের ঘটনা ঘটে। প্রতিটা কোয়েরিতে \`WHERE id = ? AND owner_id = ?\` লেখা আদতে নিয়ম।

**Enforcement সার্ভারেই।** Client যে বোতাম দেখায় না, সেটা নিয়ম নয়—ব্যবহারকারী প্রতিটা URL বদলে দিতে পারে। নিয়ম এক জায়গায়, রিকোয়েস্ট প্রসেসের প্রথম লাইনে।

**Least privilege অর্থ ন্যূনতম ভূমিকা।** সার্ভিসের DB কী শুধু যতটুকু দরকার—প্রথম লাইনে INSERT/UPDATE চালায়, কিন্তু DROP চালায় না, তাই ডাবল ক্লিকেও টেবিল হারায় না।

**Tenant isolation আলাদা ধরনের ভুল।** একজনের ডেটা অন্যজনের চোখে পড়লে চুক্তি ভঙ্গ; তাই tenant id শুধু token থেকে নেওয়া যাবে, request body থেকে নয়—body তো ব্যবহারকারী লেখে।

| হুমকি | কোথায় ধরবে | যাচাই |
| --- | --- | --- |
| IDOR | প্রতিটা object query | owner_id filter |
| ভূমিকা লিক | endpoint শুরুতে | role check |
| Tenant bleed | সব multi-tenant query | token থেকে tenant id |
| Client trust | লুকানো বোতাম | সার্ভার-সাইড enforce |

## কোডে দেখি

ভূমিকা আর object—দুই ধাপ একসাথে:

\`\`\`python
def get_ride(user, ride_id):
    ride = db.find(ride_id)
    if ride is None:
        return 404
    if ride.owner_id != user.id and user.role != "admin":
        return 404
    return ride
\`\`\`

বাইরের কাউকে ৪০৪ দেখানো হয়েছে ৪০৩ নয়—কোনটা আছে সেটা জানাও না। ভেতরের অডিট লগে owner id রেখে দাও, যাতে সাপোর্ট পরে খুঁজে পায়।

## ধাপে ধাপে

১. **Permission তালিকা বানাও।** কোন ভূমিকা কোন endpoint-এ যায়—একটা config-এ লেখে ফেলো, মাথায় ধরে রাখো না।

২. **প্রতিটা object API-তে owner filter বসাও।** লেখার সময়ই \`AND owner_id = ?\` যোগ করো; পরে ঘুরে ধরতে গেলে শত শত কোয়েরি বদলাতে হয়।

৩. **Tenant id token থেকে নাও।** হেডার বা query-তে আসলে পরিবর্তন করা যায়—JWT claim থেকে নিয়ে query-তে বসাও।

৪. **তিনটা পরীক্ষা চালাও।** নিজের রাইড, অন্যের রাইড, অন্য tenant-ের রাইড—তিনটাই সঠিক উত্তর দেবে।

৫. **লগে deny রাখো।** ১ ঘণ্টায় ৩০০টা ৪০৩ মানে কেউ একজন পথ খুঁজছে; সেই গ্রাফটাই আগে দেখো।

## সাধারণ ভুল

- শুধু লগইন যাচাই করে object যাচাই না করা। এটাই উপরের ঘটনার মূল, আর সবচেয়ে বেশি পাওয়া যায়।
- অনুমতি client-এ লুকানো। বোতাম লুকানো মানে অনুমতি নয়; curl দিয়েই নেওয়া যায়।
- ভূমিকা যাচাই করে শর্ত যাচাই না করা। "সব driver সব ride দেখবে" নিয়ম ভুল—আসলে নিজের শহরেরই।
- একটা অ্যাডমিন ভূমিকা সবাইকে দেওয়া। অন-কলে সহজ হলেও এক দুর্বল অ্যাকাউন্ট পুরো ডেটা উন্মুক্ত করে।
- ৪০৩-এর মধ্যে কারণ না লেখা। অডিট লগ ছাড়া পরে বোঝা যায় না কে কোথায় আটকেছে।

### ল্যাব

কাগজে চলো-র তিন ইউজার ধরো: rider রুবেল, driver সালমা, অ্যাডমিন কামাল। তিন API: \`GET /rides/81\`, \`POST /payouts/81/edit\`, \`GET /tenants/7/stats\`। ৩×৩ ম্যাট্রিক্স বানাও—কে কোনটায় ২০০, ৪০৩ বা ৪০৪ পাবে। কোনো ঘরে উত্তর না থাকলে সেটাই আপাতত দুর্বল জায়গা।

### চিট শিট

\`\`\`sql
SELECT * FROM rides WHERE id = $1 AND owner_id = $2;
\`\`\`

| প্রশ্ন | সূত্র |
| --- | --- |
| ভিত্তি | RBAC, শর্তে ABAC |
| IDOR রোধ | object-level WHERE owner_id |
| টেন্যান্ট | token claim থেকে |
| Principle | least privilege |
| পরীক্ষা | নিজ, অন্যের, অন্য tenant |

### প্রোডাকশন নোট

অনুমতি যেন একটাই জায়গায় লেখা—হেল্পার বা middleware, যা কল করতে ভুলে যাওয়া যায় না। নতুন endpoint-এর checklist-এ প্রশ্ন: এই রেকর্ডটা কি এই caller-এর? উত্তর না পারলে merge বন্ধ। আর মাসে একবার deny log পড়ো—৪০৩ বাড়লে নতুন ফিচারের ত্রুটি বা আসল চেষ্টা, দুটোই চোখে পড়বে।`;

export const authorizationTopic: LearningTopicDefinition = {
  slug: "authorization",
  title: "Authorization",
  titleBn: "অথোরাইজেশন",
  summary: "কে কী করতে পারবে—RBAC/ABAC আর server-side check।",
  concept: authorizationConcept,
  contentOnly: true,
  guidedProblemSlugs: [],
  practiceProblemSlugs: { easy: [], medium: [], hard: [] },
  extraProblemSlugs: [],
};
