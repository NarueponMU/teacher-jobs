import { searchSynonyms } from '../messages/th.ts';

const MAX_LENGTH = 150;
const MAX_TERMS = 12;
/** Words that say "a teaching job" and nothing about which one: "หางานครูคณิต" is a search for "คณิต". */
const fillers = new Set(['ครู', 'คุณครู', 'อาจารย์', 'สอน', 'หา', 'งาน', 'หางาน', 'ตำแหน่ง', 'รับสมัคร', 'สมัคร', 'วิชา', 'ชั้น', 'ระดับ', 'โรงเรียน', 'จังหวัด', 'ใน', 'ที่']);
const thaiWords = new Intl.Segmenter('th', { granularity: 'word' });

const withoutStops = (word: string) => word.replaceAll('.', '');
const synonyms = new Map(searchSynonyms.flatMap(names => names.map(name => [withoutStops(name), names] as const)));

/** What was typed between spaces. */
const typed = (q: string) => q.slice(0, MAX_LENGTH).toLowerCase().split(/\s+/).filter(Boolean);

/** Thai is written without spaces, so each piece is split into words, unless it is a known short name such as "ม.ต้น". */
function words(piece: string) {
    if (synonyms.has(withoutStops(piece))) return [piece];
    const found = [...thaiWords.segment(piece)].filter(part => part.isWordLike).map(part => part.segment);
    return found.length ? found : [piece];
}

/**
 * The search text as terms, in lower case. A job matches when every term is found in it, each
 * anywhere; a term is a list of names for one thing, and any of them will do.
 */
export function searchTerms(q: string): string[][] {
    const all = [...new Set(typed(q).flatMap(words))];
    const telling = all.filter(word => !fillers.has(word));
    return (telling.length ? telling : all).slice(0, MAX_TERMS)
        .map(word => [...synonyms.get(withoutStops(word)) ?? [word]]);
}

/** The text in pieces, with those the search matched marked, so a card shows why it was found. */
export function markedParts(text: string, q: string): { text: string; marked: boolean }[] {
    const lower = text.toLowerCase();
    const marks = new Array<boolean>(text.length).fill(false);
    for (const name of new Set([...typed(q), ...searchTerms(q).flat()])) {
        // A single letter is a word still being typed.
        if (name.length < 2) continue;
        for (let at = lower.indexOf(name); at !== -1; at = lower.indexOf(name, at + name.length))
            marks.fill(true, at, at + name.length);
    }
    const parts: { text: string; marked: boolean }[] = [];
    marks.forEach((marked, index) => {
        const last = parts.at(-1);
        if (last?.marked === marked) last.text += text[index];
        else parts.push({ text: text[index], marked });
    });
    return parts;
}
