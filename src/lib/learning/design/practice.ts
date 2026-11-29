import type { DesignPractice } from "./practice-types";
import { PRACTICES_A } from "./practice-a";
import { PRACTICES_B } from "./practice-b";

export type { DesignPractice };

/**
 * Topic-specific design practice. These are open design exercises with a
 * rubric, not judge submissions; the 21 code drills stay in the problem
 * archive and are no longer part of the course module.
 */
export const DESIGN_PRACTICES: Record<string, DesignPractice> = {
  ...PRACTICES_A,
  ...PRACTICES_B,
};

export function getDesignPractice(topicSlug: string): DesignPractice | null {
  return DESIGN_PRACTICES[topicSlug] ?? null;
}
