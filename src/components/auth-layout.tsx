import { CheckCircle2 } from 'lucide-react';
import { Brand } from './ui';
import { DemoBanner } from './layouts';

export function AuthLayout({ children }: { children: React.ReactNode }) {
    return <><DemoBanner/><main className="auth-page" id="main-content" tabIndex={-1}>
        <aside className="auth-art">
            <Brand inverse/>
            <div className="auth-art-copy">
                <h2>ทุกการสอนมีคุณค่า<br/><span className="gold">ทุกเส้นทางมีโอกาสที่ใช่</span></h2>
                <ul>{['โปรไฟล์เดียว สมัครได้หลายโรงเรียน', 'คะแนนจับคู่ที่มีเหตุผลประกอบ', 'ติดตามผลการสมัครได้ทุกขั้นตอน'].map(text => <li key={text}><CheckCircle2 size={18}/>{text}</li>)}</ul>
            </div>
        </aside>
        <section className="auth-content">{children}</section>
    </main></>;
}
