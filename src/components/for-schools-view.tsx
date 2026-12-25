import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { menuFor } from '@/lib/navigation';
import type { Role } from '@/lib/types';
import { ButtonLink } from './ui';
import { CheckScene, DecideScene, InboxScene, MorningScene, OpeningScene, PostScene, SceneAnchors, SchoolMap, ScoreScene } from './for-schools-scenes';

const steps = [
    { title: 'สร้างบัญชีโรงเรียน', description: 'กรอกข้อมูลและแนะนำตัวตนของโรงเรียน' },
    { title: 'ส่งเอกสารตรวจสอบ', description: 'แอดมินตรวจสอบก่อนอนุญาตให้เผยแพร่' },
    { title: 'เปิดรับสมัคร', description: 'สร้างประกาศและดูแลทุกใบสมัครในพื้นที่เดียว' },
];

/** One classroom without a teacher, from the evening it stands dark to the first morning with its teacher. The scenes
 *  follow each other as finished pictures; `.fs-*` in globals.css lets the scroll play them. */
export function ForSchoolsView({ viewer }: { viewer?: Role }) {
    const { home, homeLabel, label } = menuFor(viewer);
    // Whoever has an account goes to their own pages; only a visitor is asked to make one.
    const start = viewer ? { href: home, label: homeLabel } : { href: '/register?role=SCHOOL', label: 'ลงทะเบียนโรงเรียน' };
    return <>
        <div className="fs-tour"><SceneAnchors/><div className="fs-stage" suppressHydrationWarning>
            <OpeningScene/>
            <PostScene/>
            <CheckScene/>
            <InboxScene/>
            <ScoreScene/>
            <DecideScene/>
            <MorningScene/>
            <div className="fs-bar"><ButtonLink href={start.href} variant="gold" className="fs-cta">
                {start.label}<ArrowRight size={18} aria-hidden="true"/>
                {/* The same words on green, for the light of the morning. */}
                <span className="fs-cta-morning" aria-hidden="true">{start.label}<ArrowRight size={18}/></span>
            </ButtonLink><SchoolMap/></div>
        </div></div>

        <section className="container steps-section fs-start" aria-labelledby="fs-start-title">
            <div className="steps-intro">
                <h2 id="fs-start-title">เริ่มเปิดรับครูคนต่อไปของคุณ</h2>
                {viewer && viewer !== 'SCHOOL' && <p className="muted">ตอนนี้คุณใช้{label}อยู่ ถ้าจะลงทะเบียนโรงเรียน <span className="nowrap">ให้ออกจากระบบก่อน</span></p>}
                <ButtonLink href={start.href}>{start.label}<ArrowRight size={18} aria-hidden="true"/></ButtonLink>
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
