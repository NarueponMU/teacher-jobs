import type { CSSProperties, ReactNode } from 'react';
import { ArrowRight, Check, CheckCircle2, LockKeyhole, ShieldCheck } from 'lucide-react';
import { ButtonLink, SchoolLogo } from './ui';
import { applicationLabels, jobLabels, verificationLabels } from '@/messages/th';
import { salary } from '@/lib/format';
import { featured, sampleApplicants, sampleJob, sampleSkills } from '@/lib/for-schools-sample';

const registerHref = '/register?role=SCHOOL';
/** Position in a sequence: the scroll plays the items one after another. */
const order = (k: number) => ({ '--k': k }) as CSSProperties;

const draftFields = [
    ['ตำแหน่ง', sampleJob.title],
    ['ระดับชั้น', sampleJob.level],
    ['คุณวุฒิ', `${sampleJob.min_degree} มีใบอนุญาตครู`],
    ['ประสบการณ์', `อย่างน้อย ${sampleJob.min_years} ปี`],
    ['เงินเดือน', salary(sampleJob.salary_min, sampleJob.salary_max)],
    ['ทักษะ', sampleSkills.slice(0, 3).join(', ') + ` และอีก ${sampleSkills.length - 3}`],
];
const decisions = [
    { status: 'UNDER_REVIEW', detail: 'เปิดอ่านใบสมัครและเอกสาร' },
    { status: 'SHORTLISTED', detail: 'ทีมเลือกคนที่อยากคุยด้วย' },
    { status: 'INTERVIEW_SCHEDULED', detail: 'ส่งวันเวลา ครูตอบรับหรือขอเลื่อนได้' },
    { status: 'OFFERED', detail: 'บันทึกผลสัมภาษณ์ แล้วเสนอตำแหน่ง' },
    { status: 'HIRED', detail: 'ประกาศปิดเองเมื่อรับครบจำนวน' },
];
const steps = [
    { title: 'สร้างบัญชีโรงเรียน', description: 'กรอกข้อมูลและแนะนำตัวตนของโรงเรียน' },
    { title: 'ส่งเอกสารตรวจสอบ', description: 'แอดมินตรวจสอบก่อนอนุญาตให้เผยแพร่' },
    { title: 'เปิดรับสมัคร', description: 'สร้างประกาศและดูแลทุกใบสมัครในพื้นที่เดียว' },
];

/** The product's window. Each part of the story has its own, all the same size, so on a desktop they read as
 *  one window whose content changes. */
function Window({ title, children }: { title: string; children: ReactNode }) {
    return <div className="fs-window">
        <div className="fs-bar">
            <SchoolLogo school={sampleJob}/>
            <span className="fs-bar-title"><b>{title}</b><small>{sampleJob.school_name}</small></span>
            <span className="fs-sample">ข้อมูลตัวอย่าง</span>
        </div>
        <div className="fs-screen">{children}</div>
    </div>;
}

/** A status that changes as the story passes it. The earlier value is decoration: only the current one is read out. */
function Turn({ from, to, icon }: { from: string; to: string; icon?: ReactNode }) {
    return <span className="fs-turn"><span className="fs-turn-from" aria-hidden="true">{from}</span><span className="fs-turn-to">{icon}{to}</span></span>;
}

export function ForSchoolsView() {
    return <>
        <div className="fs-tour"><div className="fs-stage"><div className="container fs-acts">
            <section className="fs-act fs-draft">
                <div className="fs-copy">
                    <h1>ทีมครูที่ดี <span className="nowrap">เริ่มจากโอกาส</span><span className="nowrap">ที่คุณเปิด</span></h1>
                    <p>ลงประกาศ คัดกรองใบสมัคร นัดสัมภาษณ์ และบันทึกผลการจ้างงานได้ในที่เดียว</p>
                    <ButtonLink href={registerHref} variant="gold" className="fs-cta">ลงทะเบียนโรงเรียน<ArrowRight size={18} aria-hidden="true"/></ButtonLink>
                </div>
                <Window title="สร้างประกาศงาน">
                    <dl className="fs-fields">
                        {draftFields.map(([label, value], k) => <div key={label} style={order(k)}><dt>{label}</dt><dd>{value}</dd></div>)}
                    </dl>
                    <p className="fs-foot"><span className="fs-chip">{jobLabels.DRAFT}</span>เพิ่มคำถามเฉพาะตำแหน่งได้</p>
                </Window>
            </section>

            <section className="fs-act fs-verify">
                <div className="fs-copy">
                    <h2>ตรวจสอบโรงเรียนก่อน ประกาศจึงน่าเชื่อถือ</h2>
                    <p>ครูเห็นเฉพาะโรงเรียนที่ผ่านการยืนยัน ระหว่างรอผล คุณเตรียมโปรไฟล์และร่างประกาศไว้ได้เลย</p>
                </div>
                <Window title="การยืนยันโรงเรียน">
                    <div className="fs-seal">
                        <span className="fs-seal-mark" aria-hidden="true"><ShieldCheck size={44} strokeWidth={1.6}/></span>
                        <Turn from={verificationLabels.PENDING} to={verificationLabels.VERIFIED}/>
                    </div>
                    <ul className="fs-list">
                        <li><Check size={18} aria-hidden="true"/><span>โปรไฟล์โรงเรียน</span><b>ครบแล้ว</b></li>
                        <li><Check size={18} aria-hidden="true"/><span>เอกสารยืนยันโรงเรียน</span><b>ส่งแล้ว</b></li>
                        <li><Check size={18} aria-hidden="true"/><span>ประกาศ {sampleJob.title}</span><Turn from={jobLabels.DRAFT} to={jobLabels.PUBLISHED}/></li>
                    </ul>
                </Window>
            </section>

            <section className="fs-act fs-inbox">
                <div className="fs-copy">
                    <h2>ทุกใบสมัคร<span className="nowrap">อยู่ที่เดียว</span></h2>
                    <p>เรียงตามคะแนน กรองตามสถานะ แล้วเปิดดูรายละเอียด<span className="nowrap">ทีละคน</span></p>
                </div>
                <Window title={`ผู้สมัคร ${sampleJob.title}`}>
                    <ul className="fs-list fs-people">
                        {sampleApplicants.map((person, k) => <li key={person.name} style={order(k)} className={person.name === featured.name ? 'is-opened' : undefined}>
                            <span className="fs-person"><b>{person.name}</b><small>{person.note}, {person.profile.province}</small></span>
                            <span className="fs-person-score"><b>{person.match.score}</b><small>คะแนน</small></span>
                        </li>)}
                    </ul>
                </Window>
            </section>

            <section className="fs-act fs-score-act">
                <div className="fs-copy">
                    <h2>รู้ว่าได้คะแนน<span className="nowrap">เพราะอะไร</span> <span className="nowrap">และยังขาดอะไร</span></h2>
                    <p>ไม่ใช้เพศ อายุ ศาสนา หรือรูปลักษณ์ และไม่ปฏิเสธใครอัตโนมัติจากคะแนน</p>
                </div>
                <Window title={`ใบสมัครของ ${featured.name}`}>
                    <div className="fs-score">
                        <span className="sr-only">{featured.match.score} จาก 100 คะแนน</span>
                        <span className="fs-tally" aria-hidden="true">
                            <b>0</b>{featured.criteria.map((c, k) => <b key={c.key} style={order(k)}>{c.total}</b>)}
                        </span>
                        <span className="fs-of" aria-hidden="true">จาก 100 คะแนน</span>
                    </div>
                    <div className="fs-meter" aria-hidden="true">
                        {featured.criteria.map((c, k) => <span key={c.key} style={{ ...order(k), flexGrow: c.weight }}>
                            {c.points > 0 && <i style={{ flexGrow: c.points }}/>}
                            {c.points < c.weight && <i className="is-gap" style={{ flexGrow: c.weight - c.points }}/>}
                        </span>)}
                    </div>
                    <ul className="fs-criteria">
                        {featured.criteria.map((c, k) => <li key={c.key} data-points={c.points} style={order(k)} className={c.reason ? 'is-short' : undefined}>
                            <span>{c.label}{c.reason && <small>{c.reason}</small>}</span>
                            <b>{c.points}<small>/{c.weight}</small></b>
                        </li>)}
                    </ul>
                </Window>
            </section>

            <section className="fs-act fs-decide">
                <div className="fs-copy">
                    <h2>ทีมของคุณ<span className="nowrap">ตัดสินใจทุกขั้น</span></h2>
                    <p>เลื่อนสถานะเมื่อพร้อม ครูเห็นความคืบหน้า ส่วนบันทึกภายในเห็นเฉพาะทีม</p>
                </div>
                <Window title={`ความคืบหน้าของ ${featured.name}`}>
                    <ol className="fs-path">
                        {decisions.map((d, k) => <li key={d.status} style={order(k)}>
                            <span className="fs-path-mark" aria-hidden="true"><Check size={15} strokeWidth={3}/></span>
                            <span><b>{applicationLabels[d.status]}</b><small>{d.detail}</small></span>
                        </li>)}
                    </ol>
                    <p className="fs-foot"><LockKeyhole size={16} aria-hidden="true"/>บันทึกภายใน: สอนสาธิตดี เด็กกล้าถาม</p>
                </Window>
            </section>
        </div></div></div>

        <section className="container steps-section fs-start" aria-labelledby="fs-start-title">
            <div className="steps-intro">
                <h2 id="fs-start-title">เริ่มเปิดรับครูคนต่อไปของคุณ</h2>
                <ButtonLink href={registerHref}>ลงทะเบียนโรงเรียน<ArrowRight size={18} aria-hidden="true"/></ButtonLink>
            </div>
            <div>
                <ol className="steps">
                    {steps.map((step, index) => <li key={step.title}>
                        <span className="steps-marker" aria-hidden="true">{index + 1}</span>
                        <h3>{step.title}</h3>
                        <p>{step.description}</p>
                    </li>)}
                </ol>
                <p className="fs-note"><CheckCircle2 size={18} aria-hidden="true"/>ในต้นแบบนี้ การตรวจสอบดำเนินการโดยบัญชีแอดมินสำหรับทดสอบ</p>
            </div>
        </section>
    </>;
}
