import { type ZodType, type ZodError } from "zod";

/** Result type for validation */
export type ValidationResult<T> =
  | { success: true; data: T }
  | { success: false; error: ZodError };

/**
 * Validate form data against a Zod schema.
 * Use this on the server-side (API route / Server Action) to validate
 * before saving to the properties JSONB column.
 *
 * @example
 * ```ts
 * const result = validate(floodReportSchema.zodSchema, formData);
 * if (result.success) {
 *   await supabase.from('locations').insert({ properties: result.data });
 * } else {
 *   console.error(result.error.issues);
 * }
 * ```
 */
export function validate<T>(
  schema: ZodType<T>,
  data: unknown
): ValidationResult<T> {
  const result = schema.safeParse(data);
  if (result.success) {
    return { success: true, data: result.data };
  }
  return { success: false, error: result.error };
}

/**
 * Create a reusable validator function for a specific schema.
 * Useful when validating the same schema multiple times.
 */
export function createValidator<T>(schema: ZodType<T>) {
  return (data: unknown): ValidationResult<T> => validate(schema, data);
}
