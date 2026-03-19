import { defineMachine } from "../core/machine-builder";

/**
 * Pre-built workflow: Location/POI Lifecycle
 *
 * Flow:
 *   draft → active → archived (final)
 *                  → suspended → active (reinstate)
 *                              → archived (final)
 *
 * Guards:
 *   - isAdmin: only admins can suspend/archive/reinstate
 */
export const locationLifecycleMachine = defineMachine("location-lifecycle")
  .state("draft", {
    type: "initial",
    on: {
      PUBLISH: { target: "active", guard: "isAdmin" },
      DISCARD: "archived",
    },
  })
  .state("active", {
    on: {
      SUSPEND: { target: "suspended", guard: "isAdmin" },
      ARCHIVE: { target: "archived", guard: "isAdmin" },
    },
  })
  .state("suspended", {
    on: {
      REINSTATE: { target: "active", guard: "isAdmin" },
      ARCHIVE: { target: "archived", guard: "isAdmin" },
    },
  })
  .state("archived", { type: "final" })
  .withGuards({
    isAdmin: (ctx) => ctx.userRole === "admin",
  })
  .build();
