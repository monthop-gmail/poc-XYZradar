import type { RJSFSchema, UiSchema } from "@rjsf/utils";
import type { ZodType } from "zod";

/** Field type supported by the schema builder */
export type FieldType =
  | "string"
  | "number"
  | "integer"
  | "boolean"
  | "enum"
  | "array";

/** Options for defining a single form field */
export interface FieldOptions {
  type: FieldType;
  label: string;
  description?: string;
  required?: boolean;
  /** For enum type */
  enumValues?: string[];
  enumLabels?: string[];
  /** For number/integer type */
  min?: number;
  max?: number;
  /** RJSF widget override (e.g. 'textarea', 'radio', 'range') */
  widget?: string;
  /** Default value */
  defaultValue?: unknown;
  /** Placeholder text */
  placeholder?: string;
}

/** Output of the schema builder */
export interface BuiltSchema {
  jsonSchema: RJSFSchema;
  uiSchema: UiSchema;
  zodSchema: ZodType;
}

/** Props for the FormEngine component */
export interface FormEngineProps {
  /** JSON Schema defining the form structure */
  schema: RJSFSchema;
  /** RJSF UI schema for layout/widget hints (optional) */
  uiSchema?: UiSchema;
  /** Initial form data (e.g. existing JSONB properties) */
  initialData?: Record<string, unknown>;
  /** Called with validated data on successful submit */
  onSubmit: (properties: Record<string, unknown>) => void;
  /** Called on every form change */
  onChange?: (formData: Record<string, unknown>, isValid: boolean) => void;
  /** Optional Zod schema for additional server-side validation */
  zodSchema?: ZodType;
  /** CSS class name pass-through */
  className?: string;
  /** Submit button label */
  submitLabel?: string;
  /** If true, the form is read-only */
  disabled?: boolean;
  /** Custom children to render instead of default submit button */
  children?: React.ReactNode;
}
