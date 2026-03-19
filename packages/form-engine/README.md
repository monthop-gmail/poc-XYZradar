# @xyzradar/form-engine

**Dynamic Form Engine** — สร้างฟอร์มอัตโนมัติจาก JSON Schema พร้อม Validate ด้วย Zod ก่อนบันทึกลง JSONB

ออกแบบมาเพื่อแก้ปัญหา: _"ทุกครั้งที่เพิ่ม Data Layer ใหม่ ต้องมานั่งเขียน Form Component ใหม่"_

ด้วย Form Engine คุณแค่กำหนด Schema → ฟอร์มจะ render ให้อัตโนมัติ พร้อม validation ครบ

---

## สารบัญ

- [Quick Start](#quick-start)
- [การติดตั้ง](#การติดตั้ง)
- [หลักการทำงาน](#หลักการทำงาน)
- [API Reference](#api-reference)
  - [buildSchema()](#buildschema)
  - [FormEngine](#formengine-component)
  - [validate()](#validate)
  - [Preset Schemas](#preset-schemas)
- [ตัวอย่างการใช้งานจริง](#ตัวอย่างการใช้งานจริง)
  - [สร้างฟอร์มจาก Preset](#1-สร้างฟอร์มจาก-preset)
  - [สร้าง Schema เอง](#2-สร้าง-schema-เอง)
  - [โหลด Schema จาก DB](#3-โหลด-schema-จาก-database)
  - [Validate ฝั่ง Server](#4-validate-ฝั่ง-server-api-route--server-action)
- [ประเภท Field ที่รองรับ](#ประเภท-field-ที่รองรับ)
- [การนำไปใช้กับ Project อื่น](#การนำไปใช้กับ-project-อื่น)

---

## Quick Start

```tsx
import { FormEngine, buildSchema } from "@xyzradar/form-engine";

// 1. กำหนด schema
const schema = buildSchema("floods")
  .field("water_level_cm", { type: "number", label: "ระดับน้ำ (ซม.)", min: 0, max: 500 })
  .field("is_passable", { type: "boolean", label: "รถผ่านได้?" })
  .build();

// 2. ใส่ใน component
<FormEngine
  schema={schema.jsonSchema}
  uiSchema={schema.uiSchema}
  zodSchema={schema.zodSchema}
  onSubmit={(properties) => {
    // properties = { water_level_cm: 30, is_passable: false }
    // พร้อมบันทึกลง locations.properties (JSONB)
  }}
/>;
```

---

## การติดตั้ง

```bash
# ถ้าอยู่ใน monorepo เดียวกัน (npm workspaces)
npm install    # ที่ root จะ link ให้อัตโนมัติ

# ถ้าใช้แยก project
npm install @xyzradar/form-engine
```

**Peer Dependencies** (project ต้องมีอยู่แล้ว):

```
react >= 18
react-dom >= 18
```

---

## หลักการทำงาน

```
┌──────────────────────────────────────────────────────────┐
│  buildSchema('layer_slug')                               │
│    .field('name', { type, label, min, max, ... })        │
│    .build()                                              │
│                                                          │
│  ผลลัพธ์: {                                               │
│    jsonSchema  → สำหรับ RJSF render ฟอร์ม                  │
│    uiSchema    → สำหรับ layout/widget hints               │
│    zodSchema   → สำหรับ validate ข้อมูล                     │
│  }                                                       │
└────────────────────┬─────────────────────────────────────┘
                     │
                     ▼
┌──────────────────────────────────────────────────────────┐
│  <FormEngine                                             │
│    schema={jsonSchema}                                   │
│    uiSchema={uiSchema}                                   │
│    zodSchema={zodSchema}     ← optional แต่แนะนำ          │
│    initialData={existing}    ← ข้อมูลเดิม (ถ้าแก้ไข)      │
│    onSubmit={handleSave}                                 │
│  />                                                      │
│                                                          │
│  ภายใน: RJSF render ฟอร์ม → user กรอก → Zod validate     │
│         → onSubmit(cleanData)                            │
└────────────────────┬─────────────────────────────────────┘
                     │
                     ▼
┌──────────────────────────────────────────────────────────┐
│  Supabase / PostgreSQL                                   │
│  INSERT INTO locations (properties) VALUES ($cleanData)   │
│  คอลัมน์ properties เป็น JSONB                              │
└──────────────────────────────────────────────────────────┘
```

---

## API Reference

### `buildSchema()`

สร้าง schema ทั้ง 3 ชุดพร้อมกัน (JSON Schema, UI Schema, Zod Schema) จาก fluent API

```ts
import { buildSchema } from "@xyzradar/form-engine";

const schema = buildSchema("category_slug")
  .field("fieldName", { ...options })
  .field("fieldName2", { ...options })
  .build();

// ได้:
// schema.jsonSchema  — JSON Schema (สำหรับ RJSF)
// schema.uiSchema    — UI hints (widget, placeholder)
// schema.zodSchema   — Zod schema (สำหรับ validate)
```

**FieldOptions:**

| Option         | Type       | Default | คำอธิบาย                                            |
| -------------- | ---------- | ------- | --------------------------------------------------- |
| `type`         | `string`   | *ต้องใส่*  | ประเภท field (ดู [ตาราง](#ประเภท-field-ที่รองรับ) ข้างล่าง) |
| `label`        | `string`   | *ต้องใส่*  | ป้ายกำกับที่แสดงบนฟอร์ม                                   |
| `required`     | `boolean`  | `true`  | บังคับกรอกหรือไม่                                        |
| `description`  | `string`   | —       | คำอธิบายเพิ่มเติม (แสดงใต้ field)                          |
| `defaultValue` | `any`      | —       | ค่าเริ่มต้น                                              |
| `placeholder`  | `string`   | —       | Placeholder text                                    |
| `widget`       | `string`   | —       | RJSF widget override (`textarea`, `radio`, `range`)  |
| `min` / `max`  | `number`   | —       | ค่าต่ำสุด/สูงสุด (สำหรับ number/integer)                    |
| `enumValues`   | `string[]` | —       | ตัวเลือก (สำหรับ enum type)                              |
| `enumLabels`   | `string[]` | —       | ป้ายกำกับของตัวเลือก (ภาษาไทย)                             |

---

### `FormEngine` Component

React component หลักที่ render ฟอร์มจาก schema

```tsx
import { FormEngine } from "@xyzradar/form-engine";

<FormEngine
  schema={jsonSchema}           // *ต้องใส่* — JSON Schema
  uiSchema={uiSchema}           // layout/widget hints
  initialData={{ ... }}          // ข้อมูลเดิม (กรณีแก้ไข)
  onSubmit={(data) => { ... }}   // *ต้องใส่* — เรียกเมื่อ submit สำเร็จ
  onChange={(data, isValid) => {}} // เรียกทุกครั้งที่ฟอร์มเปลี่ยน
  zodSchema={zodSchema}          // Zod validation ก่อน submit
  submitLabel="บันทึก"            // ข้อความบนปุ่ม submit
  disabled={false}               // ปิดการแก้ไข (read-only mode)
  className="my-class"           // CSS class pass-through
/>
```

**Props:**

| Prop          | Type                         | Default    | คำอธิบาย                           |
| ------------- | ---------------------------- | ---------- | --------------------------------- |
| `schema`      | `RJSFSchema`                 | *ต้องใส่*    | JSON Schema ของฟอร์ม               |
| `onSubmit`    | `(data: object) => void`     | *ต้องใส่*    | Callback เมื่อ submit + validate ผ่าน |
| `uiSchema`    | `UiSchema`                   | `{}`       | RJSF UI hints                    |
| `initialData` | `Record<string, unknown>`    | `{}`       | ค่าเริ่มต้นของฟอร์ม                   |
| `onChange`     | `(data, isValid) => void`    | —          | Callback เมื่อฟอร์มเปลี่ยน            |
| `zodSchema`   | `ZodType`                    | —          | Zod schema สำหรับ validate เพิ่มเติม  |
| `submitLabel` | `string`                     | `"บันทึก"`  | ข้อความบนปุ่ม                       |
| `disabled`    | `boolean`                    | `false`    | โหมดอ่านอย่างเดียว                   |
| `className`   | `string`                     | —          | CSS class                        |
| `children`    | `ReactNode`                  | —          | แทนที่ปุ่ม submit ด้วย custom element  |

---

### `validate()`

Validate ข้อมูลด้วย Zod schema — ใช้ฝั่ง server (API Route / Server Action)

```ts
import { validate } from "@xyzradar/form-engine";

const result = validate(schema.zodSchema, formData);

if (result.success) {
  // result.data — ข้อมูลที่ validate แล้ว พร้อมบันทึก
  await supabase.from("locations").insert({ properties: result.data });
} else {
  // result.error — ZodError พร้อม error messages
  console.error(result.error.issues);
}
```

**`createValidator()`** — สร้าง validator function ที่ reuse ได้:

```ts
import { createValidator } from "@xyzradar/form-engine";

const validateFlood = createValidator(floodReportSchema.zodSchema);

// ใช้ซ้ำได้เรื่อยๆ
const result1 = validateFlood(data1);
const result2 = validateFlood(data2);
```

---

### Preset Schemas

Schema สำเร็จรูปสำหรับ Data Layers ที่ใช้บ่อย — ใช้ได้เลยหรือดูเป็นตัวอย่าง:

```ts
import {
  fuelPumpSchema,    // ปั๊มน้ำมัน
  floodReportSchema, // น้ำท่วม
  evStationSchema,   // ตู้ชาร์จ EV
} from "@xyzradar/form-engine";
```

| Preset              | Fields                                                                    |
| ------------------- | ------------------------------------------------------------------------- |
| `fuelPumpSchema`    | diesel_status (enum), gasoline_status (enum), queue_minutes, notes        |
| `floodReportSchema` | water_level_cm (number), is_passable (bool), flood_type (enum), notes     |
| `evStationSchema`   | connector_type (enum), power_kw (number), is_available (bool), price/kWh  |

---

## ตัวอย่างการใช้งานจริง

### 1. สร้างฟอร์มจาก Preset

```tsx
import { FormEngine, fuelPumpSchema } from "@xyzradar/form-engine";

function FuelPumpReportForm() {
  const handleSubmit = async (properties: Record<string, unknown>) => {
    await supabase.from("locations").insert({
      category_id: fuelPumpCategoryId,
      name: "ปั๊ม ปตท. สุขุมวิท 71",
      lat: 13.7234,
      lng: 100.5678,
      properties, // ← ข้อมูลจากฟอร์ม พร้อมใช้เลย
    });
  };

  return (
    <FormEngine
      schema={fuelPumpSchema.jsonSchema}
      uiSchema={fuelPumpSchema.uiSchema}
      zodSchema={fuelPumpSchema.zodSchema}
      onSubmit={handleSubmit}
      submitLabel="ส่งรายงานปั๊มน้ำมัน"
    />
  );
}
```

### 2. สร้าง Schema เอง

```tsx
import { FormEngine, buildSchema } from "@xyzradar/form-engine";

// กำหนด schema สำหรับ layer "ร้าน Street Food"
const streetFoodSchema = buildSchema("street_food")
  .field("shop_name", {
    type: "string",
    label: "ชื่อร้าน",
    placeholder: "เช่น ก๋วยเตี๋ยวลุงเป้",
  })
  .field("cuisine_type", {
    type: "enum",
    label: "ประเภทอาหาร",
    enumValues: ["noodle", "rice", "dessert", "drink", "other"],
    enumLabels: ["ก๋วยเตี๋ยว", "ข้าว", "ขนม", "เครื่องดื่ม", "อื่นๆ"],
  })
  .field("price_range", {
    type: "enum",
    label: "ช่วงราคา",
    enumValues: ["budget", "moderate", "premium"],
    enumLabels: ["ถูก (< 50฿)", "กลาง (50-100฿)", "แพง (> 100฿)"],
  })
  .field("is_open_now", {
    type: "boolean",
    label: "เปิดอยู่ตอนนี้?",
    defaultValue: true,
  })
  .field("rating", {
    type: "integer",
    label: "คะแนน (1-5)",
    min: 1,
    max: 5,
    widget: "range",
  })
  .build();

function StreetFoodForm() {
  return (
    <FormEngine
      schema={streetFoodSchema.jsonSchema}
      uiSchema={streetFoodSchema.uiSchema}
      zodSchema={streetFoodSchema.zodSchema}
      onSubmit={(data) => console.log("Street food:", data)}
    />
  );
}
```

### 3. โหลด Schema จาก Database

สำหรับ Extensible Layers — เพิ่ม Layer ใหม่ได้โดยไม่ต้องแก้โค้ด:

```tsx
// ดึง schema จากตาราง categories
async function getCategorySchema(slug: string) {
  const { data } = await supabase
    .from("categories")
    .select("form_schema")
    .eq("slug", slug)
    .single();

  return data?.form_schema; // { jsonSchema, uiSchema }
}

// ใน Page Component
export default async function ReportPage({ params }) {
  const schema = await getCategorySchema(params.slug);

  return (
    <FormEngine
      schema={schema.jsonSchema}
      uiSchema={schema.uiSchema}
      onSubmit={saveReport}
    />
  );
}
```

**ตัวอย่างข้อมูลใน `categories.form_schema`:**

```json
{
  "jsonSchema": {
    "type": "object",
    "title": "floods",
    "properties": {
      "water_level_cm": { "type": "number", "title": "ระดับน้ำ (ซม.)", "minimum": 0, "maximum": 500 },
      "is_passable": { "type": "boolean", "title": "รถผ่านได้?" }
    },
    "required": ["water_level_cm", "is_passable"]
  },
  "uiSchema": {}
}
```

### 4. Validate ฝั่ง Server (API Route / Server Action)

```ts
// app/api/reports/route.ts
import { validate, floodReportSchema } from "@xyzradar/form-engine";

export async function POST(request: Request) {
  const body = await request.json();

  const result = validate(floodReportSchema.zodSchema, body.properties);

  if (!result.success) {
    return Response.json(
      { errors: result.error.issues },
      { status: 400 }
    );
  }

  // result.data ผ่าน validation แล้ว — บันทึกได้อย่างปลอดภัย
  const { error } = await supabase.from("locations").insert({
    category_id: body.category_id,
    name: body.name,
    lat: body.lat,
    lng: body.lng,
    properties: result.data,
  });

  return Response.json({ success: true });
}
```

---

## ประเภท Field ที่รองรับ

| Type      | JSON Schema        | Zod Schema          | ตัวอย่าง Widget    |
| --------- | ------------------ | ------------------- | ---------------- |
| `string`  | `{ type: string }` | `z.string()`        | text input       |
| `number`  | `{ type: number }` | `z.number()`        | number input     |
| `integer` | `{ type: integer }`| `z.number().int()`  | number / range   |
| `boolean` | `{ type: boolean }`| `z.boolean()`       | checkbox / toggle|
| `enum`    | `{ enum: [...] }`  | `z.enum([...])`     | select / radio   |
| `array`   | `{ type: array }`  | `z.array(z.string())`| multi-select    |

**Widget Override** — ใช้ `widget` option ใน `buildSchema()`:

- `textarea` — text area หลายบรรทัด
- `radio` — radio buttons (สำหรับ enum)
- `range` — slider (สำหรับ number/integer)

---

## การนำไปใช้กับ Project อื่น

Library นี้ไม่ผูกกับ Open Data Radar — ใช้ได้กับทุก project ที่ต้องการ dynamic forms:

```bash
# 1. Copy โฟลเดอร์ packages/form-engine ไปยัง project ใหม่
# 2. ติดตั้ง dependencies
npm install

# 3. Build
npm run build

# 4. Import ใช้งาน
import { FormEngine, buildSchema } from "@xyzradar/form-engine";
```

หรือถ้า publish ขึ้น npm registry:

```bash
cd packages/form-engine
npm publish --access public
```

---

## Dependencies

| Package                 | หน้าที่                        |
| ----------------------- | ----------------------------- |
| `@rjsf/core`           | React JSON Schema Form renderer |
| `@rjsf/utils`          | RJSF utility types             |
| `@rjsf/validator-ajv8` | JSON Schema validation (AJV)   |
| `zod`                   | Runtime type validation        |
| `zod-to-json-schema`   | แปลง Zod ↔ JSON Schema         |
| `tsup`                  | Build ESM + CJS bundles        |
