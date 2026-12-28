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
    assert.equal(saeedi[0].icon, '👕');
    assert.deepEqual([saeedi[3].id, saeedi[3].icon, saeedi[3].name], ['sae_cane', '🦯', 'عكاز الصعيدي']);
    assert.equal(catalog.getLevelInfo(catalog.OWNER_EXP).level, 99);
    for (const [charId, accs] of Object.entries(catalog.CHARACTER_ACCESSORIES)) {
      const levels = accs.map(a => a.level);
      assert.deepEqual(levels, [1, 5, 10, 20], `Accessory tiers wrong for ${charId}`);
    }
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
