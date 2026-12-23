import type { ReactNode } from 'react';

/* Cut-paper pictures, drawn in code. Each one is flat shapes in layers: a layer casts a shadow in the subject's
   ink on whatever lies under it, so the same drawing sits right on every subject's paper. Colours are the
   `--art-*` papers in globals.css. The pictures only decorate: the subject's name is always written beside them. */

const cream = 'var(--art-cream)', gold = 'var(--art-gold)', coral = 'var(--art-coral)', pink = 'var(--art-pink)', violet = 'var(--art-violet)';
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
function Print({ d, color = ink, width = 2.4, dash, opacity }: { d: string; color?: string; width?: number; dash?: string; opacity?: number }) {
    return <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={dash} opacity={opacity}/>;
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

/** A school's magnifying glass finds a teacher's profile. */
export function FoundProfileArt() {
    return <svg className="paper-art" viewBox="0 0 380 260" aria-hidden="true" focusable="false">
        <g className="art-back">
            <Cut d={box(332, 180, 8, 54)} fill={gold}/><Cut d={disc(336, 172, 26)} fill={olive}/>
            <Strip d="M268 22V72" color={cream} width={5}/><Cut d="M270 22C282 16 290 30 306 23V44C290 50 282 36 270 42Z" fill={coral}/>
            <Cut d={box(204, 122, 128, 112)} fill={cream} lift={2}/>
            <Cut d="M192 126L268 66L344 126Z" fill={teal} lift={2}/>
            <Cut d={disc(268, 104, 12)} fill={cream} lift={.8}/><Print d="M268 97v7l5 3" width={2.400}/>
            <path d={box(218, 142, 24, 26, 3) + box(294, 142, 24, 26, 3) + box(218, 184, 24, 26, 3) + box(294, 184, 24, 26, 3)} fill={sky}/>
            <Cut d="M254 234V190A14 14 0 0 1 282 190V234Z" fill={coral} lift={.8}/>
            <Cut d="M136 240C176 222 338 222 378 240Q378 244 372 244H142Q136 244 136 240Z" fill={olive}/>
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
