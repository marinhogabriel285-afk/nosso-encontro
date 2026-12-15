import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import {
  ArrowLeft, Bell, Building2, CalendarCheck, Check, CheckCircle2, CircleAlert, CirclePlus, Eye,
  EyeOff, Gift, Image as ImageIcon, Inbox, LogOut, Mail, Pencil, Save, Settings2, ShieldCheck,
  Trash2, Trophy,
} from 'lucide-react-native';
import { ActivityIndicator, Alert as NativeAlert, Image, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import type { AuthChangeEvent, Session } from '@supabase/supabase-js';
import { ScreenFrame } from '@/components/ScreenFrame';
import {
  Encounter, EncounterStatus, LocationSuggestion, Notification, Reward, Venue,
  checkAdminAccess, createReward, createVenue, deleteReward, loadAdminSettings,
  loadAdminVenues, loadEncounters, loadNotifications, loadRewards, loadSuggestions,
  markNotificationRead, reviewLocationSuggestion, updateEncounterStatus, updateNotificationEmail,
  updateReward, updateVenue, uploadVenueImage,
} from '@/lib/data';
import { getSupabase, isDemoMode } from '@/lib/supabase';

const COLORS = {
  wine: '#8D1F43',
  darkWine: '#68152F',
  pink: '#F8D5DC',
  pale: '#FCEAED',
  paper: '#FFF9FA',
  ink: '#30242A',
  muted: '#836F77',
  border: '#EFCED6',
  green: '#DDEFD9',
  greenText: '#3C7A4A',
  gray: '#E5DFE1',
};

type AdminSection = 'dashboard' | 'venues' | 'rewards' | 'encounters' | 'suggestions' | 'settings';

function Field({ label, onChangeText, placeholder, value, secureTextEntry = false, multiline = false, numeric = false }: { label: string; onChangeText: (value: string) => void; placeholder: string; value: string; secureTextEntry?: boolean; multiline?: boolean; numeric?: boolean }) {
  return (
    <View style={styles.fieldGroup}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput autoCapitalize="none" keyboardType={numeric ? 'number-pad' : 'default'} multiline={multiline} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={COLORS.muted} secureTextEntry={secureTextEntry} style={[styles.field, multiline && styles.fieldMultiline]} value={value} />
    </View>
  );
}

function SignInScreen({ initialError }: { initialError: string }) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(initialError);

  async function submit() {
    setError('');
    if (!email.trim() || !password) { setError('Preencha e-mail e senha para continuar.'); return; }
    setLoading(true);
    try {
      const { error: signInError } = await getSupabase().auth.signInWithPassword({ email: email.trim(), password });
      if (signInError) throw signInError;
    } catch {
      setError('Não foi possível entrar. Confira seus dados e tente novamente.');
      setLoading(false);
    }
  }

  return (
    <ScreenFrame>
      <View style={styles.authHeader}>
        <View style={styles.authIcon}><ShieldCheck color={COLORS.paper} size={29} strokeWidth={2.2} /></View>
        <Text style={styles.authTitle}>Painel administrativo</Text>
        <Text style={styles.authSubtitle}>Acesso reservado para cuidar de cada detalhe do Nosso Encontro.</Text>
      </View>
      <View style={styles.authCard}>
        <Field label="E-mail" onChangeText={setEmail} placeholder="seu@email.com" value={email} />
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>Senha</Text>
          <View style={styles.passwordRow}>
            <TextInput autoCapitalize="none" onChangeText={setPassword} placeholder="Sua senha" placeholderTextColor={COLORS.muted} secureTextEntry={!showPassword} style={styles.passwordInput} value={password} />
            <Pressable onPress={() => setShowPassword((show) => !show)} style={styles.eyeButton}>
              {showPassword ? <EyeOff color={COLORS.wine} size={19} /> : <Eye color={COLORS.wine} size={19} />}
            </Pressable>
          </View>
        </View>
        {error ? <Text style={styles.authError}>{error}</Text> : null}
        <Pressable disabled={loading} onPress={() => void submit()} style={[styles.primaryButton, loading && styles.buttonDisabled]}>
          {loading ? <ActivityIndicator color={COLORS.paper} /> : <Text style={styles.primaryButtonText}>Entrar</Text>}
        </Pressable>
        <Pressable onPress={() => router.replace('/')} style={styles.backHomeLink}>
          <Text style={styles.backHomeText}>Voltar ao início</Text>
        </Pressable>
      </View>
    </ScreenFrame>
  );
}

function DashboardSection({ encounters, notifications, rewards, suggestions, venues }: { encounters: Encounter[]; notifications: Notification[]; rewards: Reward[]; suggestions: LocationSuggestion[]; venues: Venue[] }) {
  const completed = encounters.filter((encounter) => encounter.status === 'completed').length;
  const scheduled = encounters.filter((encounter) => encounter.status === 'scheduled').length;
  const newAppointments = notifications.filter((notification) => !notification.is_read).length;
  const pendingSuggestions = suggestions.filter((suggestion) => suggestion.status === 'pending').length;
  const completedCount = completed;
  const unlockedRewards = rewards.filter((reward) => completedCount >= reward.target_count).length;
  const stats = [
    { icon: <CalendarCheck color={COLORS.wine} size={19} />, label: 'Realizados', value: String(completed) },
    { icon: <Bell color={COLORS.wine} size={19} />, label: 'Agendados', value: String(scheduled) },
    { icon: <Inbox color={COLORS.wine} size={19} />, label: 'Novos avisos', value: String(newAppointments) },
    { icon: <Mail color={COLORS.wine} size={19} />, label: 'Sugestões', value: String(pendingSuggestions) },
    { icon: <Trophy color={COLORS.wine} size={19} />, label: 'Recompensas liberadas', value: String(unlockedRewards) },
    { icon: <Building2 color={COLORS.wine} size={19} />, label: 'Locais ativos', value: String(venues.filter((venue) => venue.is_active).length) },
  ];
  return (
    <View style={styles.sectionContent}>
      <Text style={styles.sectionTitle}>Resumo geral</Text>
      <View style={styles.statsGrid}>
        {stats.map((stat) => (
          <View key={stat.label} style={styles.statCard}>
            <View style={styles.statIcon}>{stat.icon}</View>
            <Text style={styles.statValue}>{stat.value}</Text>
            <Text style={styles.statLabel}>{stat.label}</Text>
          </View>
        ))}
      </View>
      <Text style={styles.listTitle}>Notificações</Text>
      {notifications.length ? notifications.slice(0, 6).map((notification) => (
        <View key={notification.id} style={[styles.notificationCard, !notification.is_read && styles.notificationUnread]}>
          <View style={[styles.notificationDot, notification.is_read && styles.notificationDotRead]} />
          <View style={styles.notificationCopy}>
            <Text style={styles.notificationTitle}>{notification.title}</Text>
            <Text style={styles.notificationBody}>{notification.body}</Text>
          </View>
          {!notification.is_read ? <Pressable onPress={() => void markNotificationRead(notification.id)} style={styles.iconButton}><Check color={COLORS.wine} size={17} /></Pressable> : null}
        </View>
      )) : <View style={styles.emptyHint}><Text style={styles.emptyHintText}>Nenhuma notificação por enquanto.</Text></View>}
    </View>
  );
}

function VenuesSection(props: {
  loading: boolean; venues: Venue[];
  onSave: (input: { id: string | null; name: string; description: string; address: string; imageUrl: string; imagePath: string | null }) => Promise<void>;
  onDelete: (venue: Venue) => Promise<void>;
  onToggle: (venue: Venue) => Promise<void>;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [imagePath, setImagePath] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [formError, setFormError] = useState('');

  function beginEdit(venue: Venue) {
    setEditingId(venue.id);
    setName(venue.name);
    setDescription(venue.description);
    setAddress(venue.address);
    setImageUrl(venue.image_url ?? '');
    setImagePath(venue.image_path);
    setFormError('');
  }
  function clearForm() { setEditingId(null); setName(''); setDescription(''); setAddress(''); setImageUrl(''); setImagePath(null); setFormError(''); }

  async function pickAndUpload() {
    setFormError('');
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) { setFormError('Permita o acesso às fotos para enviar uma imagem.'); return; }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7, allowsMultipleSelection: false });
    if (result.canceled || !result.assets?.length) return;
    const asset = result.assets[0];
    setUploading(true);
    try {
      if (Platform.OS === 'web') {
        const response = await fetch(asset.uri);
        const blob = await response.blob();
        const uploaded = await uploadVenueImage(blob, asset.fileName ?? 'local.jpg');
        setImageUrl(uploaded.imageUrl);
        setImagePath(uploaded.imagePath);
      } else {
        const uploaded = await uploadVenueImage({ uri: asset.uri, type: asset.mimeType ?? 'image/jpeg', name: asset.fileName ?? 'local.jpg' } as unknown as Blob, asset.fileName ?? 'local.jpg');
        setImageUrl(uploaded.imageUrl);
        setImagePath(uploaded.imagePath);
      }
    } catch {
      setFormError('Não foi possível enviar a foto. Tente outra imagem.');
    } finally {
      setUploading(false);
    }
  }

  async function save() {
    if (!name.trim()) { setFormError('Informe o nome do local.'); return; }
    await props.onSave({ id: editingId, name: name.trim(), description: description.trim(), address: address.trim(), imageUrl: imageUrl.trim(), imagePath });
    clearForm();
  }

  return (
    <View style={styles.sectionContent}>
      <Text style={styles.sectionTitle}>{editingId ? 'Editar local' : 'Adicionar local'}</Text>
      <Field label="Nome" onChangeText={setName} placeholder="Ex.: Shopping Estação" value={name} />
      <Field label="Descrição" onChangeText={setDescription} placeholder="Uma descrição curta" value={description} />
      <Field label="Endereço (opcional)" onChangeText={setAddress} placeholder="Rua, número, bairro" value={address} />
      <View style={styles.fieldGroup}>
        <Text style={styles.fieldLabel}>Foto do local</Text>
        <View style={styles.photoRow}>
          <View style={styles.photoPreview}>{imageUrl ? <Image source={{ uri: imageUrl }} style={styles.image} /> : <ImageIcon color={COLORS.wine} size={22} />}</View>
          <Pressable disabled={uploading || props.loading} onPress={() => void pickAndUpload()} style={styles.photoButton}>
            {uploading ? <ActivityIndicator color={COLORS.paper} size="small" /> : <Text style={styles.photoButtonText}>{imageUrl ? 'Trocar foto' : 'Escolher foto'}</Text>}
          </Pressable>
        </View>
      </View>
      {formError ? <Text style={styles.authError}>{formError}</Text> : null}
      <View style={styles.formActions}>
        <Pressable disabled={props.loading} onPress={() => void save()} style={[styles.smallPrimary, props.loading && styles.buttonDisabled]}>
          <Save color={COLORS.paper} size={15} /><Text style={styles.smallPrimaryText}>{editingId ? 'Salvar alterações' : 'Adicionar local'}</Text>
        </Pressable>
        {editingId ? <Pressable onPress={clearForm} style={styles.smallSecondary}><Text style={styles.smallSecondaryText}>Cancelar</Text></Pressable> : null}
      </View>
      <Text style={styles.listTitle}>Meus locais</Text>
      {props.venues.map((venue) => (
        <View key={venue.id} style={styles.adminCard}>
          <View style={styles.adminCardImage}>{venue.image_url ? <Image source={{ uri: venue.image_url }} style={styles.image} /> : <ImageIcon color={COLORS.wine} size={22} />}</View>
          <View style={styles.adminCardCopy}>
            <Text style={styles.adminCardTitle}>{venue.name}</Text>
            <Text numberOfLines={2} style={styles.adminCardText}>{venue.address ? venue.address + ' · ' : ''}{venue.description || 'Sem descrição'}</Text>
            <Text style={[styles.activeText, !venue.is_active && styles.inactiveText]}>{venue.is_active ? 'Visível para o casal' : 'Oculto do agendamento'}</Text>
          </View>
          <Pressable onPress={() => beginEdit(venue)} style={styles.iconButton}><Pencil color={COLORS.wine} size={16} /></Pressable>
          <Pressable onPress={() => void props.onToggle(venue)} style={styles.iconButton}><Text style={styles.editLabel}>{venue.is_active ? 'Ocultar' : 'Exibir'}</Text></Pressable>
          <Pressable onPress={() => void props.onDelete(venue)} style={styles.iconButton}><Trash2 color={COLORS.wine} size={16} /></Pressable>
        </View>
      ))}
    </View>
  );
}

function RewardsSection(props: { loading: boolean; rewards: Reward[]; onSave: (input: { id: string | null; name: string; description: string; targetCount: number }) => Promise<void>; onDelete: (reward: Reward) => Promise<void> }) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [target, setTarget] = useState('2');
  const [formError, setFormError] = useState('');

  function beginEdit(reward: Reward) { setEditingId(reward.id); setName(reward.name); setDescription(reward.description); setTarget(String(reward.target_count)); setFormError(''); }
  function clearForm() { setEditingId(null); setName(''); setDescription(''); setTarget('2'); setFormError(''); }

  async function save() {
    const targetCount = Number(target);
    if (!name.trim()) { setFormError('Informe o nome da recompensa.'); return; }
    if (!Number.isFinite(targetCount) || targetCount < 1) { setFormError('Informe quantos encontros são necessários.'); return; }
    await props.onSave({ id: editingId, name: name.trim(), description: description.trim(), targetCount });
    clearForm();
  }

  return (
    <View style={styles.sectionContent}>
      <Text style={styles.sectionTitle}>{editingId ? 'Editar recompensa' : 'Adicionar recompensa'}</Text>
      <Field label="Nome" onChangeText={setName} placeholder="Ex.: Buquê de flores" value={name} />
      <Field label="Descrição" onChangeText={setDescription} placeholder="Como desbloquear" value={description} />
      <Field label="Encontros necessários" numeric onChangeText={setTarget} placeholder="2" value={target} />
      {formError ? <Text style={styles.authError}>{formError}</Text> : null}
      <View style={styles.formActions}>
        <Pressable disabled={props.loading} onPress={() => void save()} style={[styles.smallPrimary, props.loading && styles.buttonDisabled]}>
          <CirclePlus color={COLORS.paper} size={15} /><Text style={styles.smallPrimaryText}>{editingId ? 'Salvar alterações' : 'Adicionar recompensa'}</Text>
        </Pressable>
        {editingId ? <Pressable onPress={clearForm} style={styles.smallSecondary}><Text style={styles.smallSecondaryText}>Cancelar</Text></Pressable> : null}
      </View>
      <Text style={styles.listTitle}>Minhas recompensas</Text>
      {props.rewards.map((reward) => (
        <View key={reward.id} style={styles.rewardAdminCard}>
          <View style={styles.rewardAdminIcon}><Gift color={COLORS.wine} size={20} /></View>
          <View style={styles.adminCardCopy}>
            <Text style={styles.adminCardTitle}>{reward.name}</Text>
            <Text numberOfLines={2} style={styles.adminCardText}>{reward.description}</Text>
          </View>
          <Text style={styles.targetText}>{reward.target_count} encontros</Text>
          <Pressable onPress={() => beginEdit(reward)} style={styles.iconButton}><Pencil color={COLORS.wine} size={15} /></Pressable>
          <Pressable onPress={() => void props.onDelete(reward)} style={styles.iconButton}><Trash2 color={COLORS.wine} size={15} /></Pressable>
        </View>
      ))}
    </View>
  );
}

function EncountersSection(props: { encounters: Encounter[]; onChangeStatus: (encounter: Encounter, status: EncounterStatus) => Promise<void> }) {
  const [openId, setOpenId] = useState<string | null>(null);
  function statusLabel(status: EncounterStatus) { return status === 'completed' ? 'Realizado' : status === 'cancelled' ? 'Cancelado' : 'Agendado'; }
  return (
    <View style={styles.sectionContent}>
      <Text style={styles.sectionTitle}>Encontros</Text>
      {props.encounters.map((encounter) => {
        const open = openId === encounter.id;
        return (
          <View key={encounter.id} style={styles.encounterAdminCard}>
            <Pressable onPress={() => setOpenId(open ? null : encounter.id)} style={styles.encounterHeader}>
              <View style={styles.adminCardCopy}>
                <Text style={styles.adminCardTitle}>{encounter.encounter_date.split('-').reverse().join('/')} · {encounter.encounter_time.slice(0, 5)}</Text>
                <Text style={styles.adminCardText}>{encounter.venue?.name ?? (encounter.suggestion ? 'Local sugerido: ' + encounter.suggestion.name : 'Local a definir')}</Text>
              </View>
              <View style={[styles.statusChip, encounter.status === 'completed' ? styles.statusCompleted : encounter.status === 'cancelled' ? styles.statusCancelled : styles.statusScheduled]}>
                <Text style={[styles.statusChipText, encounter.status === 'completed' ? styles.statusCompletedText : encounter.status === 'cancelled' ? styles.statusCancelledText : styles.statusScheduledText]}>{statusLabel(encounter.status)}</Text>
              </View>
            </Pressable>
            {open ? (
              <View style={styles.encounterDetails}>
                <Text style={styles.detailLine}>Criado em: {new Date(encounter.created_at).toLocaleDateString('pt-BR')} às {new Date(encounter.created_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</Text>
                {encounter.suggestion ? <Text style={styles.detailLine}>Sugestão relacionada: {encounter.suggestion.name} ({encounter.suggestion.status === 'pending' ? 'pendente' : encounter.suggestion.status === 'approved' ? 'aprovada' : 'recusada'})</Text> : null}
                <Text style={styles.detailLine}>E-mail: {encounter.email_status === 'sent' ? 'enviado' : encounter.email_status === 'failed' ? 'falhou (tentar novamente mais tarde)' : encounter.email_status === 'not_configured' ? 'sem config. de e-mail' : 'pendente'}</Text>
                <View style={styles.statusActions}>
                  <Pressable onPress={() => void props.onChangeStatus(encounter, 'completed')} style={[styles.statusButton, encounter.status === 'completed' && styles.statusButtonActive]}><Text style={[styles.statusButtonText, encounter.status === 'completed' && styles.statusButtonTextActive]}>Marcar realizado</Text></Pressable>
                  <Pressable onPress={() => void props.onChangeStatus(encounter, 'cancelled')} style={[styles.statusButton, encounter.status === 'cancelled' && styles.statusButtonActive]}><Text style={[styles.statusButtonText, encounter.status === 'cancelled' && styles.statusButtonTextActive]}>Cancelar</Text></Pressable>
                  <Pressable onPress={() => void props.onChangeStatus(encounter, 'scheduled')} style={[styles.statusButton, encounter.status === 'scheduled' && styles.statusButtonActive]}><Text style={[styles.statusButtonText, encounter.status === 'scheduled' && styles.statusButtonTextActive]}>Reativar</Text></Pressable>
                </View>
              </View>
            ) : null}
          </View>
        );
      })}
      {!props.encounters.length ? <View style={styles.emptyHint}><Text style={styles.emptyHintText}>Nenhum encontro registrado ainda.</Text></View> : null}
    </View>
  );
}

function SuggestionsSection(props: { loading: boolean; suggestions: LocationSuggestion[]; onReview: (id: string, action: 'approve' | 'reject') => Promise<void> }) {
  const pending = props.suggestions.filter((suggestion) => suggestion.status === 'pending');
  const reviewed = props.suggestions.filter((suggestion) => suggestion.status !== 'pending');
  return (
    <View style={styles.sectionContent}>
      <Text style={styles.sectionTitle}>Sugestões de locais</Text>
      {pending.map((suggestion) => (
        <View key={suggestion.id} style={styles.suggestionCard}>
          <View style={styles.adminCardCopy}>
            <Text style={styles.adminCardTitle}>{suggestion.name}</Text>
            {suggestion.details ? <Text style={styles.adminCardText}>{suggestion.details}</Text> : null}
          </View>
          <View style={styles.suggestionActions}>
            <Pressable disabled={props.loading} onPress={() => void props.onReview(suggestion.id, 'approve')} style={styles.approveButton}><Check color={COLORS.paper} size={15} /><Text style={styles.smallPrimaryText}>Aprovar</Text></Pressable>
            <Pressable disabled={props.loading} onPress={() => void props.onReview(suggestion.id, 'reject')} style={styles.smallSecondary}><Text style={styles.smallSecondaryText}>Recusar</Text></Pressable>
          </View>
        </View>
      ))}
      {!pending.length ? <View style={styles.emptyHint}><Text style={styles.emptyHintText}>Nenhuma sugestão pendente.</Text></View> : null}
      {reviewed.length ? <Text style={styles.listTitle}>Analisadas</Text> : null}
      {reviewed.map((suggestion) => (
        <View key={suggestion.id} style={styles.reviewedCard}>
          <Text style={styles.adminCardTitle}>{suggestion.name}</Text>
          <Text style={[styles.activeText, suggestion.status !== 'approved' && styles.inactiveText]}>{suggestion.status === 'approved' ? 'Aprovada — virou local oficial' : 'Recusada'}</Text>
        </View>
      ))}
    </View>
  );
}

function SettingsSection(props: { settingsEmail: string; loading: boolean; onSaveEmail: (email: string) => Promise<void> }) {
  const [email, setEmail] = useState(props.settingsEmail);
  const [formError, setFormError] = useState('');
  useEffect(() => { setEmail(props.settingsEmail); }, [props.settingsEmail]);
  async function save() {
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) { setFormError('Informe um e-mail válido para receber os avisos.'); return; }
    setFormError('');
    await props.onSaveEmail(email.trim());
  }
  return (
    <View style={styles.sectionContent}>
      <Text style={styles.sectionTitle}>Configurações</Text>
      <Text style={styles.helperLine}>Os avisos de novo encontro são enviados para este e-mail.</Text>
      <Field label="E-mail de notificação" onChangeText={setEmail} placeholder="para onde os avisos serão enviados" value={email} />
      {formError ? <Text style={styles.authError}>{formError}</Text> : null}
      <Pressable disabled={props.loading} onPress={() => void save()} style={[styles.smallPrimary, props.loading && styles.buttonDisabled]}>
        <Mail color={COLORS.paper} size={15} /><Text style={styles.smallPrimaryText}>Salvar e-mail</Text>
      </Pressable>
    </View>
  );
}

export default function AdminScreen() {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [accessError, setAccessError] = useState('');
  const [section, setSection] = useState<AdminSection>('dashboard');
  const [venues, setVenues] = useState<Venue[]>([]);
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [encounters, setEncounters] = useState<Encounter[]>([]);
  const [suggestions, setSuggestions] = useState<LocationSuggestion[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [settingsEmail, setSettingsEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (isDemoMode) { setSessionLoading(false); return; }
    let active = true;
    const client = getSupabase();
    void client.auth.getSession().then(({ data }) => { if (active) { setSession(data.session); setSessionLoading(false); } });
    const { data: listener } = client.auth.onAuthStateChange((_event: AuthChangeEvent, nextSession: Session | null) => { if (active) setSession(nextSession); });
    return () => { active = false; listener.subscription.unsubscribe(); };
  }, []);

  const loadAdmin = useCallback(async () => {
    setLoading(true);
    setAccessError('');
    try {
      const allowed = await checkAdminAccess();
      if (!allowed) {
        await getSupabase().auth.signOut();
        setAccessError('Este e-mail não tem acesso ao painel administrativo.');
        return;
      }
      const [nextVenues, nextRewards, nextEncounters, nextSuggestions, nextNotifications, settings] = await Promise.all([
        loadAdminVenues(), loadRewards(), loadEncounters(), loadSuggestions(), loadNotifications(), loadAdminSettings(),
      ]);
      setVenues(nextVenues);
      setRewards(nextRewards);
      setEncounters(nextEncounters);
      setSuggestions(nextSuggestions);
      setNotifications(nextNotifications);
      setSettingsEmail(settings.notificationEmail);
    } catch {
      setAccessError('Não foi possível validar este acesso agora.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { if (session) void loadAdmin(); }, [loadAdmin, session]);

  async function saveVenueHandler(input: { id: string | null; name: string; description: string; address: string; imageUrl: string; imagePath: string | null }) {
    setLoading(true);
    setNotice('');
    try {
      if (input.id) await updateVenue({ id: input.id, name: input.name, description: input.description, address: input.address, imageUrl: input.imageUrl, imagePath: input.imagePath, isActive: venues.find((venue) => venue.id === input.id)?.is_active ?? true });
      else await createVenue({ name: input.name, description: input.description, address: input.address, imageUrl: input.imageUrl, imagePath: input.imagePath });
      setNotice('Local salvo com sucesso.');
      await loadAdmin();
    } catch {
      setAccessError('Não foi possível salvar este local.');
    } finally { setLoading(false); }
  }

  async function toggleVenueHandler(venue: Venue) {
    setLoading(true);
    try {
      await updateVenue({ id: venue.id, name: venue.name, description: venue.description, address: venue.address, imageUrl: venue.image_url ?? '', imagePath: venue.image_path, isActive: !venue.is_active });
      await loadAdmin();
    } catch { setAccessError('Não foi possível atualizar este local.'); } finally { setLoading(false); }
  }

  async function deleteVenueHandler(venue: Venue) {
    const remove = async () => {
      setLoading(true);
      try {
        await updateVenue({ id: venue.id, name: venue.name, description: venue.description, address: venue.address, imageUrl: venue.image_url ?? '', imagePath: venue.image_path, isActive: false });
        setNotice('Local ocultado. Ele não aparece mais no agendamento.');
        await loadAdmin();
      } catch { setAccessError('Não foi possível atualizar este local.'); } finally { setLoading(false); }
    };
    if (Platform.OS === 'web') { if (window.confirm('Ocultar este local do agendamento?')) await remove(); return; }
    NativeAlert.alert('Ocultar local', 'Este local deixará de aparecer no agendamento. Confirmar?', [{ text: 'Cancelar', style: 'cancel' }, { text: 'Ocultar', onPress: () => void remove() }]);
  }

  async function saveRewardHandler(input: { id: string | null; name: string; description: string; targetCount: number }) {
    setLoading(true);
    try {
      if (input.id) await updateReward(input.id, { name: input.name, description: input.description, targetCount: input.targetCount });
      else await createReward({ name: input.name, description: input.description, targetCount: input.targetCount });
      setNotice('Recompensa salva com sucesso.');
      await loadAdmin();
    } catch { setAccessError('Não foi possível salvar esta recompensa.'); } finally { setLoading(false); }
  }

  async function deleteRewardHandler(reward: Reward) {
    setLoading(true);
    try { await deleteReward(reward.id); setNotice('Recompensa removida.'); await loadAdmin(); }
    catch { setAccessError('Não foi possível remover esta recompensa.'); } finally { setLoading(false); }
  }

  async function changeStatusHandler(encounter: Encounter, status: EncounterStatus) {
    setLoading(true);
    try { await updateEncounterStatus(encounter.id, status); await loadAdmin(); }
    catch { setAccessError('Não foi possível atualizar este encontro.'); } finally { setLoading(false); }
  }

  async function reviewHandler(id: string, action: 'approve' | 'reject') {
    setLoading(true);
    try { await reviewLocationSuggestion(id, action); setNotice(action === 'approve' ? 'Sugestão aprovada e adicionada aos locais.' : 'Sugestão recusada.'); await loadAdmin(); }
    catch { setAccessError('Não foi possível analisar esta sugestão.'); } finally { setLoading(false); }
  }

  async function saveEmailHandler(email: string) {
    setLoading(true);
    try { await updateNotificationEmail(email); setNotice('E-mail de notificação atualizado.'); await loadAdmin(); }
    catch { setAccessError('Não foi possível salvar o e-mail de notificação.'); } finally { setLoading(false); }
  }

  if (isDemoMode) return <DemoNotice />;
  if (sessionLoading) return <ScreenFrame><View style={styles.loading}><ActivityIndicator color={COLORS.wine} /></View></ScreenFrame>;
  if (!session || (accessError && !venues.length && !rewards.length && !encounters.length)) return <SignInScreen initialError={accessError} />;

  const unreadCount = notifications.filter((notification) => !notification.is_read).length;
  const sections: Array<{ key: AdminSection; label: string; icon: React.ReactNode }> = [
    { key: 'dashboard', label: 'Início', icon: <ShieldCheck color={section === 'dashboard' ? COLORS.paper : COLORS.wine} size={15} /> },
    { key: 'venues', label: 'Locais', icon: <Building2 color={section === 'venues' ? COLORS.paper : COLORS.wine} size={15} /> },
    { key: 'rewards', label: 'Recompensas', icon: <Gift color={section === 'rewards' ? COLORS.paper : COLORS.wine} size={15} /> },
    { key: 'encounters', label: 'Encontros', icon: <Trophy color={section === 'encounters' ? COLORS.paper : COLORS.wine} size={15} /> },
    { key: 'suggestions', label: 'Sugestões', icon: <Inbox color={section === 'suggestions' ? COLORS.paper : COLORS.wine} size={15} /> },
    { key: 'settings', label: 'Ajustes', icon: <Settings2 color={section === 'settings' ? COLORS.paper : COLORS.wine} size={15} /> },
  ];

  return (
    <ScreenFrame>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.topBar}>
          <Pressable onPress={() => router.replace('/')} style={styles.backButton}><ArrowLeft color={COLORS.wine} size={21} /></Pressable>
          <Text style={styles.screenTitle}>Painel administrativo</Text>
          <Pressable onPress={() => void getSupabase().auth.signOut()} style={styles.logout}><LogOut color={COLORS.wine} size={18} /></Pressable>
        </View>
        <View style={styles.sectionTabs}>
          {sections.map((item) => (
            <Pressable key={item.key} onPress={() => setSection(item.key)} style={[styles.sectionTab, section === item.key && styles.sectionTabActive]}>
              {item.icon}
              <Text style={[styles.sectionTabText, section === item.key && styles.sectionTabTextActive]}>{item.label}</Text>
              {item.key === 'suggestions' && suggestions.some((suggestion) => suggestion.status === 'pending') ? <View style={styles.tabBadge} /> : null}
            </Pressable>
          ))}
        </View>
        {unreadCount ? <View style={styles.unreadBanner}><Bell color={COLORS.wine} size={14} /><Text style={styles.unreadBannerText}>{unreadCount} nova{unreadCount > 1 ? 's' : ''} notificação{unreadCount > 1 ? 'es' : ''} de agendamento</Text></View> : null}
        {notice ? <Text style={styles.notice}>{notice}</Text> : null}
        {accessError ? <Text style={styles.authError}>{accessError}</Text> : null}
        {loading ? <ActivityIndicator color={COLORS.wine} style={styles.inlineLoading} /> : null}
        {section === 'dashboard' ? <DashboardSection encounters={encounters} notifications={notifications} rewards={rewards} suggestions={suggestions} venues={venues} /> : null}
        {section === 'venues' ? <VenuesSection loading={loading} venues={venues} onDelete={deleteVenueHandler} onSave={saveVenueHandler} onToggle={toggleVenueHandler} /> : null}
        {section === 'rewards' ? <RewardsSection loading={loading} rewards={rewards} onDelete={deleteRewardHandler} onSave={saveRewardHandler} /> : null}
        {section === 'encounters' ? <EncountersSection encounters={encounters} onChangeStatus={changeStatusHandler} /> : null}
        {section === 'suggestions' ? <SuggestionsSection loading={loading} suggestions={suggestions} onReview={reviewHandler} /> : null}
        {section === 'settings' ? <SettingsSection loading={loading} onSaveEmail={saveEmailHandler} settingsEmail={settingsEmail} /> : null}
      </ScrollView>
    </ScreenFrame>
  );
}

function DemoNotice() {
  const router = useRouter();
  return (
    <ScreenFrame>
      <View style={styles.demoScreen}>
        <View style={styles.authIcon}><ShieldCheck color={COLORS.paper} size={29} strokeWidth={2.2} /></View>
        <Text style={styles.authTitle}>Painel demonstrativo</Text>
        <Text style={styles.authSubtitle}>O app está funcionando com dados locais porque o banco não está conectado neste ambiente.</Text>
        <View style={styles.demoCard}><Text style={styles.demoCardTitle}>Modo de demonstração</Text><Text style={styles.demoCardText}>Você pode explorar o agendamento e as telas do casal sem configurar uma conta.</Text></View>
        <Pressable onPress={() => router.replace('/')} style={styles.primaryButton}><Text style={styles.primaryButtonText}>Voltar ao início</Text></Pressable>
      </View>
    </ScreenFrame>
  );
}

const styles = StyleSheet.create({
  authHeader: { alignItems: 'center', paddingTop: 35 },
  authIcon: { alignItems: 'center', backgroundColor: COLORS.wine, borderRadius: 28, height: 56, justifyContent: 'center', width: 56 },
  authTitle: { color: COLORS.ink, fontSize: 24, fontWeight: '900', marginTop: 17 },
  authSubtitle: { color: COLORS.muted, fontSize: 13, lineHeight: 19, marginTop: 6, maxWidth: 290, textAlign: 'center' },
  authCard: { backgroundColor: COLORS.paper, borderColor: COLORS.border, borderRadius: 22, borderWidth: 1, marginTop: 25, padding: 17 },
  fieldGroup: { marginBottom: 12 },
  fieldLabel: { color: COLORS.ink, fontSize: 11, fontWeight: '900', marginBottom: 6 },
  field: { backgroundColor: COLORS.paper, borderColor: COLORS.border, borderRadius: 13, borderWidth: 1, color: COLORS.ink, fontSize: 13, minHeight: 44, paddingHorizontal: 12 },
  fieldMultiline: { minHeight: 76, paddingTop: 12, textAlignVertical: 'top' },
  passwordRow: { alignItems: 'center', backgroundColor: COLORS.paper, borderColor: COLORS.border, borderRadius: 13, borderWidth: 1, flexDirection: 'row' },
  passwordInput: { color: COLORS.ink, flex: 1, fontSize: 13, minHeight: 44, paddingHorizontal: 12 },
  eyeButton: { alignItems: 'center', height: 44, justifyContent: 'center', width: 44 },
  primaryButton: { alignItems: 'center', backgroundColor: COLORS.wine, borderRadius: 17, flexDirection: 'row', justifyContent: 'center', marginTop: 13, minHeight: 50, paddingHorizontal: 18 },
  primaryButtonText: { color: COLORS.paper, fontSize: 14, fontWeight: '900' },
  buttonDisabled: { opacity: 0.6 },
  backHomeLink: { alignItems: 'center', marginTop: 16 },
  backHomeText: { color: COLORS.muted, fontSize: 12, fontWeight: '700' },
  authError: { color: COLORS.wine, fontSize: 12, lineHeight: 18, marginBottom: 10 },
  notice: { color: COLORS.greenText, fontSize: 12, lineHeight: 18, marginBottom: 10 },
  loading: { alignItems: 'center', paddingVertical: 180 },
  demoScreen: { alignItems: 'center', paddingTop: 80 },
  demoCard: { backgroundColor: COLORS.pale, borderRadius: 18, marginTop: 24, padding: 18, width: '100%' },
  demoCardTitle: { color: COLORS.ink, fontSize: 15, fontWeight: '900' },
  demoCardText: { color: COLORS.muted, fontSize: 12, lineHeight: 18, marginTop: 6 },
  topBar: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 22, paddingTop: 9 },
  backButton: { alignItems: 'center', height: 38, justifyContent: 'center', width: 38 },
  screenTitle: { color: COLORS.ink, fontSize: 17, fontWeight: '900' },
  logout: { alignItems: 'center', height: 38, justifyContent: 'center', width: 38 },
  sectionTabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  sectionTab: { alignItems: 'center', backgroundColor: COLORS.paper, borderColor: COLORS.border, borderRadius: 14, borderWidth: 1, flexDirection: 'row', gap: 5, justifyContent: 'center', minHeight: 37, paddingHorizontal: 9, position: 'relative' },
  sectionTabActive: { backgroundColor: COLORS.wine, borderColor: COLORS.wine },
  sectionTabText: { color: COLORS.wine, fontSize: 10, fontWeight: '900' },
  sectionTabTextActive: { color: COLORS.paper },
  tabBadge: { backgroundColor: '#E2495F', borderRadius: 5, height: 10, position: 'absolute', right: 6, top: 6, width: 10 },
  unreadBanner: { alignItems: 'center', backgroundColor: COLORS.pink, borderRadius: 14, flexDirection: 'row', gap: 7, marginTop: 12, paddingHorizontal: 12, paddingVertical: 9 },
  unreadBannerText: { color: COLORS.wine, flex: 1, fontSize: 11, fontWeight: '800' },
  sectionContent: { marginTop: 21 },
  sectionTitle: { color: COLORS.ink, fontSize: 17, fontWeight: '900', marginBottom: 13 },
  helperLine: { color: COLORS.muted, fontSize: 11, lineHeight: 16, marginBottom: 10, marginTop: -6 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  statCard: { alignItems: 'center', backgroundColor: COLORS.paper, borderColor: COLORS.border, borderRadius: 16, borderWidth: 1, minHeight: 96, paddingVertical: 12, width: '31.5%' },
  statIcon: { alignItems: 'center', backgroundColor: COLORS.pale, borderRadius: 17, height: 34, justifyContent: 'center', marginBottom: 7, width: 34 },
  statValue: { color: COLORS.wine, fontSize: 20, fontWeight: '900', lineHeight: 24 },
  statLabel: { color: COLORS.muted, fontSize: 9, fontWeight: '700', marginTop: 3, textAlign: 'center' },
  listTitle: { color: COLORS.ink, fontSize: 14, fontWeight: '900', marginBottom: 10, marginTop: 24 },
  notificationCard: { alignItems: 'center', backgroundColor: COLORS.paper, borderColor: COLORS.border, borderRadius: 15, borderWidth: 1, flexDirection: 'row', gap: 9, marginBottom: 8, padding: 11 },
  notificationUnread: { backgroundColor: COLORS.pale, borderColor: COLORS.wine },
  notificationDot: { backgroundColor: COLORS.wine, borderRadius: 5, height: 10, width: 10 },
  notificationDotRead: { backgroundColor: COLORS.border },
  notificationCopy: { flex: 1 },
  notificationTitle: { color: COLORS.ink, fontSize: 12, fontWeight: '900' },
  notificationBody: { color: COLORS.muted, fontSize: 10, lineHeight: 14, marginTop: 3 },
  emptyHint: { backgroundColor: COLORS.pale, borderRadius: 15, padding: 16 },
  emptyHintText: { color: COLORS.muted, fontSize: 11, lineHeight: 16 },
  formActions: { flexDirection: 'row', gap: 8 },
  smallPrimary: { alignItems: 'center', backgroundColor: COLORS.wine, borderRadius: 14, flexDirection: 'row', gap: 7, justifyContent: 'center', minHeight: 42, paddingHorizontal: 13 },
  smallPrimaryText: { color: COLORS.paper, fontSize: 11, fontWeight: '900' },
  smallSecondary: { alignItems: 'center', borderColor: COLORS.border, borderRadius: 14, borderWidth: 1, justifyContent: 'center', minHeight: 42, paddingHorizontal: 13 },
  smallSecondaryText: { color: COLORS.wine, fontSize: 11, fontWeight: '900' },
  photoRow: { alignItems: 'center', flexDirection: 'row', gap: 10 },
  photoPreview: { alignItems: 'center', backgroundColor: COLORS.pale, borderColor: COLORS.border, borderRadius: 13, borderWidth: 1, height: 62, justifyContent: 'center', overflow: 'hidden', width: 62 },
  photoButton: { alignItems: 'center', backgroundColor: COLORS.wine, borderRadius: 13, justifyContent: 'center', minHeight: 42, paddingHorizontal: 13 },
  photoButtonText: { color: COLORS.paper, fontSize: 11, fontWeight: '900' },
  adminCard: { alignItems: 'center', backgroundColor: COLORS.paper, borderColor: COLORS.border, borderRadius: 16, borderWidth: 1, flexDirection: 'row', gap: 7, marginBottom: 9, padding: 9 },
  adminCardImage: { alignItems: 'center', backgroundColor: COLORS.pale, borderRadius: 11, height: 54, justifyContent: 'center', overflow: 'hidden', width: 54 },
  image: { height: '100%', width: '100%' },
  adminCardCopy: { flex: 1, minWidth: 0 },
  adminCardTitle: { color: COLORS.ink, fontSize: 12, fontWeight: '900', marginBottom: 3 },
  adminCardText: { color: COLORS.muted, fontSize: 10, lineHeight: 14 },
  activeText: { color: COLORS.greenText, fontSize: 9, fontWeight: '800', marginTop: 4 },
  inactiveText: { color: COLORS.muted },
  iconButton: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2 },
  editLabel: { color: COLORS.wine, fontSize: 9, fontWeight: '900' },
  rewardAdminCard: { alignItems: 'center', backgroundColor: COLORS.pale, borderColor: COLORS.border, borderRadius: 16, borderWidth: 1, flexDirection: 'row', gap: 8, marginBottom: 9, padding: 11 },
  rewardAdminIcon: { alignItems: 'center', backgroundColor: COLORS.pink, borderRadius: 18, height: 38, justifyContent: 'center', width: 38 },
  targetText: { color: COLORS.wine, fontSize: 10, fontWeight: '900' },
  encounterAdminCard: { backgroundColor: COLORS.paper, borderColor: COLORS.border, borderRadius: 16, borderWidth: 1, marginBottom: 10, padding: 12 },
  encounterHeader: { alignItems: 'center', flexDirection: 'row', gap: 8 },
  encounterDetails: { backgroundColor: COLORS.pale, borderRadius: 12, marginTop: 10, padding: 11 },
  detailLine: { color: COLORS.ink, fontSize: 10, lineHeight: 16 },
  statusChip: { borderRadius: 12, paddingHorizontal: 8, paddingVertical: 6 },
  statusCompleted: { backgroundColor: COLORS.green },
  statusCancelled: { backgroundColor: COLORS.gray },
  statusScheduled: { backgroundColor: COLORS.pink },
  statusChipText: { fontSize: 9, fontWeight: '900' },
  statusCompletedText: { color: COLORS.greenText },
  statusCancelledText: { color: COLORS.muted },
  statusScheduledText: { color: COLORS.wine },
  statusActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  statusButton: { borderColor: COLORS.border, borderRadius: 10, borderWidth: 1, paddingHorizontal: 8, paddingVertical: 7 },
  statusButtonActive: { backgroundColor: COLORS.wine, borderColor: COLORS.wine },
  statusButtonText: { color: COLORS.wine, fontSize: 9, fontWeight: '900' },
  statusButtonTextActive: { color: COLORS.paper },
  suggestionCard: { backgroundColor: COLORS.paper, borderColor: COLORS.border, borderRadius: 16, borderWidth: 1, marginBottom: 10, padding: 12 },
  suggestionActions: { flexDirection: 'row', gap: 8, marginTop: 10 },
  approveButton: { alignItems: 'center', backgroundColor: COLORS.wine, borderRadius: 14, flexDirection: 'row', gap: 6, justifyContent: 'center', minHeight: 42, paddingHorizontal: 13 },
  reviewedCard: { backgroundColor: COLORS.pale, borderRadius: 14, marginBottom: 8, padding: 12 },
  inlineLoading: { marginTop: 12 },
});
