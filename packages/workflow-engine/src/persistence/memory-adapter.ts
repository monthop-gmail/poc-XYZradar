import type { WorkflowStore, WorkflowSnapshot } from "../types";

/**
 * In-memory persistence adapter — useful for testing and prototyping.
 *
 * @example
 * ```ts
 * const store = new MemoryStore();
 * await store.save('report-1', workflow.toSnapshot());
 * const snapshot = await store.load('report-1');
 * ```
 */
export class MemoryStore implements WorkflowStore {
  private data = new Map<string, WorkflowSnapshot>();

  async save(entityId: string, snapshot: WorkflowSnapshot): Promise<void> {
    this.data.set(entityId, structuredClone(snapshot));
  }

  async load(entityId: string): Promise<WorkflowSnapshot | null> {
    const snapshot = this.data.get(entityId);
    return snapshot ? structuredClone(snapshot) : null;
  }

  /** Clear all stored snapshots (test utility) */
  clear(): void {
    this.data.clear();
  }

  /** Get count of stored snapshots (test utility) */
  get size(): number {
    return this.data.size;
  }
}
