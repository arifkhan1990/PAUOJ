/**
 * Lightweight route index for the proxy. Keeping concept notes out of this file
 * avoids pulling the whole curriculum content into the request boundary.
 * `routes.test.ts` keeps it in sync with LEARNING_MODULES.
 */
export const LEARNING_ROUTE_SLUGS: Record<string, string[]> = {
  "basic-programming-math": [
    "io-loops-conditionals",
    "complexity",
    "basic-math",
    "bit-manipulation",
    "strings-arrays",
  ],
  "basic-data-structures": [
    "stack-queue",
    "linked-list",
    "hashing",
    "stl-collections",
  ],
  "basic-intermediate-algorithms": [
    "sorting-searching",
    "two-pointers-sliding-window",
    "prefix-sum-difference",
    "recursion-backtracking",
    "greedy",
  ],
  "trees-graphs": [
    "binary-trees-bst",
    "tree-traversals",
    "heaps-priority-queues",
    "graph-traversal",
    "shortest-paths",
    "mst-dsu",
  ],
  "dynamic-programming": [
    "dp-introduction",
    "grid-dp",
    "knapsack",
    "lcs-lis",
    "tree-bitmask-dp",
  ],
  "advanced-data-structures": [
    "trie",
    "segment-tree",
    "fenwick-tree",
    "sparse-table-lca",
    "hld",
  ],
  "advanced-algorithms": [
    "string-matching",
    "network-flow",
    "advanced-number-theory",
    "game-theory",
  ],
  "basic-sql": [
    "orientation",
    "money-and-orders",
    "missing-rows",
    "subqueries",
    "set-operations",
    "text-and-dates",
    "order-lifecycle",
    "joins-in-depth",
    "pagination",
    "text-dates-time",
  ],
  "advanced-sql": [
    "window-thinking",
    "hierarchies",
    "business-metrics",
    "timelines",
    "funnels-coupons",
    "json-inventory",
    "finance-reconciliation",
    "advanced-windows",
    "pivot-grouping",
    "query-performance",
    "ddl-and-indexes",
    "dml-and-transactions",
    "capstone",
  ],
  "git-github": ["snapshots", "branches", "collaboration"],
  "docker-cicd": ["containers", "compose-production", "pipelines"],
  "system-design": [
    "request-lifecycle",
    "latency-throughput",
    "napkin-math",
    "vertical-horizontal",
    "load-balancing",
    "stateless",
    "caching",
    "content-delivery",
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
    "apis",
    "async-queues",
    "pubsub",
    "realtime",
    "redundancy",
    "rate-limiting",
    "timeouts-retries",
    "observability",
    "microservices",
    "service-discovery",
    "sagas",
    "batch-stream",
    "authentication",
    "authorization",
    "encryption",
    "testing",
    "cicd",
    "hld-lld",
    "capstone-url-shortener",
    "design-news-feed",
    "design-chat",
  ],
};

/**
 * Reserved subroutes that belong to a module but are not lesson topics.
 * `/learn/sql/project` is the ShopSphere industry-project dossier.
 */
const RESERVED_LEARNING_SUBROUTES: Record<string, string[]> = {
  sql: ["project"],
};

export function isLearningRoute(
  moduleSlug: string,
  topicSlug?: string,
): boolean {
  if (
    topicSlug &&
    (RESERVED_LEARNING_SUBROUTES[moduleSlug]?.includes(topicSlug) ?? false)
  ) {
    return true;
  }
  const topics = LEARNING_ROUTE_SLUGS[moduleSlug];
  if (!topics) return false;
  return topicSlug ? topics.includes(topicSlug) : true;
}
