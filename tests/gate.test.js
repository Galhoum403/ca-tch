const assert = require('assert');

process.env.SITE_PASSWORD = 'test-site-password';
const gate = require('../server/gate');

assert.strictEqual(gate.checkPassword('test-site-password'), true);
assert.strictEqual(gate.checkPassword('wrong'), false);
assert.strictEqual(gate.checkPassword(''), false);
assert.strictEqual(gate.isAuthed(''), false);
assert.strictEqual(gate.isAuthed('catch_gate=wrong'), false);
assert.strictEqual(gate.isAuthed(`other=1; catch_gate=${gate.cookieValue()}`), true);

// Changing the env password invalidates cookies issued for the old one.
const oldCookie = `catch_gate=${gate.cookieValue()}`;
process.env.SITE_PASSWORD = 'rotated-password';
assert.strictEqual(gate.isAuthed(oldCookie), false);
assert.strictEqual(gate.checkPassword('rotated-password'), true);

assert.ok(gate.gatePage({ next: '/?room=ABC123' }).includes('/?room=ABC123'));
assert.ok(!gate.gatePage({ next: '//evil.example' }).includes('//evil.example'));

console.log('gate tests passed');
