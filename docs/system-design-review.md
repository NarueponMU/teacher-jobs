# System design review: TeachMatch

ทบทวนเมื่อ 21 ธ.ค. 2569 (2026-12-21) จากโค้ดใน `main` (`dbafaa8`) เทียบกับ [architecture.md](architecture.md) และ [roadmap.md](roadmap.md)
เอกสารนี้ไม่ได้เขียนซ้ำเรื่องที่ roadmap ระบุไว้แล้ว แต่เพิ่มสิ่งที่พบใหม่ พร้อมจัดลำดับว่าควรทำอะไรก่อนเปิดรับผู้ใช้จริง

## 1. Requirements และสมมติฐาน

**Functional (มีแล้วใน MVP):** ครูค้นหาและสมัครงาน, โรงเรียนยืนยันตัวตนแล้วลงประกาศ, ATS คัดกรองและนัดสัมภาษณ์, แอดมินตรวจสอบและดู audit

**Non-functional (สมมติฐาน ต้องยืนยันกับทีม):**

| มิติ | ปีแรก (สมมติ) | หมายเหตุ |
|---|---|---|
| บัญชีครู | ~50,000 | ทั้งประเทศมีครูหลายแสนคน แต่แพลตฟอร์มใหม่ปีแรกได้เพียงส่วนน้อย |
| โรงเรียน | ~3,000 | กลุ่มหลักคือโรงเรียนเอกชนและนานาชาติ ซึ่งรับสมัครเอง |
| ประกาศ/ปี | ~20,000 | |
| ใบสมัคร/ปี | ~200,000 | ไฟล์ PDF ~1 MB/ใบ → ~200 GB/ปี ถ้าแนบทุกใบ |
| Traffic สูงสุด | ~50 req/s อ่าน, ~5 req/s เขียน | ช่วงรับสมัครหลัก ก.พ.–พ.ค. และ ต.ค.–พ.ย. |
| Latency | p95 < 500 ms หน้า public | ผู้ใช้ส่วนใหญ่ใช้มือถือ 4G |
| Availability | 99.5% | ไม่ใช่ระบบ mission-critical แต่ต้องไม่ล่มช่วงปิดรับสมัคร |

**ข้อสรุป:** ปริมาณระดับนี้ PostgreSQL ตัวเดียวกับแอปไม่กี่ instance รับได้สบาย ความเสี่ยงหลักจึงไม่ใช่ throughput แต่เป็น **(1) สถานะที่ผูกกับเครื่องเดียว** (ไฟล์บนดิสก์, SQLite) **(2) คุณภาพการค้นหาภาษาไทย** **(3) การส่งแจ้งเตือนออกนอกระบบ** และ **(4) ความปลอดภัย/PDPA**

การเลือก **modular monolith** จึงถูกต้องแล้ว ไม่ควรแตกเป็น microservices ในระยะนี้

## 2. สถาปัตยกรรมปัจจุบัน

```
Browser ──▶ Next.js (1 process, force-dynamic ทุกหน้า)
              ├─ Server pages ──▶ repositories (SQL) ─┐
              └─ /api/[...path] (catch-all, if-chain)  ├─▶ PostgreSQL | SQLite (demo)
                    └─ services (Zod + business rules) ┘
                    └─ documents ──▶ .data/private-documents (ดิสก์ในเครื่อง) หรือ PostgreSQL เมื่อรันบน Vercel
```

จุดแข็งที่ควรรักษาไว้:
- service รับ user ที่ยืนยันตัวตนแล้วเสมอ ไม่เชื่อ actor ID จาก body และ `school_id` ของใบสมัครได้มาจาก job
- ใช้ SQL แบบ parameterized ทั้งหมด, transaction ผ่าน `AsyncLocalStorage`, snapshot ใบสมัครแบบ immutable
- session เป็น opaque token เก็บเป็น hash, ใช้ scrypt, ตรวจ Origin, จำกัดขนาด body, error ที่ส่งออกถูก sanitize แล้ว
- ไฟล์ส่วนตัวดาวน์โหลดได้เฉพาะคนที่มีสิทธิ์ และส่งเป็น `attachment` พร้อม `CSP: sandbox`

## 3. สิ่งที่พบ เรียงตามความเร่งด่วน

### สูง: ควรแก้ก่อนเปิดรับผู้ใช้จริง

| # | ปัญหา | ที่มา | ผลกระทบ | ข้อเสนอ |
|---|---|---|---|---|
| H1 | ~~Dependency มีช่องโหว่ที่รู้จักแล้ว: `next@16.4.1` และ `zod@4.5.4` (high)~~ **แก้แล้ว** | `npm audit --omit=dev` | — | อัปเกรดเป็น `next@16.5.3` และ `zod@4.6.7` แล้ว ตอนนี้ dependency ฝั่ง production เป็น 0 vulnerabilities ที่เหลือคือ dev tooling (`typescript-eslint`/`minimatch`/`semver`/`cross-spawn`) ซึ่งแก้ได้ด้วย `npm audit fix`
| H2 | ~~ใครก็ปิดการสมัครสมาชิกของทั้งระบบได้ เพราะ `rateLimit('register', 30, 60)` ใช้ key เดียวร่วมกันทุกคน~~ **แก้แล้ว** | `services/auth.ts`, `lib/client-ip.ts` | ตอนนี้จำกัด 10 ครั้งต่อชั่วโมงต่อ IP ถ้าไม่ได้ตั้ง `TRUST_PROXY=true` ทุกคนจะใช้ bucket ร่วม 100 ครั้งต่อชั่วโมง ซึ่งยังถูกบล็อกได้ | ตั้ง `TRUST_PROXY=true` บน Vercel ส่วนที่ยังเหลือคือเพิ่ม CAPTCHA (เช่น Turnstile) และยืนยันอีเมลตอนสมัคร |
| H3 | ~~Login จำกัดเฉพาะต่อ email~~ **แก้แล้ว** | `login()` | ตอนนี้จำกัด 30 ครั้งต่อ 15 นาทีต่อ IP และ 8 ครั้งต่อ 15 นาทีต่อ email | monitor อัตรา login ล้มเหลวเมื่อมี observability |
| H4 | ไฟล์เอกสารอยู่บนดิสก์ในเครื่อง ส่วนบน Vercel เก็บใน PostgreSQL (สูงสุด 4 MB) | `services/documents.ts` | บน Vercel ไฟล์ไม่หายและใช้ได้หลาย instance แล้ว แต่ฐานข้อมูลจะโตตามจำนวนไฟล์ backup ช้าลง และยังไม่มีสแกนไวรัส | ทำ `DocumentStore` interface แล้วย้ายไป object storage แบบ private bucket + signed URL อายุสั้น + สแกนไวรัส (roadmap P0 มีอยู่แล้ว) |
| H5 | ไม่มี Content-Security-Policy และ HSTS | `next.config.ts` | XSS ที่หลุดมาจะไม่มีด่านสอง | เพิ่ม CSP แบบ nonce และ `Strict-Transport-Security` ใน production |

### กลาง: กระทบประสิทธิภาพและการดูแลระบบเมื่อข้อมูลโต

| # | ปัญหา | ที่มา | ข้อเสนอ |
|---|---|---|---|
| M1 | หน้าแรกดึงงานได้ถึง 500 แถวพร้อม join และโรงเรียนทั้งหมด เพื่อแสดงแค่ 6+4 รายการ แล้วนับต่อกลุ่มสาระ/โรงเรียนใน JS | `app/page.tsx`, `home-view.tsx` | แยก query: `latestJobs(limit 6)`, `jobCounts()` ที่ใช้ `GROUP BY subject_id, school_id` |
| M2 | หน้าค้นหาแบ่งหน้าในหน่วยความจำ หลังจากโดน `LIMIT 500` ถ้าเกิน 500 ผลลัพธ์จะหายไปเงียบๆ และ "พบ N ตำแหน่ง" ผิด | `app/jobs/page.tsx` | ใช้ `LIMIT/OFFSET` (หรือ keyset) + `COUNT(*)` ใน SQL |
| M3 | เรียง "เหมาะกับฉัน" โดยให้คะแนนทุกงานใน JS ทั้งบน dashboard และหน้าค้นหา | `teacher/page.tsx`, `jobs/page.tsx` | กรองใน SQL ก่อน (กลุ่มสาระ/จังหวัด/ระดับชั้นที่ตรง) แล้วค่อยให้คะแนน top-N หรือเก็บคะแนนไว้ล่วงหน้าเมื่อ profile/job เปลี่ยน |
| M4 | การค้นหาใช้ `LOWER(x) LIKE '%q%'` ซึ่งใช้ index ไม่ได้ และภาษาไทยไม่มีช่องว่างคั่นคำ | `repositories/index.ts` | ระยะแรกใช้ PostgreSQL `pg_trgm` + GIN index (ค้น substring ภาษาไทยได้), ระยะถัดไปใช้ search engine ที่ตัดคำไทยได้ (ICU tokenizer) |
| M5 | Rate limit ทุก mutation เขียน DB ใน transaction (120 ครั้ง/นาที/คน) | `route.ts` → `rateLimit()` | เขียนซ้ำทุกครั้งที่บันทึก และ key ที่ใช้บ่อย (เช่น `register`) จะแย่ง lock แถวเดียวกัน ควรย้ายไป Redis/memory token bucket หรือเก็บใน Postgres แบบ `UNLOGGED` ที่ไม่ต้องอยู่ใน transaction |
| M6 | ตาราง `sessions` และ `login_limits` ไม่มีการล้างแถวหมดอายุ | ไม่มี job ทำความสะอาด | job รายวันลบ session/limit ที่หมดอายุ และพิจารณา sliding expiry กับ rotate session เมื่อสิทธิ์เปลี่ยน |
| M7 | แจ้งเตือนเขียนลง DB อย่างเดียว ยังไม่มีช่องทางส่งออก | `organizations.ts` `notify()` | ใช้ **transactional outbox** (insert ใน transaction เดียวกับการเปลี่ยนสถานะ) แล้วให้ worker ส่ง email และ **LINE Official Account** ซึ่งเป็นช่องทางหลักของผู้ใช้ไทย พร้อม retry/backoff |
| M8 | API เป็น catch-all route เดียว ใช้ if-chain ครอบ 20 เส้นทาง (GET 3, POST 17) | `app/api/[...path]/route.ts` | แยก route handler ต่อ resource หรือใช้ Server Actions ที่ผ่าน guard กลาง (origin, session, rate limit, schema) จะ test และกำหนดสิทธิ์ต่อเส้นทางได้ง่ายกว่า |
| M9 | ทุกหน้า `force-dynamic` (ตั้งไว้ที่ root layout) รวมถึงหน้า public ที่ไม่ต้อง personalize | `app/layout.tsx` | ให้ส่วน public (รายละเอียดงาน, โรงเรียน) cache สั้นๆ แล้ว revalidate ตาม tag เมื่อ publish/close ส่วนที่ personalize (บันทึกงาน, คะแนน) ค่อย stream เพิ่ม ต้องอัปเกรด Next ตาม H1 ก่อน เพราะ advisory หลายตัวเกี่ยวกับ cache |

### ต่ำ: ควรทราบไว้

- **Observability:** ตอนนี้มีแค่ `console.error` ควรเพิ่ม structured log + request ID, error tracking, metric พื้นฐาน (p95, อัตรา 5xx, login ล้มเหลว) และ uptime check ที่ `/api/health`
- **ข้อมูล:** timestamp และ JSON เก็บเป็น TEXT เพื่อให้ใช้ได้ทั้งสอง engine ซึ่งรับได้ เมื่อเลิก SQLite แล้วค่อยย้ายไป `TIMESTAMPTZ`/`JSONB` เพื่อ index และ query ได้
- **Expiration ประกาศ:** ตอนนี้ประเมินตอนเข้าถึง (ถูกต้อง) แต่การแจ้งเตือน "ใกล้ปิดรับ" หรือ "ปิดรับแล้ว" ต้องมี scheduled job
- **PDPA:** มี audit log แล้ว ยังขาดการเก็บตามระยะเวลา (retention), การลบ/ส่งออกข้อมูลตามคำขอ และการเข้ารหัสไฟล์ at rest ถ้าเลือก cloud region นอกประเทศ ต้องพิจารณาเงื่อนไขการโอนข้อมูลข้ามแดน (ปรึกษาฝ่ายกฎหมาย)

## 4. สิ่งที่แก้ไปแล้วใน review รอบนี้

- **`currentUser()` ถูก memoize ต่อ request ด้วย React `cache()`** (`src/lib/session.ts`) เดิมหน้าในพอร์ทัลค้น session+user สองรอบ (layout รอบหนึ่ง page อีกรอบ) วัดบน dev server แล้วลดจาก 2 เหลือ 1 ครั้งต่อ request โดยพฤติกรรมไม่เปลี่ยน
- **อัปเกรด `next` 16.4.1 → 16.5.3 และ `zod` 4.5.4 → 4.6.7 (H1)** typecheck, lint, test 45 ตัว, production build และ smoke test (หน้า public, พอร์ทัล, บันทึกงาน, Zod validation error) ผ่านทั้งหมด lockfile ตอนนี้รวม native binding ของทุก platform และไดรเวอร์ `pg` ด้วย ทำให้ `npm ci` บน Linux ติดตั้งได้ครบ
- **Rate limit ต่อ IP สำหรับการสมัครและ login (H2/H3)** อ่าน IP จาก `X-Forwarded-For` เฉพาะเมื่อ `TRUST_PROXY=true` และใช้เฉพาะค่าตัวท้ายที่ proxy ใส่ให้ IPv6 ใน /64 เดียวกันนับเป็น client เดียว เพิ่ม test 9 ตัว รวมเป็น 54 ตัว
- **การเชื่อมต่อ Supabase ถูกเข้ารหัสและตรวจ certificate** connection string ของ Supabase ไม่มี `sslmode` เมื่อใช้ตามที่ได้มา `pg` จึงเชื่อมต่อแบบไม่เข้ารหัส และ Supabase ก็รับการเชื่อมต่อนั้น ถ้าเติม `sslmode=require` เข้าไปจะพัง เพราะ certificate เซ็นด้วย CA ของ Supabase เอง ตอนนี้แอปฝัง Supabase Root 2021 CA ไว้ในโค้ดและใช้กับ host ของ Supabase อัตโนมัติ ตรวจทั้ง CA และ hostname (ตั้ง `DATABASE_CA_CERT` เพื่อใช้ CA อื่นแทนได้) ส่วนบน Vercel ถ้าไม่ได้ตั้งค่า TLS แอปจะหยุดพร้อมข้อความแทนการเชื่อมต่อแบบไม่เข้ารหัส ทดสอบกับ pooler จริงของ Supabase แล้ว
- **หน้ารายละเอียดงานมี `generateMetadata`** ใช้กฎการมองเห็นเดียวกับตัวหน้า จึงไม่เผยชื่อประกาศฉบับร่างหรือของโรงเรียนที่ยังไม่ยืนยัน

## 5. สถาปัตยกรรมเป้าหมาย (ก่อนเปิดใช้จริง → ปีแรก)

```
                    ┌──────────── CDN (static assets, public pages cache สั้น) ────────────┐
Browser ──HTTPS──▶  │                                                                       │
                    └─▶ Next.js app × N (stateless, autoscale)                             │
                          ├─▶ PostgreSQL (managed, PITR backup) + pg_trgm                  │
                          │     └─ read replica เมื่อ read load สูง (ยังไม่จำเป็นปีแรก)        │
                          ├─▶ Object storage: private bucket, signed URL, AV scan          │
                          ├─▶ Redis หรือ Postgres-based limiter (rate limit, short cache)  │
                          └─▶ outbox table ──▶ worker ──▶ Email provider / LINE OA          │
                                                └──▶ scheduled jobs: หมดอายุประกาศ, ล้าง session
```

**ตัวเลือก deploy:**

| ทางเลือก | ข้อดี | ข้อเสีย | เหมาะเมื่อ |
|---|---|---|---|
| A. Managed (Vercel/Next host + Supabase/Neon + storage) | เร็วที่สุด, ไม่ต้องดูแล server | worker/cron ต้องใช้บริการเสริม, ควบคุม region ได้น้อยกว่า | ทีมเล็ก ต้องการออกเร็ว |
| B. Container บน cloud region ใกล้ไทย (1–2 VM/instance + managed Postgres) | คุม region ข้อมูลได้, รัน worker ในที่เดียวกัน | ต้องดูแล deploy/patch เอง | มีข้อกำหนดเรื่องที่ตั้งข้อมูล หรือมี DevOps |

แนะนำ **A สำหรับ pilot** แล้วค่อยย้ายเมื่อมีเหตุผลด้าน compliance หรือค่าใช้จ่าย เพราะ repository boundary และ SQL ที่ใช้อยู่ย้ายข้ามได้ง่าย (ดู [supabase.md](supabase.md))

## 6. Trade-off ที่ตัดสินใจไว้

| การตัดสินใจ | ได้ | เสีย | ทบทวนเมื่อ |
|---|---|---|---|
| Monolith เดียว | deploy/test/transaction ง่าย ทีมเล็กดูแลได้ | scale แยกส่วนไม่ได้ | ทีมเกิน ~3 squad หรือ ATS ต้องการ SLA แยก |
| SQL ตรง ไม่ใช้ ORM | ควบคุม query ได้ชัด รองรับสอง engine | type ของผลลัพธ์ต้องดูแลเอง | เลิก SQLite แล้วอยากได้ migration tooling ที่ดีขึ้น |
| คำนวณ match สดทุกครั้ง | ไม่ต้อง sync ข้อมูล อธิบายผลได้ | ช้าลงตามจำนวนงาน | ประกาศที่เปิดอยู่เกิน ~2,000 รายการ |
| Opaque DB session | revoke ได้ทันที ไม่ trust client | query ทุก request | latency ของ DB สูงขึ้น ค่อยใส่ cache สั้นๆ |
| Outbox แทน message queue | ไม่ต้องมี infra เพิ่ม, consistency ดี | throughput จำกัด | ส่งเกินหลักหมื่นข้อความต่อชั่วโมง |

## 7. ลำดับงานที่แนะนำ

1. **ตอนนี้:** ตั้ง `TRUST_PROXY=true` บน Vercel, CAPTCHA และยืนยันอีเมลตอนสมัคร (ส่วนที่เหลือของ H2), H5 (CSP/HSTS) และ `npm audit fix` สำหรับ dev tooling (H1 และ H3 แก้แล้ว)
2. **ก่อน pilot:** H4 (ย้าย PDF ออกจาก PostgreSQL ไป object storage), M7 (outbox + email/LINE), M6 (cleanup jobs), observability
3. **เมื่อเกิน ~500 ประกาศที่เปิดอยู่:** M1–M4 (pagination ใน SQL, pg_trgm, pre-filter การจับคู่)
4. **เมื่อทีมโต:** M8 (แยก API), M9 (caching ส่วน public)
