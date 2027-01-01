import Link from 'next/link';
import { MapPin, ShieldCheck } from 'lucide-react';
import { closingIn, daysLeft, money } from '@/lib/format';
import { searchName } from '@/lib/job-search';
import { kindOf, monogram, roomsOf, unbrokenFrom } from '@/lib/schools';
import type { HiringSchool, Room, SchoolFilters } from '@/lib/schools';
import { markedParts } from '@/lib/search-terms';
import { HouseCard } from './house-card';
import { Porch } from './school-porch';
import { SubjectIcon } from './subject-icon';
import { Highlight } from './ui';

/** Up to this many rooms are all shown; of more, one less and a row that opens the rest. */
const ROOMS = 4;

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
    const [first] = openings.map(opening => opening.closes_at).sort((a, b) => Date.parse(a) - Date.parse(b));
    const kind = kindOf(school.school_type);
    return <HouseCard kind={kind}
        roof={<><div className="house-roof"/><Porch letters={monogram(school)} hiring={openings.length > 0}/><span className="house-kind"><Highlight text={kind} query={query}/></span></>}
        rooms={rooms.length > 0 && rooms.map(room => <RoomRow key={room.subject_id} room={room} school={school.name}/>)}
        more={rest.length > 0 && <>อีก {rest.length} วิชา<span className="swatches" aria-hidden="true">{rest.slice(0, 5).map(({ subject_id }) => <i key={subject_id} data-subject={subject_id}><SubjectIcon id={subject_id}/></i>)}</span></>}
        foot={openings.length ? <>
            <b>{openings.length} ตำแหน่ง</b>
            <span className={daysLeft(first) <= 14 ? 'soon' : undefined}>{openings.length > 1 ? 'ปิดรับเร็วสุด' : 'ปิดรับ'}{closingIn(first)}</span>
        </> : 'ยังไม่มีตำแหน่งเปิดรับ'}>
        <h3><Link href={`/schools/${school.id}`}><SchoolName name={school.name} query={query}/></Link></h3>
        <p className="house-where"><MapPin size={14} aria-hidden="true"/><span>{school.district && <><Highlight text={school.district} query={query}/>, </>}<Highlight text={school.province} query={query}/></span></p>
        {!openings.length && school.about && <p className="house-about">{school.about}</p>}
    </HouseCard>;
}
