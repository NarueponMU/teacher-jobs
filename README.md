# TeachMatch — Functional MVP

แพลตฟอร์มจับคู่งานครูกับโรงเรียนในประเทศไทย ใช้ Next.js App Router, React, TypeScript, Tailwind CSS, Zod และฐานข้อมูลแบบ relational มีหน้าครู โรงเรียน และแอดมิน พร้อมกฎธุรกิจฝั่งเซิร์ฟเวอร์

**สถานะ:** Core MVP สำหรับพัฒนาและทดลอง ยังไม่พร้อมเปิดรับข้อมูลจริงจากสาธารณะ

## เริ่มทดลองได้เร็วที่สุด

ต้องมี Node.js **22.13 ขึ้นไป** (ตรวจสอบบน 22.20.0) และ npm

```bash
cd teacher-job
npm install
npm run demo
```

ถ้าโฟลเดอร์โปรเจ็กต์ใช้ชื่ออื่น ให้ใช้ชื่อนั้นในคำสั่ง `cd`

เปิด **http://localhost:3100**

คำสั่งนี้รัน migration, เพิ่มข้อมูลสมมติเฉพาะฐานข้อมูลว่าง และเปิดเว็บโดยใช้ **SQLite แยกใน `.data/teachmatch.sqlite`** เพื่อทดลองได้โดยไม่ต้องตั้งค่า Docker ข้อมูลคงอยู่หลังปิดโปรแกรม ไม่ใช่ข้อมูลในหน่วยความจำ และไม่มีการสลับจาก PostgreSQL มาสู่ SQLite อัตโนมัติ

หยุดด้วย `Control+C` แล้วเปิดใหม่ด้วย `npm run demo` ข้อมูลเดิมจะไม่ถูกเขียนทับ

## Deploy บน Vercel

ดู [การตั้งค่า Vercel, Supabase และ deploy อัตโนมัติจาก GitHub](docs/vercel.md) แอปฝัง CA ของ Supabase ไว้แล้วและตรวจ certificate ให้อัตโนมัติ บน Vercel แอปจะไม่ยอมเชื่อมต่อฐานข้อมูลแบบไม่เข้ารหัส

หลัง deploy ครั้งแรก ต้อง[ตั้งบัญชีแอดมิน](docs/vercel.md#ตั้งบัญชีแอดมิน)ด้วย `npm run admin:grant` ก่อน ไม่อย่างนั้นจะไม่มีใครอนุมัติโรงเรียนได้

ตั้ง `TRUST_PROXY=true` ใน Environment Variables ของ Vercel ด้วย เพื่อให้การจำกัดจำนวนครั้งสมัครสมาชิกและเข้าสู่ระบบแยกตาม IP ของผู้ใช้ (ดูหัวข้อถัดไป)

## จำกัดจำนวนคำขอและ `TRUST_PROXY`

การสมัครสมาชิกจำกัด 10 ครั้งต่อชั่วโมงต่อ IP การเข้าสู่ระบบจำกัด 30 ครั้งต่อ 15 นาทีต่อ IP และ 8 ครั้งต่อ 15 นาทีต่ออีเมล (ตัวนับของอีเมลล้างเมื่อเข้าสู่ระบบสำเร็จ) ระบบเก็บเฉพาะค่า hash ของ IP และอีเมลในตาราง `login_limits`

ระบบอ่าน IP จาก header `X-Forwarded-For` เฉพาะเมื่อตั้ง `TRUST_PROXY=true` และใช้เฉพาะค่าสุดท้ายที่ proxy เติมเข้าไป ตั้งค่านี้เมื่อแอปอยู่หลัง reverse proxy หนึ่งชั้นที่เขียนหรือต่อท้าย header นี้เองเท่านั้น เช่น Vercel หรือ nginx ที่ตั้ง `proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;` ห้ามเปิดเมื่อผู้ใช้เข้าถึงแอปได้โดยตรง เพราะใครก็ปลอม header นี้ได้

เมื่อไม่ได้ตั้งค่า (ค่าเริ่มต้น `false`) หรืออ่าน IP ไม่ได้ ทุกคำขอจะใช้ตัวนับร่วมกันที่มีเพดานสูงกว่า คือสมัครสมาชิก 100 ครั้งต่อชั่วโมง และเข้าสู่ระบบ 300 ครั้งต่อ 15 นาที เหมาะกับการพัฒนาบนเครื่องเท่านั้น เพราะผู้ใช้คนเดียวอาจทำให้ทั้งเว็บถึงเพดานได้ IPv6 นับรวมทั้ง /64 เป็นผู้ใช้หนึ่งราย

## บัญชีทดลอง

ใช้ได้หลังรัน seed เท่านั้น รหัสผ่านทุกบัญชีคือ **`TeachMatch!2026`**

| บทบาท | อีเมล | สิทธิ์หลัก |
|---|---|---|
| ครู | teacher@teachmatch.local | โปรไฟล์ สมัครงาน ติดตามผล นัดสัมภาษณ์ |
| เจ้าของโรงเรียน | school@teachmatch.local | โรงเรียนกรีนวูดวิทยา สร้างงาน จัดการผู้สมัคร |
| ฝ่ายบุคคล | recruiter@teachmatch.local | ดูผู้สมัคร คัดกรอง บันทึกภายใน นัดสัมภาษณ์ |
| แอดมิน | admin@teachmatch.local | อนุมัติโรงเรียน ระงับบัญชี/โรงเรียน พักประกาศ Audit |
| โรงเรียนรอตรวจสอบ | school10@teachmatch.local | ดูสถานะยืนยันโรงเรียนและเตรียมงานฉบับร่าง |

ที่หน้าเข้าสู่ระบบมีปุ่มเติมข้อมูลบัญชีทดลอง กดเลือกแล้วกด “เข้าสู่ระบบ”

ชื่อโรงเรียน บุคคล นัดหมาย และประกาศจาก seed เป็นข้อมูลสมมติ ไม่มีความเกี่ยวข้องกับการรับสมัครงานจริง บริการไม่ส่งอีเมลหรือข้อความออกไปภายนอก

## เปิดด้วย PostgreSQL ผ่าน Docker

ระบบนี้ใช้พอร์ต **3100** สำหรับเว็บ และ **55432** สำหรับ PostgreSQL เพื่อแยกจากระบบเดิมที่ใช้ 3000/5432 ไม่เชื่อมต่อและไม่แก้ไขฐานข้อมูลของโปรเจ็กต์อื่น

1. เปิด Docker Desktop และรอให้ Engine พร้อม

```bash
open -a Docker
node --version
npm --version
docker --version
docker ps
```

2. เข้าโฟลเดอร์โปรเจ็กต์ ติดตั้งแพ็กเกจและไดรเวอร์ PostgreSQL

```bash
cd teacher-job
npm install
npm install pg@8.16.3 --save-optional
cp .env.example .env
```

`pg` เป็น optional dependency เพื่อให้โหมดทดลองทำงานได้โดยไม่ต้องมีไดรเวอร์นี้ แต่ **จำเป็น** สำหรับ PostgreSQL หากติดตั้งในโหมด offline อาจไม่มี `pg` จึงให้รันคำสั่งติดตั้งแยกข้างต้นเมื่อมีอินเทอร์เน็ต

3. เปิด PostgreSQL ของโปรเจ็กต์นี้โดยเฉพาะ

```bash
docker compose up -d db
docker compose ps
docker compose exec db pg_isready -U teachmatch -d teachmatch
```

Compose จะสร้างฐานข้อมูล `teachmatch`, ผู้ใช้ `teachmatch` และ named volume แยกให้ในครั้งแรก ไม่ต้องสร้างฐานข้อมูลซ้ำด้วยตนเอง

4. ตรวจ `.env` ให้มีค่าต่อไปนี้

```dotenv
DATABASE_DRIVER=postgres
DATABASE_URL=postgresql://teachmatch:teachmatch_local_only@127.0.0.1:55432/teachmatch
APP_URL=http://localhost:3100
DEMO_SEED=false
```

รหัสผ่านในตัวอย่างใช้กับเครื่องพัฒนาเท่านั้น ถ้าเปลี่ยนรหัสผ่านตอนสร้าง container ต้องเปลี่ยน `POSTGRES_PASSWORD` และ `DATABASE_URL` ให้ตรงกัน การเปลี่ยน environment ของ container ที่มี volume อยู่แล้วไม่เปลี่ยนรหัสผ่านผู้ใช้เดิม

5. สร้างตารางและข้อมูลทดลอง

```bash
npm run db:migrate
DEMO_SEED=true npm run db:seed
```

Migration มีประวัติและ checksum รันซ้ำได้โดยไม่ลบข้อมูล Seed จะหยุดหากมีผู้ใช้อยู่แล้ว ไม่ reset ข้อมูลเดิม

6. เปิดเว็บ

```bash
npm run dev
```

เปิด **http://localhost:3100** ใช้ชื่อ host นี้ให้ตรงกับ `APP_URL` สำหรับการตรวจ Origin

7. เปิดดูข้อมูลด้วย pgAdmin / DBeaver / VS Code Database Client

| ช่อง | ค่า |
|---|---|
| Host | 127.0.0.1 |
| Port | 55432 |
| Database | teachmatch |
| Username | teachmatch |
| Password | teachmatch_local_only |

หาก pgAdmin อยู่ใน container อื่น Host จะไม่ใช่ `127.0.0.1` ของ Mac ให้ใช้ `host.docker.internal` และ port 55432 หรือใช้ชื่อ service `db` เมื่อต่อ network เดียวกัน

ดูตารางผ่าน Terminal ได้ด้วย:

```bash
docker compose exec db psql -U teachmatch -d teachmatch -c '\dt'
docker compose exec db psql -U teachmatch -d teachmatch -c 'SELECT name, province, verification FROM schools;'
```

8. ตรวจสุขภาพระบบ

เปิด **http://localhost:3100/api/health** ต้องได้ `status: ok` และ `database: postgresql` (โหมดทดลองจะเป็น `sqlite-demo`)

## ปิด เปิดใหม่ และแก้พอร์ตชน

หยุดเว็บด้วย `Control+C` และหยุดเฉพาะฐานข้อมูลของโปรเจ็กต์ด้วย:

```bash
docker compose stop db
```

เปิดใหม่:

```bash
docker compose up -d db
npm run dev
```

ไม่มีคำสั่งลบ container หรือ volume ในขั้นตอนใช้งานปกติ **อย่าใช้ `down -v` กับข้อมูลที่ต้องเก็บ**

ตรวจพอร์ตที่มีโปรแกรมใช้งาน:

```bash
lsof -nP -iTCP:3100 -sTCP:LISTEN
lsof -nP -iTCP:55432 -sTCP:LISTEN
```

หาก 55432 ถูกใช้ ให้เพิ่ม `POSTGRES_PORT=55433` ใน `.env` และเปลี่ยน port ใน `DATABASE_URL` เป็น 55433 แล้วสั่ง `docker compose up -d db`

หาก 3100 ถูกใช้ ให้เปลี่ยน port ใน scripts `dev`/`start` ใน `package.json` และ `APP_URL` ให้ตรงกัน เช่น 3101 โหมด `npm run demo` และ Playwright ตั้งไว้ที่ 3100 แยกต่างหาก

หากพบ “Cannot find package pg” ให้รัน `npm install pg@8.16.3 --save-optional` หากพบ “no such table” ให้ตรวจ driver และรัน migration กับฐานข้อมูลเดียวกับเว็บ

## สำรองข้อมูล PostgreSQL

```bash
mkdir -p backups
docker compose exec -T db pg_dump -U teachmatch -d teachmatch --format=custom > backups/teachmatch.dump
```

เก็บ `.data/private-documents` สำรองแยกด้วย เพราะไฟล์เอกสารไม่ได้อยู่ใน PostgreSQL ห้ามอัปโหลด backup หรือเอกสารจริงเข้า Git

การ restore ต้องเลือกฐานข้อมูลปลายทางว่างแยกต่างหากและตรวจ backup ก่อนดำเนินการ คู่มือนี้ไม่สั่งทับฐานข้อมูลเดิมให้อัตโนมัติ

## สิ่งที่ทำงานใน MVP

- ผู้เยี่ยมชมค้นหาและกรองงาน ดูรายละเอียดงานและโรงเรียนโดยไม่ต้องเข้าสู่ระบบ
- ครูสมัครสมาชิก กรอกโปรไฟล์ คุณวุฒิ ใบอนุญาต ประสบการณ์ ความต้องการงาน และ Resume PDF ส่วนตัว
- บันทึกงาน ดูคะแนน 0–100 พร้อมเหตุผลและส่วนที่ยังไม่มีข้อมูล
- สมัครงานแบบ 3 ขั้นตอน ตอบคำถามเพิ่มเติม และตรวจสอบก่อนส่ง
- ป้องกันสมัครซ้ำ เก็บ profile/job/form snapshot และประวัติสถานะอย่างถาวร
- โรงเรียนสร้างโปรไฟล์ แนบหลักฐานส่งตรวจสอบ และสร้างงานฉบับร่างแบบ 5 ขั้นตอน
- แอดมินอนุมัติหรือขอข้อมูลเพิ่ม ยืนยันก่อนเผยแพร่งาน
- แบบฟอร์มเพิ่ม/ลบ/เรียงคำถามได้ รองรับข้อความสั้น ยาว ใช่/ไม่ใช่ และ dropdown พร้อม versioning
- ATS แบบตารางและ Kanban ค้นหา/กรองผู้สมัคร เรียงคะแนน บันทึกภายใน แยกสิทธิ์องค์กร
- ค้นพบเฉพาะครูที่ยินยอม ไม่มีเบอร์โทร อีเมล หรือ Resume ในหน้าค้นหาครู
- นัดสัมภาษณ์ออนไลน์/ที่โรงเรียน ตอบรับ ปฏิเสธ ขอเลื่อน ยกเลิก และบันทึกว่าสัมภาษณ์แล้ว
- เสนอการจ้าง บันทึกผลจ้างงาน ถอนใบสมัคร และให้ครูตอบรับหรือปฏิเสธข้อเสนอเอง พร้อมตรวจจำนวนอัตรา
- In-app notifications, Audit logs, ระงับบัญชี/โรงเรียน/ประกาศ
- Responsive navigation, filter dialog, loading/empty/error/success และ confirmation dialog

## วิธีทดลอง Flow

**ครู:** สร้างบัญชีใหม่ → เปิดโปรไฟล์ → กรอกช่องจำเป็น → ค้นหางาน → ดูคะแนน → สมัคร → ตรวจข้อมูล → ตอบคำถาม → ยืนยัน → เปิดใบสมัครเพื่อติดตาม

**โรงเรียน:** สร้างบัญชีโรงเรียน → สร้างโปรไฟล์ → แนบ PDF ยืนยัน → ส่งตรวจสอบ → ให้บัญชีแอดมินอนุมัติ → สร้างประกาศ → บันทึกฉบับร่าง → เผยแพร่ → จัดการผู้สมัคร → กำลังพิจารณา → ผ่านการคัดกรอง → สร้างนัด → สัมภาษณ์เสร็จสิ้น → เสนอการจ้าง → ครูตอบรับข้อเสนอ (หรือโรงเรียนยืนยันการจ้างเอง)

ระบบไม่อนุญาตบันทึกสัมภาษณ์เสร็จสิ้นก่อนเวลานัด ปุ่มดังกล่าวจะแสดงเมื่อถึงเวลาแล้ว กรณีต้องทดสอบขั้นตอนนี้ทันที ให้ใช้ชุด integration tests ซึ่งสร้างเงื่อนไขเวลาในฐานข้อมูลทดสอบแยกไว้

**แอดมิน:** เข้าสู่ระบบ → ตรวจสอบโรงเรียน → เปิดหลักฐาน → อนุมัติ/ขอข้อมูลเพิ่ม → ตรวจสอบประกาศหรือบัญชี → ดู Audit

## โครงสร้างและเอกสาร

```text
src/app/                 Routes, server-rendered pages และ REST handlers
src/components/          Components, forms, public/portal layouts
src/services/            Business rules, authorization, matching, recruitment
src/repositories/        Typed parameterized SQL reads
src/schemas/             Zod validation
src/lib/                 Database adapter, session, types, utilities
src/messages/            ข้อความและตัวเลือกภาษาไทย
scripts/                 Migration, seed, demo launcher
database/migrations/    Versioned SQL migrations (ไม่ใช่ ORM-generated)
tests/                   Unit, integration และ Playwright E2E
docs/                   Architecture, ERD, business rules, API, design, roadmap
```

- [Architecture และ ERD](docs/architecture.md)
- [Business rules](docs/business-rules.md)
- [API](docs/api.md)
- [Design system](docs/design-system.md)
- [Test report และ test cases](docs/testing.md)
- [ขอบเขตที่ยังไม่ทำและแผนพัฒนาต่อ](docs/roadmap.md)
- [ย้ายไป Supabase](docs/supabase.md)

## ทดสอบและ build

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

Playwright มีชุดทดสอบ browser journeys และ responsive ให้รันบนเครื่องที่อนุญาตเปิด localhost:

```bash
npx playwright install chromium
npm run test:e2e
```

E2E เปิดฐานข้อมูล SQLite แยก `.data/e2e.sqlite` และต้องใช้ port 3100 ที่ว่าง ผลการทดสอบจริงและข้อจำกัดของสภาพแวดล้อมอยู่ใน `docs/testing.md`

## ข้อจำกัดก่อนเปิด Production

MVP ใช้ typed SQL repository แทน Prisma เพื่อให้ฐานข้อมูลทั้งสองโหมดใช้ service เดียวกันและไม่ต้อง generate ORM client ในสภาพแวดล้อม offline ไม่มีการผูกกับ Supabase SDK

ยังไม่ทำการส่งอีเมล/กู้รหัสผ่าน, การจัดการสมาชิกผ่าน UI, ประวัติการศึกษาหลายรายการ, custom field ครบทุกชนิด, draft application, resume export, formal offer document, PDPA deletion workflow, antivirus/object storage และ full-text search ขนาดใหญ่ รายการทั้งหมดระบุใน roadmap ไม่ได้แสดงปุ่มที่ทำงานหลอกไว้ใน UI

เอกสารความเป็นส่วนตัวและเงื่อนไขในเว็บเป็นร่างสำหรับต้นแบบ ต้องตรวจข้อกฎหมายก่อนใช้บริการจริง ไม่ควรใช้เอกสารหรือข้อมูลบุคคลจริงในการทดสอบ
