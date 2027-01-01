import assert from 'node:assert/strict';
import test from 'node:test';
import { currentItem, footerFor, menuFor } from '../src/lib/navigation.ts';
import type { Role } from '../src/lib/types.ts';

const labels = (role?: Role) => menuFor(role).main.map(item => item.label);
const current = (role: Role | undefined, pathname: string) => currentItem(menuFor(role).main, pathname)?.label;

test('each role sees its own tasks, five at most', () => {
    assert.deepEqual(labels(), ['ค้นหางาน', 'ค้นหาโรงเรียน', 'สำหรับโรงเรียน']);
    assert.deepEqual(labels('TEACHER'), ['ภาพรวม', 'ค้นหางาน', 'ค้นหาโรงเรียน', 'งานที่บันทึก', 'ใบสมัคร']);
    assert.deepEqual(labels('SCHOOL'), ['ภาพรวม', 'ประกาศงาน', 'ผู้สมัคร', 'นัดสัมภาษณ์', 'ค้นหาครู']);
    assert.deepEqual(labels('ADMIN'), ['ภาพรวม', 'โรงเรียน', 'ผู้ใช้งาน', 'ประกาศงาน', 'ประวัติ']);
});

test('no destination has two entries', () => {
    for (const role of [undefined, 'TEACHER', 'SCHOOL', 'ADMIN'] as const) {
        const { main, account } = menuFor(role);
        const addresses = [...main, ...account].flatMap(item => [item.href, ...item.within ?? []]);
        assert.equal(new Set(addresses).size, addresses.length, role ?? 'visitor');
    }
});

test('the current entry covers the pages below it', () => {
    assert.equal(current('TEACHER', '/teacher'), 'ภาพรวม');
    assert.equal(current('TEACHER', '/teacher/applications/a-1'), 'ใบสมัคร');
    assert.equal(current('TEACHER', '/teacher/interviews'), 'ใบสมัคร');
    assert.equal(current('TEACHER', '/jobs/job-1/apply'), 'ค้นหางาน');
    assert.equal(current('SCHOOL', '/school/jobs/new'), 'ประกาศงาน');
    assert.equal(current(undefined, '/for-schools'), 'สำหรับโรงเรียน');
    assert.equal(current('ADMIN', '/admin/hires'), 'ประกาศงาน');
});

test('a page without an entry lights none', () => {
    assert.equal(current('SCHOOL', '/schools/school-1'), undefined);
    assert.equal(current('SCHOOL', '/jobs'), undefined);
    assert.equal(current('TEACHER', '/teacher/profile'), undefined);
    assert.equal(current(undefined, '/'), undefined);
    assert.equal(currentItem(menuFor('SCHOOL').account, '/school/verification')?.href, '/school/profile');
});

test('the logo leads to the homepage, which speaks to teachers, or to the first page of whoever else is signed in', () => {
    assert.equal(menuFor().logo, '/');
    assert.equal(menuFor('TEACHER').logo, '/');
    assert.equal(menuFor('SCHOOL').logo, '/school');
    assert.equal(menuFor('ADMIN').logo, '/admin');
});

test('the footer offers an account to visitors only', () => {
    const addresses = (role?: Role) => footerFor(role).flatMap(column => column.links.map(link => link.href));
    assert.ok(addresses().includes('/register?role=SCHOOL') && addresses().includes('/login'));
    for (const role of ['TEACHER', 'SCHOOL', 'ADMIN'] as const) {
        assert.deepEqual(addresses(role).filter(href => /^\/(register|login|for-schools)/.test(href)), [], role);
        const { main, account } = menuFor(role);
        assert.deepEqual(addresses(role).sort(), [...main, ...account].map(item => item.href).sort(), role);
    }
});
