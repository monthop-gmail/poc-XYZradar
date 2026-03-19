# Open Data Radar

แผนที่สารพัดประโยชน์ (Extensible Map Platform) — เพิ่ม Data Layer ใหม่ได้ไม่จำกัด โดยไม่ต้องแก้ Database

---

## เริ่มต้นใช้งาน

```bash
git clone https://github.com/monthop-gmail/poc-XYZradar.git
cd poc-XYZradar
docker compose up -d
```

| Service      | URL                     |
| ------------ | ----------------------- |
| Frontend     | http://localhost:3000    |
| PostgreSQL   | localhost:5432 (user/pass ดูใน [`docker-compose.yml`](docker-compose.yml)) |

หยุด: `docker compose down`

---

## โครงสร้างโปรเจกต์

```
poc-XYZradar/
├── frontend/                      ← Next.js 15 + React 19 + Tailwind v4
│   ├── src/app/                   ← App Router pages
│   ├── src/components/            ← UI components
│   └── package.json
│
├── packages/
│   ├── form-engine/               ← Library: สร้างฟอร์มอัตโนมัติจาก JSON Schema
│   └── workflow-engine/           ← Library: จัดการ business process flow
│
├── supabase/
│   └── schema.sql                 ← Database schema (PostgreSQL + JSONB)
│
├── docker-compose.yml             ← รัน frontend + DB ด้วยคำสั่งเดียว
├── .cursorrules                   ← กฎสำหรับ AI ห้ามฝ่าฝืน
├── AI_PROMPT_COOKBOOK.md           ← สูตร Prompt สำเร็จรูปสำหรับใช้กับ AI
└── AI_DEVELOPER_GUIDE.md          ← ข้อควรระวังเมื่อใช้ AI เขียนโค้ด
```

---

## เอกสารสำคัญ — อ่านก่อนเริ่มทำงาน

| ลำดับ | ไฟล์ | อ่านทำไม |
| :---: | ---- | -------- |
| 1 | [`.cursorrules`](.cursorrules) | **กฎเหล็ก** ที่ AI และ Developer ต้องทำตาม (Tech Stack, JSONB rules, ห้ามทำอะไร) |
| 2 | [`AI_PROMPT_COOKBOOK.md`](AI_PROMPT_COOKBOOK.md) | **Prompt สำเร็จรูป** copy ไปใช้กับ Cursor/Claude ได้เลย ครอบคลุม 12 สถานการณ์ |
| 3 | [`AI_DEVELOPER_GUIDE.md`](AI_DEVELOPER_GUIDE.md) | **5 ข้อควรระวัง** เมื่อใช้ AI เขียนโค้ดในโปรเจกต์นี้ |
| 4 | [`TECH_SPEC.md`](TECH_SPEC.md) | Product Spec — User Roles, Features, API |
| 5 | [`ROADMAP.md`](ROADMAP.md) | แผนงาน Phase 1-4 พร้อม checklist |
| 6 | [`supabase/schema.sql`](supabase/schema.sql) | โครงสร้าง Database — ตาราง categories, locations, user_reports |

---

## Tech Stack

| Layer | เทคโนโลยี |
| ----- | --------- |
| Frontend | Next.js 15 (App Router) + React 19 |
| Styling | Tailwind CSS v4 |
| Database | PostgreSQL + PostGIS (Docker) / Supabase (Production) |
| Data Schema | **JSONB** — เก็บข้อมูลเฉพาะ Layer ใน `properties` column |
| Map | MapLibre GL JS (Vector Tiles 60fps) |
| Map Tiles | Vallaris Maps / OpenStreetMap |
| Form Engine | [`@xyzradar/form-engine`](packages/form-engine/) — JSON Schema + RJSF + Zod |
| Workflow Engine | [`@xyzradar/workflow-engine`](packages/workflow-engine/) — State Machine + Guards + Persistence |

---

## Internal Libraries

โปรเจกต์มี library 2 ตัวที่สร้างไว้ให้ใช้ (**ห้ามสร้าง form หรือจัดการ status เองโดยไม่ผ่าน library**)

### [`@xyzradar/form-engine`](packages/form-engine/)

สร้างฟอร์มอัตโนมัติจาก schema — ไม่ต้องเขียน form component ใหม่ทุกครั้งที่เพิ่ม Layer

```tsx
import { FormEngine, buildSchema } from "@xyzradar/form-engine";

const schema = buildSchema("floods")
  .field("water_level_cm", { type: "number", label: "ระดับน้ำ (ซม.)", min: 0, max: 500 })
  .field("is_passable", { type: "boolean", label: "รถผ่านได้?" })
  .build();

<FormEngine schema={schema.jsonSchema} onSubmit={(data) => save(data)} />
```

**อ่านต่อ:** [`packages/form-engine/README.md`](packages/form-engine/README.md)

### [`@xyzradar/workflow-engine`](packages/workflow-engine/)

จัดการ business process flow ด้วย state machine — ควบคุมว่าใครเปลี่ยนสถานะอะไรได้

```tsx
import { reportReviewMachine } from "@xyzradar/workflow-engine";
import { useWorkflow } from "@xyzradar/workflow-engine/react";

const { state, send, can } = useWorkflow(reportReviewMachine, {
  context: { userId: "admin-1", userRole: "admin" },
});

{can("APPROVE") && <button onClick={() => send("APPROVE")}>อนุมัติ</button>}
```

**อ่านต่อ:** [`packages/workflow-engine/README.md`](packages/workflow-engine/README.md)

---

## กฎสำคัญ 3 ข้อ

> **1. JSONB เท่านั้น** — ข้อมูลเฉพาะ Layer เก็บใน `properties` JSONB column ห้าม ALTER TABLE ([ดู schema](supabase/schema.sql))
>
> **2. ใช้ Form Engine** — ฟอร์มทุกอันต้องใช้ `<FormEngine />` ห้ามสร้าง HTML form เอง ([ดูวิธีใช้](packages/form-engine/README.md))
>
> **3. ใช้ Workflow Engine** — การเปลี่ยน status ต้องผ่าน state machine ห้ามใช้ if/else ([ดูวิธีใช้](packages/workflow-engine/README.md))

---

## วิธีเพิ่ม Data Layer ใหม่

เมื่อได้ Requirement ให้เพิ่ม Layer ใหม่ (เช่น "ตู้ชาร์จ EV") ทำตาม 4 ขั้นตอนนี้:

### ขั้นที่ 1: สร้าง Form Schema

เพิ่ม schema ใน [`packages/form-engine/src/schema/presets.ts`](packages/form-engine/src/schema/presets.ts) — ดูตัวอย่างจาก `fuelPumpSchema` ในไฟล์เดียวกัน

### ขั้นที่ 2: สร้าง TypeScript Interface

สร้างไฟล์ใน `frontend/src/types/` เพื่อ type-safe กับ JSONB `properties`

### ขั้นที่ 3: สร้าง Map Layer Component

สร้าง component ใน `frontend/src/components/layers/` (เช่น `EvLayer.tsx`) — ดูตัวอย่างจาก Layer ที่มีอยู่

### ขั้นที่ 4: สร้างฟอร์มรายงาน

ใช้ `<FormEngine />` กับ schema จากขั้นที่ 1 — ดูตัวอย่างใน [`packages/form-engine/examples/`](packages/form-engine/examples/)

> **ใช้ AI ช่วย?** Copy prompt จาก [`AI_PROMPT_COOKBOOK.md`](AI_PROMPT_COOKBOOK.md) หัวข้อ "สร้าง Data Layer ใหม่พร้อมฟอร์ม"

---

## แผนงาน (Roadmap)

ดูรายละเอียดและ checklist ที่ [`ROADMAP.md`](ROADMAP.md)

| Phase | เป้าหมาย | สถานะ |
| :---: | -------- | :---: |
| 1 | Core Foundation — แผนที่ + DB connection | To Do |
| 2 | First Data Layer — ปั๊มน้ำมัน (Reference Implementation) | To Do |
| 3 | User-Generated Content — ระบบรายงานโดยประชาชน | To Do |
| 4 | Proving Extensibility — เพิ่ม Layer ที่ 2 + Admin Dashboard | To Do |

---

## สำหรับ AI Assistants

ถ้าคุณเป็น AI (Cursor, Claude, Copilot) ที่กำลังทำงานในโปรเจกต์นี้:

1. **อ่านก่อน:** [`.cursorrules`](.cursorrules) — กฎที่ห้ามฝ่าฝืน
2. **ฟอร์ม:** ใช้ `@xyzradar/form-engine` เท่านั้น — [README](packages/form-engine/README.md) | [ตัวอย่าง](packages/form-engine/examples/) | [Presets](packages/form-engine/src/schema/presets.ts)
3. **Workflow:** ใช้ `@xyzradar/workflow-engine` เท่านั้น — [README](packages/workflow-engine/README.md) | [ตัวอย่าง](packages/workflow-engine/examples/) | [Built-in Machines](packages/workflow-engine/src/machines/)
4. **Database:** ห้าม ALTER TABLE / CREATE TABLE — ใช้ JSONB `properties` — [Schema](supabase/schema.sql)
