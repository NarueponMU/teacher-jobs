import Link from 'next/link';
import { ArrowRight, Check, MapPin, School, Video } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import { date, time } from '@/lib/format';
import { interviewLabels } from '@/messages/th';
import { daysAway } from '@/services/journey';
import type { NextStep, Stop } from '@/services/journey';
import type { InterviewView } from './portal-widgets';
import { Badge } from './ui';

/* What the first pages of a teacher and of a school have in common. */

const nth = (index: number) => ({ '--i': index }) as CSSProperties;

/** The one thing to do next beside its picture, and the five stops with what stands at each. `more` is for a second, quieter way on. */
export function JourneySection<Id extends string>({ title, route, icons, journey: { here, stops, next }, picture, more }: {
    title: string;
    /** Where the road leads, for whoever hears the page. */
    route: string;
    icons: Record<Id, typeof School>;
    journey: { here: number; stops: Stop<Id>[]; next: NextStep };
    picture: ReactNode;
    more?: ReactNode;
}) {
    return <section className="journey" aria-label="ภาพรวมของคุณ" style={{ '--here': here } as CSSProperties}>
        <div className="journey-view">
            <div className="journey-next">
                <h1>{title}</h1>
                <h2>{next.title}</h2>
                <p>{next.text}</p>
                <Link href={next.href} className="btn">{next.label}<ArrowRight size={18} aria-hidden="true"/></Link>
                {more}
            </div>
            <div className="journey-picture">{picture}</div>
            <svg className="journey-ground" viewBox="0 0 1200 40" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="M0 41V20C180 -4 330 2 520 18S880 40 1200 8V41Z"/></svg>
        </div>
        <ol className="journey-stops" aria-label={route}>
            {stops.map(({ id, name, note, state, href }, index) => {
                const Icon: typeof School = icons[id];
                const inside = <>
                    <span className="stop-pin"><Icon size={24} aria-hidden="true"/>{state === 'done' && <span className="stop-tick"><Check size={14} strokeWidth={3.4} aria-hidden="true"/></span>}</span>
                    <span className="stop-name">{name}</span>
                    <span className="stop-note">{note}</span>
                    {state === 'here' ? <span className="stop-here">คุณอยู่ตรงนี้</span> : state === 'done' && <span className="sr-only">ผ่านแล้ว</span>}
                </>;
                return <li key={id} data-stop={id} data-state={state} data-walked={index < here || undefined} style={nth(index)}>
                    {href ? <Link href={href} className="stop" aria-current={state === 'here' ? 'step' : undefined}>{inside}</Link> : <span className="stop">{inside}</span>}
                </li>;
            })}
        </ol>
    </section>;
}

export const SheetHeading = ({ id, title, href, more }: { id: string; title: string; href: string; more: string }) =>
    <div className="overview-heading"><h2 id={id}>{title}</h2><Link href={href} className="text-link">{more}<ArrowRight size={16} aria-hidden="true"/></Link></div>;

/** The next two interviews as leaves of a calendar, or `none` in words. `about` names who or what each one is with. */
export function NextMeetings({ meetings, page, about, none }: { meetings: InterviewView[]; page: string; about: (meeting: InterviewView) => [string, string]; none: string }) {
    if (!meetings.length)
        return <div className="meeting-none"><span className="calendar-leaf is-blank" aria-hidden="true"><small/><b/></span><p>{none}</p></div>;
    return <ul className="meeting-list">{meetings.slice(0, 2).map(i => {
        const [day, month] = new Intl.DateTimeFormat('th-TH', { day: 'numeric', month: 'short', timeZone: 'Asia/Bangkok' }).format(new Date(i.starts_at)).split(' ');
        const [title, detail] = about(i);
        return <li key={i.id}><Link href={`${page}/${i.application_id}`}>
            <span className="calendar-leaf" aria-hidden="true"><small>{month}</small><b>{day}</b></span>
            <span className="meeting-text">
                <time dateTime={i.starts_at}><span className="sr-only">{date(i.starts_at)} </span>{daysAway(i.starts_at)} {time(i.starts_at)} เวลาไทย</time>
                <b>{title}</b><span>{detail}</span>
                <span className="meeting-how">{i.mode === 'ONLINE' ? <><Video size={16} aria-hidden="true"/>ออนไลน์</> : <><MapPin size={16} aria-hidden="true"/>{i.location || 'ที่โรงเรียน'}</>}</span>
                <Badge tone="cream">{interviewLabels[i.status]}</Badge>
            </span>
        </Link></li>;
    })}</ul>;
}
