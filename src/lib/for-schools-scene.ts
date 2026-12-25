/** Where things are in the pictures of /for-schools, written by tools/school-model together with them. Every place is
 *  a share (0 to 1) of its picture's width and height. */
import json from '@/assets/for-schools/scene.json';

export type Point = [x: number, y: number];
export type Box = { x: number; y: number; w: number; h: number };
/** `opening` is the outline the sliding leaf is seen through, `slide` how far it travels. */
export type Gate = { ratio: number; seal: Box; leaf: Box; opening: Point[]; slide: Point };
export type SceneData = {
    model: { ratio: number; rooms: { bay: number; floor: number; corners: Point[] }[]; dark: Point; last: Box; lastPhone: Box; close: Box; closePhone: Box; phoneCrop: Box };
    room: { ratio: number; board: Point; chair: Point; pinboard: Point; desks: Point };
    gate: Gate & { phone: Gate };
    inside: { ratio: number; tray: Point; phone: { ratio: number; tray: Point } };
    score: { ratio: number; sheet: Box; layers: { box: Box; edge: Point; weight: number; points: number }[] };
    dawn: { ratio: number };
    /** What the pictures were rendered from; a test compares it with the sample data. */
    words: { school: string; name: string; job: string; experience: string; province: string; skills: string };
};
export const scene = json as unknown as SceneData;
