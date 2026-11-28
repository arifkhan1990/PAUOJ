import type { LearningCheckpointDefinition } from "@/lib/learning/types";

export const systemDesignCheckpoint: LearningCheckpointDefinition = {
  title: "System Design checkpoint",
  titleBn: "সিস্টেম ডিজাইন চেকপয়েন্ট",
  description:
    "৪৫ মিনিটে তিনটি ডিজাইন ড্রিল: একটা সিস্টেমের availability মেলাও, bottleneck খুঁজে বের করো, আর ক্রিকেট ফাইনালের জন্য capacity plan সাজাও। তিনটিই Accepted হলে Scale Architect ব্যাজ তোমার।",
  durationMinutes: 45,
  problemSlugs: [
    "learn-sd-check-availability",
    "learn-sd-check-bottleneck",
    "learn-sd-check-capacity",
  ],
  badge: {
    slug: "system-design-badge",
    name: "Scale Architect",
    description:
      "Availability, bottleneck আর capacity—তিনটি ডিজাইন মিশন সম্পন্ন করেছ।",
  },
};
