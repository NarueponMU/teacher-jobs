import { NextRequest, NextResponse } from 'next/server';
import { z, ZodError } from 'zod';
import { query, transaction, now } from '@/lib/db';
import { AppError, assert } from '@/lib/errors';
import { currentUser } from '@/lib/session';
import { clientKey } from '@/lib/client-ip';
import { login, register, tokenHash, rateLimit } from '@/services/auth';
import { saveProfile, saveSchool, submitVerification, saveJob, setJobStatus, askForReview, adminAction } from '@/services/organizations';
import { applyToJob, setApplicationStatus, scheduleInterview, respondInterview, addNote, inviteToApply } from '@/services/applications';
import { uploadDocument, downloadDocument } from '@/services/documents';
import { MAX_PDF_BYTES } from '@/lib/document-limits';
import { getJob, getSchool } from '@/repositories';
import { asksForPapers, isJobPublic } from '@/services/rules';
import type { ApplicationStatus } from '@/lib/types';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
type Context = {
    params: Promise<{
        path: string[];
    }>;
};
const sessionOptions = { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax' as const, path: '/', maxAge: 7 * 86400 };
const validationLabels: Record<string, string> = { name: 'ชื่อ', email: 'อีเมล', password: 'รหัสผ่าน', phone: 'เบอร์โทรศัพท์', province: 'จังหวัด', subject_id: 'กลุ่มสาระ', level: 'ระดับชั้น', degree: 'คุณวุฒิ', years: 'ประสบการณ์', university: 'สถาบันการศึกษา', preferred_provinces: 'จังหวัดที่สนใจ', salary_min: 'เงินเดือนขั้นต่ำ', salary_max: 'เงินเดือนสูงสุด', opens_at: 'วันเปิดรับ', closes_at: 'วันปิดรับ', fields: 'คำถามเพิ่มเติม', portfolio_url: 'ลิงก์ Portfolio', website: 'เว็บไซต์', consent: 'การยอมรับเงื่อนไข', starts_at: 'วันและเวลาสัมภาษณ์', location: 'สถานที่หรือลิงก์ประชุม' };
function errorResponse(error: unknown) {
    if (error instanceof ZodError)
        return NextResponse.json({ error: error.issues.map(i => i.code === 'custom' ? i.message : 'กรุณาตรวจสอบข้อมูลในช่อง ' + (validationLabels[String(i.path[0])] || 'แบบฟอร์ม')).slice(0, 4).join(' · ') }, { status: 400 });
    if (error instanceof AppError)
        return NextResponse.json({ error: error.message }, { status: error.status });
    console.error('[TeachMatch API]', error instanceof Error ? error.message : 'Unknown error');
    return NextResponse.json({ error: 'ระบบไม่สามารถทำรายการได้ กรุณาลองใหม่หรือตรวจสอบการเชื่อมต่อฐานข้อมูล' }, { status: 503 });
}
async function boundedBody(request: NextRequest, max: number) {
    const reader = request.body?.getReader();
    assert(reader, 'ไม่พบข้อมูล');
    const parts: Uint8Array[] = [];
    let size = 0;
    while (true) {
        const { done, value } = await reader.read();
        if (done)
            break;
        size += value.byteLength;
        if (size > max) {
            await reader.cancel();
            throw new AppError('ข้อมูลมีขนาดใหญ่เกินไป', 413);
        }
        parts.push(value);
    }
    const body = new Uint8Array(size);
    let offset = 0;
    for (const part of parts) {
        body.set(part, offset);
        offset += part.length;
    }
    return body;
}
export async function GET(request: NextRequest, context: Context) {
    try {
        const path = (await context.params).path.join('/');
        if (path === 'health') {
            try {
                await query('SELECT id FROM subjects LIMIT 1');
                return NextResponse.json({ status: 'ok', database: process.env.DATABASE_DRIVER === 'sqlite' ? 'sqlite-demo' : 'postgresql' });
            }
            catch {
                return NextResponse.json({ status: 'unavailable' }, { status: 503 });
            }
        }
        const user = await currentUser();
        assert(user, 'กรุณาเข้าสู่ระบบ', 401);
        if (path === 'me')
            return NextResponse.json({ user });
        if (path.startsWith('documents/')) {
            const { document, bytes } = await downloadDocument(user, path.split('/')[1]);
            return new NextResponse(new Uint8Array(bytes), { headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="document.pdf"; filename*=UTF-8''${encodeURIComponent(document.name)}`, 'Cache-Control': 'private, no-store', 'Content-Security-Policy': "sandbox; default-src 'none'" } });
        }
        throw new AppError('ไม่พบข้อมูล', 404);
    }
    catch (error) {
        return errorResponse(error);
    }
}
export async function POST(request: NextRequest, context: Context) {
    try {
        const allowed = new Set<string>();
        if (process.env.APP_URL) allowed.add(process.env.APP_URL);
        if (process.env.VERCEL === '1') {
            for (const host of [process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL, process.env.VERCEL_ENV === 'production' ? process.env.VERCEL_PROJECT_PRODUCTION_URL : undefined]) {
                if (host) allowed.add(`https://${host}`);
            }
        } else {
            if (!process.env.APP_URL) allowed.add('http://localhost:3100');
            if (process.env.NODE_ENV === 'development') allowed.add('http://127.0.0.1:3100');
        }
        assert(allowed.has(request.headers.get('origin') || ''), 'ไม่อนุญาตคำขอจากเว็บไซต์นี้', 403);
        const route = (await context.params).path.join('/');
        if (route === 'documents') {
            const user = await currentUser();
            assert(user, 'กรุณาเข้าสู่ระบบ', 401);
            await rateLimit('upload:' + user.id, 20, 60);
            const bytes = await boundedBody(request, MAX_PDF_BYTES + 256 * 1024);
            const form = await new Request(request.url, { method: 'POST', headers: { 'Content-Type': request.headers.get('content-type') || '' }, body: bytes }).formData();
            const file = form.get('file');
            assert(file instanceof File, 'กรุณาเลือกไฟล์');
            return NextResponse.json(await uploadDocument(user, file));
        }
        const raw = new TextDecoder().decode(await boundedBody(request, 128 * 1024));
        let body: unknown;
        try {
            body = JSON.parse(raw);
        }
        catch {
            throw new AppError('ข้อมูลไม่ถูกต้อง');
        }
        if (route === 'auth/login' || route === 'auth/register') {
            // The page turns signed-in people away, but a form left open in another tab still arrives here.
            assert(route === 'auth/login' || !await currentUser(), 'คุณเข้าสู่ระบบอยู่แล้ว ออกจากระบบก่อน จึงจะสร้างบัญชีใหม่ได้', 409);
            const client = clientKey(request.headers);
            const result = route === 'auth/login' ? await login(body, client) : await register(body, client);
            const response = NextResponse.json({ user: result.user, redirect: result.user?.role === 'TEACHER' ? '/teacher' : result.user?.role === 'SCHOOL' ? '/school' : '/admin' });
            response.cookies.set('tm_session', result.token, sessionOptions);
            response.headers.set('Cache-Control', 'no-store');
            return response;
        }
        const user = await currentUser();
        assert(user, 'กรุณาเข้าสู่ระบบ', 401);
        await rateLimit('mutation:' + user.id, 120, 1);
        const data = z.record(z.string(), z.unknown()).parse(body);
        const string = (key: string) => z.string().max(12000).parse(data[key]);
        if (route === 'auth/logout') {
            const token = request.cookies.get('tm_session')?.value;
            if (token)
                await query('DELETE FROM sessions WHERE id=$1', [tokenHash(token)]);
            const response = NextResponse.json({ redirect: '/' });
            response.cookies.set('tm_session', '', { ...sessionOptions, maxAge: 0 });
            return response;
        }
        if (route === 'profile') {
            await saveProfile(user, data);
            return NextResponse.json({ redirect: '/teacher/profile', message: 'บันทึกโปรไฟล์แล้ว' });
        }
        if (route === 'schools') {
            const schoolId = await saveSchool(user, data, typeof data.id === 'string' ? data.id : undefined);
            const school = await getSchool(schoolId);
            return NextResponse.json({ id: schoolId, redirect: school && asksForPapers(school) ? '/school/verification' : undefined, message: 'บันทึกข้อมูลโรงเรียนแล้ว' });
        }
        if (route === 'schools/verification') {
            await submitVerification(user, string('school_id'), string('evidence_id'), typeof data.note === 'string' ? data.note : '');
            return NextResponse.json({ message: 'ส่งข้อมูลให้แอดมินตรวจสอบแล้ว' });
        }
        if (route === 'jobs') {
            const jobId = await saveJob(user, data, typeof data.id === 'string' ? data.id : undefined);
            return NextResponse.json({ id: jobId, redirect: '/school/jobs', message: 'บันทึกฉบับร่างแล้ว' });
        }
        if (route === 'jobs/status') {
            await setJobStatus(user, string('id'), string('status'));
            return NextResponse.json({ message: 'อัปเดตสถานะประกาศแล้ว' });
        }
        if (route === 'jobs/review') {
            await askForReview(user, string('id'), string('note'));
            return NextResponse.json({ message: 'ส่งให้ทีมงานตรวจอีกครั้งแล้ว' });
        }
        if (route === 'applications') {
            const appId = await applyToJob(user, data);
            return NextResponse.json({ id: appId, redirect: `/teacher/applications/${appId}` });
        }
        if (route === 'applications/status') {
            await setApplicationStatus(user, string('id'), string('status') as ApplicationStatus);
            return NextResponse.json({ message: 'อัปเดตสถานะใบสมัครแล้ว' });
        }
        if (route === 'applications/notes') {
            await addNote(user, string('id'), string('body'));
            return NextResponse.json({ message: 'เพิ่มบันทึกภายในแล้ว' });
        }
        if (route === 'candidates/invite') {
            await inviteToApply(user, string('job_id'), string('teacher_id'));
            return NextResponse.json({ message: 'ส่งคำชวนแล้ว' });
        }
        if (route === 'interviews') {
            await scheduleInterview(user, data);
            return NextResponse.json({ message: 'ส่งนัดสัมภาษณ์แล้ว' });
        }
        if (route === 'interviews/respond') {
            await respondInterview(user, string('id'), string('status'));
            return NextResponse.json({ message: 'อัปเดตนัดสัมภาษณ์แล้ว' });
        }
        if (route === 'saved') {
            assert(user.role === 'TEACHER', 'สำหรับครูเท่านั้น', 403);
            const jobId = string('id');
            const job = await getJob(jobId);
            assert(job && isJobPublic(job), 'ไม่พบงาน', 404);
            await transaction(async () => {
                const saved = await query('SELECT job_id FROM saved_jobs WHERE user_id=$1 AND job_id=$2', [user.id, jobId]);
                // `saved: true` only ever saves, for a job picked before signing in; without it the button toggles.
                if (saved.length && data.saved !== true)
                    await query('DELETE FROM saved_jobs WHERE user_id=$1 AND job_id=$2', [user.id, jobId]);
                else if (!saved.length)
                    await query('INSERT INTO saved_jobs(user_id,job_id,created_at) VALUES($1,$2,$3) ON CONFLICT(user_id,job_id) DO NOTHING', [user.id, jobId, now()]);
            });
            return NextResponse.json({ message: 'อัปเดตงานที่บันทึกแล้ว' });
        }
        if (route === 'notifications/read') {
            if (typeof data.id === 'string')
                await query('UPDATE notifications SET is_read=1 WHERE id=$1 AND user_id=$2', [data.id, user.id]);
            else
                await query('UPDATE notifications SET is_read=1 WHERE user_id=$1', [user.id]);
            return NextResponse.json({ message: 'อ่านการแจ้งเตือนแล้ว' });
        }
        if (route === 'admin') {
            await adminAction(user, { action: string('action'), id: string('id'), note: typeof data.note === 'string' ? data.note : undefined, submission: typeof data.submission === 'string' ? data.submission : undefined });
            return NextResponse.json({ message: 'ดำเนินการเรียบร้อยแล้ว' });
        }
        throw new AppError('ไม่พบคำสั่งนี้', 404);
    }
    catch (error) {
        return errorResponse(error);
    }
}
