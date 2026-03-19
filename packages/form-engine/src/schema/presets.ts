import { buildSchema } from "./json-schema-builder";
import type { BuiltSchema } from "../types";

/**
 * Pre-built form schemas for common data layers.
 * Use these as references or starting points for new layers.
 */

/** ปั๊มน้ำมัน — Fuel Pump Station report form */
export const fuelPumpSchema: BuiltSchema = buildSchema("fuel_pumps")
  .field("diesel_status", {
    type: "enum",
    label: "สถานะดีเซล",
    enumValues: ["available", "low", "out"],
    enumLabels: ["มีจำหน่าย", "ใกล้หมด", "หมด"],
  })
  .field("gasoline_status", {
    type: "enum",
    label: "สถานะเบนซิน",
    enumValues: ["available", "low", "out"],
    enumLabels: ["มีจำหน่าย", "ใกล้หมด", "หมด"],
  })
  .field("queue_minutes", {
    type: "integer",
    label: "เวลารอคิว (นาที)",
    min: 0,
    max: 180,
    required: false,
  })
  .field("notes", {
    type: "string",
    label: "หมายเหตุ",
    widget: "textarea",
    required: false,
    placeholder: "ข้อมูลเพิ่มเติม...",
  })
  .build();

/** จุดน้ำท่วม — Flood Report form */
export const floodReportSchema: BuiltSchema = buildSchema("floods")
  .field("water_level_cm", {
    type: "number",
    label: "ระดับน้ำ (ซม.)",
    min: 0,
    max: 500,
  })
  .field("is_passable", {
    type: "boolean",
    label: "รถยนต์สามารถผ่านได้?",
    defaultValue: false,
  })
  .field("flood_type", {
    type: "enum",
    label: "ลักษณะน้ำท่วม",
    enumValues: ["rain", "river", "drainage"],
    enumLabels: ["ฝนตกหนัก", "น้ำล้นตลิ่ง", "ท่อระบายน้ำล้น"],
  })
  .field("notes", {
    type: "string",
    label: "หมายเหตุ",
    widget: "textarea",
    required: false,
  })
  .build();

/** ตู้ชาร์จ EV — EV Charging Station form */
export const evStationSchema: BuiltSchema = buildSchema("ev_stations")
  .field("connector_type", {
    type: "enum",
    label: "ประเภทหัวชาร์จ",
    enumValues: ["type2", "ccs2", "chademo", "gb_t"],
    enumLabels: ["Type 2 (AC)", "CCS2 (DC)", "CHAdeMO", "GB/T"],
  })
  .field("power_kw", {
    type: "number",
    label: "กำลังชาร์จ (kW)",
    min: 3,
    max: 350,
  })
  .field("is_available", {
    type: "boolean",
    label: "พร้อมใช้งาน?",
    defaultValue: true,
  })
  .field("price_per_kwh", {
    type: "number",
    label: "ราคาต่อหน่วย (บาท/kWh)",
    min: 0,
    required: false,
  })
  .build();
