// @xyzradar/workflow-engine — Business Process Flow Engine
// Define, run, and persist state machines for approval workflows

// Core types
export type {
  WorkflowContext,
  WorkflowHistoryEntry,
  WorkflowSnapshot,
  StateDefinition,
  TransitionDefinition,
  GuardFn,
  WorkflowStore,
} from "./types";

// Machine builder
export { defineMachine, MachineBuilder } from "./core/machine-builder";

// Workflow machine & instance
export {
  WorkflowMachine,
  WorkflowInstance,
} from "./core/workflow-machine";

// Pre-built machines
export { reportReviewMachine } from "./machines/report-review.machine";
export { locationLifecycleMachine } from "./machines/location-lifecycle.machine";

// Persistence adapters
export { MemoryStore } from "./persistence/memory-adapter";
export {
  SupabaseStore,
  createSupabaseStore,
} from "./persistence/supabase-adapter";
export type {
  SupabaseStoreConfig,
  SupabaseClientLike,
} from "./persistence/supabase-adapter";
