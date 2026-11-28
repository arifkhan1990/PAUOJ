import type { Difficulty } from "@/lib/difficulty";

export type LearningModuleStatus = "LIVE" | "PLANNED";

/** Core algorithm tracks, project SQL labs, free career tools and design masterclasses. */
export type LearningTrack = "core" | "sql" | "tools" | "design";

/** Story-first tracks: no tiered sets, two guided drills and solo drills. */
export function isWorkshopTrack(track: LearningTrack | undefined): boolean {
  return track === "tools" || track === "design";
}

/** The free system-design masterclass track. */
export function isMasterclassTrack(track: LearningTrack | undefined): boolean {
  return track === "design";
}

export type LearningCheckpointStatus =
  | "NOT_STARTED"
  | "ACTIVE"
  | "COMPLETED"
  | "EXPIRED";

export type LearningTopicDefinition = {
  slug: string;
  title: string;
  titleBn: string;
  summary: string;
  concept: string;
  /** Lesson-only topic: no judge drills, only the story, visual, code and lab. */
  contentOnly?: boolean;
  guidedProblemSlugs: string[];
  practiceProblemSlugs: {
    easy: string[];
    medium: string[];
    hard: string[];
  };
  extraProblemSlugs: string[];
};

export type LearningCheckpointDefinition = {
  title: string;
  titleBn: string;
  description: string;
  durationMinutes: number;
  problemSlugs: string[];
  badge: {
    slug: string;
    name: string;
    description: string;
  };
};

export type LearningPracticeTier = "FULL" | "COMPACT" | "WORKSHOP";

export type LearningModuleDefinition = {
  slug: string;
  order: number;
  title: string;
  subtitle: string;
  goal: string;
  description: string;
  estimatedHours: number;
  status: LearningModuleStatus;
  track?: LearningTrack;
  diagram?: {
    src: string;
    alt: string;
  };
  practiceTier?: LearningPracticeTier;
  topics: LearningTopicDefinition[];
  checkpoint: LearningCheckpointDefinition | null;
};

export type LearningProblemView = {
  slug: string;
  title: string;
  difficulty: Difficulty;
  points: number;
  solved: boolean;
  attempted: boolean;
};

export type LearningProgress = {
  solved: number;
  total: number;
  percent: number;
};

export type LearningTopicView = {
  slug: string;
  title: string;
  titleBn: string;
  summary: string;
  concept: string;
  guided: LearningProblemView[];
  practice: {
    easy: LearningProblemView[];
    medium: LearningProblemView[];
    hard: LearningProblemView[];
  };
  extra: LearningProblemView[];
  progress: LearningProgress;
  locked: boolean;
  unlockHint: string | null;
  /** Content-only masterclass lesson: no judge drills. */
  contentOnly?: boolean;
  /** Premium module without an entitlement: render the paywall, not the lesson. */
  paywalled?: boolean;
};

export type LearningCheckpointView = {
  title: string;
  titleBn: string;
  description: string;
  durationMinutes: number;
  badge: LearningCheckpointDefinition["badge"];
  status: LearningCheckpointStatus;
  attempt: {
    startedAt: string;
    endsAt: string;
    completedAt: string | null;
  } | null;
  problems: LearningProblemView[];
  solvedCount: number;
  problemCount: number;
  earned: boolean;
};

export type LearningModuleSummary = {
  slug: string;
  order: number;
  title: string;
  subtitle: string;
  goal: string;
  status: LearningModuleStatus;
  track: LearningTrack;
  estimatedHours: number;
  topicCount: number;
  problemCount: number;
  progress: LearningProgress;
  badgeEarned: boolean;
  locked: boolean;
  unlockHint: string | null;
  paywalled?: boolean;
};

export type LearningModuleView = Omit<LearningModuleSummary, "topicCount"> & {
  description: string;
  topics: LearningTopicView[];
  checkpoint: LearningCheckpointView | null;
};

export type LearningCheckpointStart = {
  moduleSlug: string;
  startedAt: string;
  endsAt: string;
  status: LearningCheckpointStatus;
};

export type LearningBadge = {
  moduleSlug: string;
  moduleOrder: number;
  moduleTitle: string;
  badgeSlug: string;
  badgeName: string;
  description: string;
  earned: boolean;
  earnedAt: string | null;
  href: string;
};
