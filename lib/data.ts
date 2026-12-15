import { getSupabase, isDemoMode } from './supabase';

export type Venue = {
  id: string;
  name: string;
  description: string;
  address: string;
  image_url: string | null;
  image_path: string | null;
  is_active: boolean;
};

export type EncounterStatus = 'scheduled' | 'completed' | 'cancelled';
export type EmailStatus = 'pending' | 'sent' | 'failed' | 'not_configured';

export type LocationSuggestion = {
  id: string;
  name: string;
  details: string;
  status: 'pending' | 'approved' | 'rejected';
  venue_id: string | null;
  created_at: string;
};

export type Encounter = {
  id: string;
  encounter_date: string;
  encounter_time: string;
  venue_id: string | null;
  suggestion_id: string | null;
  status: EncounterStatus;
  created_at: string;
  email_status: EmailStatus;
  email_error: string | null;
  venue: Venue | null;
  suggestion: LocationSuggestion | null;
};

export type Reward = {
  id: string;
  name: string;
  description: string;
  target_count: number;
  icon_key: 'gift' | 'star' | 'diamond';
};

export type Notification = {
  id: string;
  kind: string;
  title: string;
  body: string;
  encounter_id: string | null;
  is_read: boolean;
  created_at: string;
};

const demoVenues: Venue[] = [
  { id: 'demo-venue-1', name: 'Shopping Estação', description: 'Um passeio gostoso para descobrir algo novo juntos.', address: '', image_url: null, image_path: null, is_active: true },
  { id: 'demo-venue-2', name: 'Cinema Kinoplex', description: 'Filme, pipoca e uma noite só de vocês.', address: '', image_url: null, image_path: null, is_active: true },
  { id: 'demo-venue-3', name: 'Parque Mãe Bonifácia', description: 'Ar livre para caminhar sem pressa.', address: '', image_url: null, image_path: null, is_active: true },
  { id: 'demo-venue-4', name: 'Restaurante Sabor & Arte', description: 'Uma mesa especial para celebrar o encontro.', address: '', image_url: null, image_path: null, is_active: true },
];

const demoRewards: Reward[] = [
  { id: 'demo-reward-1', name: 'Buquê de flores', description: 'Complete 2 encontros para desbloquear essa recompensa!', target_count: 2, icon_key: 'gift' },
  { id: 'demo-reward-2', name: 'Jantar especial', description: 'Complete 4 encontros para desbloquear essa recompensa.', target_count: 4, icon_key: 'star' },
  { id: 'demo-reward-3', name: 'Viagem juntos', description: 'Complete 6 encontros para desbloquear essa recompensa.', target_count: 6, icon_key: 'diamond' },
];

let demoSuggestions: LocationSuggestion[] = [];
let demoNotifications: Notification[] = [];
let demoEncounters: Encounter[] = [
  { id: 'demo-encounter-1', encounter_date: '2026-12-22', encounter_time: '20:00', venue_id: 'demo-venue-2', suggestion_id: null, status: 'scheduled', created_at: '2026-12-15T12:00:00.000Z', email_status: 'not_configured', email_error: null, venue: demoVenues[1], suggestion: null },
  { id: 'demo-encounter-2', encounter_date: '2026-12-12', encounter_time: '18:00', venue_id: 'demo-venue-1', suggestion_id: null, status: 'completed', created_at: '2026-12-10T12:00:00.000Z', email_status: 'not_configured', email_error: null, venue: demoVenues[0], suggestion: null },
];

function createId() {
  return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : 'local-' + String(Date.now()) + '-' + Math.random().toString(16).slice(2);
}

export async function loadEncounters(): Promise<Encounter[]> {
  if (isDemoMode) return [...demoEncounters];
  const { data, error } = await getSupabase().from('encounters').select('id, encounter_date, encounter_time, venue_id, suggestion_id, status, created_at, email_status, email_error, venue:venues(id, name, description, address, image_url, image_path, is_active), suggestion:location_suggestions(id, name, details, status, venue_id, created_at)').order('encounter_date', { ascending: false }).order('encounter_time', { ascending: false });
  if (error) throw error;
  return (data ?? []).map((encounter) => ({
    ...encounter,
    venue: Array.isArray(encounter.venue) ? encounter.venue[0] ?? null : encounter.venue ?? null,
    suggestion: Array.isArray(encounter.suggestion) ? encounter.suggestion[0] ?? null : encounter.suggestion ?? null,
  })) as unknown as Encounter[];
}

export async function loadRewards(): Promise<Reward[]> {
  if (isDemoMode) return [...demoRewards];
  const { data, error } = await getSupabase().from('rewards').select('id, name, description, target_count, icon_key').order('target_count', { ascending: true });
  if (error) throw error;
  return (data ?? []) as Reward[];
}

export async function loadVenues(): Promise<Venue[]> {
  if (isDemoMode) return demoVenues.filter((venue) => venue.is_active);
  const { data, error } = await getSupabase().from('venues').select('id, name, description, address, image_url, image_path, is_active').eq('is_active', true).order('name', { ascending: true });
  if (error) throw error;
  return (data ?? []) as Venue[];
}

export async function createEncounter(input: { encounterDate: string; encounterTime: string; venueId?: string; suggestionId?: string; requestKey: string }): Promise<{ emailStatus: EmailStatus }> {
  if (isDemoMode) {
    const suggestion = input.suggestionId ? demoSuggestions.find((item) => item.id === input.suggestionId) ?? null : null;
    const venue = input.venueId ? demoVenues.find((item) => item.id === input.venueId) ?? null : null;
    const encounter: Encounter = { id: createId(), encounter_date: input.encounterDate, encounter_time: input.encounterTime, venue_id: input.venueId ?? null, suggestion_id: input.suggestionId ?? null, status: 'scheduled', created_at: new Date().toISOString(), email_status: 'not_configured', email_error: null, venue, suggestion };
    demoEncounters = [encounter, ...demoEncounters];
    demoNotifications = [{ id: createId(), kind: 'new_appointment', title: 'Novo encontro agendado', body: input.encounterDate.split('-').reverse().join('/') + ' · ' + input.encounterTime + ' · ' + (venue?.name ?? suggestion?.name ?? 'Local sugerido'), encounter_id: encounter.id, is_read: false, created_at: new Date().toISOString() }, ...demoNotifications];
    return { emailStatus: 'not_configured' };
  }
  const { data, error } = await getSupabase().functions.invoke('create-encounter', { body: input });
  if (error || !data?.success) throw error ?? new Error('Appointment could not be created.');
  return { emailStatus: data.emailStatus as EmailStatus };
}

export async function createLocationSuggestion(input: { name: string; details: string }): Promise<LocationSuggestion> {
  const suggestion: LocationSuggestion = { id: createId(), name: input.name.trim(), details: input.details.trim(), status: 'pending', venue_id: null, created_at: new Date().toISOString() };
  if (isDemoMode) {
    demoSuggestions = [suggestion, ...demoSuggestions];
    return suggestion;
  }
  const { error } = await getSupabase().from('location_suggestions').insert({ id: suggestion.id, name: suggestion.name, details: suggestion.details, status: 'pending' });
  if (error) throw error;
  return suggestion;
}

export async function loadAdminVenues(): Promise<Venue[]> {
  if (isDemoMode) return [...demoVenues];
  const { data, error } = await getSupabase().from('venues').select('id, name, description, address, image_url, image_path, is_active').order('name', { ascending: true });
  if (error) throw error;
  return (data ?? []) as Venue[];
}

export async function checkAdminAccess(): Promise<boolean> {
  if (isDemoMode) return true;
  const { data, error } = await getSupabase().from('admin_allowlist').select('email').maybeSingle();
  if (error) throw error;
  return Boolean(data?.email);
}

export async function loadSuggestions(): Promise<LocationSuggestion[]> {
  if (isDemoMode) return [...demoSuggestions];
  const { data, error } = await getSupabase().from('location_suggestions').select('id, name, details, status, venue_id, created_at').order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as LocationSuggestion[];
}

export async function reviewLocationSuggestion(id: string, action: 'approve' | 'reject'): Promise<void> {
  if (isDemoMode) {
    const suggestion = demoSuggestions.find((item) => item.id === id);
    if (suggestion) suggestion.status = action === 'approve' ? 'approved' : 'rejected';
    return;
  }
  const { error } = await getSupabase().rpc('review_location_suggestion', { p_suggestion_id: id, p_action: action });
  if (error) throw error;
}

export async function loadNotifications(): Promise<Notification[]> {
  if (isDemoMode) return [...demoNotifications];
  const { data, error } = await getSupabase().from('notifications').select('id, kind, title, body, encounter_id, is_read, created_at').order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as Notification[];
}

export async function markNotificationRead(id: string): Promise<void> {
  if (isDemoMode) {
    const notification = demoNotifications.find((item) => item.id === id);
    if (notification) notification.is_read = true;
    return;
  }
  const { error } = await getSupabase().from('notifications').update({ is_read: true }).eq('id', id);
  if (error) throw error;
}

export async function createVenue(input: { name: string; description: string; address: string; imageUrl: string; imagePath?: string | null }): Promise<void> {
  if (isDemoMode) {
    demoVenues.push({ id: createId(), name: input.name, description: input.description, address: input.address, image_url: input.imageUrl || null, image_path: input.imagePath ?? null, is_active: true });
    return;
  }
  const { error } = await getSupabase().from('venues').insert({ name: input.name, description: input.description, address: input.address, image_url: input.imageUrl || null, image_path: input.imagePath ?? null });
  if (error) throw error;
}

export async function updateVenue(input: { id: string; name: string; description: string; address: string; imageUrl: string; imagePath?: string | null; isActive: boolean }): Promise<void> {
  if (isDemoMode) {
    const venue = demoVenues.find((item) => item.id === input.id);
    if (venue) Object.assign(venue, { name: input.name, description: input.description, address: input.address, image_url: input.imageUrl || null, image_path: input.imagePath ?? null, is_active: input.isActive });
    return;
  }
  const { error } = await getSupabase().from('venues').update({ name: input.name, description: input.description, address: input.address, image_url: input.imageUrl || null, image_path: input.imagePath ?? null, is_active: input.isActive }).eq('id', input.id);
  if (error) throw error;
}

export async function uploadVenueImage(file: Blob, fileName: string): Promise<{ imageUrl: string; imagePath: string }> {
  if (isDemoMode) return { imageUrl: '', imagePath: fileName };
  const imagePath = 'venues/' + createId() + '-' + fileName.replace(/[^a-zA-Z0-9._-]/g, '-');
  const { error } = await getSupabase().storage.from('location-photos').upload(imagePath, file, { contentType: file.type || 'image/jpeg', upsert: false });
  if (error) throw error;
  const { data } = getSupabase().storage.from('location-photos').getPublicUrl(imagePath);
  return { imageUrl: data.publicUrl, imagePath };
}

export async function createReward(input: { name: string; description: string; targetCount: number }): Promise<void> {
  if (isDemoMode) {
    demoRewards.push({ id: createId(), name: input.name, description: input.description, target_count: input.targetCount, icon_key: 'gift' });
    return;
  }
  const { error } = await getSupabase().from('rewards').insert({ name: input.name, description: input.description, target_count: input.targetCount, icon_key: 'gift' });
  if (error) throw error;
}

export async function updateReward(id: string, input: { name: string; description: string; targetCount: number }): Promise<void> {
  if (isDemoMode) {
    const reward = demoRewards.find((item) => item.id === id);
    if (reward) Object.assign(reward, { name: input.name, description: input.description, target_count: input.targetCount });
    return;
  }
  const { error } = await getSupabase().from('rewards').update({ name: input.name, description: input.description, target_count: input.targetCount }).eq('id', id);
  if (error) throw error;
}

export async function deleteReward(id: string): Promise<void> {
  if (isDemoMode) {
    const index = demoRewards.findIndex((item) => item.id === id);
    if (index >= 0) demoRewards.splice(index, 1);
    return;
  }
  const { error } = await getSupabase().from('rewards').delete().eq('id', id);
  if (error) throw error;
}

export async function updateEncounterStatus(id: string, status: EncounterStatus): Promise<void> {
  if (isDemoMode) {
    const encounter = demoEncounters.find((item) => item.id === id);
    if (encounter) encounter.status = status;
    return;
  }
  const { error } = await getSupabase().from('encounters').update({ status }).eq('id', id);
  if (error) throw error;
}

export async function loadAdminSettings(): Promise<{ notificationEmail: string }> {
  if (isDemoMode) return { notificationEmail: 'demo@local.test' };
  const { data, error } = await getSupabase().from('admin_settings').select('notification_email').eq('id', 'main').maybeSingle();
  if (error) throw error;
  return { notificationEmail: data?.notification_email ?? '' };
}

export async function updateNotificationEmail(notificationEmail: string): Promise<void> {
  if (isDemoMode) return;
  const { error } = await getSupabase().from('admin_settings').update({ notification_email: notificationEmail, updated_at: new Date().toISOString() }).eq('id', 'main');
  if (error) throw error;
}
