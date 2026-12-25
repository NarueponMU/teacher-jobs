import type { CSSProperties, ReactNode } from 'react';
import { ArrowDown, Check, LockKeyhole } from 'lucide-react';
import { pictures, type Picture, type PictureName } from '@/assets/for-schools';
import { applicationLabels, jobLabels, verificationLabels } from '@/messages/th';
import { salary } from '@/lib/format';
import { featured, sampleApplicants, sampleJob, sampleSkills } from '@/lib/for-schools-sample';
import { scene, type Box, type Gate, type Point } from '@/lib/for-schools-scene';
import { LightsOn } from './for-schools-light';

const vars = (values: Record<`--${string}`, string | number>) => values as CSSProperties;
/** Position in a sequence: the scroll plays the items one after another. */
const order = (k: number) => vars({ '--k': k });
/** The box of a part within its picture, and the one it has in the phone's picture. */
const place = (wide: Box, phone = wide) => vars({
    '--x': wide.x, '--y': wide.y, '--w': wide.w, '--h': wide.h,
    '--phone-x': phone.x, '--phone-y': phone.y, '--phone-w': phone.w, '--phone-h': phone.h,
});
const percent = (n: number) => `${+(n * 100).toFixed(3)}%`;
const outline = (points: Point[]) => `polygon(${points.map(([x, y]) => `${percent(x)} ${percent(y)}`).join(', ')})`;

/** A rendered picture, in the phone's own crop where it has one. Only the opening scene's two main pictures are
 *  `first`; the others wait until they are near. */
export function ScenePicture({ name, alt = '', className, first = false }: { name: PictureName; alt?: string; className?: string; first?: boolean }) {
    const { avif, webp, phone }: Picture = pictures[name];
    return <picture className={className}>
        {phone && <source media="(max-width: 480px)" type="image/avif" srcSet={phone.avif.src}/>}
        {phone && <source media="(max-width: 480px)" type="image/webp" srcSet={phone.webp.src}/>}
        <source type="image/avif" srcSet={avif.src}/>
        <img src={webp.src} width={webp.width} height={webp.height} alt={alt} decoding="async" loading={first ? 'eager' : 'lazy'} fetchPriority={first ? 'high' : 'low'}/>
    </picture>;
}

/** The order in which the lights come on: rooms counted from the ground floor's left, without the empty one. */
const lightOrder = [6, 1, 12, 8, 3, 10, 14, 5, 0, 7, 4, 13, 11, 2];
const wholeModel = { x: 0, y: 0, w: 1, h: 1 };
const facade = [[0, 0, 0], [4, 0, 1], [4, 2, 2], [0, 2, 3]].map(([bay, floor, corner]) => scene.model.rooms.find(room => room.bay === bay && room.floor === floor)!.corners[corner]);

/** One light: the lit school seen through the outline of what it shines on, in a box no larger than that. The box
 *  matters: a phone would otherwise keep sixteen full copies of the picture ready. */
function Light({ corners, className, k = 0 }: { corners: Point[]; className: string; k?: number }) {
    // A hair larger than the room, so that no dark line is left between two lights.
    const middle = [0, 1].map(axis => corners.reduce((sum, corner) => sum + corner[axis], 0) / corners.length);
    const wide = corners.map(corner => corner.map((n, axis) => n + Math.sign(n - middle[axis]) * .0012) as Point);
    const [xs, ys] = [0, 1].map(axis => wide.map(corner => corner[axis])), x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x, h = Math.max(...ys) - y;
    return <div className={`fs-at fs-light ${className}`} style={{ ...place({ x, y, w, h }), ...order(k), ...vars({ '--clip': outline(wide.map(([a, b]) => [(a - x) / w, (b - y) / h])) }) }}><ScenePicture name="lit" first/></div>;
}
/** Everything around the rooms: roof, lawn and lamps. */
function YardLight() {
    const hole = [...facade, facade[0]].map(([x, y]) => `${percent(x)} ${percent(y)}`).join(', ');
    return <div className="fs-at fs-light fs-yard" style={{ ...place(wholeModel), ...vars({ '--clip': `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${hole}, 0 0)` }) }}><ScenePicture name="lit" first/></div>;
}

/** The school at dusk with every room lit but one, light by light. `hired` shows that room lit as well, with its
 *  teacher. */
export function SchoolModel({ hired = false }: { hired?: boolean }) {
    const { ratio, rooms, last, lastPhone, close, closePhone, phoneCrop } = scene.model;
    return <div className={`fs-picture fs-model ${hired ? 'is-hired' : ''}`} style={vars({ '--ratio': ratio, '--from': phoneCrop.x, '--span': phoneCrop.w })}>
        <div className="fs-lean">
            <ScenePicture name="dusk" className="fs-school fs-dusk" first={!hired}
                alt={hired ? 'โรงเรียนหลังเดิม ทุกห้องเปิดไฟ ห้อง ม.2/1 มีครูแล้ว' : 'โมเดลโรงเรียนสามชั้นยามค่ำ ทุกห้องเปิดไฟและมีครู เหลือห้อง ม.2/1 ชั้นสองที่ยังมืด'}/>
            {hired ? <ScenePicture name="lit" className="fs-school"/> : <>
                <YardLight/>
                {rooms.map(({ bay, floor, corners }) => {
                    const turn = lightOrder.indexOf(floor * 5 + bay);
                    return <Light key={`${bay}-${floor}`} corners={corners} k={turn} className={turn < 0 ? 'fs-empty' : 'fs-room'}/>;
                })}
            </>}
            {!hired && <div className="fs-at fs-close" style={place(close, closePhone)}><ScenePicture name="close"/></div>}
            <div className="fs-at fs-last" style={place(last, lastPhone)} aria-hidden={!hired}><ScenePicture name="last"/></div>
        </div>
        {!hired && <p className="fs-note-wide"><b>ห้อง ม.2/1</b><span>วิชา{sampleJob.subject_name} รอครูอยู่</span><span aria-hidden="true">ได้{sampleJob.title}แล้ว</span></p>}
    </div>;
}

/** Words of one scene. They come and go together, so two sets are never on the screen at once. */
function Words({ set, children }: { set: string; children: ReactNode }) {
    return <div className="fs-words" data-words={set}>{children}</div>;
}
const Sample = () => <p className="fs-sample">ข้อมูลตัวอย่าง</p>;
/** A status that changes as the story passes it. The earlier value is decoration: only the current one is read out. */
function Turn({ from, to }: { from: string; to: string }) {
    return <span className="fs-turn"><span className="fs-turn-from" aria-hidden="true">{from}</span><span className="fs-turn-to">{to}</span></span>;
}

export function OpeningScene() {
    return <section className="fs-scene fs-open" data-scene="1"><div className="fs-hold">
        <Words set="1">
            <h1><span>ห้องนี้</span><span>ยังไม่มีครู</span></h1>
            <div className="fs-copy">
                <p className="fs-note-phone">ห้อง ม.2/1 วิชา{sampleJob.subject_name} รอครูอยู่</p>
                <p><span className="nowrap">ลงประกาศ คัดกรองใบสมัคร</span> <span className="nowrap">และนัดสัมภาษณ์ได้ในที่เดียว</span> <span className="nowrap">จนห้องนี้มีคนมาเปิดไฟ</span></p>
            </div>
        </Words>
        <SchoolModel/>
        <LightsOn/>
        <noscript><style>{'.fs-stage { --fs-play: running; }'}</style></noscript>
    </div></section>;
}

/** What the school asks for. `at` is where the label stands around the room on a wide screen; its line runs from
 *  `from` to the thing in the room it is about. All in shares of the picture. */
const { board, chair, pinboard, desks } = scene.room;
const wanted: { label: string; value: string; at: Point; from?: Point; to?: Point }[] = [
    { label: 'ตำแหน่ง', value: sampleJob.title, at: [.33, -.03], from: [board[0], .075], to: board },
    { label: 'คุณวุฒิและประสบการณ์', value: `${sampleJob.min_degree} มีใบอนุญาตครู สอน ${sampleJob.min_years} ปีขึ้นไป`, at: [.62, -.03], from: [.72, .075], to: chair },
    { label: 'ทักษะ', value: `${sampleSkills[0]} และอีก ${sampleSkills.length - 1}`, at: [.88, .2], from: [.9, .305], to: pinboard },
    { label: 'ระดับชั้น', value: sampleJob.level, at: [desks[0] - .01, .935], from: [desks[0], .925], to: desks },
    { label: 'เงินเดือน', value: salary(sampleJob.salary_min, sampleJob.salary_max), at: [.14, .935] },
];
export function PostScene() {
    return <section className="fs-scene fs-post" data-scene="2" style={vars({ '--ratio': scene.room.ratio })}>
        <Words set="2">
            <div className="fs-copy">
                <Sample/>
                <h2><span className="nowrap">บอกเราว่า</span><span className="nowrap">ห้องนี้ต้องการ</span><span className="nowrap">ครูแบบไหน</span></h2>
                <p>กรอกสิ่งที่ห้องนี้ต้องการ เพิ่มคำถามเฉพาะตำแหน่งได้ แล้วเก็บเป็นร่างไว้ก่อน</p>
                <p><span className="fs-chip">{jobLabels.DRAFT}</span></p>
            </div>
            <dl className="fs-list fs-wanted">
                {wanted.map(({ label, value, at }, k) => <div key={label} style={{ ...order(k), ...vars({ '--lx': at[0], '--ly': at[1] }) }}><dt>{label}</dt><dd>{value}</dd></div>)}
            </dl>
        </Words>
        <div className="fs-picture">
            <ScenePicture name="room" alt="ห้องเรียนที่มืดอยู่ มีโคมไฟดวงเล็กบนโต๊ะครู กระดานยังว่างและเก้าอี้ครูยังไม่มีคนนั่ง"/>
            <svg className="fs-lines" viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true">
                {wanted.map(({ label, from, to }, k) => from && to && <path key={label} style={order(k)} d={`M${from}L${to}`}/>)}
            </svg>
            {wanted.map(({ label, to }, k) => to && <i key={label} className="fs-dot" style={{ ...order(k), ...vars({ '--x': to[0], '--y': to[1] }) }}/>)}
        </div>
    </section>;
}

function gateParts({ seal, leaf, opening, slide }: Gate) {
    return { seal, leaf, clip: outline(opening), slide: `${percent(slide[0] / leaf.w)} ${percent(slide[1] / leaf.h)}` };
}
export function CheckScene() {
    const wide = gateParts(scene.gate), phone = gateParts(scene.gate.phone);
    return <section className="fs-scene fs-check" data-scene="3" style={vars({ '--ratio': scene.gate.ratio, '--phone-ratio': scene.gate.phone.ratio })}>
        <Words set="3">
            <div className="fs-copy">
                <Sample/>
                <h2><span className="nowrap">ตรวจสอบโรงเรียนก่อน</span> <span className="nowrap">ประกาศจึงน่าเชื่อถือ</span></h2>
                <p>ครูเห็นเฉพาะโรงเรียนที่ผ่านการยืนยัน <span className="nowrap">ระหว่างรอผล</span> เตรียมโปรไฟล์และร่างประกาศไว้ได้เลย</p>
            </div>
            <dl className="fs-list fs-status">
                <div style={order(0)}><dt>โรงเรียน</dt><dd><Turn from={verificationLabels.PENDING} to={verificationLabels.VERIFIED}/></dd></div>
                <div style={order(1)}><dt>ประกาศ{sampleJob.title}</dt><dd><Turn from={jobLabels.DRAFT} to={jobLabels.PUBLISHED}/></dd></div>
            </dl>
        </Words>
        <div className="fs-picture fs-gate">
            <ScenePicture name="dusk" className="fs-behind"/>
            <ScenePicture name="gate" alt={`ประตูโรงเรียนเปิดอยู่ ป้ายเขียนว่า ${scene.words.school} มีตรายืนยันสีทองบนเสา`}/>
            <div className="fs-opening" style={vars({ '--clip': wide.clip, '--phone-clip': phone.clip })}>
                <div className="fs-at fs-leaf" style={{ ...place(wide.leaf, phone.leaf), ...vars({ '--slide': wide.slide, '--phone-slide': phone.slide }) }}><ScenePicture name="leaf"/></div>
            </div>
            <div className="fs-at fs-seal" style={place(wide.seal, phone.seal)}><ScenePicture name="seal"/></div>
        </div>
    </section>;
}

export function InboxScene() {
    const { ratio, tray, phone } = scene.inside;
    return <section className="fs-scene fs-inbox" data-scene="4" style={vars({ '--ratio': ratio, '--phone-ratio': phone.ratio, '--tray-x': tray[0], '--tray-y': tray[1], '--phone-tray-x': phone.tray[0], '--phone-tray-y': phone.tray[1] })}>
        <Words set="4">
            <div className="fs-copy">
                <Sample/>
                <h2><span className="nowrap">ทุกใบสมัคร</span><span className="nowrap">อยู่ที่เดียว</span></h2>
                <p>เรียงตามคะแนน แล้วเปิดดูทีละคน</p>
            </div>
            <ul className="fs-list fs-people">
                {sampleApplicants.map((person, k) => <li key={person.name} style={order(k)} className={person.name === featured.name ? 'is-opened' : undefined}>
                    <span className="fs-person"><b>{person.name}</b><small>{person.note} {person.profile.province}</small></span>
                    <span className="fs-person-score"><b>{person.match.score}</b><small>คะแนน</small></span>
                </li>)}
            </ul>
        </Words>
        <div className="fs-picture fs-window">
            <i className="fs-sky"/>
            <ScenePicture name="inside" alt="มองจากหลังโต๊ะครูออกไปนอกระเบียงยามค่ำ เครื่องบินกระดาษบินเข้ามาหาถาดเอกสารบนโต๊ะ"/>
            {[2, 1, 2, 3].map((shape, k) => <div key={k} className="fs-plane" style={order(k)}><ScenePicture name={`plane-${shape}` as PictureName}/></div>)}
        </div>
    </section>;
}

export function ScoreScene() {
    const { ratio, sheet, layers } = scene.score;
    /** How far down the picture the lower edge of a layer is. */
    const down = (k: number) => k < layers.length ? +(layers[k].box.y + layers[k].box.h).toFixed(4) : 1;
    return <section className="fs-scene fs-score" data-scene="5" style={vars({ '--ratio': ratio })}>
        <Words set="5">
            <div className="fs-copy">
                <Sample/>
                <h2><span className="nowrap">รู้ว่าได้คะแนน</span><span className="nowrap">เพราะอะไร</span> <span className="nowrap">และยังขาดอะไร</span></h2>
                <p className="fs-total">
                    <span className="sr-only">{featured.match.score} จาก 100 คะแนน</span>
                    <span className="fs-tally" aria-hidden="true"><b style={vars({ '--next': down(0) })}>0</b>{featured.criteria.map((c, k) => <b key={c.key} style={{ ...order(k), ...vars({ '--down': down(k), '--next': down(k + 1) }) }}>{c.total}</b>)}</span>
                    <span aria-hidden="true">จาก 100 คะแนน</span>
                </p>
                <p>ไม่ใช้เพศ อายุ ศาสนา หรือรูปลักษณ์ และไม่ปฏิเสธใครอัตโนมัติจากคะแนน</p>
            </div>
            <ul className="fs-list fs-criteria">
                {featured.criteria.map((c, k) => <li key={c.key} data-points={c.points} style={{ ...order(k), ...vars({ '--x': layers[k].edge[0], '--y': layers[k].edge[1] }) }}>
                    <span>{c.label}{c.reason && <small>{c.reason}</small>}</span>
                    <b>{c.points}<small>/{c.weight}</small></b>
                </li>)}
            </ul>
        </Words>
        <div className="fs-picture">
            <ScenePicture name="layers" className="fs-whole" alt={`ใบสมัครของ ${featured.name} แยกออกเป็น 7 ชั้นตามเกณฑ์ ชั้นหนาคือเกณฑ์น้ำหนักมาก ส่วนที่ขาดเป็นกรอบโปร่ง`}/>
            {/* The top layer is drawn last, over the ones below it. */}
            {layers.map((layer, k) => <div key={k} className="fs-at fs-layer" style={{ ...place(layer.box), ...order(k), ...vars({ '--down': down(k) }) }}><ScenePicture name={`layer-${k + 1}` as PictureName}/></div>).reverse()}
            <div className="fs-at fs-sheet" style={place(sheet)}><ScenePicture name="sheet" alt={`ใบสมัครของ ${featured.name} ${scene.words.job} แยกออกเป็น 7 ชั้นตามเกณฑ์ ส่วนที่ขาดเป็นกรอบโปร่ง`}/></div>
        </div>
    </section>;
}

const decisions = ['UNDER_REVIEW', 'SHORTLISTED', 'INTERVIEW_SCHEDULED', 'OFFERED', 'HIRED'];
export function DecideScene() {
    return <section className="fs-scene fs-decide" data-scene="6" style={vars({ '--ratio': scene.room.ratio })}>
        <Words set="6a">
            <div className="fs-copy">
                <Sample/>
                <h2><span className="nowrap">ทีมของคุณ</span><span className="nowrap">ตัดสินใจทุกขั้น</span></h2>
                <p>เลื่อนสถานะเมื่อพร้อม <span className="nowrap">ครูเห็นความคืบหน้า</span> <span className="nowrap"><LockKeyhole size={15} aria-hidden="true"/> ส่วนบันทึกภายในเห็นเฉพาะทีม</span></p>
            </div>
            <ol className="fs-list fs-path">
                {decisions.map((status, k) => <li key={status} style={order(k)}><i aria-hidden="true"><Check size={13} strokeWidth={3.2}/></i>{applicationLabels[status]}</li>)}
            </ol>
        </Words>
        <div className="fs-picture fs-hired">
            <ScenePicture name="room" className="fs-before"/>
            <ScenePicture name="roomlit" className="fs-after" alt={`ห้อง ม.2/1 เปิดไฟแล้ว ${sampleJob.title}ยืนอยู่หน้ากระดาน`}/>
        </div>
        <SchoolModel hired/>
    </section>;
}

export function MorningScene() {
    return <section className="fs-scene fs-morning" data-scene="6" style={vars({ '--ratio': scene.dawn.ratio })}>
        <Words set="6b">
            <div className="fs-copy">
                <h2>ห้องนี้มีครูแล้ว</h2>
                <p><span className="nowrap">เช้าวันแรกของครูคนใหม่</span> <span className="nowrap">เริ่มจากประกาศหนึ่งใบของคุณ</span></p>
            </div>
        </Words>
        <div className="fs-picture fs-school-morning" style={vars({ '--from': scene.model.phoneCrop.x, '--span': scene.model.phoneCrop.w })}>
            <ScenePicture name="dawn" className="fs-school" alt="โรงเรียนหลังเดิมตอนเช้า ธงชาติขึ้นสู่ยอดเสา นักเรียนเดินเข้าโรงเรียน"/>
        </div>
    </section>;
}

/** The scenes the little school leads to: `since` is where in the story each begins (in percent, as in globals.css),
 *  `at` where it is best looked at. */
const stops = [
    { id: 'fs-open', name: 'เปิดหน้า', since: 0, at: 0 },
    { id: 'fs-post', name: 'ลงประกาศ', since: 14, at: 26 },
    { id: 'fs-check', name: 'ตรวจสอบโรงเรียน', since: 30, at: 39 },
    { id: 'fs-inbox', name: 'รับใบสมัคร', since: 42, at: 52 },
    { id: 'fs-score', name: 'คะแนน', since: 55, at: 73 },
    { id: 'fs-hire', name: 'จ้างงาน', since: 78, at: 97 },
];

/** Where the links of the little school land. They stand before the stage, so that Tab goes on inside the story. */
export function SceneAnchors() {
    return stops.map(stop => <span key={stop.id} id={stop.id} className="fs-anchor" style={vars({ '--at': stop.at })}/>);
}

/** A little school with a window for each scene. The windows light up as the story passes, and each leads to its scene.
 *  Only the pinned stage has it. */
export function SchoolMap() {
    return <nav className="fs-map" aria-label="ฉากในเรื่องนี้">
        <p className="fs-map-now" aria-hidden="true">{stops.map((stop, k) => <span key={stop.id} style={vars({ '--since': stop.since, '--until': stops[k + 1]?.since ?? 100 })}>
            {k ? <>ตอนนี้: <b>{stop.name}</b></> : <>เลื่อนลงเพื่อเข้าไปดู<ArrowDown size={14}/></>}
        </span>)}</p>
        {stops.map(stop => <a key={stop.id} href={`#${stop.id}`} style={vars({ '--since': stop.since })}><i/><span>{stop.name}</span></a>)}
    </nav>;
}
