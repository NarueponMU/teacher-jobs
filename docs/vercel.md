# Deploy TeachMatch บน Vercel

ใช้ Vercel สำหรับ Next.js และ Supabase เป็น PostgreSQL อย่างเดียว แอปเชื่อมต่อฐานข้อมูลจาก server โดยตรง และไม่ได้ใช้ Supabase Auth, Storage หรือ Data API (ดู [supabase.md](supabase.md)) เว็บใช้ `DATABASE_URL` แบบ pooled ส่วน migration ตอน build ใช้ `DATABASE_URL_UNPOOLED`

## เตรียมฐานข้อมูลบน Supabase

1. สร้างโปรเจ็กต์ที่ supabase.com เลือก Region **Southeast Asia (Singapore)** ซึ่งเปลี่ยนภายหลังไม่ได้ ตั้งรหัสผ่านฐานข้อมูลให้ยาวและใช้แค่ตัวอักษรกับตัวเลข จะได้ไม่ต้อง URL-encode ใน connection string
2. ปิด Data API ที่ **Integrations → Data API** โดยปิด **Enable Data API** เพราะ Supabase ให้สิทธิ์ `anon` กับตารางใหม่ใน `public` ซึ่ง migration ของแอปสร้างตารางไว้ที่นั่น ถ้าเปิด Data API ไว้ ตารางเหล่านี้จะเข้าถึงได้ผ่าน REST API
3. กด **Connect** แล้วคัดลอก connection string ของ **Shared pooler** ใส่รหัสผ่านแทน `[YOUR-PASSWORD]` ห้ามใช้ Direct connection เพราะแผนฟรีเป็น IPv6 อย่างเดียว ซึ่ง Vercel ใช้ไม่ได้
   - **Transaction mode** (port 6543) ใช้เป็น `DATABASE_URL`
   - **Session mode** (port 5432) ใช้เป็น `DATABASE_URL_UNPOOLED`
4. ที่ **Database Settings → SSL Configuration** กด **Download Certificate** จะได้ไฟล์ `prod-ca-2021.crt` (Supabase Root 2021 CA) เปิดไฟล์ด้วย text editor แล้วคัดลอกทั้งไฟล์ รวมบรรทัด `-----BEGIN CERTIFICATE-----` และ `-----END CERTIFICATE-----` ไปใช้เป็น `DATABASE_CA_CERT` Supabase เซ็น certificate ด้วย CA ของตัวเอง ถ้าไม่มีค่านี้แอปจะตรวจ certificate ไม่ได้ และบน Vercel แอปจะหยุดพร้อมข้อความ "must be encrypted" แทนที่จะเชื่อมต่อแบบไม่เข้ารหัส
5. (แนะนำ) เปิด **Enforce SSL on incoming connections** ในหน้าเดียวกัน ให้ Supabase ปฏิเสธการเชื่อมต่อที่ไม่เข้ารหัสด้วย

## Deploy ครั้งแรก

1. ใน Vercel ไปที่ **Settings → Environment Variables** แล้วเพิ่มตัวแปรต่อไปนี้ ตั้งทุกตัวยกเว้น `TRUST_PROXY` ให้มีผลเฉพาะ **Production** และเปิด **Sensitive** เพื่อไม่ให้ build ของ branch อื่นไปรัน migration ใส่ฐานข้อมูลจริง

   | Key | ค่า |
   |---|---|
   | `DATABASE_URL` | Transaction pooler (port 6543) |
   | `DATABASE_URL_UNPOOLED` | Session pooler (port 5432) |
   | `DATABASE_CA_CERT` | เนื้อหาไฟล์ `prod-ca-2021.crt` ทั้งไฟล์ |
   | `TRUST_PROXY` | `true` (Production และ Preview) Vercel เขียนทับ `X-Forwarded-For` ด้วย IP จริงของผู้ใช้ จึงใช้แยกการจำกัดจำนวนครั้งสมัครและเข้าสู่ระบบตาม IP ได้ |

   ตรวจว่าเปิด **Automatically expose System Environment Variables** อยู่ เพราะแอปใช้ค่าเหล่านี้ตรวจ origin ของคำขอ
2. ตั้ง **Settings → Functions → Function Region** เป็น **Singapore (`sin1`)** ให้อยู่ region เดียวกับฐานข้อมูล ถ้าอยู่คนละทวีป ทุก query จะช้าราว 200ms
3. ใช้ Build Command จาก `vercel.json` คำสั่งจะรัน migration ก่อน build และเก็บประวัติไว้ในฐานข้อมูล การรันซ้ำจะข้าม migration ที่ทำแล้ว จากนั้นกด **Redeploy** ใน log ควรเห็นบรรทัด `Applied 001_initial.sql` ถึง `Applied 004_hosted_storage.sql`
4. ตรวจหน้าเว็บและ `/api/health` หลัง deploy ค่า `database` ควรเป็น `postgresql` ฐานข้อมูลใหม่มีกลุ่มสาระพร้อมใช้ และเริ่มโดยไม่มีบัญชีหรือประกาศสมมติ

### ข้อจำกัดของแผนฟรี

- Supabase **หยุดโปรเจ็กต์อัตโนมัติ (pause) เมื่อมีการใช้งานน้อยติดต่อกัน 7 วัน** ระหว่างนั้นเว็บจะต่อฐานข้อมูลไม่ได้ Supabase จะส่งอีเมลเตือนล่วงหน้า กู้คืนได้ที่ Dashboard โดยกด **Resume project** ข้อมูลไม่หาย
- ฐานข้อมูลได้ 500 MB ไฟล์ PDF ที่อัปโหลดบน Vercel เก็บใน PostgreSQL ไฟล์ละไม่เกิน 4 MB จึงกินพื้นที่เร็ว ควรย้ายไป object storage ก่อนเปิดรับผู้ใช้จำนวนมาก (ดู H4 ใน [system-design-review.md](system-design-review.md))
- build ของ Preview จะพังด้วย "DATABASE_URL is missing" เพราะตั้งฐานข้อมูลไว้เฉพาะ Production ถ้าต้องการ Preview ที่ใช้งานได้ ให้สร้างโปรเจ็กต์ Supabase แยกแล้วตั้งตัวแปรชุดเดียวกันเฉพาะ Preview

Vercel ให้ URL ของ production และ branch ผ่าน system environment variables หากเพิ่มโดเมนที่ไม่ได้อยู่ในตัวแปรเหล่านั้น ให้ตั้ง `APP_URL` เป็น URL จริง เช่น `https://jobs.example.com` และ redeploy

## เปิด deploy อัตโนมัติจาก GitHub

Vercel ให้เฉพาะ**เจ้าของ repository** ที่อยู่ในบัญชี GitHub ส่วนตัวเชื่อม repo กับโปรเจ็กต์ได้ collaborator ที่มีสิทธิ์ push ก็เชื่อมไม่ได้ และบนแผน Hobby ถ้า repo เป็น private จะ deploy อัตโนมัติเฉพาะ commit ของเจ้าของบัญชี Vercel โปรเจ็กต์ Vercel จึงควรอยู่ในบัญชีของเจ้าของ repo

1. เจ้าของ repo login Vercel ด้วย GitHub แล้วกด **Add New… → Project** และ **Import** `NarueponMU/teacher-jobs` ถ้าไม่เห็น repo ให้กด **Adjust GitHub App Permissions** แล้วเพิ่ม repo นี้ใน **Repository access** ถ้ามีโปรเจ็กต์อยู่แล้ว ให้เชื่อมที่ **Settings → Git** แทน
2. Vercel เลือก `main` เป็น Production Branch ให้อัตโนมัติ เปลี่ยนได้ที่ **Settings → Environments → Production → Branch Tracking**
3. หลังจากนั้น commit และ `git push origin main` ตามปกติ Vercel จะ build และ deploy อัตโนมัติ ติดตามผลที่ **Deployments**
4. บนแผน Hobby กับ repo แบบ private commit ของคนอื่นจะไม่ถูก deploy เอง แต่จะขึ้นไปพร้อม commit ถัดไปของเจ้าของ ถ้าต้องการให้ทุกคน deploy ได้ ให้ใช้แผน Pro หรือทำ repo เป็น public

ถ้ายังไม่ได้เชื่อม Git สามารถ deploy รอบใหม่ด้วย `vercel --prod` จากโฟลเดอร์ที่ลิงก์กับโปรเจ็กต์แล้ว
