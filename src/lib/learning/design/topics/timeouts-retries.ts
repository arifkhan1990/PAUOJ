import type { LearningTopicDefinition } from "@/lib/learning/types";

const timeoutsRetriesConcept = `## কেন দরকার

চলো-র payment gateway ২ সেকেন্ডে সাড়া দিচ্ছিল না। API-র timeout ছিল ৩০ সেকেন্ড; প্রতিটা request ৩০ সেকেন্ড ধরে thread আটকে রাখল। Thread pool শেষ, নতুন request queue-তে জমল, তারপর LB timeout-এ 502। নুসরাত retry বাড়াল—আরও খারাপ: প্রতিটা client ৩ বার retry করে gateway-তে ৩x load, যেটা ইতিমধ্যে sick।

মাহিন বলল, "Timeout আর retry একসাথে design করতে হয়; আলাদা করলে retry storm হয়।" **Timeout** বলে কতক্ষণ অপেক্ষা; **retry** বলে কখন আবার চেষ্টা; **circuit breaker** বলে কখন থামতে হবে। তিনটে একসাথে না থাকলে resilience উল্টো হয়ে attack হয়।

## মূল ধারণা

**Timeout budget।** End-to-end SLO ৫০০ms; DB ২০০ms, cache ২০ms, gateway ১৫০ms—সব hop-এর budget। Parent timeout child-এর চেয়ে বড়; নইলে child শেষ হওয়ার আগেই parent give up।

**Exponential backoff + jitter।** ১s, ২s, ৪s, ৮s… cap; jitter (random 0–৫০%) দিয়ে thundering herd ভাঙো। Fixed retry interval সবাই একসাথে আবার আক্রমণ করে।

**কী retry করবে।** Idempotent GET, 5xx, timeout, connection reset—হ্যাঁ। 4xx validation/auth—না। Non-idempotent POST-এ idempotency key ছাড়া retry নয়।

**Retry storm।** Client retry × service retry × LB retry multiply করে। একটা layer-এ retry policy; budget/attempt cap; circuit breaker।

**Circuit breaker।** Closed → failure threshold → Open (fail fast) → half-open probe → closed। Downstream sick হলে তাকে rest দাও; 503 fast ইউজারকে ৩০s অপেক্ষার চেয়ে ভালো।

**Bulkhead।** Per-dependency thread/connection pool আলাদা; payment slow হলে search আটকাবে না। Resource isolation।

| Policy | Value | কেন |
| --- | --- | --- |
| connect timeout | ৫০০ms | network hang |
| read timeout | ২s | gateway slow |
| attempts | ৩ | latency budget |
| backoff | ১s, ২s, ৪s | load relief |
| jitter | 0–৫০% | herd break |
| breaker | ৫০% fail/10s | fast fail |

## কোডে দেখি

Retry + jitter + circuit breaker-এর ছোট implementation:

\`\`\`python
import random, time

def call_with_retry(fn, attempts=3, base=1.0, cap=8.0):
    for i in range(attempts):
        try:
            return fn()
        except RetryableError:
            if i == attempts - 1:
                raise
            delay = min(cap, base * (2 ** i))
            time.sleep(delay / 2 + random.uniform(0, delay / 2))
\`\`\`

\`\`\`python
class Breaker:
    def __init__(self, threshold=5, reset_after=30):
        self.failures = 0
        self.opened_at = None
        self.threshold = threshold
        self.reset_after = reset_after

    def call(self, fn):
        if self.opened_at and time.time() - self.opened_at < self.reset_after:
            raise CircuitOpen()
        try:
            result = fn()
            self.failures = 0
            return result
        except Exception:
            self.failures += 1
            if self.failures >= self.threshold:
                self.opened_at = time.time()
            raise
\`\`\`

Breaker open থাকলে সাথে সাথে fail; reset_after পরে half-open probe।

## ধাপে ধাপে

১. **SLO থেকে budget ভাগ করো।** প্রতিটা hop-এ timeout; parent > child; total < SLO.

২. **Retry policy।** Idempotent/5xx only; attempts ৩; exponential+jitter; total time budget.

৩. **Circuit breaker।** Per dependency; threshold/window/half-open; fallback response।

৪. **Bulkhead।** Connection/thread pool per dependency; queue bounded; backpressure.

৫. **Chaos drill।** Gateway ৫s delay, 50% error, DNS slow—retry storm হয় কি? Breaker খোলে? User কী দেখে?

## সাধারণ ভুল

- Timeout না দেওয়া। একটা hung dependency পুরো thread pool খেয়ে ফেলবে; connect/read timeout দিন।
- সব error retry করা। 4xx validation/auth retry করলে load বাড়ে, ফল বদলায় না।
- Jitter ছাড়া retry। সব client একসাথে আবার আক্রমণ করবে; thundering herd।
- Multi-layer retry। Client+API+LB একসাথে ৩x করলে ১২x load; এক layer-এ রাখো।
- Non-idempotent POST retry। Payment দুইবার; idempotency key বাধ্যতামূলক।
- Circuit breaker ছাড়া sick downstream। Fail fast না করলে সব request অপেক্ষা করবে।

### ল্যাব: retry গোনো

একটা client ৩ retry, API ২ retry, LB ২ retry করলে worst-case downstream request কত? ৩×২×২=১২। এখন jitter/attempt cap দিয়ে কমানো যায় কীভাবে? কাগজে লেখো; তারপর ঠিক করো retry কোন layer-এ থাকবে।

### চিট শিট

| প্রশ্ন | উত্তর |
| --- | --- |
| Timeout? | hop budget |
| Retry? | 3x exponential |
| Jitter? | 0–50% |
| Retry কী? | 5xx/timeout/idempotent |
| Breaker? | fail fast |
| Bulkhead? | pool isolate |

### প্রোডাকশন নোট

Retry count/total budget metric-এ রাখো; একই request id দিয়ে duplicate detect করো। Payment-এ idempotency key ছাড়া retry নয়। Circuit breaker-এর fallback user-friendly হোক—"পরে আবার চেষ্টা করো" + Retry-After, infinite spinner নয়।

`;

export const timeoutsRetriesTopic: LearningTopicDefinition = {
  slug: "timeouts-retries",
  title: "Timeouts & Retries",
  titleBn: "টাইমআউট ও রিট্রাই",
  summary: "timeout budget, backoff+jitter, retry storm, circuit breaker আর bulkhead।",
  concept: timeoutsRetriesConcept,
  contentOnly: true,
  guidedProblemSlugs: [],
  practiceProblemSlugs: { easy: [], medium: [], hard: [] },
  extraProblemSlugs: [],
};
