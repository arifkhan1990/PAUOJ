import type { LearningModuleDefinition } from "@/lib/learning/types";

import { systemDesignCheckpoint } from "./checkpoint";
import { asyncQueuesTopic } from "./topics/async-queues";
import { cachingTopic } from "./topics/caching";
import { capstoneUrlShortenerTopic } from "./topics/capstone-url-shortener";
import { databaseScalingTopic } from "./topics/database-scaling";
import { loadBalancingTopic } from "./topics/load-balancing";
import { requestLifecycleTopic } from "./topics/request-lifecycle";

/**
 * Free masterclass track (track "design"): নুসরাত's campus app grew into
 * চলো, a Dhaka ride-sharing startup. Six production stories take her from a
 * slow Sunday request to a full URL-shortener design under a cricket-final
 * traffic spike.
 */
export const systemDesignModule: LearningModuleDefinition = {
  slug: "system-design",
  order: 12,
  title: "System Design Masterclass",
  subtitle: "এক সার্ভার থেকে কোটি ইউজার — গল্পে গল্পে স্কেল শেখো",
  goal: "Trace a request end to end, scale stateless services, cache hot data, split databases, queue slow work and defend a full URL-shortener design under real constraints.",
  description:
    "নুসরাতের ক্যাম্পাস অ্যাপ এখন চলো—ঢাকার একটি রাইড-শেয়ারিং স্টার্টআপ। রবিবার সন্ধ্যার ধীর রিকোয়েস্ট থেকে শুরু করে লোড ব্যালান্সার, ক্যাশ, রেপ্লিকা, শার্ডিং, কিউ আর শেষে ক্রিকেট ফাইনালের চাপে কোটি শর্ট লিংকের ডিজাইন—প্রতিটা টপিক একটা বাস্তব ঘটনা, সাদা কাগজের হিসাব আর প্রোডাকশনের ট্রেড-অফ দিয়ে সাজানো।",
  estimatedHours: 24,
  status: "LIVE",
  track: "design",
  practiceTier: "WORKSHOP",
  diagram: {
    src: "/learning/system-design.svg",
    alt: "সিস্টেম ডিজাইন মাস্টারক্লাসের ছয় ধাপের মানচিত্র: রিকোয়েস্টের যাত্রা, লোড ব্যালান্সিং, ক্যাশিং, ডেটাবেস স্কেলিং, অ্যাসিংক কিউ এবং URL শর্টনার ক্যাপস্টোন।",
  },
  topics: [
    requestLifecycleTopic,
    loadBalancingTopic,
    cachingTopic,
    databaseScalingTopic,
    asyncQueuesTopic,
    capstoneUrlShortenerTopic,
  ],
  checkpoint: systemDesignCheckpoint,
};
