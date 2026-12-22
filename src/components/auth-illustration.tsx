import type { CSSProperties } from 'react';

/*
 * The sign-in board: a school drawn in gold on dark glass, and the network of
 * teachers a match travels across to reach it. Coordinates are viewBox units.
 */

/** Position in a staggered sequence, read by the CSS as --i. */
const order = (index: number) => ({ '--i': index }) as CSSProperties;

const nodes = { teacher: [44, 236], other: [64, 128], a: [112, 180], b: [196, 150], c: [152, 92], d: [252, 44], e: [334, 118], school: [450, 102], far: [574, 52] } as const;
type Node = keyof typeof nodes;
const links: [Node, Node][] = [['teacher', 'a'], ['other', 'a'], ['other', 'c'], ['a', 'b'], ['a', 'c'], ['c', 'd'], ['b', 'e'], ['d', 'e'], ['e', 'school'], ['school', 'far'], ['d', 'far']];
/** The route a match takes, from the teacher at the left to the school's roof. */
const matchRoute: Node[] = ['teacher', 'a', 'b', 'e', 'school'];
const matchPath = matchRoute.map((node, index) => `${index ? 'L' : 'M'}${nodes[node][0]} ${nodes[node][1]}`).join(' ');

/** Window columns of the two wings and the rows of the two floors; 1 = light on. */
const windowColumns = [318, 342, 366, 390, 496, 520, 544, 568];
const floors = [{ y: 180, lit: [1, 0, 1, 1, 1, 1, 0, 1] }, { y: 226, lit: [0, 1, 1, 0, 1, 0, 1, 1] }];
const windows = floors.flatMap(floor => windowColumns.map((x, column) => ({ x, y: floor.y, on: floor.lit[column] === 1 })));
/** Lit windows come on one after another, in reading order. */
const lightOrder = (index: number) => windows.slice(0, index).filter(window => window.on).length;

function School() {
    return <g id="auth-school">
        <path className="auth-draw" pathLength={1} style={order(0)} d="M292 170 L306 158 H594 L608 170 Z"/>
        <rect className="auth-draw" pathLength={1} style={order(1)} x={300} y={170} width={308} height={88}/>
        <path className="auth-draw" pathLength={1} style={order(2)} d="M300 214 H422 M478 214 H608"/>
        {/* Entrance hall with a Thai gable: roof finials at the peak and the eaves. */}
        <rect className="auth-draw auth-hall" pathLength={1} style={order(3)} x={422} y={140} width={56} height={118}/>
        <path className="auth-draw" pathLength={1} style={order(4)} d="M410 143 L450 102 L490 143 M424 139 L450 113 L476 139"/>
        <path className="auth-draw" pathLength={1} style={order(5)} d="M450 102 q2 -9 8 -13 M410 143 q-7 -1 -10 -8 M490 143 q7 -1 10 -8"/>
        <circle className="auth-draw" pathLength={1} style={order(6)} cx={450} cy={162} r={9}/>
        <path className="auth-draw" pathLength={1} style={order(6)} d="M450 162 V155.5 M450 162 L455 164.5"/>
        <path className="auth-door" d="M438 258 V234 a12 12 0 0 1 24 0 V258"/>
        {windows.map(({ x, y, on }, index) => <rect key={`${x}-${y}`} className={on ? 'auth-window is-lit' : 'auth-window'} style={on ? order(lightOrder(index)) : undefined} x={x} y={y} width={14} height={18} rx={1.5}/>)}
        {/* The flag pole every Thai school has out front. */}
        <path className="auth-draw" pathLength={1} style={order(7)} d="M262 258 V88 M250 258 H274 M254 254.5 H270"/>
        <circle className="auth-pole-top" cx={262} cy={85} r={2.5}/>
        <path className="auth-flag" d="M263 92 C275 87 287 97 299 92 V112 C287 117 275 107 263 112 Z"/>
    </g>;
}

export function AuthIllustration() {
    return <svg className="auth-illustration-art" viewBox="20 24 620 276" preserveAspectRatio="xMaxYMax meet" focusable="false">
        <defs>
            <radialGradient id="auth-glow" cx="0.5" cy="0.5" r="0.5">
                <stop offset="0" stopColor="#e0c58f" stopOpacity=".2"/>
                <stop offset="1" stopColor="#e0c58f" stopOpacity="0"/>
            </radialGradient>
            <linearGradient id="auth-ground" x1="0" x2="1" y1="0" y2="0">
                <stop offset="0" stopColor="#e0c58f" stopOpacity="0"/>
                <stop offset=".35" stopColor="#e0c58f" stopOpacity=".55"/>
                <stop offset="1" stopColor="#e0c58f" stopOpacity=".3"/>
            </linearGradient>
            <linearGradient id="auth-reflection-fade" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stopColor="#fff" stopOpacity=".3"/>
                <stop offset="1" stopColor="#fff" stopOpacity="0"/>
            </linearGradient>
            <mask id="auth-reflection-mask" maskUnits="userSpaceOnUse" x="0" y="258" width="640" height="42">
                <rect x="0" y="258" width="640" height="42" fill="url(#auth-reflection-fade)"/>
            </mask>
        </defs>
        <ellipse className="auth-glow" cx={455} cy={196} rx={230} ry={118} fill="url(#auth-glow)"/>
        <g className="auth-links">
            {links.map(([from, to], index) => <line key={`${from}-${to}`} className="auth-link" pathLength={1} style={order(index)} x1={nodes[from][0]} y1={nodes[from][1]} x2={nodes[to][0]} y2={nodes[to][1]}/>)}
        </g>
        <School/>
        <g mask="url(#auth-reflection-mask)"><use href="#auth-school" transform="translate(0 516) scale(1 -1)"/></g>
        <line className="auth-ground" x1={150} y1={258.5} x2={640} y2={258.5} stroke="url(#auth-ground)"/>
        <path className="auth-pulse" d={matchPath} pathLength={100}/>
        {(Object.keys(nodes) as Node[]).map((node, index) => {
            const end = node === 'teacher' || node === 'school';
            return <circle key={node} className={end ? 'auth-node is-end' : 'auth-node'} style={order(index)} cx={nodes[node][0]} cy={nodes[node][1]} r={end ? 4.5 : 3.25}/>;
        })}
        <circle className="auth-halo" cx={nodes.school[0]} cy={nodes.school[1]} r={4.5}/>
    </svg>;
}
