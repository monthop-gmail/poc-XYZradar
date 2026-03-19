import type {
  StateDefinition,
  TransitionDefinition,
  GuardFn,
  WorkflowContext,
} from "../types";
import { WorkflowMachine } from "./workflow-machine";

/**
 * Fluent builder to define workflow state machines.
 *
 * @example
 * ```ts
 * const machine = defineMachine('report-review')
 *   .state('pending', {
 *     type: 'initial',
 *     on: { APPROVE: 'approved', REJECT: 'rejected' }
 *   })
 *   .state('approved', { type: 'final' })
 *   .state('rejected', {
 *     on: { RESUBMIT: 'pending' }
 *   })
 *   .withGuards({
 *     isAdmin: (ctx) => ctx.userRole === 'admin',
 *   })
 *   .build();
 * ```
 */
export class MachineBuilder {
  private id: string;
  private states: Map<string, StateDefinition> = new Map();
  private guards: Map<string, GuardFn> = new Map();
  private initialState: string | null = null;

  constructor(id: string) {
    this.id = id;
  }

  /** Define a state with optional transitions */
  state(name: string, definition: StateDefinition = {}): this {
    this.states.set(name, definition);
    if (definition.type === "initial" || this.states.size === 1) {
      this.initialState = name;
    }
    return this;
  }

  /** Register guard functions for conditional transitions */
  withGuards(guards: Record<string, GuardFn>): this {
    for (const [name, fn] of Object.entries(guards)) {
      this.guards.set(name, fn);
    }
    return this;
  }

  /** Build the workflow machine */
  build(): WorkflowMachine {
    if (!this.initialState) {
      throw new Error(`[WorkflowEngine] Machine "${this.id}" has no states`);
    }

    // Normalize transitions
    const normalizedStates = new Map<
      string,
      {
        type?: "initial" | "final";
        transitions: Map<string, TransitionDefinition>;
      }
    >();

    for (const [name, def] of this.states) {
      const transitions = new Map<string, TransitionDefinition>();

      if (def.on) {
        for (const [event, target] of Object.entries(def.on)) {
          if (typeof target === "string") {
            transitions.set(event, { target });
          } else {
            transitions.set(event, target);
          }
        }
      }

      normalizedStates.set(name, { type: def.type, transitions });
    }

    return new WorkflowMachine(
      this.id,
      normalizedStates,
      this.guards,
      this.initialState
    );
  }
}

/** Create a new machine builder */
export function defineMachine(id: string): MachineBuilder {
  return new MachineBuilder(id);
}
