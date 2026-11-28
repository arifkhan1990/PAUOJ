import type { SeedProblem } from "../../seed-problems";
import { SYSTEM_DESIGN_CHECKPOINT_PROBLEMS } from "./checkpoint";
import { ASYNC_QUEUE_PROBLEMS } from "./topic-async";
import { CACHING_PROBLEMS } from "./topic-caching";
import { CAPSTONE_PROBLEMS } from "./topic-capstone";
import { DATABASE_SCALING_PROBLEMS } from "./topic-database";
import { LOAD_BALANCING_PROBLEMS } from "./topic-load-balancing";
import { REQUEST_LIFECYCLE_PROBLEMS } from "./topic-request-load";

export const SYSTEM_DESIGN_PROBLEMS: SeedProblem[] = [
  ...REQUEST_LIFECYCLE_PROBLEMS,
  ...LOAD_BALANCING_PROBLEMS,
  ...CACHING_PROBLEMS,
  ...DATABASE_SCALING_PROBLEMS,
  ...ASYNC_QUEUE_PROBLEMS,
  ...CAPSTONE_PROBLEMS,
  ...SYSTEM_DESIGN_CHECKPOINT_PROBLEMS,
];
