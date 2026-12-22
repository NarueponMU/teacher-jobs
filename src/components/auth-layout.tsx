import type { CSSProperties } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { AuthIllustration } from './auth-illustration';
import { Brand } from './ui';
import { DemoBanner } from './layouts';

const features = ['โปรไฟล์เดียว ใช้สมัครได้หลายโรงเรียน', 'ทุกประกาศมาจากโรงเรียนที่ผ่านการตรวจสอบ', 'เห็นสถานะใบสมัครทุกขั้น จนได้คำตอบ'];
/** Chalk dust drifting through the light: horizontal position, delay and duration in seconds. */
const dust = [['18%', 0, 16], ['31%', 5, 19], ['44%', 2, 14], ['52%', 8, 21], ['63%', 3, 17], ['71%', 11, 15], ['80%', 6, 20], ['88%', 1, 18]] as const;

/** Position in a staggered sequence, read by the CSS as --i. */
const order = (index: number) => ({ '--i': index }) as CSSProperties;

export function AuthLayout({ children }: { children: React.ReactNode }) {
    return <><DemoBanner/><main className="auth-page" id="main-content" tabIndex={-1}>
        <aside className="auth-stage">
            {/* The frame keeps to one screen while a long form scrolls past it. */}
            <div className="auth-stage-frame">
            <div className="auth-stage-scene" aria-hidden="true">
                <div className="auth-dust">{dust.map(([x, delay, duration]) => <i key={x} style={{ '--x': x, '--delay': `${delay}s`, '--duration': `${duration}s` } as CSSProperties}/>)}</div>
            </div>
            <Brand inverse/>
            <div className="auth-illustration" aria-hidden="true"><AuthIllustration/></div>
            <div className="auth-stage-copy">
                <h2><span style={order(0)}>ครูที่ใช่</span> <span style={order(1)}>พบโรงเรียนที่ใช่</span></h2>
                <p>จับคู่จากกลุ่มสาระ คุณวุฒิ พื้นที่ และประสบการณ์ <span className="nowrap">พร้อมบอกเหตุผลของทุกคะแนน</span></p>
                <ul>{features.map((text, index) => <li key={text} style={order(index)}><CheckCircle2 size={18} aria-hidden="true"/>{text}</li>)}</ul>
            </div>
            </div>
        </aside>
        <section className="auth-content">{children}</section>
    </main></>;
}
