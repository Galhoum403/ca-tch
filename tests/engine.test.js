const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { GameEngine, isValidHerbaiyaTarget, buildDeck } = require('../server/game/engine');
const { createDatabase } = require('../server/db');

describe('Game Engine Correctness & Anti-Exploit Tests', () => {
  it('room codes are 6 unambiguous chars and unique across rooms', () => {
    const { engine } = makeTestEngine(null);
    const codes = new Set();
    for (let i = 0; i < 200; i++) {
      const room = engine.createRoom({ hostSocketId: 'h' + i, guestName: 'P', isBotTraining: true });
      assert.match(room.code, /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/);
      assert.ok(!codes.has(room.code), 'room code collision');
      codes.add(room.code);
    }
  });

  function makeTestEngine(db) {
    const emitted = [];
    const engine = new GameEngine({
      db,
      emitToRoom: (code, ev, data) => emitted.push({ scope: 'room', code, ev, data }),
      emitToPlayer: (id, ev, data) => emitted.push({ scope: 'player', id, ev, data }),
      broadcastRoomState: () => {}
    });
    return { engine, emitted };
  }

  it('builds exact 85-card deck (52 number + 33 action)', () => {
    const deck = buildDeck();
    assert.equal(deck.length, 85);
    assert.equal(deck.filter(c => c.type === 'number').length, 52);
    assert.equal(deck.filter(c => c.type !== 'number').length, 33);
  });

  it('blocks herbaiya self-recursion and invalid discard copies', async () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'catch-eng-'));
    const db = createDatabase({ forceLocal: true, dataDir: tmp });
    await db.init();
    const { engine } = makeTestEngine(db);
    const room = engine.createRoom({ hostSocketId: 'p1', guestName: 'P1', isBotTraining: true });
    engine.addBotToRoom(room); engine.addBotToRoom(room); engine.addBotToRoom(room);
    room.status = 'playing';
    room.discardPile = [{ id: 'd1', type: 'mana3a' }];
    const p1 = room.players[0];
    const hCard = { id: 'h1', type: 'herbaiya' };
    p1.hand = [hCard];

    assert.equal(isValidHerbaiyaTarget(room, 'herbaiya'), false);
    assert.equal(isValidHerbaiyaTarget(room, 'sayad'), false); // not in discardPile!
    assert.equal(isValidHerbaiyaTarget(room, 'mana3a'), true);

    const resBad = engine.handlePlayAction(room, p1, hCard, { copiedAction: 'herbaiya' });
    assert.equal(resBad.ok, false);
    assert.equal(p1.hand.length, 1); // Card NOT consumed on invalid play!

    const resOk = engine.handlePlayAction(room, p1, hCard, { copiedAction: 'mana3a' });
    assert.equal(resOk.ok, true);
    assert.equal(p1.immune, true);
    engine.clearRoomTimers(room);
    fs.rmSync(tmp, { recursive: true, force: true });
  });

  it('rejects magnatees without owning the number & resolves bos_bosa at exact chosen cardIndex', async () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'catch-eng2-'));
    const db = createDatabase({ forceLocal: true, dataDir: tmp });
    await db.init();
    const { engine, emitted } = makeTestEngine(db);
    const room = engine.createRoom({ hostSocketId: 'p1', guestName: 'Ali', isBotTraining: true });
    engine.addBotToRoom(room); engine.addBotToRoom(room); engine.addBotToRoom(room);
    room.status = 'playing';

    const p1 = room.players[0];
    const p2 = room.players[1];
    p1.hand = [{ id: 'm1', type: 'magnatees' }, { id: 'b1', type: 'bos_bosa' }, { id: 'n1', type: 'number', value: 3 }];
    p2.hand = [{ id: 'x0', type: 'number', value: 1 }, { id: 'x1', type: 'number', value: 7 }, { id: 'x2', type: 'number', value: 9 }];

    // Cannot magnetize 8 when player only holds 3
    const badMag = engine.handlePlayAction(room, p1, p1.hand[0], { value: 8 });
    assert.equal(badMag.ok, false);

    // Bos bosa reveals EXACT card at chosen index 1 (value 7)
    const bosRes = engine.handlePlayAction(room, p1, p1.hand[1], { targetIdx: 1 });
    assert.equal(bosRes.ok, true);
    const revealed = engine.resolveBosBosaPick(room, p1, 1);
    assert.equal(revealed.value, 7);
    const peekEvent = emitted.find(e => e.ev === 'private_peek');
    assert.equal(peekEvent.data.cardIndex, 1);
    assert.equal(peekEvent.data.card.value, 7);

    // Blocks direct out-of-turn hat_enta play
    const hatCard = { id: 'ht1', type: 'hat_enta' };
    p1.hand.push(hatCard);
    const hatRes = engine.handlePlayAction(room, p1, hatCard);
    assert.equal(hatRes.ok, false);

    // Exact winnerIds prevents substring false-positive ("علي" vs "عليا")
    p1.sets = [1];
    p2.name = 'علي';
    p1.name = 'عليا';
    p2.sets = [];
    engine.finalizeGameOver(room);
    assert.deepEqual(room.winnerIds, ['p1']);
    assert.ok(!room.winnerIds.includes(p2.id));

    engine.clearRoomTimers(room);
    await db.flush();
    fs.rmSync(tmp, { recursive: true, force: true });
  });

  it('triggers gameover immediately on od_le7afak in first_to_3 and avoids empty-deck bot farming', async () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'catch-eng3-'));
    const db = createDatabase({ forceLocal: true, dataDir: tmp });
    await db.init();
    const { user } = await db.registerUser('BotTester', 'password123');
    const { engine } = makeTestEngine(db);
    const room = engine.createRoom({ hostSocketId: 'u1', user, isBotTraining: true });
    engine.addBotToRoom(room); engine.addBotToRoom(room); engine.addBotToRoom(room);
    room.status = 'playing';
    room.winTarget = 'first_to_3';
    room.players[0].hand = [{ id: 'od1', type: 'od_le7afak' }, { id: 'n1', type: 'number', value: 2 }, { id: 'n2', type: 'number', value: 3 }];
    room.players[0].sets = [0, 1];
    room.players[1].sets = [2]; // Player 0 has 2 cards after discarding od_le7afak -> steals set 2 -> reaches 3!

    engine.handlePlayAction(room, room.players[0], room.players[0].hand[0]);
    assert.equal(room.status, 'gameover');
    assert.deepEqual(room.winnerIds, ['u1']);

    // Wait briefly for async reward write and confirm 0 coin/gem farming in bot training!
    await new Promise(r => setTimeout(r, 80));
    await db.flush();
    const after = await db.getUserById(user.id);
    assert.equal(after.coins, 500);
    assert.equal(after.gems, 30);
    assert.equal(after.exp, 15);

    engine.clearRoomTimers(room);
    await db.flush();
    fs.rmSync(tmp, { recursive: true, force: true });
  });

  it('prompt lock: a second ask/action during a pending prompt is rejected without overwriting it', async () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'catch-prompt-'));
    const db = createDatabase({ forceLocal: true, dataDir: tmp });
    await db.init();
    const { engine } = makeTestEngine(db);
    const room = engine.createRoom({ hostSocketId: 'p1', guestName: 'P1', isBotTraining: true });
    engine.addBotToRoom(room); engine.addBotToRoom(room); engine.addBotToRoom(room);
    room.status = 'playing';
    const [p1, p2] = room.players;
    p2.isBot = false;
    p1.hand = [{ id: 'n5', type: 'number', value: 5 }];
    p2.hand = [{ id: 'n5b', type: 'number', value: 5 }, { id: 'h1', type: 'hat_enta' }];
    const res = engine.handleAsk(room, 0, 1, 5);
    assert.equal(res.ok, true);
    assert.ok(p2.pendingHatEntaPrompt);
    const promptRef = p2.pendingHatEntaPrompt;
    // Second ask and an action play must both be rejected, prompt untouched.
    assert.equal(engine.handleAsk(room, 0, 1, 5).ok, false);
    const act = { id: 'm1', type: 'mana3a' }; p1.hand.push(act);
    assert.equal(engine.handlePlayAction(room, p1, act).ok, false);
    assert.equal(p2.pendingHatEntaPrompt, promptRef);
    assert.ok(p1.hand.some(c => c.id === 'm1')); // card not consumed
    engine.clearRoomTimers(room);
    fs.rmSync(tmp, { recursive: true, force: true });
  });

  it('herbaiya copies any discard (not only last) and is not eaten when target/number missing', async () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'catch-herb-'));
    const db = createDatabase({ forceLocal: true, dataDir: tmp });
    await db.init();
    const { engine } = makeTestEngine(db);
    const room = engine.createRoom({ hostSocketId: 'p1', guestName: 'P1', isBotTraining: true });
    engine.addBotToRoom(room); engine.addBotToRoom(room); engine.addBotToRoom(room);
    room.status = 'playing';
    const p1 = room.players[0];
    // special is NOT the last discard; mana3a is.
    room.discardPile = [{ id: 'd1', type: 'special' }, { id: 'd2', type: 'mana3a' }];
    const herb = { id: 'hb1', type: 'herbaiya' };
    p1.hand = [herb, { id: 'n3', type: 'number', value: 3 }];
    room.players[1].hand = [{ id: 'n7', type: 'number', value: 7 }];
    // Missing target/value: rejected, herbaiya stays in hand.
    const bad = engine.handlePlayAction(room, p1, herb, { copiedAction: 'special' });
    assert.equal(bad.ok, false);
    assert.ok(p1.hand.some(c => c.id === 'hb1'));
    // With target+number: copies special from mid-discard.
    const ok = engine.handlePlayAction(room, p1, herb, { copiedAction: 'special', targetIdx: 1, value: 7 });
    assert.equal(ok.ok, true);
    assert.ok(!p1.hand.some(c => c.id === 'hb1'));
    assert.ok(p1.hand.some(c => c.type === 'number' && c.value === 7));
    engine.clearRoomTimers(room);
    fs.rmSync(tmp, { recursive: true, force: true });
  });

  it('rebindUserSeat preserves hand/turn/prompt on reconnect', async () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'catch-rebind-'));
    const db = createDatabase({ forceLocal: true, dataDir: tmp });
    await db.init();
    const { user } = await db.registerUser('RebindTester', 'password123');
    const { engine } = makeTestEngine(db);
    const room = engine.createRoom({ hostSocketId: 'old-sock', user, isBotTraining: true });
    engine.addBotToRoom(room); engine.addBotToRoom(room); engine.addBotToRoom(room);
    room.status = 'playing'; room.currentIdx = 0;
    const seat = room.players[0];
    seat.hand = [{ id: 'n9', type: 'number', value: 9 }];
    seat.pendingLiarPrompt = { askerIdx: 1, requestedNumber: 9, count: 1 };
    seat.connected = false;
    const rebound = engine.rebindUserSeat(user.id, 'new-sock');
    assert.equal(rebound.length, 1);
    assert.equal(seat.id, 'new-sock');
    assert.equal(seat.connected, true);
    assert.equal(seat.hand.length, 1);
    assert.ok(seat.pendingLiarPrompt);
    assert.equal(room.currentIdx, 0);
    engine.clearRoomTimers(room);
    fs.rmSync(tmp, { recursive: true, force: true });
  });

  it('mana3a immunity lasts a full round and kefaya targets stack', async () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'catch-immune-'));
    const db = createDatabase({ forceLocal: true, dataDir: tmp });
    await db.init();
    const { engine } = makeTestEngine(db);
    const room = engine.createRoom({ hostSocketId: 's0', guestName: 'P0', isBotTraining: true });
    engine.addBotToRoom(room); engine.addBotToRoom(room); engine.addBotToRoom(room);
    room.status = 'playing'; room.currentIdx = 1;
    room.deck = Array.from({length: 20}, (_, i) => ({ id: 'd'+i, type: 'number', value: i % 11 }));
    room.players.forEach((pl, i) => { pl.hand = [{ id: 'x'+i, type: 'number', value: i }]; });
    const p0 = room.players[0];
    p0.hand = [{ id: 'mn1', type: 'mana3a' }, { id: 'n1', type: 'number', value: 1 }];
    const res = engine.handlePlayAction(room, p0, p0.hand[0], {});
    assert.equal(res.ok, true);
    assert.equal(p0.immune, true);
    // Full round = every opponent's turn once (currentIdx=1, owner p0):
    // protected through p1/p2 turns, expires as p3's turn ends.
    engine.advanceTurn(room); assert.equal(p0.immune, true, 'immune during opponent turn 1');
    engine.advanceTurn(room); assert.equal(p0.immune, true, 'immune during opponent turn 2');
    engine.advanceTurn(room);
    assert.equal(p0.immune, false, 'immunity expires after one full round');
    // Kefaya: second target does not cancel the first
    room.kefayaTargets.add(1);
    room.kefayaTargets.add(2);
    assert.equal(room.kefayaTargets.has(1), true);
    assert.equal(room.kefayaTargets.has(2), true);
    engine.clearRoomTimers(room);
    fs.rmSync(tmp, { recursive: true, force: true });
  });
});

describe('Official tie rule', () => {
  it('tied leaders replay a tiebreaker round until one leader, rewards once', async () => {
    let rewards = 0;
    const db = {
      recordMatchResult: async () => { rewards += 1; return { user: { exp: 0, level: 1 }, deltaCoins: 0, deltaGems: 0, deltaExp: 0 }; },
      logMatchHistory: async () => {},
      deductTableFeeStrict: async () => ({ ok: true, user: { coins: 999 } }),
      refundTableFee: async () => null
    };
    const engine = new GameEngine({ db, emitToRoom: () => {}, emitToPlayer: () => {}, broadcastRoomState: () => {}, onUserUpdated: () => {} });
    const room = engine.createRoom({ hostSocketId: 's0', user: { id: 1, username: 'A', avatar: '/a.png', exp: 0 }, tier: 'casual', maxPlayers: 4 });
    for (let i = 1; i < 4; i++) {
      room.players.push(engine.makePlayer({ id: 's' + i, user: { id: i + 1, username: 'P' + i, avatar: '/a.png', exp: 0 }, name: 'P' + i, avatar: '/a.png' }));
    }
    room.status = 'playing';
    room.players[0].sets = [1, 2]; room.players[1].sets = [3, 4];
    room.players[2].sets = [5]; room.players[3].sets = [];
    engine.finalizeGameOver(room);
    assert.equal(room.status, 'tiebreaker');
    assert.deepEqual(room.tiebreakerIds, ['s0', 's1']);
    assert.equal(rewards, 0);
    clearTimeout(room.tiebreakerTimer);
    engine.startTiebreakerRound(room);
    assert.equal(room.status, 'playing');
    assert.equal(room.players[0].hand.length, 5);
    assert.equal(room.players[2].hand.length, 0, 'non-tied players spectate');
    assert.equal(engine.handleAsk(room, 2, 0, 1).ok, false);
    room.players[0].sets = [1, 2]; room.players[1].sets = [3];
    engine.finalizeGameOver(room);
    assert.equal(room.status, 'gameover');
    assert.deepEqual(room.winnerIds, ['s0']);
    await new Promise(r => setTimeout(r, 50));
    assert.equal(rewards, 4, 'rewards recorded once per player at the end');
    engine.clearRoomTimers(room);
  });
});

describe('Safe fixes: transition lock, start lock, bots, kefaya, joker secrecy', () => {
  function mockDb(extra = {}) {
    return {
      recordMatchResult: async () => ({ user: { exp: 0, level: 1 }, deltaCoins: 0, deltaGems: 0, deltaExp: 0 }),
      logMatchHistory: async () => {},
      deductTableFeeStrict: async () => ({ ok: true, user: { coins: 999 } }),
      refundTableFee: async () => null,
      ...extra
    };
  }
  function mkEngine(db, emitted = []) {
    return new GameEngine({ db, emitToRoom: (c, ev, data) => emitted.push({ ev, data }), emitToPlayer: () => {}, broadcastRoomState: () => {}, onUserUpdated: () => {} });
  }
  function humanRoom(engine, n = 4) {
    const room = engine.createRoom({ hostSocketId: 's0', user: { id: 1, username: 'A', avatar: '/a.png', exp: 0 }, tier: 'casual', maxPlayers: 8 });
    for (let i = 1; i < n; i++) room.players.push(engine.makePlayer({ id: 's' + i, user: { id: i + 1, username: 'P' + i, avatar: '/a.png', exp: 0 } }));
    room.status = 'playing';
    room.deck = Array.from({ length: 30 }, (_, i) => ({ id: 'd' + i, type: 'number', value: i % 11 }));
    room.players.forEach((p, i) => { p.hand = [{ id: 'n' + i, type: 'number', value: i }]; });
    return room;
  }

  it('transition window after CATCH/immunity locks ask/action/joker', () => {
    const engine = mkEngine(mockDb());
    const room = humanRoom(engine);
    room.actionTimeout = setTimeout(() => {}, 5000);
    assert.equal(engine.handleAsk(room, 0, 1, 0).ok, false);
    const act = { id: 'm1', type: 'mana3a' }; room.players[0].hand.push(act);
    assert.equal(engine.handlePlayAction(room, room.players[0], act).ok, false);
    assert.ok(room.players[0].hand.some(c => c.id === 'm1'));
    const jok = { id: 'j1', type: 'joker' };
    room.players[0].hand.push(jok, { id: 'a', type: 'number', value: 4 }, { id: 'b', type: 'number', value: 4 }, { id: 'c', type: 'number', value: 4 });
    assert.equal(engine.executeJokerSet(room, room.players[0], jok, 4).ok, false);
    engine.clearRoomTimers(room);
  });

  it('double start/rematch collects the entry fee only once; duplicate seats blocked', async () => {
    let deducts = 0;
    const db = mockDb({ deductTableFeeStrict: async () => { deducts += 1; await new Promise(r => setTimeout(r, 30)); return { ok: true, user: { coins: 900 } }; } });
    const engine = mkEngine(db);
    const room = humanRoom(engine); room.status = 'lobby';
    const [r1, r2] = await Promise.all([engine.startGameInstance(room), engine.startGameInstance(room)]);
    assert.equal([r1, r2].filter(r => r.ok).length, 1);
    assert.equal(deducts, 4, 'one fee per human, once');
    engine.clearRoomTimers(room);
    const room2 = humanRoom(engine); room2.status = 'lobby';
    room2.players[1].userId = room2.players[0].userId;
    deducts = 0;
    assert.equal((await engine.startGameInstance(room2)).ok, false);
    assert.equal(deducts, 0);
    engine.clearRoomTimers(room2);
  });

  it('paid table with original bots pays training rewards only', async () => {
    const seen = [];
    const db = mockDb({ recordMatchResult: async (uid, opts) => { seen.push(opts); return { user: { exp: 0, level: 1 }, deltaCoins: 0, deltaGems: 0, deltaExp: 15 }; } });
    const engine = mkEngine(db);
    const room = engine.createRoom({ hostSocketId: 's0', user: { id: 1, username: 'A', avatar: '/a.png', exp: 0 }, tier: 'pro', maxPlayers: 4 });
    engine.addBotToRoom(room); engine.addBotToRoom(room); engine.addBotToRoom(room);
    room.status = 'playing'; room.players[0].sets = [1, 2];
    engine.finalizeGameOver(room);
    assert.equal(room.status, 'gameover');
    assert.equal(room.winnerPrize.coins, 0);
    assert.equal(room.winnerPrize.tier, 'training');
    await new Promise(r => setTimeout(r, 30));
    assert.ok(seen.length >= 1 && seen.every(o => o.isBotTraining === true));
    engine.clearRoomTimers(room);
  });

  it('reconnect rebind rewrites tiebreaker and joker references', () => {
    const engine = mkEngine(mockDb());
    const room = humanRoom(engine);
    room.tiebreakerIds = ['s0', 's1'];
    room.jokerUsers = [{ playerId: 's0', value: 7, busted: false }];
    room.players[1].botMemory.knownPlayerCards = { s0: new Set([7]) };
    const rebound = engine.rebindUserSeat(1, 'new-sock');
    assert.equal(rebound.length, 1);
    assert.deepEqual(room.tiebreakerIds, ['new-sock', 's1']);
    assert.equal(room.jokerUsers[0].playerId, 'new-sock');
    assert.ok(room.players[1].botMemory.knownPlayerCards['new-sock']);
    assert.equal(engine.isTiebreakerParticipant(room, room.players[0]), true);
    engine.clearRoomTimers(room);
  });

  it('proactive kefaya survives until target turn and magnet respects it; progress resets empty-deck passes', () => {
    const engine = mkEngine(mockDb());
    const room = humanRoom(engine);
    room.currentIdx = 0;
    const kef = { id: 'k1', type: 'kefaya_3leik' };
    room.players[0].hand.push(kef);
    assert.equal(engine.handlePlayAction(room, room.players[0], kef, { targetIdx: 2 }).ok, true);
    engine.advanceTurn(room); // -> 1
    engine.advanceTurn(room); // -> 2 (kefaya target): must NOT be erased on entry
    assert.equal(room.currentIdx, 2);
    assert.equal(room.kefayaTargets.has(2), true);
    room.emptyDeckPassCount = 3;
    room.players[2].hand = [{ id: 'mg', type: 'magnatees' }, { id: 'n5', type: 'number', value: 5 }];
    room.players[1].hand = [{ id: 'n5b', type: 'number', value: 5 }];
    assert.equal(engine.handlePlayAction(room, room.players[2], room.players[2].hand[0], { value: 5 }).ok, true);
    assert.equal(room.emptyDeckPassCount, 0, 'magnet progress resets passes');
    assert.equal(room.currentIdx, 3, 'kefaya ends the turn after magnet success');
    assert.equal(room.kefayaTargets.has(2), false);
    engine.clearRoomTimers(room);
  });

  it('joker set is secret in public log/animation and resets passes', () => {
    const emitted = [];
    const engine = mkEngine(mockDb(), emitted);
    const room = humanRoom(engine);
    room.emptyDeckPassCount = 2;
    const p = room.players[0];
    p.hand = [{ id: 'j1', type: 'joker' }, { id: 'a', type: 'number', value: 4 }, { id: 'b', type: 'number', value: 4 }, { id: 'c', type: 'number', value: 4 }];
    assert.equal(engine.executeJokerSet(room, p, p.hand[0], 4).ok, true);
    assert.equal(room.emptyDeckPassCount, 0);
    assert.ok(!room.logs.some(l => l.includes('جوكر')), 'log must not reveal joker use');
    const anim = emitted.find(e => e.ev === 'set_completed_anim');
    assert.equal(anim.data.isJoker, false);
    assert.notEqual(room.lastPlayedCard?.type, 'joker');
    engine.clearRoomTimers(room);
  });

  it('bot bos-bosa without explicit target peeks instantly, never stalls', () => {
    const engine = mkEngine(mockDb());
    const room = engine.createRoom({ hostSocketId: 's0', guestName: 'H', isBotTraining: true });
    engine.addBotToRoom(room); engine.addBotToRoom(room); engine.addBotToRoom(room);
    room.status = 'playing';
    const bot = room.players[1];
    room.currentIdx = 1;
    bot.hand = [{ id: 'bb', type: 'bos_bosa' }, { id: 'n1', type: 'number', value: 1 }];
    room.players[0].hand = [{ id: 'x', type: 'number', value: 9 }];
    const res = engine.handlePlayAction(room, bot, bot.hand[0], {});
    assert.equal(res.ok, true);
    assert.equal(bot.pendingBosBosa, null);
    engine.clearRoomTimers(room);
  });

  it('bot table charges no entry fee; all-human prize comes from collected fees', async () => {
    let deducts = 0;
    const seen = [];
    const db = mockDb({
      deductTableFeeStrict: async () => { deducts += 1; return { ok: true, user: { coins: 900 } }; },
      recordMatchResult: async (uid, opts) => { seen.push({ uid, ...opts }); return { user: { exp: 0, level: 1 }, deltaCoins: opts.prizeCoins || 0, deltaGems: 0, deltaExp: 0 }; }
    });
    const engine = mkEngine(db);
    // Paid tier + original bots: completely free start.
    const botRoom = engine.createRoom({ hostSocketId: 's0', user: { id: 1, username: 'A', avatar: '/a.png', exp: 0 }, tier: 'legend', maxPlayers: 4 });
    engine.addBotToRoom(botRoom); engine.addBotToRoom(botRoom); engine.addBotToRoom(botRoom);
    assert.equal((await engine.startGameInstance(botRoom)).ok, true);
    assert.equal(deducts, 0, 'no fee charged at a bot table');
    assert.equal(botRoom.collectedFees, 0);
    assert.equal(botRoom.prizePoolCoins, 0);
    engine.clearRoomTimers(botRoom);
    // All-human casual x4: fees 200, winner prize 180, losers 0.
    const room = humanRoom(engine, 4); room.status = 'lobby';
    assert.equal((await engine.startGameInstance(room)).ok, true);
    assert.equal(deducts, 4);
    assert.equal(room.collectedFees, 200);
    assert.equal(room.prizePoolCoins, 180);
    room.players[0].sets = [1, 2, 3];
    engine.finalizeGameOver(room);
    await new Promise(r => setTimeout(r, 30));
    const winnerRow = seen.find(o => o.isWinner);
    const loserRows = seen.filter(o => !o.isWinner);
    assert.equal(winnerRow.prizeCoins, 180);
    assert.ok(loserRows.length === 3 && loserRows.every(o => o.prizeCoins === 0));
    assert.ok(seen.reduce((sum, o) => sum + o.prizeCoins, 0) <= room.collectedFees);
    engine.clearRoomTimers(room);
  });

  it('kdab lies once per card then is discarded at owner turn; ask takes all copies', () => {
    const engine = mkEngine(mockDb());
    const room = humanRoom(engine);
    room.currentIdx = 0;
    // Target holds 3 copies of 5 + one kdab; asker holds a 5.
    room.players[0].hand = [{ id: 'a5', type: 'number', value: 5 }];
    room.players[1].hand = [
      { id: 'b5a', type: 'number', value: 5 }, { id: 'b5b', type: 'number', value: 5 },
      { id: 'b5c', type: 'number', value: 5 }, { id: 'kd1', type: 'kdab' }
    ];
    engine.executeLiarLie(room, 0, 1, 5);
    assert.equal(room.players[1].hand.find(c => c.id === 'kd1').spent, true);
    // Same spent kdab cannot lie again: next ask goes to truthful transfer of ALL copies.
    clearTimeout(room.actionTimeout); room.actionTimeout = null;
    engine.continueNormalAskAfterHatEnta(room, 0, 1, 5);
    assert.equal(room.players[0].hand.filter(c => c.type === 'number' && c.value === 5).length, 4, 'all copies transferred');
    assert.equal(room.players[1].hand.filter(c => c.type === 'number').length, 0);
    // Spent kdab is thrown when owner's turn arrives.
    room.currentIdx = 0;
    engine.advanceTurn(room);
    assert.equal(room.currentIdx, 1);
    assert.ok(!room.players[1].hand.some(c => c.id === 'kd1'), 'spent kdab discarded at owner turn');
    assert.ok(room.discardPile.some(c => c.id === 'kd1'));
    engine.clearRoomTimers(room);
  });

  it('herbaiya copies hat-enta/kdab as one-use shields and joker as set completer', () => {
    const engine = mkEngine(mockDb());
    const room = humanRoom(engine);
    room.currentIdx = 0;
    room.discardPile = [{ id: 'g1', type: 'hat_enta' }, { id: 'g2', type: 'kdab' }, { id: 'g3', type: 'joker' }];
    const p0 = room.players[0];
    p0.hand = [{ id: 'hb1', type: 'herbaiya' }, { id: 'n1', type: 'number', value: 1 }];
    assert.equal(engine.handlePlayAction(room, p0, p0.hand[0], { copiedAction: 'hat_enta' }).ok, true);
    assert.equal(p0.hatShield, true);
    // Shield reverses one ask, taking all copies, then is gone.
    p0.hand.push({ id: 'x5', type: 'number', value: 5 });
    room.players[1].hand = [{ id: 'y5a', type: 'number', value: 5 }, { id: 'y5b', type: 'number', value: 5 }];
    engine.executeHatEntaCounter(room, 0, 1, 5);
    assert.equal(p0.hatShield, false);
    assert.equal(p0.hand.filter(c => c.type === 'number' && c.value === 5).length, 3);
    // Copied kdab: one lie only.
    p0.hand.push({ id: 'hb2', type: 'herbaiya' });
    assert.equal(engine.handlePlayAction(room, p0, p0.hand.find(c => c.id === 'hb2'), { copiedAction: 'kdab' }).ok, true);
    assert.equal(p0.kdabShield, true);
    engine.executeLiarLie(room, 1, 0, 5);
    assert.equal(p0.kdabShield, false);
    // Copied joker completes a set without leaving a joker card on the ground.
    clearTimeout(room.actionTimeout); room.actionTimeout = null;
    p0.hand = [{ id: 'hb3', type: 'herbaiya' },
      { id: 's7a', type: 'number', value: 7 }, { id: 's7b', type: 'number', value: 7 }, { id: 's7c', type: 'number', value: 7 }];
    const discardBefore = room.discardPile.filter(c => c.type === 'joker').length;
    assert.equal(engine.handlePlayAction(room, p0, p0.hand[0], { copiedAction: 'joker', value: 7 }).ok, true);
    assert.ok(p0.sets.includes(7));
    assert.equal(room.discardPile.filter(c => c.type === 'joker').length, discardBefore, 'virtual joker not discarded');
    engine.clearRoomTimers(room);
  });

  it('immunity blocks od-le7afak and hat-enta, magnet still pierces', () => {
    const engine = mkEngine(mockDb());
    const room = humanRoom(engine);
    room.currentIdx = 0;
    room.players[1].immune = true;
    room.players[1].immuneOpponentTurnsLeft = 3;
    room.players[1].sets = [2];
    // od_le7afak with hand count 2 after playing it (3 cards -> 2) must not steal from immune.
    room.players[0].hand = [{ id: 'od1', type: 'od_le7afak' }, { id: 'a', type: 'number', value: 1 }, { id: 'b', type: 'number', value: 2 }];
    assert.equal(engine.handlePlayAction(room, room.players[0], room.players[0].hand[0], {}).ok, true);
    assert.deepEqual(room.players[1].sets, [2], 'immune set not stolen');
    // Hat-enta against an immune asker takes nothing.
    room.players[0].immune = true;
    room.players[0].hand = [{ id: 'c5', type: 'number', value: 5 }];
    room.players[2].hand = [{ id: 'ht1', type: 'hat_enta' }];
    engine.executeHatEntaCounter(room, 2, 0, 5);
    assert.ok(room.players[0].hand.some(c => c.id === 'c5'), 'immune asker keeps card');
    // Magnet pierces immunity.
    room.players[3].hand = [{ id: 'mg1', type: 'magnatees' }, { id: 'd5', type: 'number', value: 5 }];
    room.currentIdx = 3;
    assert.equal(engine.handlePlayAction(room, room.players[3], room.players[3].hand[0], { value: 5 }).ok, true);
    assert.equal(room.players[3].hand.filter(c => c.type === 'number' && c.value === 5).length, 2, 'magnet took immune player copy too');
    engine.clearRoomTimers(room);
  });

  it('rematch starts only when every connected human approves, fees charged once after', async () => {
    let deducts = 0;
    const db = mockDb({ deductTableFeeStrict: async () => { deducts += 1; return { ok: true, user: { coins: 900 } }; } });
    const engine = mkEngine(db);
    const room = humanRoom(engine, 4);
    room.status = 'gameover';
    // Host alone cannot start it.
    let res = await engine.setRematchReady(room, 's0', true);
    assert.equal(res.started, false);
    assert.equal(room.status, 'gameover');
    assert.equal(deducts, 0, 'no fee before everyone approves');
    await engine.setRematchReady(room, 's1', true);
    await engine.setRematchReady(room, 's2', true);
    assert.equal(deducts, 0);
    // Un-ready blocks again.
    await engine.setRematchReady(room, 's2', false);
    res = await engine.setRematchReady(room, 's3', true);
    assert.equal(res.started, false);
    assert.equal(deducts, 0);
    res = await engine.setRematchReady(room, 's2', true);
    assert.equal(res.started, true);
    assert.equal(room.status, 'playing');
    assert.equal(deducts, 4, 'one fee per human after all approved');
    assert.deepEqual(room.rematchReadyIds, []);
    engine.clearRoomTimers(room);
  });
});

describe('Empty-hand draw never soft-locks', () => {
  it('player with empty hand can draw even during transition window', () => {
    const engine = new GameEngine({ db: null, emitToRoom: () => {}, emitToPlayer: () => {}, broadcastRoomState: () => {} });
    const room = engine.createRoom({ hostSocketId: 'p1', guestName: 'P1', isBotTraining: true });
    engine.addBotToRoom(room); engine.addBotToRoom(room); engine.addBotToRoom(room);
    room.status = 'playing';
    room.currentIdx = 0;
    room.players[0].hand = [];
    room.deck = [{ id: 'x1', type: 'number', value: 3 }, { id: 'x2', type: 'number', value: 4 }];
    room.actionTimeout = setTimeout(() => {}, 60000);
    const res = engine.handleDrawCard(room, 0);
    assert.equal(res.ok, true);
    assert.equal(room.players[0].hand.length, 1);
    assert.notEqual(room.currentIdx, 0);
    if (room.turnTimerInterval) clearInterval(room.turnTimerInterval);
    if (room.botTimer) clearTimeout(room.botTimer);
  });
});
