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

/** How many letters must be added, dropped, changed or swapped with their neighbour to turn `a` into `b`. */
function editDistance(a: string, b: string) {
    let [before, last] = [[] as number[], Array.from({ length: b.length + 1 }, (_, j) => j)];
    for (let i = 1; i <= a.length; i++) {
        const row = [i];
        for (let j = 1; j <= b.length; j++) {
            row[j] = Math.min(last[j] + 1, row[j - 1] + 1, last[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
            if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
                row[j] = Math.min(row[j], before[j - 2] + 1);
        }
        [before, last] = [last, row];
    }
    return last[b.length];
}

const leadingFillers = [...fillers].filter(word => word.length > 2).sort((a, b) => b.length - a.length);
/** "ครู" and "คณิตศาสตร์" of "ครูคณิตศาสตร์". */
function splitFiller(word: string): [filler: string, rest: string] {
    const filler = leadingFillers.find(name => word.startsWith(name));
    return filler ? [filler, word.slice(filler.length)] : ['', word];
}

/**
 * The search text with its misspelled words put right, or undefined when nothing looks misspelled.
 * `texts` is what the search looks in: a word found there is right, and only words from there are offered.
 */
export function correctedQuery(q: string, texts: readonly string[]): string | undefined {
    const known = texts.map(text => text.toLowerCase());
    const vocabulary = new Set([...known.flatMap(text => text.split(/[\s/]+|และ/)).map(word => splitFiller(word)[1]), ...searchSynonyms.flat()]);
    let changed = false;
    const fixed = typed(q).map(piece => {
        const [filler, word] = splitFiller(piece);
        // One slip in a short word, two in a long one: more would be a guess.
        const limit = word.length < 4 ? 0 : word.length < 8 ? 1 : 2;
        if (!limit || searchTerms(piece).every(names => names.some(name => known.some(text => text.includes(name)))))
            return piece;
        let [best, distance] = ['', limit + 1];
        for (const candidate of vocabulary) {
            if (candidate.length < 4 || Math.abs(candidate.length - word.length) > limit)
                continue;
            const d = editDistance(word, candidate);
            if (d && d < distance)
                [best, distance] = [candidate, d];
        }
        if (!best)
            return piece;
        changed = true;
        return filler + best;
    });
    return changed ? fixed.join(' ') : undefined;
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
