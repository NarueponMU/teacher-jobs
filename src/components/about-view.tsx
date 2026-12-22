import type { CSSProperties, ReactNode } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { ButtonLink } from './ui';
import { Reveal } from './reveal';
import type { weights } from '@/services/matching';

/** Short names for the criteria the score uses; a new one in `weights` must be named here too. */
const used: Record<keyof typeof weights, string> = {
    subject: 'กลุ่มสาระ', qualification: 'คุณวุฒิ', location: 'พื้นที่', experience: 'ประสบการณ์', salary: 'เงินเดือน', level: 'ระดับชั้น', skills: 'ทักษะ',
};
/** Never used, each with the pen stroke that crosses it out. */
const unused = [['เพศ', 'M2 13C30 7 60 14 98 6'], ['อายุ', 'M2 7C35 14 65 5 98 12'], ['ศาสนา', 'M2 12C40 5 70 13 98 7'], ['รูปลักษณ์', 'M2 8C30 13 70 6 98 12']];
const windowColumns = [34, 66, 98, 130, 250, 282, 314, 346];

function Tree({ light, dark }: { light: string; dark: string }) {
    return <svg viewBox="0 0 60 90"><path d="M27 90V50h6v40z" fill="#6d5434"/><path d="M30 2c14 0 18 10 17 17 9 3 12 12 8 20-4 9-14 12-25 12S9 48 5 39c-4-8-1-17 8-20C12 12 16 2 30 2z" fill={light}/><path d="M30 2c14 0 18 10 17 17 9 3 12 12 8 20-4 9-14 12-25 12z" fill={dark}/></svg>;
}
function School() {
    return <svg viewBox="0 0 400 210">
        <path d="M20 210V84h360v126z" fill="#fbf7ec"/><path d="M4 88 40 48h320l36 40z" fill="#b5533c"/><path d="M146 88 200 34l54 54z" fill="#c9654b"/>
        <path d="M160 84h80v126h-80z" fill="#f1e6cc"/><circle cx="200" cy="72" r="10" fill="#fff"/><path d="M200 66v6l4 3" stroke="#103c30" strokeWidth="2" fill="none"/>
        <path d="M20 143h140v7H20zM240 143h140v7H240z" fill="#c4a367"/>
        {windowColumns.flatMap(x => [104, 166].map(y => <g key={`${x}-${y}`}><rect x={x} y={y} width="20" height="22" fill="#1e5543"/><path d={`M${x + 10} ${y}v22M${x} ${y + 11}h20`} stroke="#f7f8f5" strokeWidth="1.6"/></g>))}
        <rect x="172" y="100" width="56" height="16" fill="#103c30"/><text x="200" y="112" textAnchor="middle" fontSize="11" fill="#fff">โรงเรียน</text>
        <path d="M182 210v-56h36v56z" fill="#103c30"/><path d="M200 154v56" stroke="#e0c58f" strokeWidth="1.5"/>
    </svg>;
}
function Flag() {
    return <svg viewBox="0 0 60 180"><path d="M8 0h4v180H8z" fill="#fff"/><g transform="translate(12 6)"><path fill="#a51931" d="M0 0h46v30H0z"/><path fill="#f4f5f8" d="M0 5h46v20H0z"/><path fill="#2d2a4a" d="M0 10h46v10H0z"/></g></svg>;
}
function Teacher() {
    return <svg viewBox="0 0 60 130"><circle cx="30" cy="16" r="12" fill="#d9a679"/><path d="M17 18c-4-20 30-20 26 0 2 10 2 16-1 20l-3-18c-8 0-14-2-17-6l-2 24c-4-4-4-12-3-20z" fill="#2a201a"/><path d="M14 34c4-5 28-5 32 0l4 40H10z" fill="#1e5543"/><path d="M12 72h36l5 34H7z" fill="#103c30"/><path d="M19 106h7v22h-7zM34 106h7v22h-7z" fill="#d9a679"/><path d="m44 40 13 28" stroke="#1e5543" strokeWidth="8" strokeLinecap="round"/><path d="M50 68h16v18H50z" fill="#c4a367"/></svg>;
}
function Host() {
    return <svg viewBox="0 0 60 130"><circle cx="30" cy="16" r="12" fill="#d9a679"/><path d="M18 14c0-16 25-15 24 0-6-5-16-5-24 0z" fill="#2a201a"/><path d="M14 34c4-5 28-5 32 0l4 40H10z" fill="#c4a367"/><path d="M14 72h32l-2 56H33l-3-40-3 40H16z" fill="#34433d"/><path d="M16 40 3 66" stroke="#c4a367" strokeWidth="8" strokeLinecap="round"/></svg>;
}
/** The rosette's edge: 16 points around a circle. */
const rosette = Array.from({ length: 32 }, (_, i) => {
    const angle = i * Math.PI / 16, r = i % 2 ? 42 : 48;
    return `${(50 + r * Math.cos(angle)).toFixed(1)} ${(50 + r * Math.sin(angle)).toFixed(1)}`;
}).join(' ');
function Seal() {
    return <svg className="about-seal" viewBox="0 0 100 130" aria-hidden="true"><path d="M32 78 22 128l28-14 28 14-10-50z" fill="#a51931"/><polygon points={rosette} fill="#c4a367"/><circle cx="50" cy="50" r="34" fill="#f7f8f5"/><path d="m34 51 11 12 22-26" fill="none" stroke="#103c30" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}

/** A paper cut-out hinged on the page. `x` is its left edge, `y` where it stands, `w` and `h` its size, all in book
 *  units (the open book is 100 wide and 62 tall). `walk` is how far to the side it starts before it walks in. */
function PopUp({ x, y, w, h, k = 0, walk, className = '', children }: { x: number; y: number; w: number; h: number; k?: number; walk?: number; className?: string; children: ReactNode }) {
    const place = { '--x': x, '--y': y, '--w': w, '--h': h, '--k': k, '--walk': walk ?? 0 } as CSSProperties;
    const walks = walk === undefined ? '' : ' about-walks';
    return <><span className={`about-shade${walks}`} style={place}/><span className={`about-pop${walks} ${className}`} style={place}>{children}</span></>;
}
const Word = () => <span className="about-word"><b>รู้จักกัน</b></span>;

/** Two halves of a word slide together, the page they are printed on tips back into an open book, its leaf turns,
 *  and a school stands up where a teacher and a school meet. Decoration: the heading beside it says the same. */
function Book() {
    return <div className="about-scene" aria-hidden="true"><div className="about-book">
        <span className="about-cover"/>
        <span className="about-page about-top about-half about-teachers"><Word/></span>
        <span className="about-page about-bottom about-ground"><svg viewBox="0 0 100 31"><path d="M44 0h12l12 31H32z" fill="#f7efdc"/></svg></span>
        <span className="about-leaf">
            <span className="about-page about-half about-schools"><Word/></span>
            <span className="about-page about-back about-lawn"/>
        </span>
        <PopUp x={3} y={14} w={15} h={23}><Tree light="#5f9a72" dark="#4d8762"/></PopUp>
        <PopUp x={82} y={14} w={15} h={23} k={1}><Tree light="#5f9a72" dark="#4d8762"/></PopUp>
        <PopUp x={16} y={30} w={68} h={36} k={2} className="about-school"><School/></PopUp>
        <PopUp x={4} y={42} w={12} h={18} k={3}><Tree light="#3f7d5b" dark="#2f6a4b"/></PopUp>
        <PopUp x={85} y={42} w={10.5} h={31} k={4}><Flag/></PopUp>
        <PopUp x={38} y={53} w={9.6} h={20.8} walk={-30}><Teacher/></PopUp>
        <PopUp x={52} y={53} w={9.6} h={20.8} walk={30}><Host/></PopUp>
    </div></div>;
}

export function AboutView() {
    return <>
        <div className="about-stage">
            <Book/>
            <p className="about-lead" aria-hidden="true">โอกาสที่ดี เริ่มต้นจากการ</p>
            <div className="container about-hero"><div className="about-copy">
                <h1><span className="nowrap">โอกาสที่ดี เริ่มต้น</span><span className="nowrap">จากการรู้จักกัน</span></h1>
                <p>TeachMatch เป็นพื้นที่ให้คุณครูกับโรงเรียนในประเทศไทยได้รู้จักกันก่อนตัดสินใจ ครูเจองานที่ตรงกับตัวเอง โรงเรียนรับสมัครได้เป็นขั้นตอน</p>
                <ButtonLink href="/jobs">สำรวจตำแหน่งงาน<ArrowRight size={16} aria-hidden="true"/></ButtonLink>
            </div></div>
        </div>
        <div className="container about-why">
            <section>
                <Reveal className="about-stand"><div className="about-paper about-score">
                    <h3>สิ่งที่ใช้คิดคะแนน</h3>
                    <ul className="about-used">{Object.entries(used).map(([key, name]) => <li key={key}><Check size={18} strokeWidth={3} aria-hidden="true"/>{name}</li>)}</ul>
                    <h3>สิ่งที่ไม่ใช้</h3>
                    <ul className="about-unused">{unused.map(([name, stroke], k) => <li key={name} style={{ '--k': k } as CSSProperties}>{name}<svg viewBox="0 0 100 20" preserveAspectRatio="none" aria-hidden="true"><path d={stroke} pathLength="1"/></svg></li>)}</ul>
                </div></Reveal>
                <h2>เราดูที่ความสามารถ</h2>
                <p>ทุกคะแนนแนะนำงานบอกเหตุผลได้ และไม่มีใครถูกปฏิเสธอัตโนมัติเพราะคะแนน</p>
            </section>
            <section>
                <Reveal className="about-stand"><div className="about-paper about-notice">
                    <h3>ประกาศรับสมัคร</h3>
                    <strong>ครูคณิตศาสตร์</strong>
                    <span>โรงเรียนตัวอย่าง จังหวัดเชียงใหม่</span>
                    <i/><i/><i/>
                    <Seal/>
                    <em>ข้อมูลโรงเรียน<br/>ผ่านการตรวจสอบ</em>
                </div></Reveal>
                <h2>เราตรวจโรงเรียนก่อน</h2>
                <p>ผู้ดูแลตรวจข้อมูลโรงเรียนก่อนลงประกาศ ตรานี้ยืนยันเฉพาะข้อมูล ไม่ใช่การรับรองคุณภาพหรือผลการจ้างงาน</p>
            </section>
            <p className="about-note">ตอนนี้ TeachMatch ยังเป็นต้นแบบ โรงเรียน ผู้ใช้งาน และประกาศตัวอย่างเป็นข้อมูลสมมติทั้งหมด ยังไม่ใช่บริการจัดหางานสาธารณะ</p>
        </div>
    </>;
}
