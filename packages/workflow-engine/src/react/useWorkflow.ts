"use client";

import { useState, useCallback, useEffect } from "react";
import type { WorkflowMachine } from "../core/workflow-machine";
import type { WorkflowContext, WorkflowStore, WorkflowSnapshot } from "../types";

export interface UseWorkflowOptions {
  /** Initial context for new workflow instances */
  context?: WorkflowContext;
  /** Persistence store (optional) */
  store?: WorkflowStore;
  /** Entity ID for persistence (required if store is provided) */
  entityId?: string;
}

export interface UseWorkflowReturn {
  /** Current state name */
  state: string;
  /** Is the workflow in a final state? */
  isCompleted: boolean;
  /** Available events from current state */
  availableEvents: string[];
  /** Check if a specific event can be triggered */
  can: (event: string) => boolean;
  /** Send an event to trigger a transition */
  send: (event: string) => Promise<boolean>;
  /** Full audit history */
  history: readonly { from: string; to: string; event: string; timestamp: string }[];
  /** Is the workflow loading from persistence? */
  isLoading: boolean;
  /** Current snapshot for manual persistence */
  snapshot: WorkflowSnapshot;
}

/**
 * React hook to manage a workflow instance.
 *
 * @example
 * ```tsx
 * import { useWorkflow } from '@xyzradar/workflow-engine/react';
 * import { reportReviewMachine } from '@xyzradar/workflow-engine';
 *
 * function ReportActions({ reportId }) {
 *   const { state, send, can } = useWorkflow(reportReviewMachine, {
 *     context: { userId: currentUser.id, userRole: 'admin' },
 *     store: supabaseStore,
 *     entityId: reportId,
 *   });
 *
 *   return (
 *     <>
 *       <p>สถานะ: {state}</p>
 *       {can('APPROVE') && <button onClick={() => send('APPROVE')}>อนุมัติ</button>}
 *       {can('REJECT') && <button onClick={() => send('REJECT')}>ปฏิเสธ</button>}
 *     </>
 *   );
 * }
 * ```
 */
export function useWorkflow(
  machine: WorkflowMachine,
  options: UseWorkflowOptions = {}
): UseWorkflowReturn {
  const { context = {}, store, entityId } = options;

  const [instance, setInstance] = useState(() =>
    machine.createInstance(context)
  );
  const [isLoading, setIsLoading] = useState(!!store && !!entityId);

  // Load from persistence on mount
  useEffect(() => {
    if (!store || !entityId) return;

    let cancelled = false;

    store.load(entityId).then((snapshot) => {
      if (cancelled) return;
      if (snapshot) {
        setInstance(machine.restoreInstance(snapshot));
      }
      setIsLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [machine, store, entityId]);

  const send = useCallback(
    async (event: string): Promise<boolean> => {
      const newInstance = machine.restoreInstance(instance.toSnapshot());
      const success = newInstance.send(event);

      if (success) {
        setInstance(newInstance);

        // Persist if store is configured
        if (store && entityId) {
          await store.save(entityId, newInstance.toSnapshot());
        }
      }

      return success;
    },
    [machine, instance, store, entityId]
  );

  const can = useCallback(
    (event: string): boolean => instance.can(event),
    [instance]
  );

  return {
    state: instance.currentState,
    isCompleted: instance.isCompleted,
    availableEvents: instance.availableEvents,
    can,
    send,
    history: instance.history,
    isLoading,
    snapshot: instance.toSnapshot(),
  };
}
