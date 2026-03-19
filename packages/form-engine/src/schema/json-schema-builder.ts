import type { RJSFSchema, UiSchema } from "@rjsf/utils";
import { z, type ZodType } from "zod";
import type { BuiltSchema, FieldOptions } from "../types";

/**
 * Fluent builder to create synchronized JSON Schema + UI Schema + Zod Schema
 * from a simple field definition API.
 *
 * @example
 * ```ts
 * const { jsonSchema, uiSchema, zodSchema } = buildSchema('flood_report')
 *   .field('water_level_cm', { type: 'number', min: 0, max: 500, label: 'ระดับน้ำ (ซม.)' })
 *   .field('is_passable', { type: 'boolean', label: 'รถผ่านได้หรือไม่?' })
 *   .build();
 * ```
 */
export class SchemaBuilder {
  private slug: string;
  private fields: Map<string, FieldOptions> = new Map();

  constructor(slug: string) {
    this.slug = slug;
  }

  /** Add a field to the form schema */
  field(name: string, options: FieldOptions): this {
    this.fields.set(name, { required: true, ...options });
    return this;
  }

  /** Build all three synchronized schema artifacts */
  build(): BuiltSchema {
    const jsonSchema = this.buildJsonSchema();
    const uiSchema = this.buildUiSchema();
    const zodSchema = this.buildZodSchema();
    return { jsonSchema, uiSchema, zodSchema };
  }

  private buildJsonSchema(): RJSFSchema {
    const properties: Record<string, unknown> = {};
    const required: string[] = [];

    for (const [name, opts] of this.fields) {
      properties[name] = this.fieldToJsonSchema(opts);
      if (opts.required) {
        required.push(name);
      }
    }

    return {
      type: "object",
      title: this.slug,
      properties,
      required,
    };
  }

  private fieldToJsonSchema(opts: FieldOptions): Record<string, unknown> {
    const base: Record<string, unknown> = {
      title: opts.label,
    };

    if (opts.description) base.description = opts.description;
    if (opts.defaultValue !== undefined) base.default = opts.defaultValue;

    switch (opts.type) {
      case "string":
        base.type = "string";
        break;
      case "number":
      case "integer":
        base.type = opts.type;
        if (opts.min !== undefined) base.minimum = opts.min;
        if (opts.max !== undefined) base.maximum = opts.max;
        break;
      case "boolean":
        base.type = "boolean";
        break;
      case "enum":
        base.type = "string";
        base.enum = opts.enumValues ?? [];
        if (opts.enumLabels) base.enumNames = opts.enumLabels;
        break;
      case "array":
        base.type = "array";
        base.items = { type: "string" };
        break;
    }

    return base;
  }

  private buildUiSchema(): UiSchema {
    const ui: UiSchema = {};

    for (const [name, opts] of this.fields) {
      const fieldUi: Record<string, unknown> = {};

      if (opts.widget) {
        fieldUi["ui:widget"] = opts.widget;
      }
      if (opts.placeholder) {
        fieldUi["ui:placeholder"] = opts.placeholder;
      }

      if (Object.keys(fieldUi).length > 0) {
        ui[name] = fieldUi;
      }
    }

    return ui;
  }

  private buildZodSchema(): ZodType {
    const shape: Record<string, ZodType> = {};

    for (const [name, opts] of this.fields) {
      let fieldSchema: ZodType;

      switch (opts.type) {
        case "string":
        case "enum":
          fieldSchema = opts.enumValues
            ? z.enum(opts.enumValues as [string, ...string[]])
            : z.string();
          break;
        case "number":
          fieldSchema = z.number();
          if (opts.min !== undefined)
            fieldSchema = (fieldSchema as z.ZodNumber).min(opts.min);
          if (opts.max !== undefined)
            fieldSchema = (fieldSchema as z.ZodNumber).max(opts.max);
          break;
        case "integer":
          fieldSchema = z.number().int();
          if (opts.min !== undefined)
            fieldSchema = (fieldSchema as z.ZodNumber).min(opts.min);
          if (opts.max !== undefined)
            fieldSchema = (fieldSchema as z.ZodNumber).max(opts.max);
          break;
        case "boolean":
          fieldSchema = z.boolean();
          break;
        case "array":
          fieldSchema = z.array(z.string());
          break;
        default:
          fieldSchema = z.unknown();
      }

      shape[name] = opts.required ? fieldSchema : fieldSchema.optional();
    }

    return z.object(shape);
  }
}

/** Create a new schema builder for a given category slug */
export function buildSchema(slug: string): SchemaBuilder {
  return new SchemaBuilder(slug);
}
