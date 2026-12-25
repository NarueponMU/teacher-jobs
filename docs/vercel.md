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
   หลัง build คำสั่ง `postbuild` ตรวจว่าทุก route ที่ใช้ฐานข้อมูลมี `pg` ส่งขึ้นไปด้วย ถ้าขาด build จะหยุดและเว็บเดิมยังทำงานต่อ
4. ตรวจหน้าเว็บและ `/api/health` หลัง deploy ค่า `database` ควรเป็น `postgresql` ฐานข้อมูลใหม่มีกลุ่มสาระพร้อมใช้ และเริ่มโดยไม่มีบัญชีหรือประกาศสมมติ

### ตั้งบัญชีแอดมิน

โรงเรียนเผยแพร่ประกาศได้เมื่อแอดมินอนุมัติแล้วเท่านั้น แต่หน้าสมัครสร้างบัญชีแอดมินไม่ได้โดยตั้งใจ ผู้ที่ถือ connection string ของฐานข้อมูลจึงเป็นคนตั้งจากเครื่องตัวเองด้วย `npm run admin:grant`

1. สมัครบัญชีใหม่แบบ**คุณครู**ที่หน้า `/register` ของเว็บจริง ใช้เป็นแอดมินโดยเฉพาะ ใช้อีเมลที่เป็นของตัวเองจริง เพราะเมื่อมีหน้ากู้รหัสผ่านแล้ว เจ้าของอีเมลจะกู้บัญชีได้ ตั้งรหัสผ่านที่ยาวและไม่ซ้ำกับที่อื่น แล้วเก็บไว้ในโปรแกรมจัดการรหัสผ่าน เพราะตอนนี้ยังไม่มีหน้ากู้รหัสผ่าน
2. ใน Supabase กด **Connect** แล้วคัดลอก connection string ของ **Shared pooler → Transaction mode** ทั้งบรรทัด ไม่ต้องแก้อะไร
3. เปิดเทอร์มินัลที่โฟลเดอร์โปรเจ็กต์ แล้วรัน

   ```bash
   npm run admin:grant
   ```

   คำสั่งถามทีละข้อ: อีเมลของบัญชี, connection string และรหัสผ่านฐานข้อมูล สองข้อหลังไม่แสดงบนจอ บอกแค่ว่าได้รับกี่ตัวอักษร จึงวางครั้งเดียวพอ
4. คำสั่งแสดงชื่อฐานข้อมูล ชื่อบัญชี และเวลาที่สมัคร ระบบยังไม่ยืนยันอีเมลตอนสมัคร จึงต้องดูว่าเป็นบัญชีที่ตัวเองเพิ่งสมัครจริง ถ้าใช่พิมพ์ `y` คำตอบอื่นจะไม่เปลี่ยนอะไร
5. เข้าสู่ระบบที่เว็บจริงใหม่อีกครั้ง แล้วเปิด `/admin`

ถ้ามีไฟล์ `.env` หรือตั้ง `DATABASE_URL` ไว้แล้ว คำสั่งจะใช้ฐานข้อมูลนั้นโดยไม่ถาม ให้ดูชื่อฐานข้อมูลที่แสดงก่อนตอบ `y`

คำสั่งนี้ปฏิเสธบัญชีที่ถูกระงับ ดูแลโรงเรียนอยู่ หรือมีใบสมัครงาน เพราะแอดมินเข้าหน้าของโรงเรียนและคุณครูไม่ได้ การตั้งแต่ละครั้งบันทึกเป็น `ADMIN_GRANTED` ในหน้าประวัติการทำรายการ

### เปลี่ยนรหัสผ่านฐานข้อมูล

ทำเมื่อจำรหัสไม่ได้ หรือรหัสไปอยู่ในที่ที่คนอื่นเห็นได้ เช่น ภาพหน้าจอหรือแชต เว็บจริงจะต่อฐานข้อมูลไม่ได้ตั้งแต่ข้อ 1 จนจบข้อ 3 จึงควรเปิดหน้า Vercel รอไว้ก่อน

1. ใน Supabase รีเซ็ตรหัสที่ **Database Settings → Password access** หรือจากหน้าต่าง **Connect** ใช้แค่ตัวอักษรกับตัวเลข
2. ใน Vercel แก้ทั้ง `DATABASE_URL` (port 6543) และ `DATABASE_URL_UNPOOLED` (port 5432) ให้ใช้รหัสใหม่
3. กด **Redeploy** แล้วตรวจว่า `/api/health` ตอบ `"status":"ok"` รหัสใหม่อาจใช้เวลาไม่กี่นาทีกว่าจะมีผล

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
- **Migrations on PostgreSQL** รัน migration ทั้งหมดบน PostgreSQL 17 ชั่วคราวใน CI แล้วรันซ้ำเพื่อยืนยันว่ารอบสองไม่ทำอะไร ใน PR งานนี้ยังไม่ยอมให้แก้ เปลี่ยนชื่อ หรือลบไฟล์ migration เดิม เพราะ production เก็บ checksum ไว้และจะ deploy ไม่ผ่าน จากนั้นรันเทสต์ฐานข้อมูลซ้ำบน PostgreSQL เพราะงานแรกรันบน SQLite ซึ่งเรียงค่าว่างและล็อกข้อมูลต่างกัน

Vercel deploy ทุก commit บน `main` ทันทีโดยไม่รอ CI จึงกั้นที่ GitHub ให้ `main` รับโค้ดจาก PR ที่ผ่านการตรวจแล้วเท่านั้น ตอนนี้ตั้งไว้ดังนี้ ถ้าต้องตั้งใหม่ให้ทำตามลำดับเดียวกัน

1. **Settings → Advanced Security → CodeQL analysis → Set up → Default** แล้วรอให้สแกนรอบแรกเสร็จ ถ้ายังไม่เคยสแกน กฎ code scanning จะบล็อกทุก PR
2. **Settings → General → Pull Requests** ให้ merge ได้แบบ **Allow squash merging** อย่างเดียว และเปิด **Always suggest updating pull request branches**, **Allow auto-merge**, **Automatically delete head branches**
3. **Settings → Rules → Rulesets → New ruleset → New branch ruleset** ชื่อ `main` ตั้ง **Enforcement status** เป็น **Active** เว้น **Bypass list** ว่างไว้ให้กฎใช้กับเจ้าของ repo ด้วย และ **Add target → Include default branch** แล้วเปิดกฎเหล่านี้
   - **Restrict deletions** และ **Block force pushes**
   - **Require a pull request before merging** โดย **Required approvals** เป็น `0` เปิด **Require conversation resolution before merging** และ **Allowed merge methods** เป็น **Squash**
   - **Require status checks to pass** เปิด **Require branches to be up to date before merging** แล้ว **Add checks** เลือก `Typecheck, lint, test, build` และ `Migrations on PostgreSQL` ที่มีแหล่งเป็น **GitHub Actions** ทั้งคู่ ผู้มีสิทธิ์ write จะปลอมสถานะ check ชื่อเดียวกันไม่ได้ ชื่อจะค้นเจอเมื่อ CI เคยรันแล้ว
   - **Require code scanning results** ใช้ **CodeQL** บล็อกเมื่อเจอ security alert ระดับ **High or higher** หรือ alert ระดับ **Errors**

GitHub จะขอรหัสยืนยันตัวตน (Confirm access) ก่อนบันทึก ruleset

ไม่ได้เปิด **Require linear history** เพราะ merge แบบ Squash อย่างเดียวให้ผลเท่ากันอยู่แล้ว และไม่ได้เปิด **Require signed commits** เพราะต้องให้ทุก commit ใน PR มีลายเซ็นก่อน ถ้ามีคนรีวิวให้กันได้ทุกครั้ง ให้เพิ่ม **Required approvals** เป็น `1` พร้อมเปิด **Dismiss stale pull request approvals when new commits are pushed** และ **Require approval of the most recent reviewable push**

วิธีทำงานหลังจากนี้: สร้าง branch แล้วเปิด PR เข้า `main` กด **Enable auto-merge** แล้ว GitHub จะ squash merge ให้เองเมื่อ CI และ CodeQL ผ่าน จากนั้น Vercel จะ deploy commit นั้นขึ้น production ถ้า `main` มีโค้ดใหม่ระหว่างนั้น กด **Update branch** ใน PR ก่อน ถ้าเปลี่ยนชื่องานใน `ci.yml` ต้องแก้ชื่อ check ใน ruleset ด้วย ไม่เช่นนั้นจะ merge ไม่ได้
