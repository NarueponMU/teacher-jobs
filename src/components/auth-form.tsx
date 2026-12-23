'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Eye, EyeOff, ArrowRight } from 'lucide-react';
import { safeReturn, signInHref } from '@/lib/sign-in';
import { saveAfterSignIn } from './actions';
import { Input, FormFeedback, SubmitButton, useMutation } from './form-utils';

const demoAccounts = [['teacher', 'คุณครู'], ['school', 'เจ้าของโรงเรียน'], ['recruiter', 'ฝ่ายบุคคล'], ['admin', 'ผู้ดูแลระบบ']] as const;

/** Sign-in. Sign-up has its own form (register-form.tsx), since what it asks depends on the account type. */
export function AuthForm({ next, save, allowDemoAccounts = false }: { next?: string; save?: string; allowDemoAccounts?: boolean }) {
    const [show, setShow] = useState(false);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const mutation = useMutation('auth/login');
    const back = safeReturn(next);
    return <form onSubmit={async (e) => { e.preventDefault(); await mutation.submit({ email, password }, back, save ? ({ user }) => saveAfterSignIn(save, user?.role) : undefined); }}>
        <h1>เข้าสู่ระบบ</h1>
        <p className="auth-subtitle">{save ? 'เข้าสู่ระบบด้วยบัญชีคุณครูเพื่อบันทึกงานนี้ แล้วเราจะพากลับไปหน้าเดิม' : 'ยินดีต้อนรับกลับ ใบสมัครและประกาศงานของคุณรออยู่ที่นี่'}</p>
        <FormFeedback error={mutation.error}/>
        <Input label="อีเมล" name="email" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} required maxLength={254}/>
        <div className="field"><label htmlFor="password">รหัสผ่าน<span className="required">*</span></label><div className="password-wrap"><input id="password" name="password" type={show ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} required minLength={1} maxLength={128} autoComplete="current-password" placeholder="กรอกรหัสผ่านของคุณ"/><button className="icon-button" type="button" aria-label={show ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'} onClick={() => setShow(!show)}>{show ? <EyeOff size={17}/> : <Eye size={17}/>}</button></div></div>
        <SubmitButton pending={mutation.pending}>เข้าสู่ระบบ<ArrowRight size={16}/></SubmitButton>
        <p className="auth-switch">ยังไม่มีบัญชี? <Link href={save && back ? signInHref('/register', back, save) : '/register'}>สร้างบัญชีได้ที่นี่</Link></p>
        {allowDemoAccounts && <div className="demo-accounts"><h3>ทดลองด้วยบัญชีตัวอย่าง</h3><div className="demo-account-buttons">{demoAccounts.map(([key, label]) => <button type="button" key={key} onClick={() => { setEmail(key + '@teachmatch.local'); setPassword('TeachMatch!2026'); }}>{label}</button>)}</div><p>เลือกบทบาทเพื่อเติมข้อมูล แล้วกดเข้าสู่ระบบ</p></div>}
    </form>;
}
