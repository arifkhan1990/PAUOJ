import type { LearningTopicDefinition } from "@/lib/learning/types";

export type DesignChapter = {
  slug: string;
  number: string;
  title: string;
  titleBn: string;
  summary: string;
  topicSlugs: string[];
};

/**
 * The masterclass is one learning module with nine chapters. Keeping the
 * chapter map here lets the module page group the 41 topics without repeating
 * the structure in JSX; every slug must exist in the module's topic list.
 */
export const DESIGN_CHAPTERS: DesignChapter[] = [
  {
    slug: "foundations",
    number: "01",
    title: "Foundations",
    titleBn: "ভিত্তি",
    summary:
      "একটা রিকোয়েস্টের যাত্রা, latency-থ্রুপুটের পার্থক্য আর কাগজে স্কেলের হিসাব।",
    topicSlugs: ["request-lifecycle", "latency-throughput", "napkin-math"],
  },
  {
    slug: "scaling",
    number: "02",
    title: "Scaling",
    titleBn: "স্কেলিং",
    summary:
      "বড় মেশিন নাকি অনেক মেশিন, stateless সার্ভিস, লোড ব্যালান্সিং, ক্যাশ আর CDN।",
    topicSlugs: [
      "vertical-horizontal",
      "load-balancing",
      "stateless",
      "caching",
      "content-delivery",
    ],
  },
  {
    slug: "data-storage",
    number: "03",
    title: "Data & Storage",
    titleBn: "ডেটা ও স্টোরেজ",
    summary:
      "SQL/NoSQL থেকে ইনডেক্স, রেপ্লিকা, শার্ডিং, CAP, consensus, ট্রানজেকশন আর ফাইল।",
    topicSlugs: [
      "sql-nosql",
      "indexes",
      "storage-engines",
      "replication",
      "database-scaling",
      "sharding",
      "consistent-hashing",
      "unique-ids",
      "cap",
      "consensus",
      "transactions",
      "files",
    ],
  },
  {
    slug: "communication",
    number: "04",
    title: "Communication",
    titleBn: "যোগাযোগ",
    summary:
      "REST/RPC/GraphQL, message queue, pub/sub আর realtime push-এর ট্রেড-অফ।",
    topicSlugs: ["apis", "async-queues", "pubsub", "realtime"],
  },
  {
    slug: "reliability",
    number: "05",
    title: "Reliability",
    titleBn: "নির্ভরযোগ্যতা",
    summary:
      "রিডান্ডেন্সি, failover, রেট লিমিট, timeout/retry আর observability।",
    topicSlugs: [
      "redundancy",
      "rate-limiting",
      "timeouts-retries",
      "observability",
    ],
  },
  {
    slug: "architecture",
    number: "06",
    title: "Architecture",
    titleBn: "আর্কিটেকচার",
    summary:
      "মনোলিথ বনাম মাইক্রোসার্ভিস, service discovery, saga আর batch/stream।",
    topicSlugs: [
      "microservices",
      "service-discovery",
      "sagas",
      "batch-stream",
    ],
  },
  {
    slug: "security",
    number: "07",
    title: "Security",
    titleBn: "নিরাপত্তা",
    summary:
      "কে তুমি, কী করতে পারবে, আর data/key সব জায়গায় কীভাবে সুরক্ষিত থাকবে।",
    topicSlugs: ["authentication", "authorization", "encryption"],
  },
  {
    slug: "shipping",
    number: "08",
    title: "Shipping",
    titleBn: "শিপিং",
    summary:
      "testing pyramid, build once/deploy many, canary, blue-green আর rollback।",
    topicSlugs: ["testing", "cicd"],
  },
  {
    slug: "whole-systems",
    number: "09",
    title: "Whole Systems",
    titleBn: "পুরো সিস্টেম",
    summary:
      "HLD/LLD আর তিনটি end-to-end design: URL shortener, news feed, chat।",
    topicSlugs: [
      "hld-lld",
      "capstone-url-shortener",
      "design-news-feed",
      "design-chat",
    ],
  },
];

export function getDesignChapterForTopic(
  slug: string,
): DesignChapter | null {
  return (
    DESIGN_CHAPTERS.find((chapter) => chapter.topicSlugs.includes(slug)) ?? null
  );
}

export function designTopicSlugs(): string[] {
  return DESIGN_CHAPTERS.flatMap((chapter) => chapter.topicSlugs);
}

/** Used by tests and validation to keep every chapter topic in the module. */
export function chapterTopics<T extends Pick<LearningTopicDefinition, "slug">>(
  topics: T[],
): Array<{ chapter: DesignChapter; topics: T[] }> {
  const bySlug = new Map(topics.map((topic) => [topic.slug, topic]));
  return DESIGN_CHAPTERS.map((chapter) => ({
    chapter,
    topics: chapter.topicSlugs
      .map((slug) => bySlug.get(slug))
      .filter((topic): topic is T => topic !== undefined),
  }));
}
