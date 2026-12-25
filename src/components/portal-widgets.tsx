import Link from 'next/link';
import { CalendarDays, Bell, ArrowRight, Video, MapPin, CheckCheck } from 'lucide-react';
import type { User, ApplicationView, Interview, Notification } from '@/lib/types';
import { query } from '@/lib/db';
import { getSchoolMembership } from '@/repositories';
import { requireMembership } from '@/services/organizations';
import { Badge, EmptyState, PageHeading } from './ui';
import { applicationLabels, interviewLabels } from '@/messages/th';
import { ActionButton } from './actions';
import { date } from '@/lib/format';
export interface InterviewView extends Interview {
    job_title: string;
    school_name: string;
    teacher_name: string;
}
export async function listInterviews(user: User) {
    let column = 'a.teacher_id', value = user.id;
    if (user.role === 'SCHOOL') {
        const m = await getSchoolMembership(user.id);
        if (!m)
            return [];
        await requireMembership(user, m.school_id);
        column = 'a.school_id';
        value = m.school_id;
    }
    return query<InterviewView>(`SELECT i.*,j.title AS job_title,s.name AS school_name,u.name AS teacher_name FROM interviews i JOIN applications a ON a.id=i.application_id JOIN job_posts j ON j.id=a.job_id JOIN schools s ON s.id=a.school_id JOIN users u ON u.id=a.teacher_id WHERE ${column}=$1 ORDER BY i.starts_at DESC`, [value]);
}
export function ApplicationTable({ applications, teacher = true }: {
    applications: ApplicationView[];
    teacher?: boolean;
}) { return applications.length ? <><div className="table-wrap"><table><thead><tr><th>{teacher ? 'ตำแหน่ง / โรงเรียน' : 'ผู้สมัคร / ตำแหน่ง'}</th><th>วันที่สมัคร</th><th>สถานะปัจจุบัน</th><th>รายละเอียด</th></tr></thead><tbody>{applications.map(a => <tr key={a.id}><td><h3>{teacher ? a.job_title : a.teacher_name}</h3><p className="muted">{teacher ? a.school_name : a.job_title}</p></td><td>{date(a.created_at)}</td><td><Badge tone={a.status === 'HIRED' ? 'green' : ['REJECTED', 'WITHDRAWN', 'OFFER_DECLINED'].includes(a.status) ? 'gray' : 'cream'}>{applicationLabels[a.status]}</Badge></td><td><Link href={`${teacher ? '/teacher/applications' : '/school/applicants'}/${a.id}`} className="text-link">ดูใบสมัคร<ArrowRight size={13}/></Link></td></tr>)}</tbody></table></div><p className="table-scroll-hint">บนหน้าจอเล็ก สามารถเลื่อนตารางเพื่อดูข้อมูลเพิ่มเติม</p></> : <EmptyState title="ยังไม่มีใบสมัคร" description={teacher ? 'ค้นหาโอกาสที่เหมาะกับคุณ แล้วเริ่มส่งใบสมัครแรก' : 'เมื่อคุณครูสมัครงาน ใบสมัครจะแสดงที่นี่'} href={teacher ? '/jobs' : '/school/jobs'} label={teacher ? 'ค้นหางาน' : 'ดูประกาศงาน'}/>; }
export function InterviewList({ interviews, teacher = true }: {
    interviews: InterviewView[];
    teacher?: boolean;
}) { return interviews.length ? <div className="notification-list">{interviews.map(i => <article className="panel" key={i.id} style={{ margin: 0 }}><div className="panel-heading"><h2><CalendarDays size={18}/> {date(i.starts_at, true)}</h2><Badge tone={i.status === 'CANCELLED' ? 'gray' : 'cream'}>{interviewLabels[i.status]}</Badge></div><h3>{i.job_title}</h3><p className="muted" style={{ fontSize: 12, marginTop: 5 }}>{teacher ? i.school_name : i.teacher_name}</p><p className="help-text" style={{ marginTop: 12 }}>{i.mode === 'ONLINE' ? <Video size={13}/> : <MapPin size={13}/>} {i.location}</p><Link href={`${teacher ? '/teacher/applications' : '/school/applicants'}/${i.application_id}`} className="text-link" style={{ fontSize: 11, marginTop: 15 }}>{teacher ? 'ดูรายละเอียดและตอบกลับ' : 'เปิดใบสมัคร'}<ArrowRight size={14}/></Link></article>)}</div> : <EmptyState title="ยังไม่มีนัดสัมภาษณ์" {...(teacher ? { description: 'เมื่อนัดหมายได้รับการสร้าง รายละเอียดและวันเวลาจะแสดงที่นี่' }
    : { description: 'นัดได้จากใบสมัครของคนที่ผ่านการคัดกรองแล้ว วันและเวลาจะอยู่ตรงนี้', href: '/school/applicants', label: 'ดูผู้สมัคร' })}/>; }
export function NotificationsPage({ notifications }: {
    notifications: Notification[];
}) { return <><PageHeading title="การแจ้งเตือน" description="ติดตามทุกความคืบหน้าในพื้นที่เดียว" action={<ActionButton endpoint="notifications/read" data={{}}><CheckCheck size={16}/>อ่านทั้งหมด</ActionButton>}/>{notifications.length ? <div className="notification-list">{notifications.map(n => <article key={n.id} className={`notification-item ${!n.is_read ? 'unread' : ''}`}><div className="subject-icon"><Bell size={18}/></div><div style={{ flex: 1 }}><h3>{n.title}</h3><p>{n.body}</p><small>{date(n.created_at, true)}</small><div><Link href={n.href} className="text-link">ดูรายละเอียด<ArrowRight size={13}/></Link></div></div>{!n.is_read && <ActionButton endpoint="notifications/read" data={{ id: n.id }} variant="ghost">ทำเครื่องหมายว่าอ่านแล้ว</ActionButton>}</article>)}</div> : <EmptyState title="ยังไม่มีการแจ้งเตือน" description="ความคืบหน้าการสมัครงานและนัดสัมภาษณ์จะแสดงที่นี่"/>}</>; }
