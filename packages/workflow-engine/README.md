# @xyzradar/workflow-engine

**Business Process Flow Engine** — กำหนด workflow ด้วย state machine, ควบคุมสิทธิ์ด้วย guard, บันทึกสถานะลง JSONB

ออกแบบมาเพื่อแก้ปัญหา: _"status column เป็นแค่ string ธรรมดา ไม่มีกลไกควบคุมว่าใครเปลี่ยนสถานะอะไรได้"_

ด้วย Workflow Engine คุณกำหนด state → transition → guard → ระบบจะบังคับให้ถูกต้องเสมอ พร้อม audit trail ครบ

---

## สารบัญ

- [Quick Start](#quick-start)
- [การติดตั้ง](#การติดตั้ง)
- [หลักการทำงาน](#หลักการทำงาน)
- [API Reference](#api-reference)
  - [defineMachine()](#definemachine)
  - [WorkflowInstance](#workflowinstance)
  - [useWorkflow() Hook](#useworkflow-hook)
  - [Persistence Adapters](#persistence-adapters)
  - [Built-in Machines](#built-in-machines)
- [ตัวอย่างการใช้งานจริง](#ตัวอย่างการใช้งานจริง)
  - [ระบบอนุมัติรายงาน](#1-ระบบอนุมัติรายงาน-report-review)
  - [สร้าง Workflow ใหม่เอง](#2-สร้าง-workflow-ใหม่เอง)
  - [ใช้กับ Supabase](#3-ใช้กับ-supabase-persistence)
  - [Export Mermaid Diagram](#4-export-เป็น-mermaid-diagram)
- [Concepts อธิบาย](#concepts-อธิบาย)
- [การนำไปใช้กับ Project อื่น](#การนำไปใช้กับ-project-อื่น)

---

## Quick Start

```tsx
import { reportReviewMachine } from "@xyzradar/workflow-engine";
import { useWorkflow } from "@xyzradar/workflow-engine/react";

function ReportActions({ reportId }) {
  const { state, send, can } = useWorkflow(reportReviewMachine, {
    context: { userId: "admin-1", userRole: "admin" },
  });

  return (
    <div>
      <p>สถานะ: {state}</p>
      {can("APPROVE") && <button onClick={() => send("APPROVE")}>อนุมัติ</button>}
      {can("REJECT") && <button onClick={() => send("REJECT")}>ปฏิเสธ</button>}
    </div>
  );
}
```

---

## การติดตั้ง

```bash
# ถ้าอยู่ใน monorepo เดียวกัน (npm workspaces)
npm install    # ที่ root จะ link ให้อัตโนมัติ

# ถ้าใช้แยก project
npm install @xyzradar/workflow-engine
```

**Import paths:**

```ts
// Core (framework-agnostic) — ใช้ได้ทุกที่
import { defineMachine, reportReviewMachine } from "@xyzradar/workflow-engine";

// React hooks — สำหรับ React/Next.js components
import { useWorkflow } from "@xyzradar/workflow-engine/react";
```

---

## หลักการทำงาน

```
┌─────────────────────────────────────────────────────────────┐
│  defineMachine('report-review')                             │
│    .state('pending', { on: { APPROVE: 'approved' } })       │
│    .withGuards({ isAdmin: ctx => ctx.userRole === 'admin' })│
│    .build()                                                 │
│                                                             │
│  ผลลัพธ์: WorkflowMachine                                    │
│    - กำหนด states + transitions + guards                     │
│    - ไม่มี state ภายใน (เป็น blueprint)                        │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│  machine.createInstance({ userId, userRole })                │
│                                                             │
│  ผลลัพธ์: WorkflowInstance                                    │
│    - มี currentState (เช่น 'pending')                        │
│    - มี context (userId, userRole, ...)                      │
│    - มี history (audit trail)                                │
│    - .send('APPROVE') → เปลี่ยนสถานะ                          │
│    - .can('APPROVE')  → เช็คว่าทำได้ไหม                       │
│    - .toSnapshot()    → serialize เป็น JSON                   │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│  WorkflowStore (Persistence)                                │
│                                                             │
│  store.save(entityId, snapshot)  → บันทึกลง DB (JSONB)       │
│  store.load(entityId)            → โหลดกลับมา                │
│                                                             │
│  Adapters:                                                  │
│    MemoryStore      → สำหรับ test / prototype                │
│    SupabaseStore    → สำหรับ production                      │
│    (สร้างเองได้)      → implement WorkflowStore interface     │
└─────────────────────────────────────────────────────────────┘
```

---

## API Reference

### `defineMachine()`

สร้าง workflow machine ด้วย fluent API

```ts
import { defineMachine } from "@xyzradar/workflow-engine";

const machine = defineMachine("machine-id")
  .state("stateName", {
    type: "initial",          // หรือ 'final' (ไม่ใส่ = ปกติ)
    on: {
      EVENT_NAME: "targetState",           // transition ธรรมดา
      EVENT_WITH_GUARD: {                  // transition มี guard
        target: "targetState",
        guard: "guardName",
      },
    },
  })
  .withGuards({
    guardName: (context) => context.userRole === "admin",
  })
  .build();
```

**`.state(name, definition)`:**

| Option          | Type                | คำอธิบาย                                          |
| --------------- | ------------------- | ------------------------------------------------ |
| `type`          | `'initial' \| 'final'` | state แรกที่เพิ่มจะเป็น initial อัตโนมัติ; final = จบ workflow |
| `on`            | `Record<string, ...>` | event → target state mapping                     |
| `on[event]`     | `string`            | transition ตรงไป target state                     |
| `on[event]`     | `{ target, guard }` | transition ที่ต้องผ่าน guard                        |

**`.withGuards(guards)`:**

Guard คือ function ที่รับ `WorkflowContext` แล้ว return `boolean`
ถ้า return `false` → transition จะถูกบล็อก

---

### `WorkflowInstance`

Instance ที่รันอยู่ — มีสถานะ + ประวัติ

```ts
// สร้างใหม่
const instance = machine.createInstance({
  userId: "user-1",
  userRole: "reporter",
  createdBy: "user-1",
  entityId: "report-123",
});

// หรือ restore จาก snapshot (โหลดจาก DB)
const instance = machine.restoreInstance(snapshot);
```

**Properties:**

| Property          | Type                          | คำอธิบาย                         |
| ----------------- | ----------------------------- | ------------------------------- |
| `currentState`    | `string`                      | ชื่อ state ปัจจุบัน                 |
| `context`         | `WorkflowContext`             | ข้อมูล context ปัจจุบัน             |
| `history`         | `WorkflowHistoryEntry[]`      | ประวัติการเปลี่ยน state ทั้งหมด       |
| `isCompleted`     | `boolean`                     | อยู่ใน final state หรือไม่          |
| `availableEvents` | `string[]`                    | events ที่สามารถ trigger ได้ตอนนี้   |

**Methods:**

| Method                      | Return    | คำอธิบาย                                           |
| --------------------------- | --------- | ------------------------------------------------- |
| `can(event)`                | `boolean` | เช็คว่า event นี้ trigger ได้ไหม (รวม guard check)     |
| `send(event, updatedCtx?)`  | `boolean` | trigger transition; return true ถ้าสำเร็จ            |
| `updateContext(partial)`    | `void`    | อัพเดท context โดยไม่เปลี่ยน state                    |
| `toSnapshot()`              | `object`  | serialize เป็น JSON สำหรับบันทึกลง DB                |

**WorkflowContext:**

```ts
interface WorkflowContext {
  userId?: string;                    // ใครกำลังทำ action
  userRole?: string;                  // role ของคนทำ action
  entityId?: string;                  // ID ของ entity (report, location)
  createdBy?: string;                 // ใครสร้าง workflow นี้
  metadata?: Record<string, unknown>; // ข้อมูลเพิ่มเติม
}
```

---

### `useWorkflow()` Hook

React hook สำหรับจัดการ workflow ใน component

```tsx
import { useWorkflow } from "@xyzradar/workflow-engine/react";

const {
  state,            // string — ชื่อ state ปัจจุบัน
  isCompleted,      // boolean — จบ workflow แล้วหรือยัง
  availableEvents,  // string[] — events ที่ trigger ได้
  can,              // (event: string) => boolean
  send,             // (event: string) => Promise<boolean>
  history,          // audit trail
  isLoading,        // กำลังโหลดจาก persistence
  snapshot,         // snapshot ปัจจุบัน
} = useWorkflow(machine, {
  context: { userId, userRole },  // initial context
  store: supabaseStore,           // optional persistence
  entityId: "report-123",         // required ถ้าใช้ store
});
```

**Options:**

| Option     | Type              | คำอธิบาย                                 |
| ---------- | ----------------- | --------------------------------------- |
| `context`  | `WorkflowContext` | context เริ่มต้น                          |
| `store`    | `WorkflowStore`   | persistence adapter (optional)          |
| `entityId` | `string`          | ID สำหรับ save/load (ต้องใส่ถ้ามี store)   |

---

### Persistence Adapters

#### MemoryStore (สำหรับ test / prototype)

```ts
import { MemoryStore } from "@xyzradar/workflow-engine";

const store = new MemoryStore();
await store.save("id-1", instance.toSnapshot());
const snapshot = await store.load("id-1");
```

#### SupabaseStore (สำหรับ production)

```ts
import { createSupabaseStore } from "@xyzradar/workflow-engine";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(url, key);

const store = createSupabaseStore(supabase, {
  table: "user_reports",          // ชื่อตาราง
  snapshotColumn: "workflow_state", // ชื่อคอลัมน์ JSONB
  idColumn: "id",                 // ชื่อคอลัมน์ primary key
});

await store.save(reportId, instance.toSnapshot());
const snapshot = await store.load(reportId);
```

#### สร้าง Adapter เอง

implement `WorkflowStore` interface:

```ts
import type { WorkflowStore, WorkflowSnapshot } from "@xyzradar/workflow-engine";

class MyCustomStore implements WorkflowStore {
  async save(entityId: string, snapshot: WorkflowSnapshot): Promise<void> {
    // บันทึกลง Redis, MongoDB, Firebase, etc.
  }
  async load(entityId: string): Promise<WorkflowSnapshot | null> {
    // โหลดกลับมา
  }
}
```

---

### Built-in Machines

#### `reportReviewMachine` — ระบบอนุมัติรายงาน

```
                         ┌─────────────┐
                         │   draft     │ (initial)
                         └──────┬──────┘
                                │ SUBMIT
                         ┌──────▼──────┐
                    ┌────│   pending   │────┐
                    │    └──────┬──────┘    │
           APPROVE  │          │           │ REJECT
           [isAdmin]│   REQUEST_INFO       │ [isAdmin]
                    │    [isAdmin] │        │
             ┌──────▼──────┐ ┌────▼─────┐ ┌▼───────────┐
             │  approved   │ │need_info │ │  rejected  │
             │  (final)    │ └────┬─────┘ └──────┬─────┘
             └─────────────┘      │              │
                           UPDATE │       RESUBMIT│
                        [isReporter]    [isReporter]
                                  │              │
                                  └──────┬───────┘
                                         │
                                  (กลับไป pending)
```

**Guards:**
- `isAdmin` — ต้องเป็น admin เท่านั้นที่ approve/reject/request_info ได้
- `isReporter` — ต้องเป็นคนที่สร้าง report เท่านั้นที่ resubmit/update ได้

#### `locationLifecycleMachine` — วงจรชีวิต Location/POI

```
        ┌─────────┐
        │  draft  │ (initial)
        └────┬────┘
             │ PUBLISH [isAdmin]
        ┌────▼────┐
   ┌────│ active  │────┐
   │    └─────────┘    │
   │ SUSPEND           │ ARCHIVE
   │ [isAdmin]         │ [isAdmin]
┌──▼────────┐   ┌──────▼──────┐
│ suspended │   │  archived   │
└──┬────┬───┘   │  (final)    │
   │    │       └─────────────┘
   │    │ ARCHIVE [isAdmin]
   │    └──────────────►
   │ REINSTATE [isAdmin]
   └────────────────────► active
```

---

## ตัวอย่างการใช้งานจริง

### 1. ระบบอนุมัติรายงาน (Report Review)

```tsx
import { reportReviewMachine } from "@xyzradar/workflow-engine";
import { useWorkflow } from "@xyzradar/workflow-engine/react";

// ---- หน้า Reporter (ส่งรายงาน) ----
function SubmitReport() {
  const { state, send } = useWorkflow(reportReviewMachine, {
    context: { userId: "reporter-1", userRole: "reporter", createdBy: "reporter-1" },
  });

  return (
    <div>
      <p>สถานะ: {state}</p>
      {state === "draft" && (
        <button onClick={() => send("SUBMIT")}>ส่งรายงาน</button>
      )}
      {state === "pending" && <p>รอการอนุมัติ...</p>}
      {state === "rejected" && (
        <button onClick={() => send("RESUBMIT")}>ส่งใหม่</button>
      )}
    </div>
  );
}

// ---- หน้า Admin (อนุมัติ/ปฏิเสธ) ----
function AdminPanel({ reportId }) {
  const { state, send, can, history } = useWorkflow(reportReviewMachine, {
    context: { userId: "admin-1", userRole: "admin" },
    store: supabaseStore,
    entityId: reportId,
  });

  return (
    <div>
      <h3>Report #{reportId}</h3>
      <p>สถานะ: <strong>{state}</strong></p>

      <div>
        {can("APPROVE") && (
          <button onClick={() => send("APPROVE")}>อนุมัติ</button>
        )}
        {can("REJECT") && (
          <button onClick={() => send("REJECT")}>ปฏิเสธ</button>
        )}
        {can("REQUEST_INFO") && (
          <button onClick={() => send("REQUEST_INFO")}>ขอข้อมูลเพิ่ม</button>
        )}
      </div>

      <h4>ประวัติ:</h4>
      <table>
        <thead>
          <tr><th>Event</th><th>จาก</th><th>ไป</th><th>เวลา</th></tr>
        </thead>
        <tbody>
          {history.map((h, i) => (
            <tr key={i}>
              <td>{h.event}</td>
              <td>{h.from}</td>
              <td>{h.to}</td>
              <td>{h.timestamp}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
```

### 2. สร้าง Workflow ใหม่เอง

```ts
import { defineMachine } from "@xyzradar/workflow-engine";

// ระบบ Procurement (จัดซื้อจัดจ้าง)
const procurementMachine = defineMachine("procurement")
  .state("requested", {
    type: "initial",
    on: {
      REVIEW: { target: "under_review", guard: "isPurchasing" },
      CANCEL: { target: "cancelled", guard: "isRequester" },
    },
  })
  .state("under_review", {
    on: {
      APPROVE: { target: "approved", guard: "isManager" },
      REJECT: { target: "rejected", guard: "isManager" },
      NEED_REVISION: "requested",
    },
  })
  .state("approved", {
    on: {
      ORDER: { target: "ordered", guard: "isPurchasing" },
    },
  })
  .state("ordered", {
    on: {
      RECEIVE: "received",
    },
  })
  .state("received", { type: "final" })
  .state("rejected", { type: "final" })
  .state("cancelled", { type: "final" })
  .withGuards({
    isPurchasing: (ctx) => ctx.userRole === "purchasing",
    isManager: (ctx) => ctx.userRole === "manager",
    isRequester: (ctx) => ctx.userId === ctx.createdBy,
  })
  .build();

// ใช้งาน
const workflow = procurementMachine.createInstance({
  userId: "emp-42",
  userRole: "employee",
  createdBy: "emp-42",
});

workflow.send("REVIEW");    // ❌ false — ไม่ใช่ purchasing
workflow.updateContext({ userId: "buyer-1", userRole: "purchasing" });
workflow.send("REVIEW");    // ✅ true — ย้ายไป under_review
```

### 3. ใช้กับ Supabase (Persistence)

```ts
import { createSupabaseStore, reportReviewMachine } from "@xyzradar/workflow-engine";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);

const store = createSupabaseStore(supabase, {
  table: "user_reports",
  snapshotColumn: "workflow_state",
  idColumn: "id",
});

// ---- สร้าง workflow ใหม่ + บันทึก ----
const workflow = reportReviewMachine.createInstance({
  userId: "reporter-1",
  userRole: "reporter",
  createdBy: "reporter-1",
  entityId: reportId,
});

workflow.send("SUBMIT");
await store.save(reportId, workflow.toSnapshot());

// ---- โหลดกลับมาทำต่อ ----
const snapshot = await store.load(reportId);
if (snapshot) {
  const restored = reportReviewMachine.restoreInstance(snapshot);
  restored.updateContext({ userId: "admin-1", userRole: "admin" });
  restored.send("APPROVE");
  await store.save(reportId, restored.toSnapshot());
}
```

### 4. Export เป็น Mermaid Diagram

ใช้สำหรับสร้าง documentation อัตโนมัติ:

```ts
console.log(reportReviewMachine.toMermaid());
```

ผลลัพธ์:

```mermaid
stateDiagram-v2
  [*] --> draft
  draft --> pending: SUBMIT
  pending --> approved: APPROVE [isAdmin]
  pending --> rejected: REJECT [isAdmin]
  pending --> need_info: REQUEST_INFO [isAdmin]
  approved --> [*]
  need_info --> pending: UPDATE [isReporter]
  need_info --> cancelled: CANCEL [isReporter]
  rejected --> pending: RESUBMIT [isReporter]
  cancelled --> [*]
```

---

## Concepts อธิบาย

### State Machine คืออะไร?

State machine คือวิธีจัดการ "สถานะ" ของข้อมูลอย่างมีระเบียบ:

- **State** = สถานะปัจจุบัน (เช่น `pending`, `approved`)
- **Event** = เหตุการณ์ที่เกิดขึ้น (เช่น `APPROVE`, `REJECT`)
- **Transition** = กฎว่า state ไหน + event ไหน → ไป state ไหน
- **Guard** = เงื่อนไขเพิ่มเติม (เช่น ต้องเป็น admin)

### ทำไมไม่ใช้แค่ `if/else`?

```ts
// ❌ แบบเก่า — ยิ่งเพิ่ม status ยิ่งซับซ้อน, ลืม case ง่าย
if (status === "pending" && userRole === "admin") {
  status = "approved";
} else if (status === "rejected" && userId === createdBy) {
  status = "pending";
}
// ... อีก 20 กรณี 😱

// ✅ แบบ Workflow Engine — ชัดเจน, ครบ, test ได้
const machine = defineMachine("review")
  .state("pending", { on: { APPROVE: { target: "approved", guard: "isAdmin" } } })
  .state("rejected", { on: { RESUBMIT: { target: "pending", guard: "isReporter" } } })
  .build();
```

### Guard กับ Role-based Access

Guard ใช้ควบคุมว่า **ใคร** ทำ **อะไร** ได้:

```ts
.withGuards({
  isAdmin:    (ctx) => ctx.userRole === "admin",
  isReporter: (ctx) => ctx.userId === ctx.createdBy,
  isManager:  (ctx) => ctx.userRole === "manager",
})
```

ก่อน transition จะเกิด → engine เช็ค guard → ถ้า return `false` → **บล็อก** transition

### Snapshot กับ Persistence

ทุก instance สามารถ serialize เป็น JSON ได้:

```ts
const snapshot = instance.toSnapshot();
// {
//   currentState: "pending",
//   context: { userId: "...", userRole: "admin" },
//   history: [{ from: "draft", to: "pending", event: "SUBMIT", ... }],
//   updatedAt: "2026-03-19T..."
// }
```

บันทึกลง JSONB column → โหลดกลับมาทำต่อได้ ไม่หาย

---

## การนำไปใช้กับ Project อื่น

Library นี้เป็น **framework-agnostic** ที่แกน (ไม่จำเป็นต้องใช้กับ React):

```ts
// Node.js backend, Express, Fastify, etc.
import { defineMachine, MemoryStore } from "@xyzradar/workflow-engine";

// ใช้ได้เลย — ไม่ต้องมี React
const machine = defineMachine("my-flow")
  .state("open", { on: { CLOSE: "closed" } })
  .state("closed", { type: "final" })
  .build();
```

React hooks อยู่ใน subpath แยก (`/react`) — import เฉพาะเมื่อต้องการ

**วิธีนำไปใช้:**

```bash
# Copy โฟลเดอร์ packages/workflow-engine ไปยัง project ใหม่
# หรือ publish ขึ้น npm
cd packages/workflow-engine
npm publish --access public
```

---

## Dependencies

| Package   | หน้าที่                                          |
| --------- | ----------------------------------------------- |
| `xstate`  | peer inspiration (API design) — **ไม่ได้ใช้ runtime** |
| `tsup`    | Build ESM + CJS bundles                         |

**หมายเหตุ:** Workflow Engine นี้เป็น **lightweight implementation** ที่ไม่ได้ใช้ XState runtime จริงๆ เพื่อลด bundle size และให้ serialize ลง JSONB ได้ง่าย ถ้าต้องการ features เพิ่มเช่น parallel states, delayed transitions ให้พิจารณาเปลี่ยนไปใช้ XState v5 โดยตรง
