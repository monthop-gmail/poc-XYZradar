import { defineMachine } from "../core/machine-builder";

/**
 * Pre-built workflow: Report Review Process
 *
 * Flow:
 *   draft → pending → approved (final)
 *                   → rejected → pending (resubmit)
 *                   → need_info → pending (updated)
 *
 * Guards:
 *   - isAdmin: only admins can approve/reject
 *   - isReporter: only the original reporter can resubmit
 */
export const reportReviewMachine = defineMachine("report-review")
  .state("draft", {
    type: "initial",
    on: {
      SUBMIT: "pending",
    },
  })
  .state("pending", {
    on: {
      APPROVE: { target: "approved", guard: "isAdmin" },
      REJECT: { target: "rejected", guard: "isAdmin" },
      REQUEST_INFO: { target: "need_info", guard: "isAdmin" },
    },
  })
  .state("need_info", {
    on: {
      UPDATE: { target: "pending", guard: "isReporter" },
      CANCEL: { target: "cancelled", guard: "isReporter" },
    },
  })
  .state("approved", { type: "final" })
  .state("rejected", {
    on: {
      RESUBMIT: { target: "pending", guard: "isReporter" },
    },
  })
  .state("cancelled", { type: "final" })
  .withGuards({
    isAdmin: (ctx) => ctx.userRole === "admin",
    isReporter: (ctx) =>
      !!ctx.userId && !!ctx.createdBy && ctx.userId === ctx.createdBy,
  })
  .build();
