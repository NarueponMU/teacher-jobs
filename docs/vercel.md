# Deploy TeachMatch บน Vercel

ใช้ Vercel สำหรับ Next.js และ Neon สำหรับ PostgreSQL โปรเจ็กต์ใช้ `DATABASE_URL` แบบ pooled สำหรับเว็บ และใช้ `DATABASE_URL_UNPOOLED` สำหรับ migration เมื่อมีทั้งสองค่า ตั้งค่า Neon ให้เชื่อมกับ environment **Production** ของ Vercel โปรเจ็กต์นี้ ส่วน Preview ใช้ฐานข้อมูลแยกหากเปิดการ deploy สำหรับ branch อื่น

## Deploy ครั้งแรก

1. ใน Vercel เชื่อม Neon แผน Free เข้ากับโปรเจ็กต์ `teacher-jobs` ตรวจว่า Production มี `DATABASE_URL` และเปิด **Automatically expose System Environment Variables** ใน Settings → Environment Variables
2. ใช้ค่า Build Command จาก `vercel.json` คำสั่งจะรัน migration ก่อน build และเก็บประวัติไว้ในฐานข้อมูล การรันซ้ำจะข้าม migration ที่ทำแล้ว
3. ตั้ง `TRUST_PROXY=true` ใน Settings → Environment Variables ทั้ง Production และ Preview Vercel เขียนทับ `X-Forwarded-For` ด้วย IP จริงของผู้ใช้ทุกครั้ง จึงใช้แยกการจำกัดจำนวนครั้งสมัครสมาชิกและเข้าสู่ระบบตาม IP ได้ หากไม่ตั้ง ผู้ใช้ทั้งเว็บจะใช้ตัวนับเดียวกัน
4. ตรวจหน้าเว็บและ `/api/health` หลัง deploy ค่า `database` ควรเป็น `postgresql` ฐานข้อมูลใหม่มีกลุ่มสาระพร้อมใช้และเริ่มโดยไม่มีบัญชีหรือประกาศสมมติ PDF ที่อัปโหลดบน Vercel เก็บใน PostgreSQL ภายใต้สิทธิ์เดิมของระบบ ขนาดสูงสุด 4 MB

Vercel ให้ URL ของ production และ branch ผ่าน system environment variables หากเพิ่มโดเมนที่ไม่ได้อยู่ในตัวแปรเหล่านั้น ให้ตั้ง `APP_URL` เป็น URL จริง เช่น `https://jobs.example.com` และ redeploy

## เปิด deploy อัตโนมัติจาก GitHub

Vercel ให้เฉพาะ**เจ้าของ repository** ที่อยู่ในบัญชี GitHub ส่วนตัวเชื่อม repo กับโปรเจ็กต์ได้ collaborator ที่มีสิทธิ์ push ก็เชื่อมไม่ได้ และบนแผน Hobby ถ้า repo เป็น private จะ deploy อัตโนมัติเฉพาะ commit ของเจ้าของบัญชี Vercel โปรเจ็กต์ Vercel จึงควรอยู่ในบัญชีของเจ้าของ repo

1. เจ้าของ repo login Vercel ด้วย GitHub แล้วกด **Add New… → Project** และ **Import** `NarueponMU/teacher-jobs` ถ้าไม่เห็น repo ให้กด **Adjust GitHub App Permissions** แล้วเพิ่ม repo นี้ใน **Repository access** ถ้ามีโปรเจ็กต์อยู่แล้ว ให้เชื่อมที่ **Settings → Git** แทน
2. Vercel เลือก `main` เป็น Production Branch ให้อัตโนมัติ เปลี่ยนได้ที่ **Settings → Environments → Production → Branch Tracking**
3. หลังจากนั้น commit และ `git push origin main` ตามปกติ Vercel จะ build และ deploy อัตโนมัติ ติดตามผลที่ **Deployments**
4. บนแผน Hobby กับ repo แบบ private commit ของคนอื่นจะไม่ถูก deploy เอง แต่จะขึ้นไปพร้อม commit ถัดไปของเจ้าของ ถ้าต้องการให้ทุกคน deploy ได้ ให้ใช้แผน Pro หรือทำ repo เป็น public

ถ้ายังไม่ได้เชื่อม Git สามารถ deploy รอบใหม่ด้วย `vercel --prod` จากโฟลเดอร์ที่ลิงก์กับโปรเจ็กต์แล้ว
