import {
  buildShareableStatText,
  createDemoCoworkCircle,
  formatFriendActivityLine,
} from '@/cowork/presenceAdapter';

describe('Co-working Presence & Shareable Stat Cards', () => {
  it('formats live friend body-doubling presence calmly', () => {
    const now = 1_700_000_000_000;
    const circle = createDemoCoworkCircle(now);
    expect(circle).toHaveLength(3);

    expect(formatFriendActivityLine(circle[0], now)).toBe(
      'Travaille depuis 18 min · 🪙'
    );
    expect(formatFriendActivityLine(circle[1], now)).toBe(
      'Fait du sport depuis 32 min · ⚡'
    );
    expect(formatFriendActivityLine(circle[2], now)).toBe(
      'En pause au coin du feu · 🌿'
    );
  });

  it('builds a clean shareable ChronoDopa daily summary', () => {
    const text = buildShareableStatText({
      dateLabel: 'Jeu 17 déc',
      allocatedMinutes: 825,
      completedTasks: 2,
      totalTasks: 3,
      totalLoot: 46,
    });
    expect(text).toContain('ChronoDopa — Jeu 17 déc');
    expect(text).toContain('13h45 / 24h');
    expect(text).toContain('2/3');
    expect(text).toContain('46 🪙');
  });
});
