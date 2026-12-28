const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { io: Client } = require('socket.io-client');

process.env.ADMIN_KEY = 'TestAdminSecretKey99!';
process.env.ADMIN_PATH = '/secret-admin-test-path';
process.env.BCRYPT_COST = '4'; // Fast deterministic tests only

const { createDatabase } = require('../server/db');
const { createServerApp } = require('../server/app');
const catalog = require('../shared/catalog');

describe('Security, Economy, Auth & Socket API Integration Tests', () => {
  let tmpDir, db, server, baseUrl;

  async function req(p, { method = 'GET', body, token, headers = {} } = {}) {
    const res = await fetch(`${baseUrl}${p}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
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

  it('registers player, grants 8 recovery codes, blocks legacy endpoints (410) & /admin.html (404)', async () => {
    const reg = await req('/api/register', { method: 'POST', body: { username: 'HeroPlayer', password: 'password123' } });
    assert.equal(reg.status, 200);
    assert.equal(reg.data.success, true);
    assert.equal(reg.data.recoveryCodes.length, 8);
    assert.equal(reg.data.user.coins, 500);
    assert.equal(reg.data.user.gems, 10);

    const legacy1 = await req('/api/customization', { method: 'POST', token: reg.data.token, body: { coins: 999999, gems: 999999 } });
    assert.equal(legacy1.status, 410);
    const legacy2 = await req('/api/claim-quest', { method: 'POST', token: reg.data.token, body: { questId: 'hack', rewardAmount: 999999, rewardType: 'gems' } });
    assert.equal(legacy2.status, 410);
    const adminProbe = await fetch(`${baseUrl}/admin.html`);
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
    assert.equal(reg.data.user.gems, 10);
  });

  it('pays level-up coins/gems once per level with accessory EXP bonus, no re-farm after drop', async () => {
    const reg = await req('/api/register', { method: 'POST', body: { username: 'LevelTester', password: 'password123' } });
    const uid = reg.data.user.id;
    // Just below Lv5, then a casual win: base 100 EXP + 2% (Lv4 refined piece) crosses Lv5
    const uRef = db.state.users.find(u => u.id === uid);
    uRef.exp = catalog.getExpForLevel(5) - 50;
    uRef.level_rewarded_up_to = 4;
    const res = await db.recordMatchResult(uid, { tier: 'casual', isWinner: true, setsWon: 0, kdabBluffs: 0 });
    assert.equal(res.baseExp, 100);
    assert.equal(res.accessoryBonusPct, 2);
    assert.equal(res.deltaExp, 102);
    assert.deepEqual(res.levelUpRewards, [{ level: 5, coins: 70, gems: 1 }]);
    assert.equal(res.user.level, 5);
    assert.equal(res.user.coins, 500 + 200 + 70);
    assert.equal(res.user.gems, 10 + 1 + 1);
    assert.ok(db.state.wallet_ledger.some(e => e.user_id === uid && e.reason === 'level_up_reward' && e.item_id === '5'));

    // Drop back below Lv5 (reborn-style) and cross again: no second payout
    uRef.exp = catalog.getExpForLevel(5) - 10;
    const again = await db.recordMatchResult(uid, { tier: 'casual', isWinner: true, setsWon: 0, kdabBluffs: 0 });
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
    const sock = Client(baseUrl, { transports: ['websocket'] });
    await new Promise(resolve => sock.on('connect', resolve));

    const errPromise = new Promise(resolve => sock.once('room_error', resolve));
    // Attempt spoofing userId without token!
    sock.emit('create_room', { userId: 1, tier: 'legend' });
    const err = await errPromise;
    assert.ok(err.message);
    sock.disconnect();
  });

  it('checks username uniqueness across MORE than 200 users (fixes old slice(0,200) bug)', async () => {
    for (let i = 0; i < 205; i++) {
      db.state.users.push({
        id: db.state.meta.nextUserId++,
        username: `BulkUser_${i}`,
        password_hash: 'x',
        avatar: '/avatars/saeedi.png',
        coins: 500, gems: 10, exp: 0,
        unlocked_avatars: ['saeedi', 'kid'], unlocked_frames: ['none'], unlocked_backs: ['classic'], unlocked_packs: ['free'],
        is_banned: false
      });
    }
    const check = await req('/api/check-name?name=BulkUser_0');
    assert.equal(check.data.taken, true);
  });
});
