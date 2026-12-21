# Deploy TeachMatch บน Vercel

ใช้ Vercel สำหรับ Next.js และ Supabase เป็น PostgreSQL อย่างเดียว แอปเชื่อมต่อฐานข้อมูลจาก server โดยตรง และไม่ได้ใช้ Supabase Auth, Storage หรือ Data API (ดู [supabase.md](supabase.md)) เว็บใช้ `DATABASE_URL` แบบ pooled ส่วน migration ตอน build ใช้ `DATABASE_URL_UNPOOLED`

## เตรียมฐานข้อมูลบน Supabase

1. สร้างโปรเจ็กต์ที่ supabase.com เลือก Region **Southeast Asia (Singapore)** ซึ่งเปลี่ยนภายหลังไม่ได้ ตั้งรหัสผ่านฐานข้อมูลให้ยาวและใช้แค่ตัวอักษรกับตัวเลข จะได้ไม่ต้อง URL-encode ใน connection string
2. ปิด Data API ที่ **Integrations → Data API** โดยปิด **Enable Data API** เพราะ Supabase ให้สิทธิ์ `anon` กับตารางใหม่ใน `public` ซึ่ง migration ของแอปสร้างตารางไว้ที่นั่น ถ้าเปิด Data API ไว้ ตารางเหล่านี้จะเข้าถึงได้ผ่าน REST API
3. กด **Connect** แล้วคัดลอก connection string ของ **Shared pooler** ใส่รหัสผ่านแทน `[YOUR-DATABASE-PASSWORD]` รวมวงเล็บเหลี่ยม ห้ามใช้ Direct connection เพราะแผนฟรีเป็น IPv6 อย่างเดียว ซึ่ง Vercel ใช้ไม่ได้
   - **Transaction mode** (port 6543) ใช้เป็น `DATABASE_URL`
   - **Session mode** (port 5432) ใช้เป็น `DATABASE_URL_UNPOOLED`
4. ไม่ต้องดาวน์โหลด certificate Supabase เซ็น certificate ด้วย CA ของตัวเอง (Supabase Root 2021 CA) แอปจึงฝัง CA นี้ไว้ในโค้ด ([supabase-ca.ts](../src/lib/supabase-ca.ts)) และใช้ตรวจ CA กับ hostname ทุกครั้งที่เชื่อมต่อกับ host ของ Supabase อัตโนมัติ ถ้าตั้ง `DATABASE_CA_CERT` ไว้ ค่านั้นจะถูกใช้แทน แต่ต้องเป็นเนื้อหา PEM ไม่อย่างนั้น build จะหยุด
5. (แนะนำ) เปิด **Enforce SSL on incoming connections** ที่ **Database Settings → SSL Configuration** ให้ Supabase ปฏิเสธการเชื่อมต่อที่ไม่เข้ารหัสด้วย

## Deploy ครั้งแรก

1. ใน Vercel ไปที่ **Settings → Environment Variables** แล้วเพิ่มตัวแปรต่อไปนี้ ตั้ง `DATABASE_URL` และ `DATABASE_URL_UNPOOLED` ให้มีผลเฉพาะ **Production** และเปิด **Sensitive** เพื่อไม่ให้ build ของ branch อื่นไปรัน migration ใส่ฐานข้อมูลจริง

   | Key | ค่า |
   |---|---|
   | `DATABASE_URL` | Transaction pooler (port 6543) |
   | `DATABASE_URL_UNPOOLED` | Session pooler (port 5432) |
   | `TRUST_PROXY` | `true` (Production และ Preview) Vercel เขียนทับ `X-Forwarded-For` ด้วย IP จริงของผู้ใช้ จึงใช้แยกการจำกัดจำนวนครั้งสมัครและเข้าสู่ระบบตาม IP ได้ |

   ตรวจว่าเปิด **Automatically expose System Environment Variables** อยู่ เพราะแอปใช้ค่าเหล่านี้ตรวจ origin ของคำขอ
2. ตั้ง **Settings → Functions → Function Region** เป็น **Singapore (`sin1`)** ให้อยู่ region เดียวกับฐานข้อมูล ถ้าอยู่คนละทวีป ทุก query จะช้าราว 200ms
3. ใช้ Build Command จาก `vercel.json` คำสั่งจะรัน migration ก่อน build และเก็บประวัติไว้ในฐานข้อมูล การรันซ้ำจะข้าม migration ที่ทำแล้ว จากนั้นกด **Redeploy** ใน log ควรเห็นบรรทัด `Applied 001_initial.sql` ถึง `Applied 004_hosted_storage.sql`
4. ตรวจหน้าเว็บและ `/api/health` หลัง deploy ค่า `database` ควรเป็น `postgresql` ฐานข้อมูลใหม่มีกลุ่มสาระพร้อมใช้ และเริ่มโดยไม่มีบัญชีหรือประกาศสมมติ

### ข้อจำกัดของแผนฟรี

- Supabase **หยุดโปรเจ็กต์อัตโนมัติ (pause) เมื่อมีการใช้งานน้อยติดต่อกัน 7 วัน** ระหว่างนั้นเว็บจะต่อฐานข้อมูลไม่ได้ Supabase จะส่งอีเมลเตือนล่วงหน้า กู้คืนได้ที่ Dashboard โดยกด **Resume project** ข้อมูลไม่หาย
- ฐานข้อมูลได้ 500 MB ไฟล์ PDF ที่อัปโหลดบน Vercel เก็บใน PostgreSQL ไฟล์ละไม่เกิน 4 MB จึงกินพื้นที่เร็ว ควรย้ายไป object storage ก่อนเปิดรับผู้ใช้จำนวนมาก (ดู H4 ใน [system-design-review.md](system-design-review.md))
- Preview deploy ถูกปิดไว้ใน `vercel.json` (`git.deploymentEnabled` ให้ deploy เฉพาะ `main`) เพราะตั้งฐานข้อมูลไว้เฉพาะ Production ถ้าต้องการ Preview ที่ใช้งานได้ ให้สร้างโปรเจ็กต์ Supabase แยก ตั้งตัวแปรชุดเดียวกันเฉพาะ Preview แล้วลบบรรทัด `"**": false`

Vercel ให้ URL ของ production และ branch ผ่าน system environment variables หากเพิ่มโดเมนที่ไม่ได้อยู่ในตัวแปรเหล่านั้น ให้ตั้ง `APP_URL` เป็น URL จริง เช่น `https://jobs.example.com` และ redeploy

## เปิด deploy อัตโนมัติจาก GitHub

Vercel ให้เฉพาะ**เจ้าของ repository** ที่อยู่ในบัญชี GitHub ส่วนตัวเชื่อม repo กับโปรเจ็กต์ได้ collaborator ที่มีสิทธิ์ push ก็เชื่อมไม่ได้ และบนแผน Hobby ถ้า repo เป็น private จะ deploy อัตโนมัติเฉพาะ commit ของเจ้าของบัญชี Vercel โปรเจ็กต์ Vercel จึงควรอยู่ในบัญชีของเจ้าของ repo

1. เจ้าของ repo login Vercel ด้วย GitHub แล้วกด **Add New… → Project** และ **Import** `NarueponMU/teacher-jobs` ถ้าไม่เห็น repo ให้กด **Adjust GitHub App Permissions** แล้วเพิ่ม repo นี้ใน **Repository access** ถ้ามีโปรเจ็กต์อยู่แล้ว ให้เชื่อมที่ **Settings → Git** แทน
2. Vercel เลือก `main` เป็น Production Branch ให้อัตโนมัติ เปลี่ยนได้ที่ **Settings → Environments → Production → Branch Tracking**
3. หลังจากนั้นทุก commit ที่เข้า `main` Vercel จะ build และ deploy อัตโนมัติ ติดตามผลที่ **Deployments** เมื่อตั้ง ruleset ตามหัวข้อถัดไปแล้ว โค้ดจะเข้า `main` ได้ผ่าน PR ที่ CI ผ่านเท่านั้น
4. บนแผน Hobby กับ repo แบบ private commit ของคนอื่นจะไม่ถูก deploy เอง แต่จะขึ้นไปพร้อม commit ถัดไปของเจ้าของ ถ้าต้องการให้ทุกคน deploy ได้ ให้ใช้แผน Pro หรือทำ repo เป็น public

ถ้ายังไม่ได้เชื่อม Git สามารถ deploy รอบใหม่ด้วย `vercel --prod` จากโฟลเดอร์ที่ลิงก์กับโปรเจ็กต์แล้ว

## ตรวจโค้ดก่อนขึ้น production

[`.github/workflows/ci.yml`](../.github/workflows/ci.yml) รันสองงานทุกครั้งที่เปิดหรืออัปเดต PR และทุกครั้งที่ `main` เปลี่ยน

- **Typecheck, lint, test, build**
- **Migrations on PostgreSQL** รัน migration ทั้งหมดบน PostgreSQL 17 ชั่วคราวใน CI แล้วรันซ้ำเพื่อยืนยันว่ารอบสองไม่ทำอะไร ใน PR งานนี้ยังไม่ยอมให้แก้ เปลี่ยนชื่อ หรือลบไฟล์ migration เดิม เพราะ production เก็บ checksum ไว้และจะ deploy ไม่ผ่าน

Vercel deploy ทุก commit บน `main` ทันทีโดยไม่รอ CI จึงต้องกั้นที่ GitHub ให้ `main` รับโค้ดจาก PR ที่ CI ผ่านแล้วเท่านั้น ตั้งครั้งเดียวหลังจาก CI รันครั้งแรกแล้ว เพราะ GitHub ค้นชื่อ check ได้เมื่อเคยรันมาก่อน

1. GitHub → repo → **Settings → Rules → Rulesets → New ruleset → New branch ruleset**
2. ตั้งชื่อ `main` ให้ **Enforcement status** เป็น **Active** และเว้น **Bypass list** ว่างไว้ กฎจะได้ใช้กับเจ้าของ repo ด้วย
3. **Target branches → Add target → Include default branch**
4. เปิดกฎเหล่านี้
   - **Restrict deletions** และ **Block force pushes**
   - **Require linear history**
   - **Require a pull request before merging** ตั้ง **Allowed merge methods** เป็น **Squash** ส่วน **Required approvals** ตั้ง `1` ถ้ามีอีกคนรีวิวให้ได้ทุกครั้ง (คนเปิด PR อนุมัติ PR ของตัวเองไม่ได้) ถ้าไม่มีให้ตั้ง `0`
   - **Require status checks to pass** เปิด **Require branches to be up to date before merging** แล้ว **Add checks** เลือก `Typecheck, lint, test, build` และ `Migrations on PostgreSQL`
5. กด **Create**

หลังจากนี้ทำงานบน branch แล้วเปิด PR เข้า `main` เมื่อ CI ผ่านจึงกด **Squash and merge** แล้ว Vercel จะ deploy commit นั้นขึ้น production ถ้าเปลี่ยนชื่องานใน `ci.yml` ต้องแก้ชื่อ check ใน ruleset ด้วย ไม่เช่นนั้นจะ merge ไม่ได้
