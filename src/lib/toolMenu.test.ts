import { describe, expect, it } from 'vitest';
import { TOOL_TABS, hiddenFromFlags, toolFlagKey, visibleTools } from './toolMenu';

describe('toolMenu', () => {
  it('reads only the switched-off tool flags', () => {
    const hidden = hiddenFromFlags([
      { key: 'tool_menu_wardrobe', enabled: false },
      { key: 'tool_menu_sod', enabled: true },
      { key: 'raffle_menu', enabled: false },
      { key: 'marketplace', enabled: false },
    ]);
    expect([...hidden]).toEqual(['wardrobe']);
  });

  it('builds the flag key from the tool id', () => {
    expect(toolFlagKey('wardrobe')).toBe('tool_menu_wardrobe');
  });

  it('lists every tool when nothing is hidden', () => {
    expect(visibleTools(TOOL_TABS, new Set()).map((x) => x.id)).toEqual(TOOL_TABS.filter((x) => !x.hidden).map((x) => x.id));
  });

  it('takes hidden tools out and keeps the order of the others', () => {
    const ids = visibleTools(TOOL_TABS, new Set(['wardrobe', 'mixing'])).map((x) => x.id);
    expect(ids).not.toContain('wardrobe');
    expect(ids).not.toContain('mixing');
    expect(ids.indexOf('soultree')).toBeLessThan(ids.indexOf('sod'));
  });

  it('has one entry per tool id', () => {
    const ids = TOOL_TABS.map((x) => x.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
