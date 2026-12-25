export function getCardImage(card) {
  if (!card) return '/cards/card_back.png';
  if (card.type === 'number') {
    if (card.value === 11) return '/cards/card_CA.png';
    if (card.value === 12) return '/cards/card_TCH.png';
    return `/cards/number_${card.value}.png`;
  }
  const map = {
    magnatees: '/cards/magnatees.png',
    special: '/cards/special.png',
    el3ab_tani: '/cards/el3ab_tani.png',
    od_le7afak: '/cards/od_le7afak.png',
    badl_edain: '/cards/badl_edain.png',
    bos_bosa: '/cards/bos_bosa.png',
    sayad: '/cards/sayad.png',
    hat_enta: '/cards/hat_enta.png',
    kefaya_3leik: '/cards/kefaya_3leik.png',
    joker: '/cards/joker.png',
    msh_shaifak: '/cards/msh_shaifak.png',
    kdab: '/cards/kdab.png',
    mana3a: '/cards/mana3a.png',
    lef_w_erga3: '/cards/lef_w_erga3.png',
    herbaiya: '/cards/herbaiya.png'
  };
  return map[card.type] || '/cards/card_back.png';
}

export function cardNumberLabel(val) {
  if (val === 11) return 'كا';
  if (val === 12) return 'تش';
  return String(val);
}

export function sortHandCards(hand = []) {
  return [...hand].sort((a, b) => {
    if (a.type === 'number' && b.type !== 'number') return -1;
    if (a.type !== 'number' && b.type === 'number') return 1;
    if (a.type === 'number' && b.type === 'number') return a.value - b.value;
    return String(a.type).localeCompare(String(b.type));
  });
}
