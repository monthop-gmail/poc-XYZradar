# 📋 AI Prompt Cookbook: สูตรสำเร็จ Prompt ให้ AI ใช้ Form Engine & Workflow Engine

สำหรับน้องๆ Developer ที่ใช้ AI Tools (Cursor, Claude Code, GitHub Copilot, Cline)
เอกสารนี้รวม **Prompt สำเร็จรูป** ที่ Copy ไปใช้ได้เลย พร้อมคำอธิบายว่าทำไมต้องเขียนแบบนี้

> **หลักการสำคัญ:** AI จะทำงานได้ดีที่สุดเมื่อเราบอกมันว่า
> 1. ใช้ library อะไร (อย่าให้มันเดา)
> 2. ดูตัวอย่างจากไฟล์ไหน (Reference-driven)
> 3. ห้ามทำอะไร (Constraints)

---

## สารบัญ

- [ก่อนเริ่ม: Context Prompt ที่ต้องใส่ทุกครั้ง](#ก่อนเริ่ม-context-prompt-ที่ต้องใส่ทุกครั้ง)
- [Form Engine Prompts](#-form-engine-prompts)
  - [สร้าง Layer ใหม่พร้อมฟอร์ม](#1-สร้าง-data-layer-ใหม่พร้อมฟอร์ม)
  - [แก้ไข/เพิ่ม field ในฟอร์ม](#2-แก้ไขเพิ่ม-field-ในฟอร์มที่มีอยู่)
  - [Validate ฝั่ง Server](#3-สร้าง-api-route-พร้อม-validation)
  - [โหลด Schema จาก DB](#4-โหลด-form-schema-จาก-database-dynamic)
  - [ฟอร์มแก้ไขข้อมูลเดิม](#5-สร้างฟอร์มแก้ไขข้อมูลเดิม-edit-mode)
- [Workflow Engine Prompts](#-workflow-engine-prompts)
  - [เพิ่ม Workflow ให้ Feature](#6-เพิ่ม-workflow-ให้-feature-ที่มีอยู่)
  - [สร้าง Workflow ใหม่ทั้งชุด](#7-สร้าง-workflow-ใหม่ตั้งแต่ศูนย์)
  - [หน้า Admin อนุมัติ](#8-สร้างหน้า-admin-อนุมัติปฏิเสธ)
  - [Workflow + Supabase](#9-เชื่อม-workflow-กับ-supabase-persistence)
  - [แสดง History/Timeline](#10-แสดง-workflow-history-เป็น-timeline)
- [Combo Prompts (ใช้ทั้ง 2 ตัวพร้อมกัน)](#-combo-prompts-ใช้ทั้ง-2-ตัวพร้อมกัน)
  - [Feature เต็ม Flow](#11-สร้าง-feature-เต็ม-flow-ฟอร์ม--workflow)
  - [หน้ารวมแบบ Dashboard](#12-สร้างหน้า-dashboard-รวมสถานะ)
- [Anti-Patterns: Prompt ที่ห้ามใช้](#-anti-patterns-prompt-ที่ห้ามใช้)
- [Troubleshooting Prompts](#-troubleshooting-prompts)

---

## ก่อนเริ่ม: Context Prompt ที่ต้องใส่ทุกครั้ง

ก่อนจะสั่ง AI ทำงานใน session ใหม่ ให้ Copy prompt นี้ใส่ก่อนเสมอ:

```
คุณกำลังทำงานในโปรเจกต์ Open Data Radar ซึ่งเป็น Extensible Map Platform

กฎสำคัญ:
1. ข้อมูลเฉพาะ Layer ต้องเก็บใน JSONB คอลัมน์ properties เท่านั้น ห้าม ALTER TABLE
2. ใช้ @xyzradar/form-engine สำหรับสร้างฟอร์ม dynamic (อ่าน packages/form-engine/README.md)
3. ใช้ @xyzradar/workflow-engine สำหรับจัดการ business process flow (อ่าน packages/workflow-engine/README.md)
4. อ่าน .cursorrules ก่อนเขียนโค้ดทุกครั้ง

ไฟล์ที่ต้องอ่านก่อนตอบ:
- .cursorrules
- packages/form-engine/README.md
- packages/workflow-engine/README.md
- packages/form-engine/src/schema/presets.ts (ดูตัวอย่าง schema)
- packages/workflow-engine/src/machines/report-review.machine.ts (ดูตัวอย่าง workflow)
```

> **Cursor:** ใส่ใน Rules for AI หรือ @ mention ไฟล์เหล่านี้
> **Claude Code:** AI จะอ่าน .cursorrules อัตโนมัติ แต่ให้ mention ไฟล์ README ของ packages ด้วย

---

## 📝 Form Engine Prompts

### 1. สร้าง Data Layer ใหม่พร้อมฟอร์ม

**สถานการณ์:** ได้ requirement ให้เพิ่ม Layer ใหม่บนแผนที่ (เช่น ร้าน Street Food, จุดบริจาคโลหิต)

```
ช่วยสร้าง Data Layer "[ชื่อ Layer]" ให้หน่อย โดยใช้ @xyzradar/form-engine

ขั้นตอน:
1. สร้าง form schema ด้วย buildSchema() ใน packages/form-engine/src/schema/presets.ts
   - ดูตัวอย่างจาก fuelPumpSchema ในไฟล์เดียวกัน
   - Field ที่ต้องการ: [ระบุ field ที่ต้องการ เช่น "ชื่อร้าน, ประเภทอาหาร, ช่วงราคา, เปิด/ปิด"]
   - Export ออกมาจาก index.ts ด้วย

2. สร้าง React component ฟอร์มใน frontend/src/components/forms/[Name]Form.tsx
   - ใช้ <FormEngine /> จาก @xyzradar/form-engine
   - ใส่ zodSchema เพื่อ validate ด้วย
   - onSubmit ให้เรียก Supabase insert ลงตาราง locations โดยเก็บข้อมูลใน properties (JSONB)

3. สร้าง TypeScript interface สำหรับ properties ของ Layer นี้ใน frontend/src/types/

ห้าม:
- ห้าม ALTER TABLE หรือสร้างตารางใหม่
- ห้ามสร้างฟอร์มด้วย HTML form ธรรมดา ต้องใช้ FormEngine เท่านั้น
- ห้ามใช้ any type
```

**ตัวอย่างเติมข้อมูล:**

```
Field ที่ต้องการ:
- shop_name (string, ต้องกรอก): ชื่อร้าน
- cuisine_type (enum): ประเภทอาหาร — ก๋วยเตี๋ยว, ข้าว, ขนม, เครื่องดื่ม, อื่นๆ
- price_range (enum): ช่วงราคา — ถูก(<50฿), กลาง(50-100฿), แพง(>100฿)
- is_open (boolean): เปิดอยู่ตอนนี้?
- rating (integer 1-5, ไม่ต้องกรอกก็ได้): คะแนน
- notes (string, textarea, ไม่ต้องกรอกก็ได้): หมายเหตุ
```

---

### 2. แก้ไข/เพิ่ม Field ในฟอร์มที่มีอยู่

```
ช่วยเพิ่ม field "[ชื่อ field]" ในฟอร์ม [ชื่อ Layer] ให้หน่อย

ดูวิธีเพิ่ม field จาก packages/form-engine/src/schema/presets.ts
ใช้ .field() ต่อท้ายใน buildSchema() chain

field ที่ต้องการเพิ่ม:
- [ชื่อ field] (type: [ประเภท], label: "[ป้ายกำกับ]")

อัพเดท TypeScript interface ให้ตรงกับ field ใหม่ด้วย
```

---

### 3. สร้าง API Route พร้อม Validation

**สถานการณ์:** ต้องการ validate ข้อมูลฝั่ง server ก่อนบันทึก

```
ช่วยสร้าง Next.js API Route สำหรับรับข้อมูลจากฟอร์ม [ชื่อ Layer] ให้หน่อย

ใช้ validate() จาก @xyzradar/form-engine เพื่อ validate ก่อนบันทึก
ดูตัวอย่างจาก packages/form-engine/README.md หัวข้อ "Validate ฝั่ง Server"

สร้างไฟล์: frontend/src/app/api/reports/route.ts

ต้องทำ:
1. รับ POST request body
2. validate properties ด้วย [ชื่อ schema].zodSchema
3. ถ้า validate ไม่ผ่าน return 400 พร้อม error messages
4. ถ้าผ่าน insert ลง Supabase ตาราง locations
5. return 201 พร้อม data ที่บันทึก

ห้ามใช้ any, ห้าม skip validation
```

---

### 4. โหลด Form Schema จาก Database (Dynamic)

**สถานการณ์:** อยากให้ admin เพิ่ม Layer ใหม่ได้โดยไม่ต้องแก้โค้ด

```
ช่วยสร้างระบบ Dynamic Form ที่โหลด schema จาก database ให้หน่อย

ดูตัวอย่างจาก packages/form-engine/README.md หัวข้อ "โหลด Schema จาก Database"

ต้องทำ:
1. สร้าง function getCategorySchema(slug) ที่ดึง form_schema จากตาราง categories
2. สร้างหน้า frontend/src/app/report/[categorySlug]/page.tsx
   - เป็น Server Component ดึง schema จาก DB
   - ส่ง schema ไปให้ Client Component ที่มี <FormEngine />
3. สร้าง Client Component frontend/src/components/forms/DynamicReportForm.tsx
   - รับ schema เป็น props
   - render ฟอร์มด้วย <FormEngine />

ข้อมูลตัวอย่างใน categories.form_schema ให้ดูจาก README ของ form-engine
```

---

### 5. สร้างฟอร์มแก้ไขข้อมูลเดิม (Edit Mode)

```
ช่วยสร้างฟอร์มแก้ไขข้อมูล [ชื่อ Layer] ที่มีอยู่แล้วให้หน่อย

ใช้ <FormEngine /> จาก @xyzradar/form-engine โดย:
- ใส่ initialData={existingLocation.properties} เพื่อโหลดค่าเดิม
- onSubmit ให้ update แทน insert (ใช้ supabase .update().eq('id', locationId))

ดูตัวอย่าง props จาก packages/form-engine/README.md หัวข้อ "FormEngine Component"

สร้างไฟล์: frontend/src/components/forms/Edit[Name]Form.tsx
```

---

## 🔄 Workflow Engine Prompts

### 6. เพิ่ม Workflow ให้ Feature ที่มีอยู่

**สถานการณ์:** มี feature อยู่แล้วแต่ยังไม่มีการจัดการ status

```
ช่วยเพิ่มระบบ workflow ให้กับ [ชื่อ feature] โดยใช้ @xyzradar/workflow-engine

ดูตัวอย่างจาก:
- packages/workflow-engine/src/machines/report-review.machine.ts
- packages/workflow-engine/README.md

ต้องทำ:
1. ใช้ reportReviewMachine ที่มีอยู่แล้ว (ไม่ต้องสร้างใหม่ ถ้า flow เหมือนกัน)
2. เพิ่ม useWorkflow() hook ใน component ที่แสดงข้อมูล
3. แสดงปุ่ม action ตาม can() — เช่น ถ้า can('APPROVE') ให้โชว์ปุ่มอนุมัติ
4. เรียก send() เมื่อกดปุ่ม

ดูตัวอย่าง React usage จาก packages/workflow-engine/README.md
หัวข้อ "ระบบอนุมัติรายงาน (Report Review)"
```

---

### 7. สร้าง Workflow ใหม่ตั้งแต่ศูนย์

**สถานการณ์:** ต้องการ workflow ที่ flow ไม่เหมือน built-in machines

```
ช่วยสร้าง workflow ใหม่สำหรับ [ชื่อ process] โดยใช้ @xyzradar/workflow-engine

ดูวิธีสร้างจาก packages/workflow-engine/src/machines/report-review.machine.ts เป็นตัวอย่าง

Flow ที่ต้องการ:
- สถานะเริ่มต้น: [ชื่อ state]
- [ชื่อ state] -- [EVENT] --> [ชื่อ state ถัดไป]  (เงื่อนไข: [ใครทำได้])
- [ชื่อ state] -- [EVENT] --> [ชื่อ state ถัดไป]  (เงื่อนไข: [ใครทำได้])
- สถานะสิ้นสุด: [ชื่อ state]

ต้องทำ:
1. สร้างไฟล์ machine ใน packages/workflow-engine/src/machines/[name].machine.ts
2. ใช้ defineMachine() + .state() + .withGuards()
3. Export จาก packages/workflow-engine/src/index.ts
4. เพิ่ม diagram ใน README ของ workflow-engine

ห้ามใช้ if/else จัดการ status ห้ามเขียน state management เอง ใช้ workflow-engine เท่านั้น
```

**ตัวอย่างเติม Flow:**

```
Flow ที่ต้องการ (ระบบจัดซื้อ):
- สถานะเริ่มต้น: requested
- requested -- REVIEW --> under_review     (เฉพาะ purchasing team)
- requested -- CANCEL --> cancelled        (เฉพาะคนสร้าง)
- under_review -- APPROVE --> approved     (เฉพาะ manager)
- under_review -- REJECT --> rejected      (เฉพาะ manager)
- under_review -- NEED_REVISION --> requested  (ไม่มีเงื่อนไข)
- approved -- ORDER --> ordered            (เฉพาะ purchasing team)
- ordered -- RECEIVE --> received          (ไม่มีเงื่อนไข)
- สถานะสิ้นสุด: received, rejected, cancelled
```

---

### 8. สร้างหน้า Admin อนุมัติ/ปฏิเสธ

```
ช่วยสร้างหน้า Admin Dashboard สำหรับอนุมัติ/ปฏิเสธรายงานจากประชาชน

ใช้ @xyzradar/workflow-engine โดย:
- ดูตัวอย่าง UI จาก packages/workflow-engine/examples/report-review-example.tsx
- ดูตัวอย่าง React hook จาก packages/workflow-engine/README.md

ต้องทำ:
1. สร้างหน้า frontend/src/app/admin/reports/page.tsx
   - ดึงรายการ user_reports จาก Supabase ที่ status = 'pending'
   - แสดงเป็น list/table

2. สร้าง component frontend/src/components/admin/ReportReviewCard.tsx
   - ใช้ useWorkflow(reportReviewMachine, { ... }) จาก @xyzradar/workflow-engine/react
   - แสดงปุ่มตาม can(): อนุมัติ, ปฏิเสธ, ขอข้อมูลเพิ่ม
   - แสดง state ปัจจุบันเป็น badge สีต่างๆ
   - แสดง history เป็น timeline

3. ใช้ Tailwind CSS สำหรับ styling
   - state badge: pending=เหลือง, approved=เขียว, rejected=แดง, need_info=ส้ม

ห้ามจัดการ status ด้วย if/else ให้ใช้ workflow engine เท่านั้น
```

---

### 9. เชื่อม Workflow กับ Supabase (Persistence)

```
ช่วยเชื่อม workflow engine กับ Supabase เพื่อบันทึกสถานะ workflow ลง database

ดูตัวอย่างจาก packages/workflow-engine/README.md หัวข้อ "ใช้กับ Supabase (Persistence)"

ต้องทำ:
1. สร้าง Supabase store instance ใน frontend/src/lib/workflow-store.ts
   - ใช้ createSupabaseStore() จาก @xyzradar/workflow-engine
   - ตั้งค่า: table='user_reports', snapshotColumn='workflow_state', idColumn='id'

2. ใช้ store นี้กับ useWorkflow() hook:
   const { state, send, can } = useWorkflow(machine, {
     store: supabaseStore,
     entityId: reportId,
   });

3. ทุกครั้งที่ send() จะ auto-save snapshot ลง DB
4. เมื่อ component mount จะ auto-load snapshot จาก DB

ห้ามเขียน save/load logic เอง ให้ใช้ adapter จาก workflow-engine
```

---

### 10. แสดง Workflow History เป็น Timeline

```
ช่วยสร้าง component แสดง workflow history เป็น timeline ให้หน่อย

ใช้ useWorkflow() จาก @xyzradar/workflow-engine/react
property history จะได้ array ของ { from, to, event, timestamp, userId }

สร้างไฟล์: frontend/src/components/workflow/WorkflowTimeline.tsx

Props:
- history: ข้อมูลจาก useWorkflow().history
- currentState: state ปัจจุบัน

UI:
- แสดงเป็น vertical timeline (เส้นแนวตั้ง)
- แต่ละ node แสดง: event ที่เกิด, from → to, เวลา
- node ล่าสุดเป็นสี primary
- node ที่ state เป็น final (approved/rejected) มีไอคอนพิเศษ
- ใช้ Tailwind CSS
```

---

## 🔗 Combo Prompts (ใช้ทั้ง 2 ตัวพร้อมกัน)

### 11. สร้าง Feature เต็ม Flow (ฟอร์ม + Workflow)

**Prompt ที่ทรงพลังที่สุด — ใช้เมื่อต้องสร้าง feature ใหม่ครบทั้งระบบ:**

```
ช่วยสร้างระบบ "[ชื่อ feature]" แบบเต็ม flow ให้หน่อย

ใช้ library 2 ตัวจากโปรเจกต์เรา:
- @xyzradar/form-engine (ดู packages/form-engine/README.md)
- @xyzradar/workflow-engine (ดู packages/workflow-engine/README.md)

=== PART 1: Form Schema ===
สร้าง schema ด้วย buildSchema() ใน packages/form-engine/src/schema/presets.ts
Field ที่ต้องการ:
- [ระบุ fields]

=== PART 2: Workflow ===
ใช้ reportReviewMachine ที่มีอยู่แล้ว
(หรือ: สร้าง workflow ใหม่ ถ้า flow ไม่เหมือน — ดูตัวอย่างจาก report-review.machine.ts)

=== PART 3: UI Components ===
1. ฟอร์มสำหรับ user กรอกข้อมูล (ใช้ <FormEngine />)
2. หน้าแสดง list รายงานพร้อมสถานะ
3. ปุ่ม action ตาม workflow state (ใช้ useWorkflow() + can())
4. Workflow timeline (แสดง history)

=== PART 4: API / Server Action ===
- validate ด้วย zodSchema ก่อนบันทึก
- persist workflow state ลง Supabase (ใช้ createSupabaseStore)

ห้าม: ALTER TABLE, ใช้ any, เขียน form/workflow logic เอง
ต้องอ่าน: .cursorrules, README ของทั้ง 2 packages
```

---

### 12. สร้างหน้า Dashboard รวมสถานะ

```
ช่วยสร้างหน้า Admin Dashboard ที่แสดงสรุปสถานะรายงานทั้งหมด

ใช้ @xyzradar/workflow-engine สำหรับจัดการ state
ใช้ @xyzradar/form-engine สำหรับแสดงข้อมูลจาก properties (read-only mode)

ต้องทำ:
1. หน้า frontend/src/app/admin/dashboard/page.tsx
   - ดึง user_reports ทั้งหมดจาก Supabase
   - จัดกลุ่มตาม workflow state (pending, approved, rejected)
   - แสดงจำนวนเป็น summary cards

2. ตาราง list รายงาน พร้อม filter ตาม state
   - คลิกแต่ละแถวเปิด detail
   - ใช้ useWorkflow() สำหรับ action buttons

3. Detail panel แสดง:
   - ข้อมูลจากฟอร์ม (<FormEngine disabled={true} /> — read-only mode)
   - Workflow timeline (history)
   - Action buttons (approve/reject)
```

---

## 🚫 Anti-Patterns: Prompt ที่ห้ามใช้

### ❌ สั่งแบบกว้างเกินไป

```
// ❌ ห้ามพิมพ์แบบนี้
"ช่วยทำระบบรายงานน้ำท่วมให้หน่อย"

// ✅ ให้พิมพ์แบบนี้แทน
"ช่วยทำระบบรายงานน้ำท่วมให้หน่อย โดยใช้ @xyzradar/form-engine สร้างฟอร์ม
ดูตัวอย่างจาก floodReportSchema ใน packages/form-engine/src/schema/presets.ts
และใช้ reportReviewMachine จาก @xyzradar/workflow-engine สำหรับ approval flow"
```

### ❌ ไม่บอก library ที่ต้องใช้

```
// ❌ AI จะสร้าง form เอง หรือใช้ library อื่น
"สร้างฟอร์มกรอกข้อมูลปั๊มน้ำมัน"

// ✅ บังคับใช้ library ของเรา
"สร้างฟอร์มกรอกข้อมูลปั๊มน้ำมัน โดยใช้ <FormEngine /> จาก @xyzradar/form-engine
ใช้ fuelPumpSchema ที่มีอยู่แล้วใน packages/form-engine/src/schema/presets.ts"
```

### ❌ ให้ AI จัดการ status เอง

```
// ❌ AI จะเขียน if/else มั่วๆ
"เพิ่มปุ่มอนุมัติ ถ้า status เป็น pending ให้เปลี่ยนเป็น approved"

// ✅ ใช้ workflow engine
"เพิ่มปุ่มอนุมัติโดยใช้ useWorkflow() จาก @xyzradar/workflow-engine/react
ใช้ can('APPROVE') เช็คว่าโชว์ปุ่มได้ไหม และ send('APPROVE') เมื่อกดปุ่ม
ดูตัวอย่างจาก packages/workflow-engine/examples/report-review-example.tsx"
```

### ❌ ลืมบอก reference file

```
// ❌ AI จะ hallucinate API ขึ้นมาเอง
"ใช้ buildSchema สร้างฟอร์ม"

// ✅ ชี้ไฟล์ตัวอย่างให้ชัด
"ใช้ buildSchema() สร้างฟอร์ม ดูตัวอย่างการใช้งานจาก
packages/form-engine/src/schema/presets.ts (ดู fuelPumpSchema เป็นตัวอย่าง)"
```

---

## 🔧 Troubleshooting Prompts

### AI สร้าง form ด้วย HTML/React Hook Form แทน FormEngine

```
หยุด! โปรเจกต์นี้มี form engine สำเร็จรูปอยู่แล้ว
กลับไปอ่าน packages/form-engine/README.md แล้วใช้ <FormEngine /> component
ห้ามสร้าง form ด้วยวิธีอื่น
```

### AI ใช้ if/else จัดการ status

```
หยุด! โปรเจกต์นี้ใช้ state machine จัดการ business process flow
กลับไปอ่าน packages/workflow-engine/README.md
ใช้ defineMachine() สร้าง workflow แล้วใช้ useWorkflow() hook ใน React
ห้ามเขียน if/else สำหรับเปลี่ยน status เด็ดขาด
```

### AI จะสร้างตารางใหม่ / ALTER TABLE

```
ผิดแล้ว! โปรเจกต์นี้ใช้ JSONB ในคอลัมน์ properties
อ่าน .cursorrules กฎข้อ 3 และ supabase/schema.sql
เก็บข้อมูลเฉพาะ Layer ลงใน properties JSONB แทน
ห้าม CREATE TABLE ใหม่ ห้าม ALTER TABLE เพิ่มคอลัมน์
```

### AI ใช้ API ของ form-engine / workflow-engine ผิด

```
API ที่คุณใช้ไม่ถูกต้อง กลับไปอ่าน source code จริงๆ:
- Form Engine: packages/form-engine/src/index.ts (ดู exports ทั้งหมด)
- Workflow Engine: packages/workflow-engine/src/index.ts (ดู exports ทั้งหมด)

ห้ามเดา API ให้อ่านจาก source code เท่านั้น
```

### คาถาสุดท้าย (ใช้เมื่อ AI หลงทาง)

```
หยุดทุกอย่าง กลับไปอ่านไฟล์เหล่านี้ใหม่ทั้งหมดก่อนตอบ:
1. .cursorrules
2. packages/form-engine/README.md
3. packages/workflow-engine/README.md
4. packages/form-engine/src/schema/presets.ts
5. packages/workflow-engine/src/machines/report-review.machine.ts

แล้วสรุปให้ฉันฟังว่าเข้าใจกฎและวิธีใช้ library ทั้ง 2 ตัวอย่างไร
จากนั้นค่อยเริ่มเขียนโค้ดใหม่
```

---

> **จำไว้:** AI เป็นเครื่องมือที่เก่งมาก แต่มันต้องการ "ทิศทาง" จากเรา
> ยิ่ง Prompt ชัด ยิ่งบอก reference file ยิ่งบอกข้อห้าม → ผลลัพธ์ยิ่งดี
>
> ถ้าสงสัยให้ถาม AI ว่า _"อธิบายให้ฟังก่อนว่าจะทำอะไร ยังไม่ต้องเขียนโค้ด"_
> แล้วค่อยอนุมัติให้มันลงมือทำ
