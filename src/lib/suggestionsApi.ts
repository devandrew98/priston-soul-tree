// Talks to the database for the suggestion box. The table is closed: everything goes through supabase/54_suggestions.sql.
// Sending is open to every visitor; listing, marking and deleting only work for the administrator (the database checks it).
import { supabase } from './market/supabase';
import { voterId } from './pollApi';

export interface Suggestion {
  id: string;
  message: string;
  author: string;
  lang: 'pt' | 'en' | '';
  read: boolean;
  createdAt: string;
}

interface Row { id: string; message: string; author: string | null; lang: string | null; read: boolean; created_at: string }

export async function sendSuggestion(message: string, author: string, lang: 'pt' | 'en'): Promise<void> {
  if (!supabase) throw new Error('backend_not_configured');
  const visitor = voterId();
  if (!visitor) throw new Error('no_storage'); // the per-day limit is kept per browser code
  const { error } = await supabase.rpc('suggestion_send', { p_message: message, p_author: author, p_lang: lang, p_visitor: visitor });
  if (error) throw new Error(error.message);
}

export async function fetchSuggestions(): Promise<Suggestion[]> {
  if (!supabase) throw new Error('backend_not_configured');
  const { data, error } = await supabase.rpc('suggestions_list');
  if (error) throw new Error(error.message);
  return (data as Row[]).map((r) => ({
    id: r.id,
    message: r.message,
    author: r.author ?? '',
    lang: r.lang === 'pt' || r.lang === 'en' ? r.lang : '',
    read: r.read,
    createdAt: r.created_at,
  }));
}

export async function fetchUnreadCount(): Promise<number> {
  if (!supabase) return 0;
  const { data, error } = await supabase.rpc('suggestions_unread_count');
  if (error) throw new Error(error.message);
  return Number(data) || 0;
}

export async function setSuggestionRead(id: string, read: boolean): Promise<void> {
  if (!supabase) throw new Error('backend_not_configured');
  const { error } = await supabase.rpc('suggestion_set_read', { p_id: id, p_read: read });
  if (error) throw new Error(error.message);
}

export async function deleteSuggestion(id: string): Promise<void> {
  if (!supabase) throw new Error('backend_not_configured');
  const { error } = await supabase.rpc('suggestion_delete', { p_id: id });
  if (error) throw new Error(error.message);
}
