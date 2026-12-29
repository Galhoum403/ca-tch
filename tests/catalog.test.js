const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const catalog = require('../shared/catalog');

describe('Shared Catalog Integrity', () => {
  it('has only existing avatar image assets and valid free defaults', () => {
    const publicDir = path.join(__dirname, '..', 'public');
    for (const av of catalog.AVATARS) {
      const full = path.join(publicDir, av.image.replace(/^\//, ''));
      assert.ok(fs.existsSync(full), `Missing avatar image: ${av.image}`);
    }
    assert.ok(catalog.DEFAULT_UNLOCKED_AVATARS.includes('saeedi'));
    assert.ok(catalog.DEFAULT_UNLOCKED_AVATARS.includes('kid'));
    assert.ok(!catalog.DEFAULT_UNLOCKED_AVATARS.includes('batman'));
    assert.ok(!catalog.DEFAULT_UNLOCKED_AVATARS.includes('muallem'));
  });

  it('has only existing sticker image assets', () => {
    const publicDir = path.join(__dirname, '..', 'public');
    for (const s of catalog.STICKERS) {
      const full = path.join(publicDir, s.image.replace(/^\//, ''));
      assert.ok(fs.existsSync(full), `Missing sticker image: ${s.image}`);
      assert.ok(catalog.STICKER_PACKS.some(p => p.id === s.packId));
    }
  });

  it('keeps agreed consumable prices and reachable accessory tiers', () => {
    assert.equal(catalog.CONSUMABLES.name_change_card.cost, 1200);
    assert.equal(catalog.CONSUMABLES.reborn_card.cost, 500);
    assert.equal(catalog.CONSUMABLES.reborn_card.minLevel, undefined);
    const saeedi = catalog.CHARACTER_ACCESSORIES.saeedi;
    assert.equal(saeedi[0].icon, '/accessories/sae_robe.png');
    assert.deepEqual([saeedi[3].id, saeedi[3].icon, saeedi[3].name], ['sae_cane', '/accessories/sae_cane.png', 'عكاز الصعيدي']);
    assert.equal(catalog.getLevelInfo(catalog.OWNER_EXP).level, 99);
    for (const [charId, accs] of Object.entries(catalog.CHARACTER_ACCESSORIES)) {
      const levels = accs.map(a => a.level);
      assert.deepEqual(levels, [1, 5, 10, 20], `Accessory tiers wrong for ${charId}`);
    }
  });

  it('accessory tiers stack to a fixed match-EXP bonus and level-up rewards stay modest', () => {
    assert.equal(catalog.getAccessoryExpBonusPct(1), 2);
    assert.equal(catalog.getAccessoryExpBonusPct(5), 7);
    assert.equal(catalog.getAccessoryExpBonusPct(10), 17);
    assert.equal(catalog.getAccessoryExpBonusPct(20), 37);
    assert.equal(catalog.getAccessoryExpBonusPct(99), 37);
    assert.deepEqual(catalog.applyAccessoryExpBonus(100, 20), { baseExp: 100, bonusPct: 37, bonusExp: 37, totalExp: 137 });
    assert.deepEqual(catalog.getLevelUpReward(1), { level: 1, coins: 0, gems: 0 });
    assert.deepEqual(catalog.getLevelUpReward(2), { level: 2, coins: 40, gems: 1 });
    assert.deepEqual(catalog.getLevelUpReward(20), { level: 20, coins: 220, gems: 2 });
    assert.deepEqual(catalog.getLevelUpReward(99), { level: 99, coins: 500, gems: 5 });
    assert.equal(catalog.getPublicCatalog().levelUpReward.maxCoins, 500);
    assert.equal(catalog.getPublicCatalog().accessoryTiers[20].expBonusPct, 20);
  });

  it('computes accurate EXP/level formulas and Cairo dates', () => {
    const lv1 = catalog.getLevelInfo(0);
    assert.equal(lv1.level, 1);
    assert.equal(lv1.expRemaining, 250);
    const lv21 = catalog.getLevelInfo(catalog.getExpForLevel(21));
    assert.equal(lv21.level, 21);
    assert.match(catalog.getCairoDateStr(), /^\d{4}-\d{2}-\d{2}$/);
  });
});

describe('Prize-pool economy (2026-12-29)', () => {
  it('winner prize never exceeds collected human fees; losers get 0 coins', () => {
    assert.equal(catalog.PRIZE_RAKE_PCT, 10);
    const expected = { casual: [180, 360], pro: [1800, 3600], legend: [9000, 18000] };
    for (const tier of catalog.TABLE_TIERS) {
      assert.equal(tier.winCoins, undefined);
      assert.equal(tier.lossCoins, undefined);
      for (const [i, humans] of [4, 8].entries()) {
        const collected = tier.fee * humans;
        const prize = catalog.computePrizePool(collected, tier.rakePct);
        assert.equal(prize, expected[tier.id][i], `${tier.id} x${humans}`);
        assert.ok(prize <= collected, 'prize must not mint coins');
      }
    }
    assert.equal(catalog.computePrizePool(0), 0);
    // Wheel transparency: every slice weight is a shown percent summing to 100.
    assert.equal(catalog.WHEEL_SLICES.reduce((sum, sl) => sum + sl.weight, 0), 100);
    assert.deepEqual(catalog.WHEEL_SLICES.map(sl => sl.weight), [25, 20, 15, 15, 10, 8, 5, 2]);
    assert.equal(catalog.computePrizePool(-50), 0);
  });
});

describe('Reserved owner name', () => {
  it('blocks look-alike variants of the owner name', () => {
    assert.equal(catalog.isOwnerUsername('محمد1'), true);
    assert.equal(catalog.isOwnerNameVariant('محمد1'), false);
    for (const v of ['محمد 1', 'محمد١', 'مُحمد1', 'محمـد1', 'محمد_1', 'محمد-1']) {
      assert.equal(catalog.isReservedOwnerName(v), true, v);
      assert.equal(catalog.isOwnerNameVariant(v), true, v);
    }
    assert.equal(catalog.isReservedOwnerName('محمد2'), false);
    assert.equal(catalog.isReservedOwnerName('أحمد1'), false);
  });
});
