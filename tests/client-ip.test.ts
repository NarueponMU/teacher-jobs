import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clientKey, UNIDENTIFIED_CLIENT } from '../src/lib/client-ip.ts';
const trusted = { TRUST_PROXY: 'true' };
const forwarded = (value?: string) => new Headers(value === undefined ? {} : { 'x-forwarded-for': value });
test('forwarded addresses are ignored unless TRUST_PROXY=true', () => {
    assert.equal(clientKey(forwarded('203.0.113.7'), {}), UNIDENTIFIED_CLIENT);
    assert.equal(clientKey(forwarded('203.0.113.7'), { TRUST_PROXY: '1' }), UNIDENTIFIED_CLIENT);
    assert.equal(clientKey(forwarded('203.0.113.7'), trusted), '203.0.113.7');
});
test('behind a trusted proxy only the address the proxy appended counts', () => {
    assert.equal(clientKey(forwarded('198.51.100.1, 203.0.113.7'), trusted), '203.0.113.7');
    assert.equal(clientKey(forwarded(' 203.0.113.7 '), trusted), '203.0.113.7');
});
test('missing or malformed forwarded addresses fall back to the shared bucket', () => {
    for (const value of [undefined, '', 'not-an-ip', '203.0.113.7, ', '999.1.1.1'])
        assert.equal(clientKey(forwarded(value), trusted), UNIDENTIFIED_CLIENT, String(value));
});
test('IPv6 clients are grouped by /64 and IPv4-mapped addresses count as IPv4', () => {
    const key = (value: string) => clientKey(forwarded(value), trusted);
    assert.equal(key('2001:db8:1:2:aaaa::1'), '2001:db8:1:2::/64');
    assert.equal(key('2001:0DB8:0001:0002:bbbb:cccc:dddd:eeee'), '2001:db8:1:2::/64');
    assert.equal(key('2001:db8::1'), '2001:db8:0:0::/64');
    assert.notEqual(key('2001:db8:1:3::1'), key('2001:db8:1:2::1'));
    assert.equal(key('::ffff:203.0.113.7'), '203.0.113.7');
});
