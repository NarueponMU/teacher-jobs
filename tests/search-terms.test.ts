import { test } from 'node:test';
import assert from 'node:assert/strict';
import { correctedQuery, markedParts, searchTerms } from '../src/lib/search-terms.ts';

/** Whether a job whose searchable text is `fields` answers the search, the way the query asks the database. */
const finds = (q: string, ...fields: string[]) =>
    searchTerms(q).every(names => names.some(name => fields.some(field => field.toLowerCase().includes(name))));

const math = ['ครูคณิตศาสตร์', 'โรงเรียนกรีนวูดวิทยา', 'คณิตศาสตร์', 'ประถมศึกษา', 'กรุงเทพมหานคร', 'บางนา'];
const english = ['ครูภาษาอังกฤษ', 'โรงเรียนเมเปิลนานาชาติ', 'ภาษาต่างประเทศ', 'มัธยมศึกษาตอนต้น', 'เชียงใหม่', 'เมืองเชียงใหม่'];
const early = ['ครูปฐมวัย', 'โรงเรียนต้นกล้าศึกษา', 'ปฐมวัย', 'ปฐมวัย', 'นครราชสีมา', 'เมืองนครราชสีมา'];
const sport = ['ครูพลศึกษา', 'โรงเรียนภูผาศึกษา', 'สุขศึกษาและพลศึกษา', 'มัธยมศึกษาตอนปลาย', 'ขอนแก่น', 'เมืองขอนแก่น'];

test('words separated by spaces may match different things about a job', () => {
    for (const q of ['ครู คณิตศาสตร์', 'คณิตศาสตร์ กรุงเทพ', 'คณิต ประถม', 'กรีนวูด คณิต'])
        assert.ok(finds(q, ...math), q);
    assert.ok(!finds('คณิตศาสตร์ เชียงใหม่', ...math));
    assert.ok(!finds('คณิตศาสตร์ เชียงใหม่', ...english));
});

test('Thai written without spaces is split into words', () => {
    assert.ok(finds('ครูอังกฤษ', ...english));
    assert.ok(finds('ครูสอนคณิต', ...math));
    assert.ok(finds('ครูคณิตศาสตร์กรุงเทพ', ...math));
    assert.ok(!finds('ครูอังกฤษ', ...math));
});

test('every prefix of a name still finds it, so results stay while someone types', () => {
    for (const [job, name] of [[math, 'ครูคณิตศาสตร์'], [math, 'โรงเรียนกรีนวูดวิทยา'], [english, 'เชียงใหม่'], [sport, 'มัธยมศึกษาตอนปลาย']] as const)
        for (let end = 1; end <= name.length; end++)
            assert.ok(finds(name.slice(0, end), ...job), name.slice(0, end));
});

test('short and everyday names find the official one', () => {
    for (const q of ['กทม', 'กทม.', 'math', 'Math กทม']) assert.ok(finds(q, ...math), q);
    for (const q of ['english', 'ครูอังกฤษ ม.ต้น']) assert.ok(finds(q, ...english), q);
    for (const q of ['อนุบาล', 'ครูอนุบาลโคราช']) assert.ok(finds(q, ...early), q);
    for (const q of ['พละ', 'ครูพละ', 'พละ ม.ปลาย']) assert.ok(finds(q, ...sport), q);
    assert.ok(finds('วิทย์', 'ครูวิทยาศาสตร์'));
    assert.ok(!finds('อนุบาล', ...math));
});

test('filler words are ignored beside others but still searched on their own', () => {
    assert.ok(finds('หางานครูคณิต', 'Math Teacher', 'คณิตศาสตร์'));
    assert.deepEqual(searchTerms('ครู'), [['ครู']]);
});

test('a search of only symbols or spaces', () => {
    assert.deepEqual(searchTerms('   '), []);
    assert.deepEqual(searchTerms('%'), [['%']]);
});

test('marks the words that matched and nothing else', () => {
    const marked = (text: string, q: string) => markedParts(text, q).filter(part => part.marked).map(part => part.text);
    assert.deepEqual(marked('ครูคณิตศาสตร์', 'คณิตศาสตร์'), ['คณิตศาสตร์']);
    assert.deepEqual(marked('ครูคณิตศาสตร์', 'ครูคณิตศาสตร์'), ['ครูคณิตศาสตร์']);
    assert.deepEqual(marked('ครูภาษาอังกฤษ', 'ครูอังกฤษ'), ['อังกฤษ']);
    assert.deepEqual(marked('กรุงเทพมหานคร', 'กทม'), ['กรุงเทพ']);
    assert.deepEqual(marked('Math Teacher', 'math'), ['Math']);
    // The last letter typed so far is not a word to look for elsewhere.
    assert.deepEqual(marked('โรงเรียนศรีวิทยา', 'คณิตศ'), []);
    for (const [text, q] of [['ครูคณิตศาสตร์', 'คณิต'], ['Coding / Robotics', 'coding'], ['ครู', '']])
        assert.equal(markedParts(text, q).map(part => part.text).join(''), text);
});

const openings = ['ครูคณิตศาสตร์', 'ครูภาษาอังกฤษ', 'ครูคอมพิวเตอร์และ Coding', 'สังคมศึกษา ศาสนา และวัฒนธรรม', 'โรงเรียนกรีนวูดวิทยา', 'เชียงใหม่', 'กรุงเทพมหานคร', 'ปฐมวัย'];

test('a misspelled word is corrected to one the openings use', () => {
    for (const [typed, meant] of [
        ['คณิตศาตร์', 'คณิตศาสตร์'], ['ครูคณิตศาตร์', 'ครูคณิตศาสตร์'], ['ครูภาษาอังกฤศ', 'ครูภาษาอังกฤษ'], ['คอมพิวเตอล์', 'คอมพิวเตอร์'],
        ['คณิตศาสตร์ เชียงไหม่', 'คณิตศาสตร์ เชียงใหม่'], ['codimg', 'coding'], ['สังคมศึกสา', 'สังคมศึกษา'], ['กรีนวูดวิทญา', 'กรีนวูดวิทยา'],
    ])
        assert.equal(correctedQuery(typed, openings), meant, typed);
});

test('words that are right, short, or like nothing on offer are left alone', () => {
    for (const q of ['คณิตศาสตร์', 'ครูคณิต', 'คอมพิวเตอ', 'กทม', 'math', 'ครู', 'โรงเรียน', 'พละ', 'นักบินอวกาศ', 'xyzxyz', '', '   '])
        assert.equal(correctedQuery(q, openings), undefined, q);
});
