import Link from 'next/link';
import { MapPin, ShieldCheck } from 'lucide-react';
import { daysLeft, money } from '@/lib/format';
import { searchName } from '@/lib/job-search';
import { monogram, roomsOf, unbrokenFrom } from '@/lib/schools';
import type { HiringSchool, Room, SchoolFilters } from '@/lib/schools';
import { markedParts } from '@/lib/search-terms';
import { HouseCard } from './house-card';
import { SubjectIcon } from './subject-icon';
import { Highlight } from './ui';

/** Up to this many rooms are all shown; of more, one less and a row that opens the rest. */
const ROOMS = 4;

/** The gable: the school's emblem, and its flag up while it is hiring. */
function Porch({ letters, hiring }: { letters: string; hiring: boolean }) {
    return <svg className="house-porch" viewBox="0 0 88 78" aria-hidden="true">
        {hiring && <g className="flag"><path d="M44 0v22" stroke="#7d6a45" strokeWidth="2.5" strokeLinecap="round"/><path d="M45 1C52-2 58 4 66 1V13C58 16 52 10 45 13Z" fill="#f4b942"/></g>}
        <path d="M14 44L44 24L74 44V79H14Z" fill="#fff"/>
        <path d="M14 52L44 31L74 52V57L44 36L14 57Z" fill="#103c30" opacity=".1"/>
        <path d="M44 16L88 47V54L44 24L0 54V47Z" fill="var(--eave)"/>
        <path d="M44 13L88 44V49L44 19.5L0 49V44Z" fill="var(--roof)"/>
        <circle cx="44" cy="53" r="18.5" fill="#fffaf0" stroke="var(--roof)" strokeWidth="3"/>
        <text x="44" y="58">{letters}</text>
    </svg>;
}

/** Marked text cut in two at this letter. */
function cut(parts: ReturnType<typeof markedParts>, at: number) {
    const before: typeof parts = [], after: typeof parts = [];
    for (const { text, marked } of parts) {
        const left = text.slice(0, Math.max(at, 0)), right = text.slice(left.length);
        if (left) before.push({ text: left, marked });
        if (right) after.push({ text: right, marked });
        at -= text.length;
    }
    return [before, after];
}
/** The name with what a search matched marked, and its last piece kept whole with the shield beside it. */
function SchoolName({ name, query }: { name: string; query?: string }) {
    const [start, held] = cut(query ? markedParts(name, query) : [{ text: name, marked: false }], unbrokenFrom(name))
        .map(parts => parts.map(({ text, marked }, index) => marked ? <mark key={index}>{text}</mark> : text));
    return <>{start}<span className="house-held">{held}<ShieldCheck size={16} aria-hidden="true"/></span><span className="sr-only"> ยืนยันโรงเรียนแล้ว</span></>;
}

function RoomRow({ room: { subject_id, subject_name, openings, wanted }, school }: { room: Room; school: string }) {
    const pay = openings.flatMap(opening => opening.salary_min ?? []);
    const href = openings.length === 1 ? `/jobs/${openings[0].id}` : `/jobs?${new URLSearchParams({ q: school, subject: subject_id })}`;
    return <li data-subject={subject_id}>
        <Link href={href} prefetch={false} className="room" data-dim={wanted ? undefined : ''}>
            <SubjectIcon id={subject_id}/><span>{searchName(subject_name)}</span>
            {openings.length > 1 && <em>{openings.length}<span className="sr-only"> ตำแหน่ง</span></em>}
            <b>{pay.length ? <>เริ่ม {money(Math.min(...pay))}<span className="unit"> บาท</span></> : 'ตามตกลง'}</b>
        </Link>
    </li>;
}

/** A school as a building: the roof says what kind it is, each room a subject it is hiring for. */
export function SchoolHouse({ school, openings, filters }: HiringSchool & { filters: SchoolFilters }) {
    const query = filters.q?.trim();
    const rooms = roomsOf(openings, filters);
    const rest = rooms.length > ROOMS ? rooms.slice(ROOMS - 1) : [];
    const days = openings.length ? Math.min(...openings.map(opening => daysLeft(opening.closes_at))) : 0;
    const kind = school.school_type.replace(/^โรงเรียน/, '');
    return <HouseCard kind={kind}
        roof={<><div className="house-roof"/><Porch letters={monogram(school)} hiring={openings.length > 0}/><span className="house-kind"><Highlight text={kind} query={query}/></span></>}
        rooms={rooms.length > 0 && rooms.map(room => <RoomRow key={room.subject_id} room={room} school={school.name}/>)}
        more={rest.length > 0 && <>อีก {rest.length} วิชา<span className="swatches" aria-hidden="true">{rest.slice(0, 5).map(({ subject_id }) => <i key={subject_id} data-subject={subject_id}><SubjectIcon id={subject_id}/></i>)}</span></>}
        foot={openings.length ? <>
            <b>{openings.length} ตำแหน่ง</b>
            <span className={days <= 14 ? 'soon' : undefined}>{openings.length > 1 ? 'ปิดรับเร็วสุด' : 'ปิดรับ'}ใน {days} วัน</span>
        </> : 'ยังไม่มีตำแหน่งเปิดรับ'}>
        <h3><Link href={`/schools/${school.id}`}><SchoolName name={school.name} query={query}/></Link></h3>
        <p className="house-where"><MapPin size={14} aria-hidden="true"/><span>{school.district && <><Highlight text={school.district} query={query}/>, </>}<Highlight text={school.province} query={query}/></span></p>
        {!openings.length && school.about && <p className="house-about">{school.about}</p>}
    </HouseCard>;
}
