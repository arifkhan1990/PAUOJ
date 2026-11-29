export type DesignPractice = {
  /** Short practice title, e.g. "Capacity plan: 2M DAU". */
  title: string;
  /** 2–4 sentence scenario with concrete numbers. */
  scenario: string;
  /** 2–4 tasks the learner must do on paper or in a design doc. */
  tasks: string[];
  /** 3–4 bullets describing a strong answer. */
  rubric: string[];
  /** Suggested time in minutes. */
  minutes: number;
};
