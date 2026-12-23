/** The way a letter flies to the school once it is folded, in the units of the picture (`SendScene` in paper-art.tsx):
 *  off the desk, once around a loop, and down to the door. `tall` is the same flight on a phone. */
type Point = readonly [x: number, y: number];
interface Route { start: Point; lift: Point; level: Point; loop: { x: number; y: number; r: number }; turn: Point; dive: Point; end: Point }
export type FlightLayout = 'wide' | 'tall';
const routes: Record<FlightLayout, Route> = {
    wide: { start: [112, 180], lift: [180, 150], level: [270, 196], loop: { x: 356, y: 128, r: 68 }, turn: [450, 196], dive: [470, 250], end: [548, 264] },
    tall: { start: [62, 236], lift: [62, 176], level: [98, 160], loop: { x: 148, y: 108, r: 52 }, turn: [205, 160], dive: [166, 274], end: [206, 288] },
};
export interface FlightPoint { x: number; y: number; angle: number }

const curve = (a: Point, b: Point, c: Point, d: Point, t: number): Point => {
    const at = (i: 0 | 1) => (1 - t) ** 3 * a[i] + 3 * (1 - t) ** 2 * t * b[i] + 3 * (1 - t) * t * t * c[i] + t ** 3 * d[i];
    return [at(0), at(1)];
};
const STEPS = 160;
/** Points along the route with the distance flown so far, so the plane keeps an even speed through the loop. */
function sample({ start, lift, level, loop, turn, dive, end }: Route) {
    const foot: Point = [loop.x, loop.y + loop.r];
    const points: Point[] = [];
    for (let i = 0; i < STEPS; i++) points.push(curve(start, lift, level, foot, i / STEPS));
    for (let i = 0; i < STEPS; i++) {
        const angle = Math.PI / 2 - 2 * Math.PI * i / STEPS;
        points.push([loop.x + loop.r * Math.cos(angle), loop.y + loop.r * Math.sin(angle)]);
    }
    for (let i = 0; i <= STEPS; i++) points.push(curve(foot, turn, dive, end, i / STEPS));
    let flown = 0, heading = 0;
    return points.map(([x, y], i) => {
        const [fromX, fromY] = points[Math.max(0, i - 1)], [toX, toY] = points[Math.min(points.length - 1, i + 1)];
        flown += Math.hypot(x - fromX, y - fromY);
        // Turning through the loop must go on past a full circle instead of jumping back.
        const angle = Math.atan2(toY - fromY, toX - fromX) * 180 / Math.PI;
        heading += ((angle - heading) % 360 + 540) % 360 - 180;
        return { x, y, angle: heading, flown };
    });
}
const flights = { wide: sample(routes.wide), tall: sample(routes.tall) };

/** Where the plane is, and which way it points, after `t` (0 to 1) of the way. */
export function flightAt(t: number, layout: FlightLayout = 'wide'): FlightPoint {
    const points = flights[layout], target = Math.min(1, Math.max(0, t)) * points[points.length - 1].flown;
    const next = Math.max(1, points.findIndex(point => point.flown >= target));
    const a = points[next - 1], b = points[next], share = (target - a.flown) / (b.flown - a.flown || 1);
    const between = (from: number, to: number) => Math.round((from + (to - from) * share) * 100) / 100;
    return { x: between(a.x, b.x), y: between(a.y, b.y), angle: between(a.angle, b.angle) };
}
/** Off slowly, quick through the loop, and down softly. CSS eases between two keyframes, not over all of them, so it is worked out here. */
const eased = (t: number) => (1 - Math.cos(Math.PI * t)) / 2;
/** The flight and the chalk line behind it as CSS keyframes, `fly-wide` and `trail-wide`. */
export function flightKeyframes(layout: FlightLayout, stops = 48) {
    const steps = Array.from({ length: stops + 1 }, (_, i) => ({ at: `${(i / stops * 100).toFixed(2)}%`, t: eased(i / stops) }));
    const fly = steps.map(({ at, t }) => { const { x, y, angle } = flightAt(t, layout); return `${at}{transform:translate(${x}px,${y}px) rotate(${angle}deg)}`; });
    const trail = steps.map(({ at, t }) => `${at}{stroke-dashoffset:${(1 - t).toFixed(4)}}`);
    return `@keyframes fly-${layout}{${fly.join('')}}@keyframes trail-${layout}{${trail.join('')}}`;
}
/** The chalk line the plane leaves behind, as an SVG path. */
export const flightTrail = (layout: FlightLayout) => 'M' + Array.from({ length: 91 }, (_, i) => {
    const { x, y } = flightAt(i / 90, layout);
    return `${x} ${y}`;
}).join('L');
