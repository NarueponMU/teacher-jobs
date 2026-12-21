import { demoPdf } from './pdf-fixture.ts';
import { loadEnv } from './env.ts';
import { query, transaction, id, now, closeDatabase } from '../src/lib/db.ts';
import { hashPassword } from '../src/services/auth.ts';
import path from 'node:path';
import { mkdir, writeFile } from 'node:fs/promises';
loadEnv();
if (process.env.DEMO_SEED !== 'true' || process.env.NODE_ENV === 'production')
    throw new Error('Demo seed requires DEMO_SEED=true in a non-production environment.');
const day = (offset: number) => new Date(Date.now() + offset * 86400000).toISOString();
const password = await hashPassword('TeachMatch!2026');
try {
    const count = Number((await query<{
        count: number;
    }>('SELECT COUNT(*) AS count FROM users'))[0].count);
    if (count > 0) {
        console.log('Seed skipped: database already contains users. Existing records were preserved.');
    }
    else {
        const documentsPath = path.resolve(process.env.PRIVATE_DOCUMENT_DIR || '.data/private-documents');
        await mkdir(documentsPath, { recursive: true });
        await transaction(async () => {
            const subjects = [['thai', 'ภาษาไทย', 'กลุ่มสาระหลัก'], ['math', 'คณิตศาสตร์', 'กลุ่มสาระหลัก'], ['science', 'วิทยาศาสตร์และเทคโนโลยี', 'กลุ่มสาระหลัก'], ['social', 'สังคมศึกษา ศาสนา และวัฒนธรรม', 'กลุ่มสาระหลัก'], ['health', 'สุขศึกษาและพลศึกษา', 'กลุ่มสาระหลัก'], ['art', 'ศิลปะ', 'กลุ่มสาระหลัก'], ['career', 'การงานอาชีพ', 'กลุ่มสาระหลัก'], ['english', 'ภาษาต่างประเทศ', 'กลุ่มสาระหลัก'], ['early', 'ปฐมวัย', 'เพิ่มเติม'], ['coding', 'Coding / Robotics', 'เพิ่มเติม'], ['special', 'การศึกษาพิเศษ', 'เพิ่มเติม'], ['music', 'ดนตรี', 'เพิ่มเติม'], ['guidance', 'แนะแนว', 'เพิ่มเติม']];
            for (const [subjectId, name, category] of subjects)
                await query('INSERT INTO subjects(id,name,category) VALUES($1,$2,$3)', [subjectId, name, category]);
            async function user(userId: string, name: string, email: string, role: string) { await query('INSERT INTO users(id,name,email,password_hash,role,created_at,updated_at) VALUES($1,$2,$3,$4,$5,$6,$6)', [userId, name, email, password, role, now()]); }
            await user('admin-demo', 'ผู้ดูแล TeachMatch', 'admin@teachmatch.local', 'ADMIN');
            const schoolData = [
                ['โรงเรียนกรีนวูดวิทยา', 'GREENWOOD SCHOOL', 'กรุงเทพมหานคร', 'บางนา', 'โรงเรียนเอกชน', 'GW', 'green'],
                ['โรงเรียนอรุณรุ่งสองภาษา', 'ARUNRUNG BILINGUAL', 'นนทบุรี', 'ปากเกร็ด', 'โรงเรียนสองภาษา', 'AR', 'terracotta'],
                ['โรงเรียนต้นกล้าศึกษา', 'TONKLA LEARNING', 'เชียงใหม่', 'เมืองเชียงใหม่', 'โรงเรียนเอกชน', 'TK', 'sage'],
                ['โรงเรียนเมเปิลนานาชาติ', 'MAPLE INTERNATIONAL', 'ชลบุรี', 'ศรีราชา', 'โรงเรียนนานาชาติ', 'MI', 'plum'],
                ['โรงเรียนปัญญารินทร์', 'PANYARIN SCHOOL', 'ปทุมธานี', 'คลองหลวง', 'โรงเรียนเอกชน', 'PR', 'navy'],
                ['โรงเรียนสาธิตพฤกษา', 'PRUEKSA DEMONSTRATION', 'นครปฐม', 'พุทธมณฑล', 'โรงเรียนสาธิต', 'PS', 'sage'],
                ['โรงเรียนฟ้ากว้างวิทยา', 'FAKWANG SCHOOL', 'ขอนแก่น', 'เมืองขอนแก่น', 'โรงเรียนเอกชน', 'FK', 'green'],
                ['โรงเรียนแสงตะวันวิทยา', 'SAENGTAWAN SCHOOL', 'ภูเก็ต', 'เมืองภูเก็ต', 'โรงเรียนเอกชน', 'ST', 'terracotta'],
                ['โรงเรียนภูผาศึกษา', 'PHUPHA SCHOOL', 'นครราชสีมา', 'เมืองนครราชสีมา', 'โรงเรียนรัฐบาล', 'PP', 'navy'],
                ['โรงเรียนใบไม้การเรียนรู้', 'BAIMAI LEARNING', 'ราชบุรี', 'บ้านโป่ง', 'โรงเรียนเอกชน', 'BM', 'sage']
            ];
            const schoolIds: string[] = [];
            for (let i = 0; i < schoolData.length; i++) {
                const [name, , province, district, type, initials, color] = schoolData[i];
                const schoolId = `school-${i + 1}`;
                const owner = i === 0 ? 'school-demo' : `school-owner-${i + 1}`;
                schoolIds.push(schoolId);
                await user(owner, `ผู้ดูแล${name}`, i === 0 ? 'school@teachmatch.local' : `school${i + 1}@teachmatch.local`, 'SCHOOL');
                await query('INSERT INTO schools(id,name,slug,province,district,school_type,about,benefits,verification,initials,color,created_at,updated_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$12)', [schoolId, name, schoolId, province, district, type, 'โรงเรียนสมมติสำหรับทดลองระบบ TeachMatch เราเชื่อว่าครูที่มีความสุขช่วยให้การเรียนรู้เติบโตได้อย่างยั่งยืน สนับสนุนการเรียนรู้ผ่านกิจกรรมและการพัฒนาศักยภาพของครูทุกคน', 'ประกันสังคม\nอาหารกลางวัน\nทุนพัฒนาบุคลากร\nวันหยุดตามปฏิทินโรงเรียน', i === 9 ? 'PENDING' : 'VERIFIED', initials, color, now()]);
                await query("INSERT INTO school_members(school_id,user_id,role) VALUES($1,$2,'OWNER')", [schoolId, owner]);
            }
            await user('recruiter-demo', 'ฝ่ายบุคคล กรีนวูด', 'recruiter@teachmatch.local', 'SCHOOL');
            await query("INSERT INTO school_members(school_id,user_id,role) VALUES('school-1','recruiter-demo','RECRUITER')");
            const titles = [['ครูคณิตศาสตร์', 'math'], ['ครูภาษาอังกฤษ', 'english'], ['ครูวิทยาศาสตร์', 'science'], ['ครูภาษาไทย', 'thai'], ['ครูปฐมวัย', 'early'], ['ครูคอมพิวเตอร์และ Coding', 'coding'], ['ครูศิลปะ', 'art'], ['ครูสังคมศึกษา', 'social'], ['ครูพลศึกษา', 'health'], ['ครูแนะแนว', 'guidance']];
            const jobs: {
                id: string;
                schoolId: string;
                title: string;
                subject: string;
                formId: string;
            }[] = [];
            for (let i = 0; i < 30; i++) {
                const [title, subject] = titles[i % 10];
                const schoolId = schoolIds[Math.floor(i / 3)];
                const jobId = `job-${i + 1}`;
                const formId = id();
                const level = subject === 'early' ? 'ปฐมวัย' : i % 3 === 0 ? 'มัธยมศึกษาตอนต้น' : 'ประถมศึกษา';
                jobs.push({ id: jobId, schoolId, title, subject, formId });
                await query('INSERT INTO job_posts(id,school_id,title,subject_id,level,description,requirements,min_years,requires_license,salary_min,salary_max,job_type,vacancies,skills,status,published_at,opens_at,closes_at,created_at,updated_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$19)', [jobId, schoolId, title, subject, level, `ร่วมสร้างห้องเรียนที่เด็กทุกคนอยากเรียนรู้ ในตำแหน่ง${title}\n\nหน้าที่ความรับผิดชอบ\n• วางแผนและออกแบบการจัดการเรียนรู้ที่เน้นผู้เรียนเป็นสำคัญ\n• จัดกิจกรรมการเรียนการสอนและวัดผลตามหลักสูตร\n• ดูแลและส่งเสริมพัฒนาการของนักเรียน\n• ทำงานร่วมกับครูและผู้ปกครองอย่างสร้างสรรค์\n\nภาระการสอนประมาณ 18–22 คาบต่อสัปดาห์ ทำงานวันจันทร์–ศุกร์`, 'ปริญญาตรีสาขาที่เกี่ยวข้อง\nมีใจรักการสอนและพร้อมเรียนรู้สิ่งใหม่\nสื่อสารและทำงานร่วมกับผู้อื่นได้ดี', i % 3 === 0 ? 0 : i % 3, i % 4 === 0 ? 1 : 0, 20000 + (i % 6) * 5000, 30000 + (i % 6) * 5000, i % 7 === 0 ? 'สัญญาจ้าง' : 'งานประจำ', i % 3 + 1, JSON.stringify(['การออกแบบการเรียนรู้', 'Google Classroom']), i >= 27 ? 'DRAFT' : 'PUBLISHED', i >= 27 ? null : day(-i % 8), day(-10), day(10 + i % 20), day(-10 + i / 10)]);
                await query('INSERT INTO form_versions(id,job_id,version,fields,created_at) VALUES($1,$2,1,$3,$4)', [formId, jobId, JSON.stringify([{ id: 'motivation', label: 'ทำไมคุณจึงอยากร่วมงานกับโรงเรียนของเรา?', type: 'textarea', required: true }, { id: 'start', label: 'พร้อมเริ่มงานเมื่อไหร่?', type: 'select', required: true, options: ['ทันที', 'ภายใน 30 วัน', 'ภายใน 60 วัน'] }]), now()]);
                await query('UPDATE job_posts SET form_version_id=$1 WHERE id=$2', [formId, jobId]);
            }
            const names = ['ณัฐธิดา ใจการสอน', 'ธนวัฒน์ ศึกษาดี', 'ปวีณา รักการเรียน', 'กิตติพงษ์ สุขวิชา', 'นภัสสร พัฒนาการ', 'ศุภชัย แสงความรู้', 'ภัทรพร เมธากุล', 'อริสรา ใจอารี', 'วรเมธ พรวิทยา', 'พิมพ์ชนก ตั้งใจ', 'ธนกร ใบไม้', 'กัญญารัตน์ ทองแสง', 'ธีรภัทร วิชากร', 'มนัสนันท์ วัฒนกิจ', 'จิรายุ เรียนรู้', 'สุภาวดี ต้นกล้า', 'ณัฐพล แก้วปัญญา', 'รัตนาภรณ์ สร้างสรรค์', 'ชยพล ใจดี', 'สิริพร รุ่งวิชา'];
            const statuses = ['SHORTLISTED', 'UNDER_REVIEW', 'SUBMITTED', 'INTERVIEW_SCHEDULED', 'OFFERED', 'REJECTED', 'INTERVIEW_COMPLETED', 'HIRED'];
            for (let i = 0; i < 20; i++) {
                const teacherId = i === 0 ? 'teacher-demo' : `teacher-${i + 1}`;
                await user(teacherId, names[i], i === 0 ? 'teacher@teachmatch.local' : `teacher${i + 1}@teachmatch.local`, 'TEACHER');
                const subject = titles[i % 10][1];
                await query('INSERT INTO teacher_profiles(user_id,phone,headline,summary,province,subject_id,level,years,license,license_expires,university,degree,major,experience,skills,preferred_provinces,expected_salary,discoverable,open_to_work,updated_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,1,1,$18)', [teacherId, '080000' + String(i).padStart(4, '0'), `${titles[i % 10][0]} ผู้เชื่อในศักยภาพของนักเรียน`, 'มีความสุขกับการออกแบบบทเรียนที่เปิดโอกาสให้เด็กทุกคนได้เติบโต สนใจ Active Learning และการใช้เทคโนโลยีเพื่อการเรียนรู้', 'กรุงเทพมหานคร', subject, 'มัธยมศึกษาตอนต้น', i % 7, 'VALID', day(500).slice(0, 10), 'มหาวิทยาลัยตัวอย่าง', 'ปริญญาตรี', subject === 'math' ? 'คณิตศาสตร์ศึกษา' : 'ศึกษาศาสตร์', 'โรงเรียนตัวอย่าง • ครูประจำชั้นและครูผู้สอน\nจัดการเรียนรู้และดูแลนักเรียนอย่างใกล้ชิด', JSON.stringify(['การออกแบบการเรียนรู้', 'Google Classroom', 'Active Learning']), JSON.stringify(['กรุงเทพมหานคร', 'นนทบุรี', 'ปทุมธานี']), 25000 + i % 5 * 3000, now()]);
                const profile = (await query('SELECT * FROM teacher_profiles WHERE user_id=$1', [teacherId]))[0];
                const job = jobs[i % 27];
                const applicationId = `application-${i + 1}`;
                const status = statuses[i % statuses.length];
                const fields = JSON.parse((await query<{
                    fields: string;
                }>('SELECT fields FROM form_versions WHERE id=$1', [job.formId]))[0].fields);
                await query('INSERT INTO applications(id,job_id,teacher_id,school_id,status,snapshot,answers,form_version_id,created_at,updated_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)', [applicationId, job.id, teacherId, job.schoolId, status, JSON.stringify({ name: names[i], email: i === 0 ? 'teacher@teachmatch.local' : `teacher${i + 1}@teachmatch.local`, profile, fields, job: { title: job.title }, consent_at: day(-3) }), JSON.stringify({ motivation: 'ต้องการพัฒนาการเรียนรู้และเติบโตไปพร้อมกับโรงเรียน', start: 'ภายใน 30 วัน' }), job.formId, day(-3), day(-1)]);
                await query('INSERT INTO application_history(id,application_id,actor_id,status,message,created_at) VALUES($1,$2,$3,$4,$5,$6)', [id(), applicationId, teacherId, 'SUBMITTED', 'ส่งใบสมัครแล้ว', day(-3)]);
                if (status !== 'SUBMITTED')
                    await query('INSERT INTO application_history(id,application_id,actor_id,status,message,created_at) VALUES($1,$2,$3,$4,$5,$6)', [id(), applicationId, 'school-demo', status, 'สถานะตัวอย่างสำหรับทดลองระบบ', day(-1)]);
                if (['INTERVIEW_SCHEDULED', 'INTERVIEW_COMPLETED'].includes(status))
                    await query('INSERT INTO interviews(id,application_id,starts_at,mode,location,details,status,created_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8)', [id(), applicationId, status === 'INTERVIEW_COMPLETED' ? day(-1) : day(3), 'ONLINE', 'https://meet.example.com/demo', 'เตรียมแผนการสอนตัวอย่าง 1 เรื่อง (นัดสมมติ)', status === 'INTERVIEW_COMPLETED' ? 'COMPLETED' : 'SCHEDULED', now()]);
                await query('INSERT INTO notifications(id,user_id,title,body,href,created_at) VALUES($1,$2,$3,$4,$5,$6)', [id(), teacherId, 'ยินดีต้อนรับสู่ TeachMatch', 'เริ่มต้นด้วยการตรวจสอบโปรไฟล์และค้นหางานที่เหมาะกับคุณ', '/teacher/profile', now()]);
            }
            // Additional teacher-demo applications show a useful tracking dashboard.
            for (const [index, status] of [[10, 'SUBMITTED'], [11, 'INTERVIEW_SCHEDULED']] as const) {
                const job = jobs[index];
                const appId = id();
                const profile = (await query('SELECT * FROM teacher_profiles WHERE user_id=$1', ['teacher-demo']))[0];
                await query('INSERT INTO applications(id,job_id,teacher_id,school_id,status,snapshot,answers,form_version_id,created_at,updated_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$9)', [appId, job.id, 'teacher-demo', job.schoolId, status, JSON.stringify({ name: names[0], profile, fields: [] }), JSON.stringify({}), job.formId, day(-2)]);
                await query('INSERT INTO application_history(id,application_id,actor_id,status,message,created_at) VALUES($1,$2,$3,$4,$5,$6)', [id(), appId, 'teacher-demo', status, 'ข้อมูลทดลอง', day(-2)]);
                if (status === 'INTERVIEW_SCHEDULED')
                    await query('INSERT INTO interviews(id,application_id,starts_at,mode,location,details,created_at) VALUES($1,$2,$3,$4,$5,$6,$7)', [id(), appId, day(2), 'ONLINE', 'https://meet.example.com/demo', 'ทดลองการตอบรับนัดสัมภาษณ์', now()]);
            }
            await query('INSERT INTO saved_jobs(user_id,job_id,created_at) VALUES($1,$2,$3)', ['teacher-demo', 'job-4', now()]);
            await query("UPDATE job_posts SET status='CLOSED' WHERE vacancies<=(SELECT COUNT(*) FROM applications a WHERE a.job_id=job_posts.id AND a.status='HIRED')");
            const proofId = id();
            const proofKey = '00000000-0000-4000-8000-000000000010';
            const proofBytes = demoPdf();
            await writeFile(path.join(documentsPath, proofKey), proofBytes, { mode: 0o600 });
            await query('INSERT INTO documents(id,owner_id,name,storage_key,mime,size,created_at) VALUES($1,$2,$3,$4,$5,$6,$7)', [proofId, 'school-owner-10', 'demo-school-proof.pdf', proofKey, 'application/pdf', proofBytes.length, now()]);
            await query('INSERT INTO school_verifications(id,school_id,submitted_by,evidence_id,note,created_at) VALUES($1,$2,$3,$4,$5,$6)', [id(), 'school-10', 'school-owner-10', proofId, 'หลักฐานจำลองสำหรับทดสอบการอนุมัติ ไม่มีผลทางกฎหมาย', now()]);
            await query('INSERT INTO notifications(id,user_id,title,body,href,created_at) VALUES($1,$2,$3,$4,$5,$6)', [id(), 'school-demo', 'มีผู้สมัครใหม่', 'เปิดดูผู้สมัครและเริ่มต้นคัดเลือกได้เลย', '/school/applicants', now()]);
            await query('INSERT INTO audit_logs(id,actor_id,action,entity_id,detail,created_at) VALUES($1,$2,$3,$4,$5,$6)', [id(), 'admin-demo', 'DEMO_SEEDED', 'system', '10 fictional schools, 30 jobs, 20 teachers', now()]);
        });
        console.log('Seeded 10 fictional schools, 30 jobs, 20 teachers and demo applications. Password: TeachMatch!2026');
    }
}
finally {
    await closeDatabase();
}
