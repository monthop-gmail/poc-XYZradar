import type {
  WorkflowContext,
  WorkflowSnapshot,
  WorkflowHistoryEntry,
  TransitionDefinition,
  GuardFn,
} from "../types";

/**
 * WorkflowMachine — A lightweight, serializable state machine
 * for business process flows.
 *
 * Unlike XState (which this was inspired by), this is a minimal
 * implementation that's easy to understand, serialize to JSONB,
 * and doesn't require any runtime dependencies.
 */
export class WorkflowMachine {
  readonly id: string;
  private states: Map<
    string,
    {
      type?: "initial" | "final";
      transitions: Map<string, TransitionDefinition>;
    }
  >;
  private guards: Map<string, GuardFn>;
  private initialState: string;

  constructor(
    id: string,
    states: Map<
      string,
      {
        type?: "initial" | "final";
        transitions: Map<string, TransitionDefinition>;
      }
    >,
    guards: Map<string, GuardFn>,
    initialState: string
  ) {
    this.id = id;
    this.states = states;
    this.guards = guards;
    this.initialState = initialState;
  }

  /** Create a new workflow instance */
  createInstance(context: WorkflowContext = {}): WorkflowInstance {
    return new WorkflowInstance(this, this.initialState, context, []);
  }

  /** Restore a workflow instance from a snapshot */
  restoreInstance(snapshot: WorkflowSnapshot): WorkflowInstance {
    return new WorkflowInstance(
      this,
      snapshot.currentState,
      snapshot.context,
      snapshot.history
    );
  }

  /** Get all defined state names */
  getStates(): string[] {
    return Array.from(this.states.keys());
  }

  /** Get available events from a given state */
  getAvailableEvents(state: string): string[] {
    const stateDef = this.states.get(state);
    if (!stateDef) return [];
    return Array.from(stateDef.transitions.keys());
  }

  /** Check if a transition is valid (including guard evaluation) */
  canTransition(
    currentState: string,
    event: string,
    context: WorkflowContext
  ): boolean {
    const stateDef = this.states.get(currentState);
    if (!stateDef) return false;

    const transition = stateDef.transitions.get(event);
    if (!transition) return false;

    if (transition.guard) {
      const guardFn = this.guards.get(transition.guard);
      if (guardFn && !guardFn(context)) return false;
    }

    return true;
  }

  /** Execute a transition, returns the new state or null if invalid */
  transition(
    currentState: string,
    event: string,
    context: WorkflowContext
  ): string | null {
    if (!this.canTransition(currentState, event, context)) {
      return null;
    }

    const stateDef = this.states.get(currentState)!;
    const trans = stateDef.transitions.get(event)!;
    return trans.target;
  }

  /** Check if a state is a final state */
  isFinalState(state: string): boolean {
    return this.states.get(state)?.type === "final";
  }

  /** Export machine definition as a Mermaid diagram */
  toMermaid(): string {
    const lines: string[] = ["stateDiagram-v2"];

    for (const [name, def] of this.states) {
      if (name === this.initialState) {
        lines.push(`  [*] --> ${name}`);
      }
      if (def.type === "final") {
        lines.push(`  ${name} --> [*]`);
      }

      for (const [event, trans] of def.transitions) {
        const label = trans.guard ? `${event} [${trans.guard}]` : event;
        lines.push(`  ${name} --> ${trans.target}: ${label}`);
      }
    }

    return lines.join("\n");
  }
}

/**
 * WorkflowInstance — A running instance of a workflow machine.
 * Tracks current state, context, and full audit history.
 */
export class WorkflowInstance {
  private machine: WorkflowMachine;
  private _currentState: string;
  private _context: WorkflowContext;
  private _history: WorkflowHistoryEntry[];

  constructor(
    machine: WorkflowMachine,
    currentState: string,
    context: WorkflowContext,
    history: WorkflowHistoryEntry[]
  ) {
    this.machine = machine;
    this._currentState = currentState;
    this._context = { ...context };
    this._history = [...history];
  }

  /** Current state name */
  get currentState(): string {
    return this._currentState;
  }

  /** Current context */
  get context(): WorkflowContext {
    return this._context;
  }

  /** Full audit trail */
  get history(): readonly WorkflowHistoryEntry[] {
    return this._history;
  }

  /** Is the workflow in a final state? */
  get isCompleted(): boolean {
    return this.machine.isFinalState(this._currentState);
  }

  /** Get events that can be triggered from the current state */
  get availableEvents(): string[] {
    return this.machine.getAvailableEvents(this._currentState);
  }

  /** Check if a specific event can be triggered right now */
  can(event: string): boolean {
    return this.machine.canTransition(
      this._currentState,
      event,
      this._context
    );
  }

  /** Send an event to trigger a state transition */
  send(event: string, updatedContext?: Partial<WorkflowContext>): boolean {
    if (updatedContext) {
      Object.assign(this._context, updatedContext);
    }

    const newState = this.machine.transition(
      this._currentState,
      event,
      this._context
    );

    if (newState === null) {
      return false;
    }

    this._history.push({
      from: this._currentState,
      to: newState,
      event,
      timestamp: new Date().toISOString(),
      userId: this._context.userId,
    });

    this._currentState = newState;
    return true;
  }

  /** Update context without triggering a transition */
  updateContext(partial: Partial<WorkflowContext>): void {
    Object.assign(this._context, partial);
  }

  /** Serialize to a JSONB-safe snapshot */
  toSnapshot(): WorkflowSnapshot {
    return {
      currentState: this._currentState,
      context: { ...this._context },
      history: [...this._history],
      updatedAt: new Date().toISOString(),
    };
  }
}
