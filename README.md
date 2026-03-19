# 🗺️ Open Data Radar (Extensible Map Platform)

ยินดีต้อนรับทีม Developer สู่โปรเจกต์ **Open Data Radar** 🚀
โปรเจกต์นี้ได้รับแรงบันดาลใจจาก *thaipumpradar* แต่เราออกแบบสถาปัตยกรรมมาเพื่อให้เป็น **"แผนที่สารพัดประโยชน์" (Extensible Map)** ที่รองรับการเพิ่มข้อมูล (Data Layer) ใหม่ๆ ได้ไม่สิ้นสุด ทั้งจุดน้ำท่วม, ตู้ชาร์จ EV, ปั๊มน้ำมัน, พิกัดร้าน street food ฯลฯ โดยไม่ต้องกลับไปรื้อ Database เขียนใหม่ทุกครั้ง

---

## 🎯 วิสัยทัศน์ของโปรเจกต์ (Project Vision)
ปัญหาของระบบแผนที่ทั่วไปคือ ถ้าระบบถูกออกแบบมาเพื่อ "ปั๊มน้ำมัน" พอเราอยากเพิ่ม "รายงานน้ำท่วม" เราต้องแก้ไขโครงสร้างตารางขนานใหญ่

**ทางแก้ที่เราใช้:** โครงสร้างข้อมูลแบบ **EAV (Entity-Attribute-Value)**
เราใช้ฟีเจอร์ `JSONB` ของ PostgreSQL เพื่อเก็บคุณสมบัติ (Properties) เฉพาะตัวของแต่ละ Layer แยกกันอย่างอิสระ ภายใต้ตารางแผนที่ (`locations`) ตารางเดียวกัน!

---

## 🛠️ เทคโนโลยีที่ใช้ (Tech Stack Comparison)

โปรเจกต์เราได้นำ Stack ที่ทรงพลังเสถียรและพิสูจน์แล้วว่าใช้งานได้จริงของ **Thai Pump Radar** มาเป็นแกนหลัก แต่ปรับแต่ง Schema ให้เหมาะกับการสเกลแบบ **Extensible (รองรับข้อมูลไม่จำกัดประเภท)**:

| Component | ⛽ Thai Pump Radar | 🌍 Our Open Data Radar | 💡 ทำไมเราถึงเลือกใช้แบบนี้? |
| :--- | :--- | :--- | :--- |
| **Frontend** | Next.js 15 (App Router) + React 19 | Next.js 15 (App Router) + React 19 | มาตรฐานใหม่ของ React โหลดเร็ว จัดการ SEO และ Server Components ได้ดี |
| **Styling** | Tailwind CSS v4 | Tailwind CSS v4 | ทำงานเร็ว ยืดหยุ่น สร้าง UI ที่ดู Modern (Glassmorphism) ได้ง่าย |
| **Database** | Supabase (PostgreSQL) | **PostgreSQL + PostGIS** (on Docker) | เราจำลองขึ้นด้วย Docker+PostGIS ให้นักพัฒนาทดสอบระบบการค้นหารัศมีพื้นที่ภูมิศาสตร์ (Spatial Query) ได้สดๆ ในเครื่องตัวเอง โดยมี Supabase เป็นเป้าหมายบน Production |
| **Data Schema**| *คาดว่าเป็น Fixed Table* | **EAV Pattern (`JSONB`)** | **จุดพลิกโฉมโปรเจกต์!** เพื่อไม่ให้ระบบถูกผูกขาดแค่เรื่องเดียว เราจึงใช้ `JSONB` รับค่าตัวแปรได้ทุกมิติ ทำให้เพิ่มเลเยอร์ข้อมูลใหม่ได้ไม่สิ้นสุด |
| **Map Renderer**| MapLibre GL JS | MapLibre GL JS | เรนเดอร์แผนที่แบบ Vector ไหลลื่น 60fps ฟรีโดยไม่ต้องผ่าน Google Maps |
| **Map Tiles** | Vallaris Maps / OSM | Vallaris Maps / OSM | โครงสร้างข้อมูลภูมิศาสตร์ไทย แม่นยำและเป็นของชุมชน (Open Source) |
| **Local Setup** | - | **Docker Compose** | เสียบปลั๊กรันได้เลยบน WSL โดยที่ Developer ไม่ต้องเปลืองแรงลง Node.js หรือ Config ฐานข้อมูลเอง |

---

## 🐳 การ Setup เครื่องสำหรับ Developer (WSL / Docker)
โปรเจกต์นี้รันผ่าน Docker Compose สมบูรณ์แบบ 100% ไม่ต้องลง Node.js หรือ PostgreSQL ในเครื่องคุณเลย (เหมาะกับ WSL บน Windows)

**คำสั่งเริ่มทำงาน:**
1. เปิด Terminal ใน Root ของโปรเจกต์
2. สั่งรัน Environment ทั้งหมด:
   ```bash
   docker compose up -d
   ```
3. เมื่อรันสำเร็จ:
   *   **Frontend Web:** ดูได้ที่ `http://localhost:3000`
   *   **Database (Postgres):** เข้าถึงได้ที่ `localhost:5432` *(รหัสผ่านดูใน `docker-compose.yml`)*

*หากหยุดทำงาน ให้ใช้คำสั่ง `docker compose down`*

---

## 🧩 คู่มือการทำงานสำหรับทีมน้องๆ (Developer Guide)

### 1. โครงสร้าง Database
ศึกษาการออกแบบฐานข้อมูลเบื้องต้นได้ที่ไฟล์ `supabase/schema.sql`
*   หัวใจสำคัญคือคอลัมน์ `properties` (JSONB) ในตาราง `locations`
*   **ห้าม** ทำการ Alter Table เพื่อเพิ่มคอลัมน์เจาะจง เลเยอร์ เช่น `diesel_status` ให้นำไปเก็บในรูป JSON ใน `properties` แทน

### 2. วิธีการเพิ่ม Data Layer ใหม่บนแผนที่
เมื่อได้รับ Requirement ให้ทำ Layer แผนที่ชนิดใหม่ (เช่น "ตู้ชาร์จ EV") ให้ทำตามนี้:
1. สร้างชนิดข้อมูล Interface ของ Layer นั้นๆ แยกต่างหากในโฟลเดอร์ `types/`
2. สร้าง Component แผนที่ใหม่ในโฟลเดอร์ `components/layers/` (เช่น `EvLayer.tsx`) ควบคุมการ Render Marker บนแผนที่ `MapLibre`
3. ในหน้า UI แผนที่หลัก ให้ดึง Component นี้ไปแสดง และทำปุ่ม Toggle สลับเปิด-ปิดเลเยอร์

### 3. ประกาศิต AI Assistant (`.cursorrules`) 🤖
โปรเจกต์นี้รองรับและ **ส่งเสริม** ให้ใช้ AI Tools (เช่น Cursor, Copilot) ในการเขียนโค้ด!
แต่ก่อนจะให้ AI เจนโค้ด ขอความร่วมมือให้อ่านไฟล์ `.cursorrules` ซึ่งเป็นเหมือนกฏเหล็กที่คอยบอกตีกรอบให้ AI เดินถูกทิศทาง 

ถ้า AI แนะนำให้แก้ไข Architecture ไปในทางที่ขัดแย้งกับ README และ `.cursorrules` นี้ **อย่าเพิ่งกด Accept ให้ตรวจสอบกับทีมก่อนทุกครั้ง**

---
ขอให้สนุกกับการสร้าง Super Map สำหรับประชาชนครับ! 🌍🇹🇭
