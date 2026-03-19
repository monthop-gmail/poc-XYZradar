/**
 * ตัวอย่าง: ฟอร์มรายงานน้ำท่วม
 *
 * แสดงวิธีใช้ FormEngine กับ preset schema
 * หรือสร้าง schema เองด้วย buildSchema()
 */
import React from "react";
import { FormEngine, floodReportSchema, buildSchema } from "@xyzradar/form-engine";

// === วิธีที่ 1: ใช้ preset schema ===
export function FloodReportPreset() {
  return (
    <FormEngine
      schema={floodReportSchema.jsonSchema}
      uiSchema={floodReportSchema.uiSchema}
      onSubmit={(properties) => {
        console.log("Flood report:", properties);
        // await supabase.from('locations').insert({
        //   category_id: floodCategoryId,
        //   name: 'จุดน้ำท่วม ถ.สุขุมวิท',
        //   lat: 13.7563,
        //   lng: 100.5018,
        //   properties,
        // });
      }}
      submitLabel="ส่งรายงานน้ำท่วม"
    />
  );
}

// === วิธีที่ 2: สร้าง schema เอง ===
const customFloodSchema = buildSchema("custom_flood")
  .field("location_name", {
    type: "string",
    label: "ชื่อสถานที่",
    placeholder: "เช่น แยกอโศก",
  })
  .field("water_level_cm", {
    type: "number",
    label: "ระดับน้ำ (ซม.)",
    min: 0,
    max: 500,
  })
  .field("severity", {
    type: "enum",
    label: "ระดับความรุนแรง",
    enumValues: ["low", "medium", "high", "critical"],
    enumLabels: ["น้อย", "ปานกลาง", "มาก", "วิกฤต"],
  })
  .field("is_passable", {
    type: "boolean",
    label: "รถผ่านได้?",
    defaultValue: true,
  })
  .build();

export function FloodReportCustom() {
  return (
    <FormEngine
      schema={customFloodSchema.jsonSchema}
      uiSchema={customFloodSchema.uiSchema}
      zodSchema={customFloodSchema.zodSchema} // เพิ่ม Zod validation
      onSubmit={(properties) => {
        console.log("Custom flood report:", properties);
      }}
    />
  );
}

// === วิธีที่ 3: โหลด schema จาก DB (สำหรับ extensible layers) ===
export function DynamicLayerForm({
  formSchema,
}: {
  formSchema: { jsonSchema: object; uiSchema: object };
}) {
  return (
    <FormEngine
      schema={formSchema.jsonSchema}
      uiSchema={formSchema.uiSchema}
      onSubmit={(properties) => {
        console.log("Dynamic form data:", properties);
      }}
    />
  );
}
