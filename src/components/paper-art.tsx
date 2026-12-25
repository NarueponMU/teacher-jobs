import type { CSSProperties, ReactNode } from 'react';
import type { ProfilePart } from '@/lib/profile-form';
import { flightAt, flightKeyframes, flightTrail, overviewRests } from '@/lib/flight';
import type { SendLayout } from '@/lib/flight';

/* Cut-paper pictures, drawn in code. Each one is flat shapes in layers: a layer casts a shadow in the subject's
   ink on whatever lies under it, so the same drawing sits right on every subject's paper. Colours are the
   `--art-*` papers in globals.css. The pictures only decorate: the subject's name is always written beside them. */

const cream = 'var(--art-cream)', gold = 'var(--art-gold)', coral = 'var(--art-coral)', pink = 'var(--art-pink)', violet = 'var(--art-violet)';
const skin = 'var(--art-skin)', shade = 'var(--art-shade)';
const blue = 'var(--art-blue)', sky = 'var(--art-sky)', teal = 'var(--art-teal)', olive = 'var(--art-olive)', ink = 'currentColor';

const disc = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const box = (x: number, y: number, w: number, h: number, r = 0) => `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}Z`;

/** One piece of cut paper: two offset copies make the shadow (an SVG filter would blur on some screens). */
function Cut({ d, fill, lift = 1.4 }: { d: string; fill: string; lift?: number }) {
    return <>
        <path d={d} fill={ink} fillRule="evenodd" opacity=".1" transform={`translate(${lift} ${lift * 2.4})`}/>
        <path d={d} fill={ink} fillRule="evenodd" opacity=".16" transform={`translate(${lift / 2} ${lift * 1.1})`}/>
        <path d={d} fill={fill} fillRule="evenodd"/>
    </>;
}

/** The same for a strip of paper that follows a line: letters, handles, a stand. */
function Strip({ d, color, width, lift = 1.2 }: { d: string; color: string; width: number; lift?: number }) {
    return <g fill="none" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round">
        <path d={d} stroke={ink} opacity=".1" transform={`translate(${lift} ${lift * 2.4})`}/>
        <path d={d} stroke={ink} opacity=".16" transform={`translate(${lift / 2} ${lift * 1.1})`}/>
        <path d={d} stroke={color}/>
    </g>;
}

/** Marks printed on the paper: no shadow. */
function Print({ d, color = ink, width = 2.4, dash, opacity, className }: { d: string; color?: string; width?: number; dash?: string; opacity?: number; className?: string }) {
    return <path d={d} className={className} pathLength={className ? 1 : undefined} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={dash} opacity={opacity}/>;
}

/** `back` and `front` stand at different depths; `loose` is the small part that moves on its own.
    CSS moves each layer from its own foot, so a tilt goes on a group inside the layer, never on the layer. */
type Scene = { back: ReactNode; front: ReactNode; loose?: ReactNode };

const protractorMarks = Array.from({ length: 11 }, (_, i) => {
    const angle = Math.PI * (i + 1) / 12, at = (r: number) => `${(130 - r * Math.cos(angle)).toFixed(1)} ${(134 - r * Math.sin(angle)).toFixed(1)}`;
    return `M${at(76)}L${at(i % 3 === 2 ? 64 : 69)}`;
}).join('');

const scenes: Record<string, Scene> = {
    math: {
        back: <>
            <Cut d="M48 140V134A82 82 0 0 1 212 134V140ZM88 134A42 42 0 0 1 172 134Z" fill={blue}/>
            <Print d={protractorMarks} color={cream} width={2.2}/>
        </>,
        front: <>
            <Cut d="M26 144V34Q26 27 31 32L116 144ZM42 128H78L42 80Z" fill={gold}/>
            <Print d="M26 52h7M26 66h5M26 80h7M26 94h5M26 108h7" width={2}/>
            <g transform="rotate(7 190 108)"><Cut d={box(166, 84, 50, 60, 7)} fill={coral}/><Print d="M181 99l20 20M201 99l-20 20" color={cream} width={6}/></g>
        </>,
        loose: <g transform="rotate(-8 146 58)"><Cut d={box(122, 34, 48, 48, 7)} fill={cream} lift={2}/><Print d="M146 46v24M134 58h24" width={6}/></g>,
    },
    english: {
        back: <>
            <Cut d="M52 18H138Q154 18 154 34V84Q154 100 138 100H84L58 124V100H52Q36 100 36 84V34Q36 18 52 18Z" fill={violet}/>
            <Cut d="M88 34H102L122 84H108L104.500 74H85.500L82 84H68ZM95 49L89.500 64H100.500Z" fill={cream} lift={1}/>
        </>,
        front: <>
            <Cut d="M130 62H198Q212 62 212 76V112Q212 126 198 126H190V146L168 126H130Q116 126 116 112V76Q116 62 130 62Z" fill={gold}/>
            <Print d="M164 72v8M146 83h36M175 83C171 98 160 108 147 114M153 83C157 98 168 108 181 114" width={5}/>
        </>,
        loose: <>
            <Print d="M158 48C166 54 176 52 180 44" dash="1 6" width={2.6}/>
            <Cut d="M178 32L228 12L208 50L197 38Z" fill={cream} lift={1.8}/>
            <path d="M228 12L197 38L196 50L203 44Z" fill={ink} opacity=".28"/>
        </>,
    },
    science: {
        back: <>
            {([[152, 100, coral], [176, 84, gold], [200, 108, violet]] as const).map(([x, level, color]) => <g key={x}>
                <Cut d={`M${x} 46h16v100h-16Z`} fill={cream}/>
                <path d={`M${x + 2.500} ${level}h11v46h-11Z`} fill={color}/>
                <Cut d={box(x - 3, 42, 22, 7, 3.500)} fill={cream} lift={1}/>
            </g>)}
            <Cut d={box(140, 70, 88, 11, 4)} fill={gold}/>
        </>,
        front: <>
            <Cut d="M76 26V62L38 130Q32 146 48 146H128Q144 146 138 130L100 62V26Z" fill={cream} lift={2}/>
            <path d="M59 100C70 93 80 106 90 100S108 95 117 100L134 131Q138 146 126 146H50Q38 146 42 131Z" fill={teal}/>
            <path d={disc(74, 118, 5) + disc(98, 112, 3.500) + disc(106, 126, 6)} fill={cream} opacity=".75"/>
            <Cut d={box(69, 20, 38, 10, 5)} fill={teal} lift={1}/>
            <Print d="M84 40v18" color={teal} width={3} opacity={.45}/>
        </>,
        loose: <><Cut d={disc(94, 8, 4)} fill={teal}/><Cut d={disc(114, 14, 6.500)} fill={sky}/><Cut d={disc(127, 0, 4)} fill={coral}/></>,
    },
    thai: {
        back: <>
            <g transform="rotate(16 190 80)">
                <Cut d="M181 44L190 22L199 44V146H181Z" fill={gold}/>
                <path d="M181 44L190 22L199 44Z" fill={cream}/><path d="M187 29.500L190 22L193 29.500Z" fill={ink}/>
                <Print d="M190 48v90" color={cream} width={2.500} opacity={.7}/>
            </g>
            {/* ก, cut from the outline in the site's own Noto Sans Thai (OFL). */}
            <g transform="translate(-10 -15)"><Cut d="M89.6 122V85.9Q89.6 75.6 93.6 69.7Q97.5 63.8 105.3 61.4L105.4 60.7L88 54.4V50.6Q88 42.1 92.9 35.2Q97.7 28.2 107.3 24.1Q116.8 20 130.8 20Q144 20 153.3 24Q162.6 28.1 167.5 36Q172.5 43.8 172.5 55.7V122H144.8V57.2Q144.8 49.9 141.1 46Q137.4 42.1 130 42.1Q123.1 42.1 120 44.9Q116.9 47.8 116.5 51.7L130.1 57.9L128.3 69.4Q122.4 69.9 119.9 73.7Q117.4 77.6 117.4 83.6V122Z" fill={coral} lift={2}/></g>
        </>,
        front: <>
            <Cut d="M24 90Q24 84 30 84H210Q216 84 216 90V150H24Z" fill={ink} lift={1}/>
            <Cut d="M120 98C100 78 64 74 34 80V146H120Z" fill={cream} lift={1}/>
            <Cut d="M120 98C140 78 176 74 206 80V146H120Z" fill={cream} lift={1}/>
            <path d="M120 98C125 93 131 89 138 86V146H120Z" fill={ink} opacity=".1"/>
            <Print d="M48 94C68 92 86 97 104 107M48 107C68 105 86 110 104 120M136 107C154 97 172 92 192 94M136 120C154 110 172 105 192 107" color={coral} width={3} opacity={.55}/>
        </>,
    },
    coding: {
        back: <>
            <Cut d="M80 100H112L118 146H74Z" fill={cream}/>
            <Cut d={box(28, 16, 136, 92, 10)} fill={ink} lift={2}/>
            <path d={box(36, 24, 120, 76, 5)} fill={cream} opacity=".1"/>
            <Print d="M48 40h18M56 54h26M56 68h14" color={gold} width={5}/>
            <Print d="M76 40h30M92 54h14M80 68h20" color={sky} width={5}/>
            <Print d="M48 82h22" color={coral} width={5}/>
        </>,
        front: <>
            <Cut d={box(142, 118, 56, 40, 12)} fill={sky}/>
            <Cut d={box(126, 76, 10, 22, 5) + box(204, 76, 10, 22, 5)} fill={gold}/>
            <Cut d={box(132, 60, 76, 54, 18)} fill={cream} lift={2}/>
            <Cut d={box(142, 70, 56, 32, 14)} fill={ink} lift={0}/>
            <path d={disc(158, 85, 5) + disc(182, 85, 5)} fill={gold}/><Print d="M165 93q5 4 10 0" color={gold} width={2.600}/>
            <Print d="M160 132h20" color={cream} width={4}/>
        </>,
        loose: <><Print d="M170 60V44" width={3.500}/><Cut d={disc(170, 38, 7.500)} fill={coral}/></>,
    },
    early: {
        back: <>
            <Strip d="M76 32V146" color={cream} width={9}/>
            {([[48, 38, coral], [65, 52, gold], [82, 66, teal], [99, 80, blue], [116, 94, violet]] as const).map(([y, w, color]) => <Cut key={y} d={box(76 - w / 2, y, w, 17, 8.500)} fill={color}/>)}
            <Cut d={disc(76, 34, 11)} fill={pink}/>
        </>,
        front: <>
            <Cut d={box(128, 94, 48, 54, 6)} fill={coral}/><path d={disc(152, 118, 12)} fill={cream}/>
            <Cut d={box(178, 94, 48, 54, 6)} fill={blue}/><path d="M202 105L215 129H189Z" fill={cream}/>
        </>,
        loose: <g transform="rotate(-7 176 68)"><Cut d={box(152, 44, 48, 48, 6)} fill={teal} lift={2}/>
            <path d="M176 53l4.700 9.800 10.800 1.400-7.900 7.500 2 10.700-9.600-5.200-9.600 5.200 2-10.700-7.900-7.500 10.800-1.400Z" fill={gold}/></g>,
    },
    art: {
        back: <>
            <Strip d="M176 100L160 34" color={coral} width={6}/><Strip d="M190 100V30" color={gold} width={6}/><Strip d="M203 100L220 40" color={violet} width={6}/>
            <Cut d="M153 38C149 24 153 16 157 8C164 16 168 24 167 35Z" fill={ink}/>
            <Cut d={box(182, 12, 16, 24, 4)} fill={teal}/>
            <Cut d="M214 41C214 30 220 22 228 16C232 26 231 36 227 45Z" fill={pink}/>
            <Cut d="M164 88H216L210 146H170Z" fill={sky}/><Print d="M172 104h36" color={cream} width={4}/>
        </>,
        front: <>
            <Cut d={'M18 92C14 52 52 24 98 28C140 32 160 62 148 84C140 98 120 88 112 98C104 108 118 118 108 130C96 144 24 144 18 92Z' + disc(90, 108, 9)} fill={cream} lift={2.400}/>
            {([[42, 84, 11, coral], [62, 56, 12, gold], [94, 46, 10.500, teal], [122, 64, 11, blue], [50, 112, 10, violet]] as const).map(([x, y, r, color]) => <Cut key={x} d={disc(x, y, r)} fill={color} lift={.8}/>)}
        </>,
    },
    social: {
        back: <>
            <Cut d="M18 58L52 46V146H18Z" fill={cream}/><Cut d="M52 46L88 58V146H52Z" fill={gold}/><Cut d="M88 58L122 46V146H88Z" fill={cream}/>
            <Print d="M28 118C42 96 58 122 70 98S98 92 108 72" color={coral} width={3.500} dash="1 8"/>
            <path d="M18 74C30 70 40 80 52 72V46L18 58ZM88 122C102 112 112 120 122 110V146H88Z" fill={olive} opacity=".7"/>
        </>,
        front: <>
            <Strip d="M160 118V146" color={gold} width={9}/>
            <Strip d="M190 22A56 56 0 1 1 122 104" color={gold} width={6} lift={1.600}/>
            <Cut d={disc(160, 72, 44)} fill={sky} lift={2}/>
            <path d="M138 40C150 32 166 34 168 42C170 50 158 50 156 58C154 66 142 62 136 70C130 78 122 74 118 80C114 62 124 48 138 40ZM172 62C184 54 198 58 203 66C205 84 196 100 184 106C176 104 180 94 174 86C168 80 164 70 172 62ZM136 86C146 82 156 90 154 98C152 106 146 110 142 112C132 106 126 96 136 86Z" fill={olive}/>
            <path d="M130 40A44 44 0 0 0 128 102" fill="none" stroke={cream} strokeWidth="4" strokeLinecap="round" opacity=".45"/>
        </>,
        loose: <Cut d={'M70 78C58 62 54 54 54 46A16 16 0 0 1 86 46C86 54 82 62 70 78Z' + disc(70, 46, 6)} fill={coral} lift={2}/>,
    },
};

/** The picture that stands in a subject's pocket. */
export function SubjectArt({ id }: { id: string }) {
    const scene = scenes[id];
    if (!scene)
        return null;
    return <svg className="paper-art" viewBox="0 -10 240 150" aria-hidden="true" focusable="false">
        <g className="art-back">{scene.back}</g>
        <g className="art-front">{scene.front}</g>
        {scene.loose && <g className="art-loose">{scene.loose}</g>}
    </svg>;
}

const PaperFlag = () => <g className="school-flag"><Cut d="M270 22C282 16 290 30 306 23V44C290 50 282 36 270 42Z" fill={coral}/></g>;
/** The school a letter or a magnifying glass comes from or goes to. It stands on y 240, from x 136 to 380. */
function PaperSchool() {
    return <>
        <Cut d={box(332, 180, 8, 54)} fill={gold}/><Cut d={disc(336, 172, 26)} fill={olive}/>
        <Schoolhouse/><PaperFlag/>
        <Cut d="M136 240C176 222 338 222 378 240Q378 244 372 244H142Q136 244 136 240Z" fill={olive}/>
    </>;
}
/** The building by itself, its pole still bare. */
function Schoolhouse() {
    return <>
        <Strip d="M268 22V72" color={cream} width={5}/>
        <Cut d={box(204, 122, 128, 112)} fill={cream} lift={2}/>
        <Cut d="M192 126L268 66L344 126Z" fill={teal} lift={2}/>
        <Cut d={disc(268, 104, 12)} fill={cream} lift={.8}/><Print d="M268 97v7l5 3" width={2.400}/>
        {([[218, 142], [294, 142], [218, 184], [294, 184]] as const).map(([x, y]) => <path key={`${x}-${y}`} className="school-window" d={box(x, y, 24, 26, 3)} fill={sky}/>)}
        <Cut d="M254 234V190A14 14 0 0 1 282 190V234Z" fill={coral} lift={.8}/>
    </>;
}

/** A school's magnifying glass finds a teacher's profile. */
export function FoundProfileArt() {
    return <svg className="paper-art" viewBox="0 0 380 260" aria-hidden="true" focusable="false">
        <g className="art-back">
            <PaperSchool/>
        </g>
        <g className="art-front"><g transform="rotate(-6 100 140)">
            <Cut d={box(28, 42, 146, 192, 8)} fill={cream} lift={3}/>
            <path d={box(28, 42, 146, 40, 8)} fill={teal}/>
            <Cut d={disc(101, 92, 32)} fill={sky} lift={.8}/>
            <path d="M78 114.300C80 100 90 97 101 97S122 100 124 114.300A32 32 0 0 1 78 114.300Z" fill={ink}/><path d={disc(101, 84, 12)} fill={gold}/>
            <Print d="M66 142h70" width={6}/><Print d="M54 158h94" width={4} opacity={.3}/>
            <path d={box(46, 176, 34, 14, 7)} fill={pink}/><path d={box(86, 176, 30, 14, 7)} fill={blue}/><path d={box(122, 176, 34, 14, 7)} fill={gold}/>
            <Print d="M50 206h70M50 218h44" width={4} opacity={.3}/>
        </g></g>
        <g className="art-loose"><g transform="translate(-12 -6)">
            <Strip d="M144 140L186 190" color={ink} width={15} lift={2}/>
            <path d={disc(108, 98, 48)} fill={cream} opacity=".22"/>
            <Cut d={disc(108, 98, 54) + disc(108, 98, 44)} fill={gold} lift={2.400}/>
            <Print d="M76 86A35 35 0 0 1 96 66" color={cream} width={5} opacity={.9}/>
        </g></g>
    </svg>;
}

/** Notes on the board with one missing: a magnifying glass looks at the place it would hang. */
export function MissingNoteArt() {
    const pin = (x: number, y: number) => <Cut d={disc(x, y, 6)} fill={coral} lift={1}/>;
    return <svg className="paper-art" viewBox="0 0 300 200" aria-hidden="true" focusable="false">
        <g className="art-back">
            <g transform="rotate(-4 58 92)">
                <Cut d={box(14, 34, 88, 112, 5)} fill={sky} lift={2}/>
                <Print d="M30 66h46" color={cream} width={6}/><Print d="M30 86h56M30 100h56M30 114h34" color={cream} width={4} opacity={.55}/>
                {pin(58, 38)}
            </g>
            <g transform="rotate(5 244 88)">
                <Cut d={box(200, 30, 88, 112, 5)} fill={gold} lift={2}/>
                <Print d="M216 62h40" width={6} opacity={.75}/><Print d="M216 82h56M216 96h56M216 110h28" width={4} opacity={.35}/>
                {pin(244, 34)}
            </g>
        </g>
        <g className="art-front">
            <Print d={box(108, 42, 84, 108, 5)} color={cream} width={2.4} dash="3 9" opacity={.6}/>
            {pin(150, 46)}
        </g>
        <g className="art-loose">
            <Strip d="M178 132L212 172" color={olive} width={14} lift={2}/>
            <path d={disc(150, 100, 38)} fill={cream} opacity=".16"/>
            <Cut d={disc(150, 100, 44) + disc(150, 100, 35)} fill={cream} lift={2.4}/>
            <Print d="M124 92A28 28 0 0 1 141 74" color={cream} width={4.5} opacity={.8}/>
        </g>
    </svg>;
}

/** For the subjects without a picture of their own: books and an apple. */
const books = <>
    <Cut d={box(40, 116, 150, 30, 5)} fill={coral}/><path d={box(56, 122, 134, 18, 2)} fill={cream}/>
    <Cut d={box(58, 86, 140, 30, 5)} fill={blue}/><path d={box(58, 92, 126, 18, 2)} fill={cream}/>
    <Cut d="M124 44C108 34 90 46 92 64C94 78 106 88 116 86Q124 83 132 86C142 88 154 78 156 64C158 46 140 34 124 44Z" fill={coral} lift={2}/>
    <Strip d="M124 44Q124 34 130 28" color={olive} width={5}/>
</>;

/** The pieces a teacher gains, and the empty place each one leaves until then. */
const pieces: [ProfilePart, ghost: string, (subject: string) => ReactNode][] = [
    ['contact', 'M160 84A32 32 0 1 0 160 148A32 32 0 1 0 160 84ZM92 214C94 178 122 166 160 166S226 178 228 214', () => <>
        <Cut d="M126 126C120 86 136 74 160 74S200 86 194 126C194 142 190 150 184 152H136C130 150 126 142 126 126Z" fill={ink}/>
        <path d={box(149, 142, 22, 30, 8)} fill={shade}/>
        <Cut d="M86 236C86 190 110 174 142 168L160 184L178 168C210 174 234 190 234 236Z" fill={teal}/>
        <Cut d="M143 167L160 200L177 167L170 160L160 172L150 160Z" fill={cream} lift={.8}/>
        <Cut d="M133 112Q133 92 160 92T187 112V124A27 28 0 0 1 133 124Z" fill={skin} lift={.8}/>
        <path d="M130 118C130 90 142 80 160 80S190 90 190 118C182 116 174 110 170 100C160 110 144 116 130 118Z" fill={ink}/>
        <path d={disc(149, 126, 2.8) + disc(171, 126, 2.8)} fill={ink}/><Print d="M152 137q8 6 16 0" width={2.6}/>
    </>],
    ['education', 'M160 44L214 66L160 88L106 66Z', () => <g transform="rotate(-5 160 74)">
        <path d="M134 74V94C146 103 174 103 186 94V74Z" fill={violet}/><path d="M134 74V94C146 103 174 103 186 94V74Z" fill={ink} opacity=".28"/>
        <Cut d="M160 44L214 66L160 88L106 66Z" fill={violet} lift={1.8}/>
        <Strip d="M160 66L200 72V96" color={gold} width={3.4} lift={.8}/><Cut d={box(195, 94, 10, 16, 3)} fill={gold} lift={.8}/>
    </g>],
    ['teaching', 'M22 194Q22 186 30 186H102Q110 186 110 194V244H22Z', subject => {
        const scene = scenes[subject];
        return <g transform="translate(-8 166) scale(.56)">{scene ? <>{scene.back}{scene.front}{scene.loose}</> : books}</g>;
    }],
    ['story', 'M226 36H290Q302 36 302 48V82Q302 94 290 94H250L232 110V94H226Q214 94 214 82V48Q214 36 226 36Z', () => <>
        <Cut d="M226 36H290Q302 36 302 48V82Q302 94 290 94H250L232 110V94H226Q214 94 214 82V48Q214 36 226 36Z" fill={cream} lift={2}/>
        <path d="M239 74C228 66 225 62 225 57A7.500 7.500 0 0 1 239 53A7.500 7.500 0 0 1 253 57C253 62 250 66 239 74Z" fill={coral}/>
        <Print d="M264 56h24M264 68h16M228 83h50" width={4} opacity={.4}/>
    </>],
    ['wishes', 'M218 190H246L254 200H304V246H218Z', () => <>
        <Cut d="M216 182H246L254 192H304V248H216Z" fill={coral}/>
        <g transform="rotate(4 262 200)"><Cut d={box(230, 166, 60, 70, 3)} fill={cream} lift={1}/><Print d="M242 180h22M242 192h36" width={4} opacity={.4}/></g>
        <Cut d="M208 208H312L302 252H218Z" fill={gold} lift={2}/>
        <path d={disc(260, 230, 9)} fill={cream}/><Print d="M256 230l3 3.500 6-7" color={teal} width={2.600}/>
    </>],
];
/** Bits of paper for a moment worth celebrating: where each one ends up, and its turn. */
const confetti = Array.from({ length: 22 }, (_, i) => {
    const angle = i * 2.399, reach = 78 + (i * 37) % 62;
    return { '--x': `${Math.round(Math.cos(angle) * reach * 1.15)}px`, '--y': `${Math.round(Math.sin(angle) * reach * .8 - 30)}px`, '--turn': `${(i * 97) % 360 + 180}deg`, '--i': i } as CSSProperties;
});
const paperBits = [gold, coral, sky, pink, teal, cream, violet];
function Confetti({ x, y }: { x: number; y: number }) {
    return <g className="confetti" transform={`translate(${x} ${y})`}>{confetti.map((style, i) => <path key={i} style={style} d={i % 3 ? 'M-5 -3H5V3H-5Z' : 'M-5 4L0 -5L5 4Z'} fill={paperBits[i % paperBits.length]}/>)}</g>;
}

/** The teacher whose profile this is, made of paper: one piece for each finished part, a dashed outline for the rest. The
 *  ring is as long as the profile is complete, and the paper behind the teacher is their subject's own. `cheer` throws the
 *  confetti. Decoration: the same is written beside it. */
export function TeacherPortrait({ done, percent, subject, cheer = false }: { done: readonly ProfilePart[]; percent: number; subject: string; cheer?: boolean }) {
    return <svg className="paper-art teacher-portrait" viewBox="0 0 320 262" data-subject={subject || undefined} data-percent={percent} data-cheer={cheer || undefined} aria-hidden="true" focusable="false">
        <clipPath id="portrait-foot"><path d="M0 0H320V130H246A86 86 0 0 1 74 130H0Z"/></clipPath>
        <circle className="portrait-disc" cx="160" cy="130" r="86"/>
        <circle className="portrait-track" cx="160" cy="130" r="98"/>
        <circle className="portrait-ring" cx="160" cy="130" r="98" pathLength={100} transform="rotate(-90 160 130)" style={{ strokeDashoffset: 100 - percent }}/>
        {pieces.map(([id, ghost, draw]) => <g key={id} className={`portrait-piece piece-${id}`} data-on={done.includes(id) || undefined} clipPath={id === 'contact' ? 'url(#portrait-foot)' : undefined}>
            <path className="portrait-ghost" d={ghost}/>
            <g className="portrait-paper">{draw(subject)}</g>
        </g>)}
        {cheer && <Confetti x={160} y={120}/>}
    </svg>;
}

/** The application as a letter: who it is from, then the answers, then the signature. `written` is how many of the three are there. */
export function LetterArt({ written }: { written: number }) {
    const lines = (all: string[], opacity = .45) => all.map((d, i) => <g key={d} style={{ '--i': i } as CSSProperties}><Print d={d} width={5} opacity={opacity} className="letter-line"/></g>);
    return <svg className="paper-art letter-art" viewBox="0 0 320 262" data-written={written} aria-hidden="true" focusable="false">
        <g transform="rotate(5 160 130)"><Cut d={box(78, 26, 168, 216, 5)} fill={shade} lift={2}/></g>
        <g transform="rotate(-3 160 130)">
            <Cut d={box(76, 22, 168, 216, 5)} fill={cream} lift={3}/>
            <g className="letter-part" data-on={written > 0 || undefined}>
                <path d={box(92, 40, 48, 54, 4)} fill={sky}/><path d="M97 94C98 80 106 76 116 76S134 80 135 94Z" fill={teal}/><path d={disc(116, 63, 11)} fill={skin}/><path d="M104 64C102 48 130 48 128 64C122 63 118 60 116 57C113 61 109 63 104 64Z" fill={ink}/>
                {lines(['M154 50h66', 'M154 66h48', 'M154 82h58'])}
            </g>
            <g className="letter-part" data-on={written > 1 || undefined}>{lines(['M94 118h130', 'M94 134h120', 'M94 150h130', 'M94 166h76'])}</g>
            <g className="letter-part" data-on={written > 2 || undefined}>
                <g className="letter-seal"><Cut d={disc(112, 208, 16)} fill={coral} lift={1}/><Print d="M105 208l5 5.500 9-11" color={cream} width={3.600}/></g>
                <Print d="M150 214C158 192 168 192 164 208S176 216 182 204S194 200 194 210S208 212 224 200" width={3.600} className="letter-line"/>
            </g>
        </g>
        <g className="letter-pencil"><g transform="rotate(28)">
            <Cut d="M0 0L-7 -18H7Z" fill={cream} lift={1}/><path d="M0 0L-2.800 -7H2.800Z" fill={ink}/>
            <Cut d={box(-7, -86, 14, 68)} fill={gold} lift={1.600}/><path d={box(-7, -96, 14, 10, 3)} fill={pink}/>
        </g></g>
    </svg>;
}

/** Where things stand on the two boards: the school's corner and size, and the size of the letter. */
const sendBoards: Record<SendLayout, { size: [number, number]; school: string; letter: number; door: [number, number] }> = {
    wide: { size: [720, 320], school: 'translate(336 40)', letter: 1, door: [604, 190] },
    tall: { size: [320, 326], school: 'translate(76 156) scale(.62)', letter: .72, door: [242, 240] },
};
/** The folded plane, its nose to the right. */
const PaperPlane = () => <>
    <Cut d="M52 0L-40 -30L-22 -4Z" fill={cream} lift={1.6}/>
    <path d="M52 0L-22 -4L-28 18Z" fill={shade}/>
    <Cut d="M52 0L-28 6L-46 26Z" fill={cream} lift={1.6}/>
</>;
/** The letter folds into a plane, flies around once and lands at the school, whose windows light up. Drawn for a wide board
 *  and for a phone's; the stylesheet shows one. The finished picture is what is left when nothing moves. */
export function SendScene() {
    return <div className="send-scene" aria-hidden="true">{(['wide', 'tall'] as const).map(layout => {
        const { size: [width, height], school, letter, door } = sendBoards[layout], start = flightAt(0, layout), end = flightAt(1, layout);
        const trail = flightTrail(layout);
        return <svg key={layout} className={`paper-art send-board is-${layout}`} viewBox={`0 0 ${width} ${height}`} focusable="false">
            <style>{flightKeyframes(layout)}</style>
            <mask id={`trail-${layout}`} maskUnits="userSpaceOnUse" x="0" y="0" width={width} height={height}><path className="send-trail" style={{ animationName: `trail-${layout}` }} d={trail} pathLength={1} fill="none" stroke="#fff" strokeWidth="14"/></mask>
            <path d={trail} mask={`url(#trail-${layout})`} fill="none" stroke="var(--gold-on-board)" strokeWidth="3" strokeLinecap="round" strokeDasharray="1 10"/>
            <g transform={school}><PaperSchool/></g>
            <g transform={`translate(${start.x} ${start.y}) scale(${letter})`}><g className="send-letter" style={{ '--nose': `${start.angle + 90}deg` } as CSSProperties}>
                <Cut d="M0 -58L46 -12V58H-46V-12Z" fill={cream} lift={2}/>
                <g className="send-ink"><Print d="M-30 -4h60M-30 10h60M-30 24h44" width={4} opacity={.4}/><path d={disc(-22, 42, 7)} fill={coral}/></g>
                <g className="send-flap is-left"><path d="M0 -58H-46V-12Z" fill={cream}/><path className="send-shade" d="M0 -58H-46V-12Z" fill={ink}/></g>
                <g className="send-flap is-right"><path d="M0 -58H46V-12Z" fill={cream}/><path className="send-shade" d="M0 -58H46V-12Z" fill={ink}/></g>
            </g></g>
            <g className="send-plane" style={{ transform: `translate(${end.x}px,${end.y}px) rotate(${end.angle}deg)`, animationName: `fly-${layout}` }}><g transform={`scale(${letter})`}><g className="send-wings"><PaperPlane/></g></g></g>
            <Confetti x={door[0]} y={door[1]}/>
        </svg>;
    })}</div>;
}

const tree = (x: number, y: number, r: number, fill: string) => <g key={x}><Cut d={box(x - 3, y, 6, r + 14)} fill={gold} lift={.8}/><Cut d={disc(x, y, r)} fill={fill}/></g>;
/** What lies behind both landscapes: the sun, two clouds and the far hills, which run on past the sides of the picture. */
const Sky = ({ sun: [x, y] }: { sun: [number, number] }) => <>
    <g className="journey-sun"><g><path d={disc(x, y, 72)} fill="var(--art-glow)"/><Cut d={disc(x, y, 50)} fill={gold}/></g></g>
    <g className="journey-clouds"><g>
        <Cut d="M566 34a16 16 0 0 1 4 -31a24 24 0 0 1 45 -6a19 19 0 0 1 17 37Z" fill={cream} lift={1}/>
        <Cut d="M232 58a13 13 0 0 1 3 -25a19 19 0 0 1 36 -4a15 15 0 0 1 13 29Z" fill={cream} lift={1}/>
    </g></g>
    <g className="journey-far"><g><path d="M-1000 420V248C-820 200 -640 232 -470 218S-160 176 0 202S210 154 330 182S520 136 640 172S900 146 1100 200V420Z" fill="var(--art-mist)"/></g></g>
</>;
/** The land between a teacher and the school that will be theirs: the plane rests at the stop the teacher has reached, and the
 *  school lights up when there is an offer. The hills run on past both sides of the picture, under the words beside it. The
 *  teacher stands in front of it on the left (`TeacherPortrait`), and the nearest hill is the page's own. */
export function JourneyScene({ here, arrived }: { here: number; arrived: boolean }) {
    const until = overviewRests[here], rest = flightAt(until, 'overview'), trail = flightTrail('overview');
    return <svg className="paper-art journey-scene" viewBox="0 0 640 300" data-here={here} data-arrived={arrived || undefined} aria-hidden="true" focusable="false">
        <style>{flightKeyframes('overview', 32, until)}</style>
        <mask id="trail-overview" maskUnits="userSpaceOnUse" x="0" y="0" width="640" height="300"><path className="journey-trail" style={{ strokeDashoffset: 1 - until }} d={trail} pathLength={1} fill="none" stroke="#fff" strokeWidth="16"/></mask>
        <Sky sun={[384, 76]}/>
        <g className="journey-near"><g>
            <Cut d="M-1000 420V266C-700 242 -420 272 -120 250S180 214 330 228S560 204 700 222S960 214 1100 240V420Z" fill={olive}/>
            <path d="M120 320C190 262 300 290 372 264S464 246 526 240H574C572 262 480 266 430 284S300 306 250 330Z" fill={cream}/>
            {tree(312, 204, 17, teal)}{tree(342, 214, 12, olive)}{tree(420, 208, 14, teal)}
        </g></g>
        <g className="journey-school"><g transform="translate(284 18)"><PaperSchool/></g></g>
        <path d={trail} fill="none" stroke={ink} strokeWidth="3" strokeLinecap="round" strokeDasharray="1 10" opacity=".32"/>
        <path d={trail} mask="url(#trail-overview)" fill="none" stroke="var(--journey-flown)" strokeWidth="4" strokeLinecap="round" strokeDasharray="1 10"/>
        <g className="journey-plane" style={{ transform: `translate(${rest.x}px,${rest.y}px) rotate(${rest.angle}deg)` }}><g transform="scale(.78)"><PaperPlane/></g></g>
        {arrived && <Confetti x={530} y={150}/>}
    </svg>;
}

/** One piece of the school's picture: its paper once the school has earned it, and a dashed outline until then. */
const Piece = ({ on, ghost, children }: { on: boolean; ghost: string; children: ReactNode }) => <g className="portrait-piece" data-on={on || undefined}>
    <path className="portrait-ghost" d={ghost}/><g className="portrait-paper">{children}</g>
</g>;
/** Where the applicants' letters are on their way to the school: one for the first, up to three. */
const letters = [{ x: 206, y: 112, angle: 24, size: .74 }, { x: 118, y: 62, angle: 16, size: .6 }, { x: 66, y: 134, angle: 8, size: .5 }];

/** The school of /school, put together out of paper as the school gets on: the building with its details, a flag and a rosette
 *  once it is verified, a note on the board for an open post, letters flying in for the applicants, and the new teacher at the
 *  gate. The windows light up when there is a teacher to welcome. Decoration: the five stops say the same in words. */
export function SchoolScene({ here, arrived, built }: { here: number; arrived: boolean; built: { profile: boolean; verification: boolean; jobs: boolean; applicants: number; hired: boolean } }) {
    const [, teacherGhost, drawTeacher] = pieces[0];
    return <svg className="paper-art journey-scene school-scene" viewBox="0 0 640 300" data-here={here} data-arrived={arrived || undefined} aria-hidden="true" focusable="false">
        <Sky sun={[546, 96]}/>
        <g className="journey-near"><g>
            <Cut d="M-1000 420V266C-700 242 -420 272 -120 250S180 214 330 228S560 204 700 222S960 214 1100 240V420Z" fill={olive}/>
            <path d="M362 243H398C404 266 446 286 494 320H266C314 288 356 268 362 243Z" fill={cream}/>
            {tree(112, 214, 14, teal)}{tree(136, 222, 10, olive)}{tree(596, 200, 16, teal)}
        </g></g>
        <g className="journey-school"><g transform="translate(112 10)">
            <Piece on={built.profile} ghost="M204 124V234H332V124M192 126L268 66L344 126ZM254 234V190A14 14 0 0 1 282 190V234M218 142h24v26h-24ZM294 142h24v26h-24Z"><Schoolhouse/></Piece>
            <Piece on={built.verification} ghost="M268 66V22C282 16 290 30 306 23V44C290 50 282 36 268 42M322 154A20 20 0 1 0 362 154A20 20 0 1 0 322 154Z">
                <PaperFlag/>
                <Cut d="M331 164L326 200L338 192L342 172ZM353 164L358 200L346 192L342 172Z" fill={coral} lift={1}/>
                <Cut d={disc(342, 154, 21)} fill={gold} lift={1.6}/><path d={disc(342, 154, 14)} fill={cream}/><Print d="M335 154l5 5.500 9-11" color={teal} width={4}/>
            </Piece>
        </g></g>
        <g className="school-board"><g>
            <Strip d="M176 206V268M250 206V268" color={gold} width={7}/>
            <Cut d={box(160, 150, 106, 78, 6)} fill={gold} lift={2}/><path d={box(167, 157, 92, 64, 3)} fill={ink} opacity=".82"/>
            <Piece on={built.jobs} ghost="M188 166H238V212H188Z">
                <g transform="rotate(-4 213 189)"><Cut d={box(186, 164, 54, 50, 3)} fill={cream} lift={1.4}/><Print d="M195 184h26" color={coral} width={5}/><Print d="M195 194h36M195 203h24" width={3} opacity={.4}/><Cut d={disc(213, 168, 4.500)} fill={coral} lift={.8}/></g>
            </Piece>
        </g></g>
        <g className="school-letters"><g>
            <Piece on={built.applicants > 0} ghost="M246 130L170 84L188 118L164 138Z">
                {letters.slice(0, Math.max(1, built.applicants)).map(({ x, y, angle, size }) => <g key={x} transform={`translate(${x} ${y}) rotate(${angle}) scale(${size})`}>
                    <Print d="M-64 0H-132" color="var(--journey-flown)" width={5} dash="1 13"/><PaperPlane/>
                </g>)}
            </Piece>
        </g></g>
        <g className="school-teacher"><g transform="translate(448 146) scale(.66)"><Piece on={built.hired} ghost={teacherGhost}>{drawTeacher('')}</Piece></g></g>
        {arrived && <Confetti x={400} y={150}/>}
    </svg>;
}

/** A school that wants this teacher: their place beside it is a dashed outline until they say yes. */
export function OfferArt({ accepted }: { accepted: boolean }) {
    const [, teacherGhost, drawTeacher] = pieces[0];
    return <svg className="paper-art offer-art" viewBox="0 0 380 260" data-accepted={accepted || undefined} aria-hidden="true" focusable="false">
        <g><PaperSchool/></g>
        <g><g transform="translate(-26 74) scale(.74)"><g className="portrait-piece" data-on={accepted || undefined}>
            <path className="portrait-ghost" d={teacherGhost}/><g className="portrait-paper">{drawTeacher('')}</g>
        </g></g></g>
        <g><Cut d="M2 236C70 214 180 240 250 238S350 232 378 236Q382 256 366 256H14Q-2 256 2 236Z" fill={olive}/></g>
        {accepted && <Confetti x={92} y={150}/>}
    </svg>;
}
