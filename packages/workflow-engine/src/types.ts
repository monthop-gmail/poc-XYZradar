/** Context shared across all workflow machines */
export interface WorkflowContext {
  /** Current user's ID */
  userId?: string;
  /** Current user's role */
  userRole?: string;
  /** ID of the entity this workflow is attached to */
  entityId?: string;
  /** Who originally created this workflow instance */
  createdBy?: string;
  /** Arbitrary metadata */
  metadata?: Record<string, unknown>;
}

/** A single entry in the workflow's audit trail */
export interface WorkflowHistoryEntry {
  from: string;
  to: string;
  event: string;
  timestamp: string;
  userId?: string;
}

/** Serialized workflow state for JSONB persistence */
export interface WorkflowSnapshot {
  currentState: string;
  context: WorkflowContext;
  history: WorkflowHistoryEntry[];
  updatedAt: string;
}

/** State definition for the machine builder */
export interface StateDefinition {
  /** Type of state */
  type?: "initial" | "final";
  /** Transitions: event name -> target state */
  on?: Record<string, string | TransitionDefinition>;
}

/** Transition with optional guard */
export interface TransitionDefinition {
  target: string;
  guard?: string;
}

/** Guard function signature */
export type GuardFn = (context: WorkflowContext) => boolean;

/** Interface for persistence adapters */
export interface WorkflowStore {
  /** Save workflow state to storage */
  save(entityId: string, snapshot: WorkflowSnapshot): Promise<void>;
  /** Load workflow state from storage */
  load(entityId: string): Promise<WorkflowSnapshot | null>;
}
