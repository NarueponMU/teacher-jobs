import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

const dir = 'src/assets/for-schools';
const avif = () => existsSync(dir) ? readdirSync(dir).filter(name => name.endsWith('.avif')) : [];
const phone = () => avif().filter(name => name.endsWith('-phone.avif'));
const wide = () => avif().filter(name => !name.endsWith('-phone.avif'));
const opening = (names: string[]) => names.filter(name => /^(dusk|lit|last|close)(-phone)?\.avif$/.test(name));
const kb = (names: string[]) => names.reduce((sum, name) => sum + statSync(path.join(dir, name)).size, 0) / 1024;

// The limits agreed in docs/superpowers/specs/2026-12-25-for-schools-3d-design.md. Over one? Crop empty edges or join
// pictures; the quality was chosen by eye and stays.
test('the pictures of /for-schools stay within the agreed weight', () => {
    for (const [set, first, page, label] of [[wide(), 450, 900, 'wide'], [phone(), 250, 450, 'phone']] as const) {
        assert.equal(opening(set).length, 4, `${label}: the opening scene has four pictures`);
        assert.ok(kb(opening(set)) <= first, `${label} opening scene: ${kb(opening(set)).toFixed(0)} KB, limit ${first}`);
        assert.ok(kb(set) <= page, `${label} page: ${kb(set).toFixed(0)} KB, limit ${page}`);
    }
});
test('every picture has a fallback for browsers without AVIF', () => {
    assert.ok(avif().length > 0);
    for (const name of avif())
        assert.ok(existsSync(path.join(dir, name.replace('.avif', '.webp'))), name);
});
