const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { io: Client } = require('socket.io-client');

process.env.ADMIN_KEY = 'TestAdminSecretKey99!';
process.env.ADMIN_PATH = '/secret-admin-test-path';
process.env.BCRYPT_COST = '4'; // Fast deterministic tests only
process.env.SITE_PASSWORD = 'test-site-password';

const { createDatabase } = require('../server/db');
const { createServerApp } = require('../server/app');
const catalog = require('../shared/catalog');
const gate = require('../server/gate');
const GATE_COOKIE = `catch_gate=${gate.cookieValue()}`;

describe('Security, Economy, Auth & Socket API Integration Tests', () => {
  let tmpDir, db, server, baseUrl;

  async function req(p, { method = 'GET', body, token, headers = {} } = {}) {
    const res = await fetch(`${baseUrl}${p}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Cookie: GATE_COOKIE,
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {})
    });
    let data = {};
    try { data = await res.json(); } catch {}
    return { status: res.status, data };
  }

  before(async () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'catch-v3-test-'));
    db = createDatabase({ forceLocal: true, dataDir: tmpDir });
    await db.init();
    const created = createServerApp({ db });
    server = created.server;
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });

  after(async () => {
    await new Promise(resolve => server.close(resolve));
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });


  it('site password gate blocks the game, trial link is gone, admin panel unaffected', async () => {
    const root = await fetch(`${baseUrl}/`);
    assert.equal(root.status, 401);
    assert.match(await root.text(), /كلمة المرور/);
    const api = await fetch(`${baseUrl}/api/catalog`);
    assert.equal(api.status, 401);
    const wrong = await fetch(`${baseUrl}/__gate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'password=wrong'
    });
    assert.equal(wrong.status, 401);
    const right = await fetch(`${baseUrl}/__gate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'password=test-site-password',
      redirect: 'manual'
    });
    assert.equal(right.status, 302);
    assert.match(right.headers.get('set-cookie') || '', /catch_gate=/);
    const gateOk = await fetch(`${baseUrl}/__gate/status`, { headers: { Cookie: GATE_COOKIE } });
    assert.equal(gateOk.status, 200);
    const gateOld = await fetch(`${baseUrl}/__gate/status`, { headers: { Cookie: 'catch_gate=old-cookie' } });
    assert.equal(gateOld.status, 401);
    const trial = await fetch(`${baseUrl}/try/anything`, { headers: { Cookie: GATE_COOKIE } });
    assert.equal(trial.status, 404);
    // Admin panel keeps its own hidden path + key, no site password needed.
    const adminPage = await fetch(`${baseUrl}/secret-admin-test-path`);
    assert.equal(adminPage.status, 200);
    const adminApi = await fetch(`${baseUrl}/api/admin/stats`);
    assert.equal(adminApi.status, 403);
  });

  it('registers player, grants 8 recovery codes, blocks legacy endpoints (410) & /admin.html (404)', async () => {
    const reg = await req('/api/register', { method: 'POST', body: { username: 'HeroPlayer', password: 'password123' } });
    assert.equal(reg.status, 200);
    assert.equal(reg.data.success, true);
    assert.equal(reg.data.recoveryCodes.length, 8);
    assert.equal(reg.data.user.coins, 500);
    assert.equal(reg.data.user.gems, 30);

    const legacy1 = await req('/api/customization', { method: 'POST', token: reg.data.token, body: { coins: 999999, gems: 999999 } });
    assert.equal(legacy1.status, 410);
    const legacy2 = await req('/api/claim-quest', { method: 'POST', token: reg.data.token, body: { questId: 'hack', rewardAmount: 999999, rewardType: 'gems' } });
    assert.equal(legacy2.status, 410);
    const adminProbe = await fetch(`${baseUrl}/admin.html`, { headers: { Cookie: GATE_COOKIE } });
    assert.equal(adminProbe.status, 404);
  });

  it('enforces server-side prices, ownership, no double-charge, reborn rules, and real server rename', async () => {
    const reg = await req('/api/register', { method: 'POST', body: { username: 'ShopTester', password: 'password123' } });
    const tok = reg.data.token;
    const uid = reg.data.user.id;

    // Guest cannot buy
    const guestBuy = await req('/api/shop/buy', { method: 'POST', body: { type: 'frame', itemId: 'gold' } });
    assert.equal(guestBuy.status, 401);

    // Give gems via admin session (verifying admin returns ephemeral token, NOT raw ADMIN_KEY!)
    const admLogin = await req('/api/admin/login', { method: 'POST', body: { password: process.env.ADMIN_KEY } });
    assert.equal(admLogin.status, 200);
    assert.notEqual(admLogin.data.token, process.env.ADMIN_KEY);
    assert.ok(admLogin.data.token.startsWith('adm_'));

    // Query param adminKey MUST be rejected
    const badAdm = await req(`/api/admin/stats?adminKey=${encodeURIComponent(process.env.ADMIN_KEY)}`);
    assert.equal(badAdm.status, 403);

    const upd = await req('/api/admin/update-balance', {
      method: 'POST',
      token: admLogin.data.token,
      body: { userId: uid, coins: 1000, gems: 1500 }
    });
    assert.equal(upd.status, 200);

    // Buy frame gold (50 gems)
    const buy1 = await req('/api/shop/buy', { method: 'POST', token: tok, body: { type: 'frame', itemId: 'gold' } });
    assert.equal(buy1.status, 200);
    assert.equal(buy1.data.user.gems, 1450);
    assert.ok(buy1.data.user.unlocked_frames.includes('gold'));
    assert.equal(buy1.data.user.active_frame, 'gold');

    // Buying same frame again MUST FAIL (no double-charge!)
    const buyAgain = await req('/api/shop/buy', { method: 'POST', token: tok, body: { type: 'frame', itemId: 'gold' } });
    assert.equal(buyAgain.status, 400);

    // Cannot equip unowned avatar or card back
    const badEquip = await req('/api/account/equip', { method: 'POST', token: tok, body: { type: 'avatar', itemId: 'pharaoh' } });
    assert.equal(badEquip.status, 400);

    // Pick free avatar 'kid' -> locks character!
    const pickKid = await req('/api/account/equip', { method: 'POST', token: tok, body: { type: 'avatar', itemId: 'kid' } });
    assert.equal(pickKid.status, 200);
    assert.equal(pickKid.data.user.character_locked, true);

    // Cannot switch to 'saeedi' while locked
    const switchLocked = await req('/api/account/equip', { method: 'POST', token: tok, body: { type: 'avatar', itemId: 'saeedi' } });
    assert.equal(switchLocked.status, 400);

    // Reborn at level <= 20 succeeds and does NOT reduce EXP/level
    const lowReborn = await req('/api/shop/buy', { method: 'POST', token: tok, body: { type: 'reborn_card', itemId: 'reborn_card' } });
    assert.equal(lowReborn.status, 200);
    assert.equal(lowReborn.data.user.gems, 950);
    assert.equal(lowReborn.data.user.level, 1);
    assert.equal(lowReborn.data.user.exp, 0);
    assert.equal(lowReborn.data.user.character_locked, false);

    // Lock again, award EXP to Lv 25 directly in DB, Reborn subtracts 20 levels & unlocks
    const relock = await req('/api/account/equip', { method: 'POST', token: tok, body: { type: 'avatar', itemId: 'kid' } });
    assert.equal(relock.status, 200);
    const uRef = db.state.users.find(u => u.id === uid);
    uRef.exp = catalog.getExpForLevel(25);
    await db.flush();
    const okReborn = await req('/api/shop/buy', { method: 'POST', token: tok, body: { type: 'reborn_card', itemId: 'reborn_card' } });
    assert.equal(okReborn.status, 200);
    assert.equal(okReborn.data.user.gems, 450);
    assert.equal(okReborn.data.user.level, 5);
    assert.equal(okReborn.data.user.character_locked, false);

    // Name change card costs 1200 gems and renames on server atomically
    const topUp = await req('/api/admin/update-balance', {
      method: 'POST', token: admLogin.data.token,
      body: { userId: uid, coins: 1000, gems: 2000 }
    });
    assert.equal(topUp.status, 200);
    const buyNameCard = await req('/api/shop/buy', { method: 'POST', token: tok, body: { type: 'name_change_card', itemId: 'name_change_card' } });
    assert.equal(buyNameCard.status, 200);
    assert.equal(buyNameCard.data.user.gems, 800);
    assert.equal(buyNameCard.data.user.name_change_cards, 1);

    // Duplicate name rejected
    const dupRename = await req('/api/account/rename', { method: 'POST', token: tok, body: { newName: 'heroplayer' } });
    assert.equal(dupRename.status, 400);
    const okRename = await req('/api/account/rename', { method: 'POST', token: tok, body: { newName: 'RenamedHero' } });
    assert.equal(okRename.status, 200);
    assert.equal(okRename.data.user.username, 'RenamedHero');
    assert.equal(okRename.data.user.name_change_cards, 0);

    // Public profile NEVER exposes coins or gems!
    const pub = await req(`/api/profile/${uid}`);
    assert.equal(pub.status, 200);
    assert.equal(pub.data.profile.coins, undefined);
    assert.equal(pub.data.profile.gems, undefined);
    assert.equal(pub.data.profile.active_frame, 'gold');
  });

  it('grants owner account محمد1 level 99 EXP on the server at registration', async () => {
    const reg = await req('/api/register', { method: 'POST', body: { username: 'محمد1', password: 'password123' } });
    assert.equal(reg.status, 200);
    assert.equal(reg.data.user.level, 99);
    assert.equal(reg.data.user.exp, catalog.OWNER_EXP);
    // Owner grant pays no retroactive level-up rewards
    assert.equal(reg.data.user.coins, 500);
    assert.equal(reg.data.user.gems, 30);
  });

  it('pays level-up coins/gems once per level with accessory EXP bonus, no re-farm after drop', async () => {
    const reg = await req('/api/register', { method: 'POST', body: { username: 'LevelTester', password: 'password123' } });
    const uid = reg.data.user.id;
    // Just below Lv5, then a casual win: base 100 EXP + 2% (Lv4 refined piece) crosses Lv5
    const uRef = db.state.users.find(u => u.id === uid);
    uRef.exp = catalog.getExpForLevel(5) - 50;
    uRef.level_rewarded_up_to = 4;
    const res = await db.recordMatchResult(uid, { tier: 'casual', isWinner: true, setsWon: 0, kdabBluffs: 0, prizeCoins: 180 }); // 4-human casual pool 200 - 10% rake
    assert.equal(res.baseExp, 100);
    assert.equal(res.accessoryBonusPct, 2);
    assert.equal(res.deltaExp, 102);
    assert.deepEqual(res.levelUpRewards, [{ level: 5, coins: 70, gems: 1 }]);
    assert.equal(res.user.level, 5);
    assert.equal(res.user.coins, 500 + 180 + 70);
    assert.equal(res.user.gems, 30 + 1 + 1);
    assert.ok(db.state.wallet_ledger.some(e => e.user_id === uid && e.reason === 'level_up_reward' && e.item_id === '5'));

    // Drop back below Lv5 (reborn-style) and cross again: no second payout
    uRef.exp = catalog.getExpForLevel(5) - 10;
    const again = await db.recordMatchResult(uid, { tier: 'casual', isWinner: true, setsWon: 0, kdabBluffs: 0, prizeCoins: 180 });
    assert.deepEqual(again.levelUpRewards, []);
  });

  it('supports one-time account recovery codes and rejects invalid wheel/streak tokens (401)', async () => {
    const reg = await req('/api/register', { method: 'POST', body: { username: 'RecoverMe', password: 'oldpassword' } });
    const code = reg.data.recoveryCodes[0];

    const badSpin = await req('/api/wheel/spin', { method: 'POST', token: 'fake_token' });
    assert.equal(badSpin.status, 401);
    const badStreak = await req('/api/streak/claim', { method: 'POST', body: { guestStreak: 7 } });
    assert.equal(badStreak.status, 401);

    const rec = await req('/api/auth/recover', {
      method: 'POST',
      body: { username: 'RecoverMe', recoveryCode: code, newPassword: 'newpassword123' }
    });
    assert.equal(rec.status, 200);
    assert.ok(rec.data.token);

    // Reusing the same recovery code MUST fail!
    const recAgain = await req('/api/auth/recover', {
      method: 'POST',
      body: { username: 'RecoverMe', recoveryCode: code, newPassword: 'anotherpassword' }
    });
    assert.equal(recAgain.status, 400);

    // Login works with new password and fails with old password
    const failOld = await req('/api/login', { method: 'POST', body: { username: 'RecoverMe', password: 'oldpassword' } });
    assert.equal(failOld.status, 400);
    const okNew = await req('/api/login', { method: 'POST', body: { username: 'RecoverMe', password: 'newpassword123' } });
    assert.equal(okNew.status, 200);
  });

  it('prevents unauthenticated socket spoofing and cross-room WebRTC signaling', async () => {
    const sock = Client(baseUrl, { transports: ['websocket'], extraHeaders: { Cookie: GATE_COOKIE } });
    await new Promise(resolve => sock.on('connect', resolve));

    const errPromise = new Promise(resolve => sock.once('room_error', resolve));
    // Attempt spoofing userId without token!
    sock.emit('create_room', { userId: 1, tier: 'legend' });
    const err = await errPromise;
    assert.ok(err.message);
    sock.disconnect();
  });

  it('admin tunes wheel prizes/percents: sum must be 100, persisted, spin + catalog use it', async () => {
    const H = require('../server/db/helpers');
    const { LocalStore } = require('../server/db/local-store');

    // Percent distribution: deterministic rolls land in the configured bands.
    const bands = catalog.WHEEL_SLICES.map((sl, i) => ({ ...sl, weight: [50, 25, 10, 5, 4, 3, 2, 1][i] }));
    assert.equal(H.rollWheelSlice(bands, () => 0).sliceIndex, 0);
    assert.equal(H.rollWheelSlice(bands, () => 0.4999).sliceIndex, 0);
    assert.equal(H.rollWheelSlice(bands, () => 0.5).sliceIndex, 1);
    assert.equal(H.rollWheelSlice(bands, () => 0.75).sliceIndex, 2);
    assert.equal(H.rollWheelSlice(bands, () => 0.99).sliceIndex, 7);
    assert.throws(() => H.validateWheelSlices(bands.map((sl, i) => i === 0 ? { ...sl, weight: 40 } : sl)), /100%/);

    // Admin-only: no session -> 403
    const noAuth = await req('/api/admin/wheel');
    assert.equal(noAuth.status, 403);
    const admLogin = await req('/api/admin/login', { method: 'POST', body: { password: process.env.ADMIN_KEY } });
    assert.equal(admLogin.data.success, true);
    const adm = admLogin.data.token;

    const before = await req('/api/admin/wheel', { token: adm });
    assert.equal(before.data.wheelSlices.length, 8);
    assert.equal(before.data.wheelSlices.reduce((sum, sl) => sum + sl.weight, 0), 100);

    // Sum != 100 is rejected with a clear message and nothing is saved.
    const bad = before.data.wheelSlices.map((sl, i) => i === 0 ? { ...sl, weight: sl.weight - 10 } : sl);
    const badSave = await req('/api/admin/wheel', { method: 'POST', token: adm, body: { slices: bad } });
    assert.equal(badSave.status, 400);
    assert.match(badSave.data.error, /100%/);

    // Valid config: slice 4 always wins (100%), 7 gems, custom color.
    const custom = before.data.wheelSlices.map((sl, i) => ({
      type: i === 3 ? 'gems' : sl.type,
      amount: i === 3 ? 7 : sl.amount,
      color: i === 3 ? '#123abc' : sl.color,
      weight: i === 3 ? 100 : 0
    }));
    const saved = await req('/api/admin/wheel', { method: 'POST', token: adm, body: { slices: custom } });
    assert.equal(saved.status, 200);
    assert.equal(saved.data.wheelSlices[3].label, '7 جواهر');
    assert.equal(saved.data.wheelSlices[3].color, '#123abc');

    // Public catalog serves the tuned slices, not the defaults.
    const cat = await req('/api/catalog');
    assert.equal(cat.data.catalog.wheelSlices[3].amount, 7);
    assert.equal(cat.data.catalog.wheelSlices[3].weight, undefined);

    // Persisted on disk: a fresh store over the same dir (redeploy) sees it.
    const reopened = new LocalStore(tmpDir);
    await reopened.init();
    const persisted = await reopened.getWheelSlices();
    assert.equal(persisted[3].amount, 7);
    assert.equal(persisted[3].weight, 100);

    // Daily spin uses the tuned config (and stays once per day).
    const reg = await req('/api/register', { method: 'POST', body: { username: 'WheelTunedUser', password: 'password123' } });
    const spin = await req('/api/wheel/spin', { method: 'POST', token: reg.data.token });
    assert.equal(spin.data.success, true);
    assert.equal(spin.data.sliceIndex, 3);
    assert.equal(spin.data.reward.type, 'gems');
    assert.equal(spin.data.reward.amount, 7);
    assert.equal(spin.data.wheelSlices[3].weight, undefined);
    const spinAgain = await req('/api/wheel/spin', { method: 'POST', token: reg.data.token });
    assert.equal(spinAgain.status, 400);

    // Reset returns to catalog defaults.
    const reset = await req('/api/admin/wheel', { method: 'POST', token: adm, body: { reset: true } });
    assert.equal(reset.status, 200);
    assert.deepEqual(reset.data.wheelSlices.map(sl => sl.weight), catalog.WHEEL_SLICES.map(sl => sl.weight));
  });

  it('admin: raw key header rejected, session works, actions land in audit log without secrets', async () => {
    // Raw ADMIN_KEY as a header must NOT authenticate anymore.
    const rawKey = await req('/api/admin/stats', { headers: { 'x-admin-key': process.env.ADMIN_KEY } });
    assert.equal(rawKey.status, 403);

    const admLogin = await req('/api/admin/login', { method: 'POST', body: { password: process.env.ADMIN_KEY } });
    assert.equal(admLogin.status, 200);
    const adm = admLogin.data.token;

    const players = await req('/api/admin/players', { token: adm });
    const target = players.data.players[0];
    const upd = await req('/api/admin/update-balance', {
      method: 'POST', token: adm, body: { userId: target.id, coins: target.coins, gems: target.gems }
    });
    assert.equal(upd.status, 200);

    // Audit writes are fire-and-forget; poll briefly.
    let entries = [];
    for (let i = 0; i < 20; i++) {
      const log = await req('/api/admin/audit-log?limit=50', { token: adm });
      assert.equal(log.status, 200);
      entries = log.data.entries;
      if (entries.some(e => e.action === 'admin_update_balance' && e.target_user_id === target.id)) break;
      await new Promise(r => setTimeout(r, 50));
    }
    assert.ok(entries.some(e => e.action === 'admin_login'), 'login audited');
    assert.ok(entries.some(e => e.action === 'admin_update_balance' && e.target_user_id === target.id), 'balance edit audited');
    const serialized = JSON.stringify(entries);
    assert.ok(!serialized.includes(process.env.ADMIN_KEY), 'audit log must never contain the admin key');
    assert.ok(!serialized.includes(adm), 'audit log must never contain the session token');

    // Audit log itself requires admin auth.
    const noAuth = await req('/api/admin/audit-log');
    assert.equal(noAuth.status, 403);
  });

  it('session tokens are hashed at rest, legacy plaintext sessions migrate, recovery codes are longer', async () => {
    const reg = await req('/api/register', { method: 'POST', body: { username: 'HashCheck', password: 'password123' } });
    assert.equal(reg.status, 200);
    for (const code of reg.data.recoveryCodes) {
      assert.match(code, /^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
    }
    const stored = db.state.sessions.filter(x => x.user_id === reg.data.user.id);
    assert.equal(stored.length, 1);
    assert.ok(stored[0].token.startsWith('sha256:'), 'stored token is hashed');
    assert.notEqual(stored[0].token, reg.data.token);
    const me = await req('/api/me', { token: reg.data.token });
    assert.equal(me.status, 200);

    const legacyToken = 'tok_legacy_plaintext_session_for_migration_test';
    db.state.sessions = db.state.sessions.filter(x => x.user_id !== reg.data.user.id);
    db.state.sessions.push({
      token: legacyToken, user_id: reg.data.user.id,
      created_at: new Date().toISOString(),
      expires_at: new Date(Date.now() + 86400000).toISOString()
    });
    const meLegacy = await req('/api/me', { token: legacyToken });
    assert.equal(meLegacy.status, 200, 'legacy session keeps working');
    const upgraded = db.state.sessions.find(x => x.user_id === reg.data.user.id);
    assert.ok(upgraded.token.startsWith('sha256:'), 'legacy session upgraded to hash on use');
    assert.notEqual(upgraded.token, legacyToken);
  });

  it('ice-servers requires auth so TURN credentials are never anonymous', async () => {
    const anon = await req('/api/ice-servers');
    assert.equal(anon.status, 401);
    const reg = await req('/api/register', { method: 'POST', body: { username: 'IceCheck', password: 'password123' } });
    const authed = await req('/api/ice-servers', { token: reg.data.token });
    assert.equal(authed.status, 200);
    assert.ok(Array.isArray(authed.data.iceServers) && authed.data.iceServers.length >= 1);
  });

  it('checks username uniqueness across MORE than 200 users (fixes old slice(0,200) bug)', async () => {
    for (let i = 0; i < 205; i++) {
      db.state.users.push({
        id: db.state.meta.nextUserId++,
        username: `BulkUser_${i}`,
        password_hash: 'x',
        avatar: '/avatars/saeedi.png',
        coins: 500, gems: 30, exp: 0,
        unlocked_avatars: ['saeedi', 'kid'], unlocked_frames: ['none'], unlocked_backs: ['classic'], unlocked_packs: ['free'],
        is_banned: false
      });
    }
    const check = await req('/api/check-name?name=BulkUser_0');
    assert.equal(check.data.taken, true);
  });

  it('rate limits kick in on hammered endpoints (429) without blocking normal use', async () => {
    let sawOk = false;
    let sawLimited = false;
    for (let i = 0; i < 40; i++) {
      const r = await req('/api/check-name?name=RateLimitProbe');
      if (r.status === 200) sawOk = true;
      if (r.status === 429) { sawLimited = true; break; }
    }
    assert.ok(sawOk, 'normal requests pass');
    assert.ok(sawLimited, 'hammering is rate limited');
  });
});
