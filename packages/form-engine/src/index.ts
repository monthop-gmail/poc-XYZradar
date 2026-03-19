// @xyzradar/form-engine — Dynamic Form Engine
// Render validated forms from JSON Schema, output clean JSONB properties

// Core types
export type {
  FieldType,
  FieldOptions,
  BuiltSchema,
  FormEngineProps,
} from "./types";

// Schema builder
export { buildSchema, SchemaBuilder } from "./schema/json-schema-builder";

// Pre-built schemas for common layers
export {
  fuelPumpSchema,
  floodReportSchema,
  evStationSchema,
} from "./schema/presets";

// Validation utilities
export { validate, createValidator } from "./validation/validate";
export type { ValidationResult } from "./validation/validate";

// React form renderer
export { FormEngine } from "./renderer/FormEngine";
