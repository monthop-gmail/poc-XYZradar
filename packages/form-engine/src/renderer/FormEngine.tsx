"use client";

import React, { useCallback } from "react";
import Form from "@rjsf/core";
import validator from "@rjsf/validator-ajv8";
import type { IChangeEvent } from "@rjsf/core";
import type { FormEngineProps } from "../types";

/**
 * FormEngine — Dynamic form renderer powered by JSON Schema.
 *
 * Given a JSON Schema (typically from `buildSchema()` or loaded from DB),
 * it renders a complete form with validation and outputs clean data
 * ready for JSONB storage.
 *
 * @example
 * ```tsx
 * import { FormEngine, fuelPumpSchema } from '@xyzradar/form-engine';
 *
 * <FormEngine
 *   schema={fuelPumpSchema.jsonSchema}
 *   uiSchema={fuelPumpSchema.uiSchema}
 *   initialData={existingProperties}
 *   onSubmit={(properties) => saveToSupabase(properties)}
 * />
 * ```
 */
export function FormEngine({
  schema,
  uiSchema,
  initialData,
  onSubmit,
  onChange,
  zodSchema,
  className,
  submitLabel = "บันทึก",
  disabled = false,
  children,
}: FormEngineProps) {
  const handleSubmit = useCallback(
    (data: IChangeEvent) => {
      const formData = data.formData as Record<string, unknown>;

      // If a Zod schema is provided, validate before calling onSubmit
      if (zodSchema) {
        const result = zodSchema.safeParse(formData);
        if (!result.success) {
          console.error("[FormEngine] Zod validation failed:", result.error);
          return;
        }
        onSubmit(result.data as Record<string, unknown>);
      } else {
        onSubmit(formData);
      }
    },
    [onSubmit, zodSchema]
  );

  const handleChange = useCallback(
    (data: IChangeEvent) => {
      if (onChange) {
        const formData = (data.formData ?? {}) as Record<string, unknown>;
        const errors = data.errors ?? [];
        onChange(formData, errors.length === 0);
      }
    },
    [onChange]
  );

  return (
    <div className={className}>
      <Form
        schema={schema}
        uiSchema={uiSchema}
        formData={initialData}
        validator={validator}
        onSubmit={handleSubmit}
        onChange={handleChange}
        disabled={disabled}
        liveValidate
      >
        {children ?? (
          <button
            type="submit"
            disabled={disabled}
            style={{
              padding: "8px 24px",
              fontWeight: 600,
              cursor: disabled ? "not-allowed" : "pointer",
            }}
          >
            {submitLabel}
          </button>
        )}
      </Form>
    </div>
  );
}
