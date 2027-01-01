import type { ApplicationView, JobView } from '@/lib/types';
import { salary } from '@/lib/format';
import { ActionButton } from './actions';
import { OfferArt } from './paper-art';

/** The school's offer, for the teacher to answer, and what follows once there is a yes. It stays the same region from one
 *  to the other, so whoever listens to the page hears the outcome. `problem` says why the offer cannot be taken up now,
 *  and `won` are the jobs the teacher already has, to be reminded of before taking another. */
export function OfferPanel({ application: { id, status, school_name: school, job_title: title }, job, problem, won }: { application: ApplicationView; job: JobView; problem?: string; won: ApplicationView[] }) {
    const accepted = status === 'HIRED';
    return <section className="offer" aria-label="ข้อเสนอจ้างงาน" aria-live="polite">
        <div className="offer-picture"><OfferArt accepted={accepted}/></div>
        {accepted ? <div>
            <h2>ยินดีด้วย คุณได้งานนี้แล้ว</h2>
            <p>{school}เห็นอีเมลและเบอร์โทรของคุณในใบสมัครนี้ ใช้ติดต่อเรื่องสัญญาและวันเริ่มงานได้เลย</p>
        </div> : <div>
            <h2>{school}เสนอจ้างคุณ</h2>
            {problem ? <p>{problem} จึงตอบรับข้อเสนอนี้ไม่ได้ในตอนนี้</p>
                : <p>ตำแหน่ง{title} {job.salary_min === null ? 'ประกาศไว้ว่าเงินเดือนตามตกลง' : `ประกาศไว้ที่ ${salary(job.salary_min, job.salary_max)} ต่อเดือน`} คุยเรื่องเงินเดือนและวันเริ่มงานกับโรงเรียนให้ชัดก่อนตอบรับ</p>}
            <div className="offer-actions">
                {!problem && <ActionButton endpoint="applications/status" data={{ id, status: 'HIRED' }} variant="primary" confirm={`${won.length ? `คุณได้งาน${won.map(other => `${other.job_title}ที่${other.school_name}`).join(' และ')}แล้ว ` : ''}ตอบรับข้อเสนอจาก${school}${won.length ? 'เพิ่มอีกงานไหม' : ''}? โรงเรียนจะได้รับแจ้งทันที และเปลี่ยนใจในระบบไม่ได้`}>ตอบรับข้อเสนอ</ActionButton>}
                <ActionButton endpoint="applications/status" data={{ id, status: 'OFFER_DECLINED' }} confirm={`ปฏิเสธข้อเสนอจาก${school}? โรงเรียนจะได้รับแจ้งทันที และเปลี่ยนใจในระบบไม่ได้`}>ปฏิเสธข้อเสนอ</ActionButton>
            </div>
        </div>}
    </section>;
}
