// The links of the "Ferramentas" menu, and which of them the administrator has hidden for now.
// Hiding only takes the link out of the menu: the tool itself keeps working for anyone who has its address.
import type { ToolTab } from './routes';
import { supabase } from './market/supabase';
import { setSiteFlag } from './market/siteSettings';

export interface ToolLink { id: ToolTab; icon: string; key: string; /** Reachable by its link but not listed in the menu. */ hidden?: boolean }

export const TOOL_TABS: ToolLink[] = [
  { id: 'overlay', icon: '🖥️', key: 'nav.overlay' },
  { id: 'soultree', icon: '🌳', key: 'nav.soultree' },
  { id: 'soulslist', icon: '👻', key: 'nav.soulslist' },
  { id: 'skilltree', icon: '🌟', key: 'nav.skilltree' },
  { id: 'mixing', icon: '⚗', key: 'nav.mixing' },
  { id: 'sod', icon: '🎯', key: 'nav.sod' },
  { id: 'wardrobe', icon: '🧥', key: 'nav.wardrobe' },
  { id: 'builds', icon: '🏆', key: 'nav.builds' },
  { id: 'screenshare', icon: '🖥', key: 'nav.screenshare' },
  { id: 'aging', icon: '⚒', key: 'nav.aging' },
  { id: 'quests', icon: '📜', key: 'nav.quests' },
  { id: 'affixes', icon: '💎', key: 'nav.affixes' },
  { id: 'farm', icon: '⚔', key: 'nav.farm' },
  { id: 'clan', icon: '🏰', key: 'nav.clan' }, // only shown to the admin and to clan leaders/vices
];

/** One on/off flag per tool in the site settings: "tool_menu_<id>" (on = link shown; no row = shown). */
const PREFIX = 'tool_menu_';
export const toolFlagKey = (id: string) => `${PREFIX}${id}`;
/** The admin panel fires this (detail = the ids now hidden) so the menu changes without a reload. */
export const TOOL_MENU_EVENT = 'pz-tool-menu';

/** The tools switched off in the stored flags. */
export function hiddenFromFlags(rows: { key: string; enabled: boolean }[]): Set<string> {
  const out = new Set<string>();
  for (const r of rows) if (r.key.startsWith(PREFIX) && r.enabled === false) out.add(r.key.slice(PREFIX.length));
  return out;
}

/** The links to list in the menu, in order. */
export function visibleTools(tabs: ToolLink[], hidden: ReadonlySet<string>): ToolLink[] {
  return tabs.filter((x) => !x.hidden && !hidden.has(x.id));
}

export async function fetchHiddenTools(): Promise<Set<string>> {
  if (!supabase) throw new Error('backend_not_configured');
  const { data, error } = await supabase.from('site_settings').select('key,enabled').like('key', `${PREFIX}%`);
  if (error) throw error;
  return hiddenFromFlags((data ?? []) as { key: string; enabled: boolean }[]);
}

/** Shows or hides these tools' links; returns the full set hidden afterwards. */
export async function setToolsShown(ids: string[], shown: boolean, current: ReadonlySet<string>): Promise<Set<string>> {
  const next = new Set(current);
  for (const id of ids) {
    await setSiteFlag(toolFlagKey(id), shown);
    if (shown) next.delete(id); else next.add(id);
  }
  return next;
}
