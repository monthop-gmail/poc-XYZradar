import type { WorkflowStore, WorkflowSnapshot } from "../types";

/**
 * Configuration for the Supabase persistence adapter.
 */
export interface SupabaseStoreConfig {
  /** Table name (e.g. 'user_reports') */
  table: string;
  /** Column name for the workflow snapshot JSONB (e.g. 'workflow_state') */
  snapshotColumn: string;
  /** Column name for the entity ID (e.g. 'id') */
  idColumn: string;
}

/**
 * Minimal Supabase client interface — we only need these methods.
 * This avoids a hard dependency on @supabase/supabase-js.
 */
export interface SupabaseClientLike {
  from(table: string): {
    update(data: Record<string, unknown>): {
      eq(column: string, value: string): {
        select(): Promise<{ error: unknown }>;
      };
    };
    select(columns: string): {
      eq(column: string, value: string): {
        single(): Promise<{ data: Record<string, unknown> | null; error: unknown }>;
      };
    };
  };
}

/**
 * Supabase persistence adapter — saves/loads workflow snapshots
 * to/from a JSONB column in a Supabase table.
 *
 * @example
 * ```ts
 * import { createClient } from '@supabase/supabase-js';
 *
 * const supabase = createClient(url, key);
 * const store = createSupabaseStore(supabase, {
 *   table: 'user_reports',
 *   snapshotColumn: 'workflow_state',
 *   idColumn: 'id',
 * });
 *
 * await store.save(reportId, workflow.toSnapshot());
 * const snapshot = await store.load(reportId);
 * ```
 */
export class SupabaseStore implements WorkflowStore {
  private client: SupabaseClientLike;
  private config: SupabaseStoreConfig;

  constructor(client: SupabaseClientLike, config: SupabaseStoreConfig) {
    this.client = client;
    this.config = config;
  }

  async save(entityId: string, snapshot: WorkflowSnapshot): Promise<void> {
    const { error } = await this.client
      .from(this.config.table)
      .update({ [this.config.snapshotColumn]: snapshot as unknown as Record<string, unknown> })
      .eq(this.config.idColumn, entityId)
      .select();

    if (error) {
      throw new Error(
        `[WorkflowEngine] Failed to save snapshot for ${entityId}: ${JSON.stringify(error)}`
      );
    }
  }

  async load(entityId: string): Promise<WorkflowSnapshot | null> {
    const { data, error } = await this.client
      .from(this.config.table)
      .select(this.config.snapshotColumn)
      .eq(this.config.idColumn, entityId)
      .single();

    if (error) {
      throw new Error(
        `[WorkflowEngine] Failed to load snapshot for ${entityId}: ${JSON.stringify(error)}`
      );
    }

    if (!data) return null;

    return (data[this.config.snapshotColumn] as WorkflowSnapshot) ?? null;
  }
}

/** Factory function to create a Supabase store */
export function createSupabaseStore(
  client: SupabaseClientLike,
  config: SupabaseStoreConfig
): SupabaseStore {
  return new SupabaseStore(client, config);
}
