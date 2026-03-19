/**
 * ตัวอย่าง: ระบบอนุมัติรายงานจากประชาชน
 *
 * แสดงวิธีใช้ workflow-engine ทั้ง:
 * 1. Core API (framework-agnostic)
 * 2. React Hook (useWorkflow)
 * 3. Custom workflow definition
 */
import React from "react";
import {
  reportReviewMachine,
  defineMachine,
  MemoryStore,
  createSupabaseStore,
} from "@xyzradar/workflow-engine";
import { useWorkflow } from "@xyzradar/workflow-engine/react";

// =============================================
// 1. Core API — ใช้ได้โดยไม่ต้องมี React
// =============================================
export function coreExample() {
  // สร้าง workflow instance ใหม่
  const workflow = reportReviewMachine.createInstance({
    userId: "reporter-1",
    userRole: "reporter",
    createdBy: "reporter-1",
    entityId: "report-123",
  });

  console.log(workflow.currentState); // 'draft'
  console.log(workflow.availableEvents); // ['SUBMIT']

  // Reporter ส่งรายงาน
  workflow.send("SUBMIT");
  console.log(workflow.currentState); // 'pending'

  // Admin เข้ามา approve
  workflow.updateContext({ userId: "admin-1", userRole: "admin" });
  workflow.send("APPROVE");
  console.log(workflow.currentState); // 'approved'
  console.log(workflow.isCompleted); // true

  // ดู audit trail
  console.log(workflow.history);
  // [
  //   { from: 'draft', to: 'pending', event: 'SUBMIT', ... },
  //   { from: 'pending', to: 'approved', event: 'APPROVE', ... },
  // ]

  // Export เป็น Mermaid diagram
  console.log(reportReviewMachine.toMermaid());
}

// =============================================
// 2. React Hook — สำหรับ UI components
// =============================================
export function AdminReviewPanel({ reportId }: { reportId: string }) {
  const store = new MemoryStore(); // ใช้ MemoryStore สำหรับ demo

  const { state, send, can, history, isLoading } = useWorkflow(
    reportReviewMachine,
    {
      context: { userId: "admin-1", userRole: "admin" },
      store,
      entityId: reportId,
    }
  );

  if (isLoading) return <p>กำลังโหลด...</p>;

  return (
    <div>
      <h3>สถานะรายงาน: {state}</h3>

      <div style={{ display: "flex", gap: 8 }}>
        {can("APPROVE") && (
          <button onClick={() => send("APPROVE")}>อนุมัติ</button>
        )}
        {can("REJECT") && (
          <button onClick={() => send("REJECT")}>ปฏิเสธ</button>
        )}
        {can("REQUEST_INFO") && (
          <button onClick={() => send("REQUEST_INFO")}>
            ขอข้อมูลเพิ่มเติม
          </button>
        )}
      </div>

      <h4>ประวัติการดำเนินการ:</h4>
      <ul>
        {history.map((entry, i) => (
          <li key={i}>
            {entry.event}: {entry.from} → {entry.to} ({entry.timestamp})
          </li>
        ))}
      </ul>
    </div>
  );
}

// =============================================
// 3. Custom Workflow — สร้าง workflow ใหม่เอง
// =============================================
const ticketMachine = defineMachine("support-ticket")
  .state("open", {
    type: "initial",
    on: {
      ASSIGN: "in_progress",
      CLOSE: "closed",
    },
  })
  .state("in_progress", {
    on: {
      RESOLVE: "resolved",
      ESCALATE: { target: "escalated", guard: "isManager" },
      CLOSE: "closed",
    },
  })
  .state("escalated", {
    on: {
      RESOLVE: "resolved",
      CLOSE: "closed",
    },
  })
  .state("resolved", {
    on: {
      REOPEN: "open",
    },
  })
  .state("closed", { type: "final" })
  .withGuards({
    isManager: (ctx) => ctx.userRole === "manager",
  })
  .build();

export function SupportTicketPanel({ ticketId }: { ticketId: string }) {
  const { state, send, can, availableEvents } = useWorkflow(ticketMachine, {
    context: { userId: "staff-1", userRole: "staff" },
  });

  return (
    <div>
      <h3>Ticket #{ticketId}: {state}</h3>
      <div>
        {availableEvents.map((event) => (
          <button
            key={event}
            onClick={() => send(event)}
            disabled={!can(event)}
          >
            {event}
          </button>
        ))}
      </div>
    </div>
  );
}
