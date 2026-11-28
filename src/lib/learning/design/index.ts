import type { LearningModuleDefinition } from "@/lib/learning/types";

import { systemDesignCheckpoint } from "./checkpoint";
import { apisTopic } from "./topics/apis";
import { asyncQueuesTopic } from "./topics/async-queues";
import { authenticationTopic } from "./topics/authentication";
import { authorizationTopic } from "./topics/authorization";
import { batchStreamTopic } from "./topics/batch-stream";
import { cachingTopic } from "./topics/caching";
import { capTopic } from "./topics/cap";
import { capstoneUrlShortenerTopic } from "./topics/capstone-url-shortener";
import { cicdTopic } from "./topics/cicd";
import { consensusTopic } from "./topics/consensus";
import { consistentHashingTopic } from "./topics/consistent-hashing";
import { contentDeliveryTopic } from "./topics/content-delivery";
import { databaseScalingTopic } from "./topics/database-scaling";
import { designChatTopic } from "./topics/design-chat";
import { designNewsFeedTopic } from "./topics/design-news-feed";
import { encryptionTopic } from "./topics/encryption";
import { filesTopic } from "./topics/files";
import { hldLldTopic } from "./topics/hld-lld";
import { indexesTopic } from "./topics/indexes";
import { latencyThroughputTopic } from "./topics/latency-throughput";
import { loadBalancingTopic } from "./topics/load-balancing";
import { microservicesTopic } from "./topics/microservices";
import { napkinMathTopic } from "./topics/napkin-math";
import { observabilityTopic } from "./topics/observability";
import { pubsubTopic } from "./topics/pubsub";
import { rateLimitingTopic } from "./topics/rate-limiting";
import { realtimeTopic } from "./topics/realtime";
import { redundancyTopic } from "./topics/redundancy";
import { replicationTopic } from "./topics/replication";
import { requestLifecycleTopic } from "./topics/request-lifecycle";
import { sagasTopic } from "./topics/sagas";
import { serviceDiscoveryTopic } from "./topics/service-discovery";
import { shardingTopic } from "./topics/sharding";
import { sqlNosqlTopic } from "./topics/sql-nosql";
import { statelessTopic } from "./topics/stateless";
import { storageEnginesTopic } from "./topics/storage-engines";
import { testingTopic } from "./topics/testing";
import { timeoutsRetriesTopic } from "./topics/timeouts-retries";
import { transactionsTopic } from "./topics/transactions";
import { uniqueIdsTopic } from "./topics/unique-ids";
import { verticalHorizontalTopic } from "./topics/vertical-horizontal";

/**
 * Free masterclass track (track "design"): নুসরাত's campus app grew into
 * চলো, a Dhaka ride-sharing startup. Nine chapters and 41 topics take her from
 * one slow request to the whole-system designs; six deep-dive topics carry the
 * 21 judge drills, while every topic has a story, visual, code and a lab.
 */
export const systemDesignModule: LearningModuleDefinition = {
  slug: "system-design",
  order: 12,
  title: "System Design Masterclass",
  subtitle: "এক সার্ভার থেকে কোটি ইউজার — গল্পে গল্পে স্কেল শেখো",
  goal: "Trace a request end to end, then design scaling, storage, communication, reliability, architecture, security, shipping and three whole systems with real numbers and trade-offs.",
  description:
    "নুসরাতের ক্যাম্পাস অ্যাপ এখন চলো—ঢাকার একটি রাইড-শেয়ারিং স্টার্টআপ। নয়টি অধ্যায়ে ৪১টি টপিক: রিকোয়েস্টের যাত্রা থেকে লোড ব্যালান্সিং, ক্যাশ, ডেটাবেস, কিউ, রিলায়েবিলিটি, সিকিউরিটি, CI/CD আর শেষে URL shortener, news feed ও chat-এর পুরো ডিজাইন। প্রতিটি টপিক একটি বাস্তব ঘটনা, সাদা কাগজের হিসাব, কোড আর প্রোডাকশনের ট্রেড-অফ দিয়ে সাজানো।",
  estimatedHours: 80,
  status: "LIVE",
  track: "design",
  practiceTier: "WORKSHOP",
  diagram: {
    src: "/learning/system-design.svg",
    alt: "সিস্টেম ডিজাইন মাস্টারক্লাসের নয় অধ্যায়ের মানচিত্র: ভিত্তি, স্কেলিং, ডেটা ও স্টোরেজ, যোগাযোগ, নির্ভরযোগ্যতা, আর্কিটেকচার, নিরাপত্তা, শিপিং এবং পুরো সিস্টেম ডিজাইন।",
  },
  topics: [
    requestLifecycleTopic,
    latencyThroughputTopic,
    napkinMathTopic,
    verticalHorizontalTopic,
    loadBalancingTopic,
    statelessTopic,
    cachingTopic,
    contentDeliveryTopic,
    sqlNosqlTopic,
    indexesTopic,
    storageEnginesTopic,
    replicationTopic,
    databaseScalingTopic,
    shardingTopic,
    consistentHashingTopic,
    uniqueIdsTopic,
    capTopic,
    consensusTopic,
    transactionsTopic,
    filesTopic,
    apisTopic,
    asyncQueuesTopic,
    pubsubTopic,
    realtimeTopic,
    redundancyTopic,
    rateLimitingTopic,
    timeoutsRetriesTopic,
    observabilityTopic,
    microservicesTopic,
    serviceDiscoveryTopic,
    sagasTopic,
    batchStreamTopic,
    authenticationTopic,
    authorizationTopic,
    encryptionTopic,
    testingTopic,
    cicdTopic,
    hldLldTopic,
    capstoneUrlShortenerTopic,
    designNewsFeedTopic,
    designChatTopic,
  ],
  checkpoint: systemDesignCheckpoint,
};
