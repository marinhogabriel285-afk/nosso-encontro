import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'expo-router';
import { ArrowLeft, ArrowRight, Building2, Check, CheckCircle2, ChevronLeft, ChevronRight, Clock3, MapPin, Search } from 'lucide-react-native';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { ScreenFrame } from '@/components/ScreenFrame';
import { LocationSuggestion, Venue, createEncounter, createLocationSuggestion, loadVenues } from '@/lib/data';

const COLORS = {
  wine: '#8D1F43',
  pink: '#F8D5DC',
  pale: '#FCEAED',
  paper: '#FFF9FA',
  ink: '#30242A',
  muted: '#836F77',
  border: '#EFCED6',
};

const weekdays = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];
const times = ['14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00', '21:00'];
type Step = 1 | 2 | 3;

function pad(value: number) { return String(value).padStart(2, '0'); }
function toIsoDate(date: Date) { return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()); }
function createRequestKey() { return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : '00000000-0000-4000-8000-' + String(Date.now()).padStart(12, '0'); }
function isValidTime(value: string) { return /^([01]\d|2[0-3]):[0-5]\d$/.test(value); }
function getCalendarDays(year: number, month: number) {
  const firstDay = new Date(year, month, 1).getDay();
  const offset = (firstDay + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const days: Array<number | null> = Array(offset).fill(null);
  for (let day = 1; day <= daysInMonth; day += 1) days.push(day);
  while (days.length % 7 !== 0) days.push(null);
  return days;
}
function monthLabel(date: Date) { return new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(date).replace(/^./, (letter) => letter.toUpperCase()); }

export default function ScheduleScreen() {
  const router = useRouter();
  const today = new Date();
  const [step, setStep] = useState<Step>(1);
  const [month, setMonth] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  const [customTime, setCustomTime] = useState('');
  const [isCustomTime, setIsCustomTime] = useState(false);
  const [timeError, setTimeError] = useState('');
  const [selectedVenue, setSelectedVenue] = useState<Venue | null>(null);
  const [selectedSuggestion, setSelectedSuggestion] = useState<LocationSuggestion | null>(null);
  const [venues, setVenues] = useState<Venue[]>([]);
  const [search, setSearch] = useState('');
  const [suggestionOpen, setSuggestionOpen] = useState(false);
  const [suggestionName, setSuggestionName] = useState('');
  const [suggestionDetails, setSuggestionDetails] = useState('');
  const [suggestionSaving, setSuggestionSaving] = useState(false);
  const [suggestionSuccess, setSuggestionSuccess] = useState('');
  const [loadingVenues, setLoadingVenues] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoadingVenues(true);
    void loadVenues().then((nextVenues) => { if (active) setVenues(nextVenues); }).catch(() => { if (active) setError('Não foi possível carregar os locais.'); }).finally(() => { if (active) setLoadingVenues(false); });
    return () => { active = false; };
  }, []);

  const calendarDays = useMemo(() => getCalendarDays(month.getFullYear(), month.getMonth()), [month]);
  const filteredVenues = venues.filter((venue) => venue.name.toLowerCase().includes(search.toLowerCase()));
  const canContinue = step === 1 ? Boolean(selectedDate) : step === 2 ? Boolean(selectedTime && isValidTime(selectedTime)) : Boolean(selectedVenue || selectedSuggestion);

  function goBack() { if (step === 1) router.back(); else setStep((step - 1) as Step); }
  function goNext() { if (canContinue && step < 3) setStep((step + 1) as Step); }
  function selectPresetTime(time: string) { setSelectedTime(time); setCustomTime(''); setIsCustomTime(false); setTimeError(''); }
  function useCustomTime() {
    const normalized = customTime.trim();
    if (!isValidTime(normalized)) { setTimeError('Digite um horário no formato 24:00, como 19:30.'); return; }
    setSelectedTime(normalized);
    setIsCustomTime(true);
    setTimeError('');
  }
  function chooseVenue(venue: Venue) { setSelectedVenue(venue); setSelectedSuggestion(null); setSuggestionSuccess(''); }

  async function saveSuggestion() {
    if (suggestionName.trim().length < 2) { setError('Informe o nome do local sugerido.'); return; }
    setSuggestionSaving(true);
    setError('');
    try {
      const suggestion = await createLocationSuggestion({ name: suggestionName, details: suggestionDetails });
      setSelectedSuggestion(suggestion);
      setSelectedVenue(null);
      setSuggestionOpen(false);
      setSuggestionSuccess('Sugestão enviada e vinculada a este encontro.');
      setSuggestionName('');
      setSuggestionDetails('');
    } catch { setError('Não foi possível enviar a sugestão. Tente novamente.'); } finally { setSuggestionSaving(false); }
  }

  async function confirmEncounter() {
    if (!selectedDate || !selectedTime || (!selectedVenue && !selectedSuggestion)) return;
    setSaving(true);
    setError('');
    try {
      await createEncounter({ encounterDate: selectedDate, encounterTime: selectedTime, venueId: selectedVenue?.id, suggestionId: selectedSuggestion?.id, requestKey: createRequestKey() });
      setConfirmed(true);
    } catch { setError('Não foi possível salvar o encontro. Tente novamente.'); } finally { setSaving(false); }
  }

  if (confirmed) {
    return <ScreenFrame><View style={styles.confirmedScreen}><View style={styles.confirmedIcon}><CheckCircle2 color={COLORS.paper} size={44} strokeWidth={1.8} /></View><Text style={styles.confirmedTitle}>Encontro marcado!</Text><Text style={styles.confirmedText}>O próximo momento de vocês já está guardado. Que seja lindo.</Text><View style={styles.confirmedCard}><Text style={styles.confirmedDate}>{selectedDate.split('-').reverse().join('/')} · {selectedTime}</Text><Text style={styles.confirmedVenue}>{selectedVenue?.name ?? selectedSuggestion?.name}</Text></View><Pressable onPress={() => router.replace('/')} style={styles.primaryButton}><Text style={styles.primaryButtonText}>Voltar ao início</Text><ArrowRight color={COLORS.paper} size={18} /></Pressable></View></ScreenFrame>;
  }

  return <ScreenFrame>
    <View style={styles.topBar}><Pressable onPress={goBack} style={styles.backButton}><ArrowLeft color={COLORS.wine} size={22} /></Pressable><Text style={styles.screenTitle}>Agendar encontro</Text><View style={styles.topSpacer} /></View>
    <View style={styles.steps}>{[1, 2, 3].map((item) => { const itemStep = item as Step; const active = step >= itemStep; return <View key={item} style={styles.stepItem}><View style={[styles.stepCircle, active && styles.stepCircleActive]}>{active && step > itemStep ? <Check color={COLORS.paper} size={15} strokeWidth={3} /> : <Text style={[styles.stepNumber, active && styles.stepNumberActive]}>{item}</Text>}</View>{item < 3 && <View style={[styles.stepLine, step > itemStep && styles.stepLineActive]} />}<Text style={[styles.stepLabel, active && styles.stepLabelActive]}>{item === 1 ? 'Data' : item === 2 ? 'Horário' : 'Local'}</Text></View>; })}</View>

    {step === 1 && <View><Text style={styles.sectionTitle}>Escolha a data</Text><View style={styles.calendarCard}><View style={styles.calendarHeader}><Pressable onPress={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} style={styles.monthButton}><ChevronLeft color={COLORS.ink} size={21} /></Pressable><Text style={styles.monthLabel}>{monthLabel(month)}</Text><Pressable onPress={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} style={styles.monthButton}><ChevronRight color={COLORS.ink} size={21} /></Pressable></View><View style={styles.weekRow}>{weekdays.map((day, index) => <Text key={String(index)} style={styles.weekday}>{day}</Text>)}</View><View style={styles.calendarGrid}>{calendarDays.map((day, index) => { const date = day ? new Date(month.getFullYear(), month.getMonth(), day) : null; const iso = date ? toIsoDate(date) : ''; const past = date ? iso < toIsoDate(new Date(today.getFullYear(), today.getMonth(), today.getDate())) : true; const selected = iso === selectedDate; return <Pressable key={String(index)} disabled={!day || past} onPress={() => setSelectedDate(iso)} style={[styles.day, selected && styles.daySelected, (!day || past) && styles.dayDisabled]}><Text style={[styles.dayText, selected && styles.dayTextSelected, (!day || past) && styles.dayTextDisabled]}>{day ?? ''}</Text></Pressable>; })}</View></View><Pressable disabled={!canContinue} onPress={goNext} style={[styles.primaryButton, !canContinue && styles.buttonDisabled]}><Text style={styles.primaryButtonText}>Próximo</Text><ArrowRight color={COLORS.paper} size={18} /></Pressable></View>}

    {step === 2 && <View><Text style={styles.sectionTitle}>Escolha o horário</Text><Text style={styles.helperText}>Qual momento combina mais com vocês?</Text><View style={styles.timeGrid}>{times.map((time) => <Pressable key={time} onPress={() => selectPresetTime(time)} style={[styles.timeCard, selectedTime === time && !isCustomTime && styles.timeCardSelected]}><Clock3 color={selectedTime === time && !isCustomTime ? COLORS.paper : COLORS.wine} size={16} /><Text style={[styles.timeText, selectedTime === time && !isCustomTime && styles.timeTextSelected]}>{time}</Text></Pressable>)}<Pressable onPress={() => { setIsCustomTime(true); setSelectedTime(''); setTimeError(''); }} style={[styles.timeCard, isCustomTime && styles.timeCardSelected]}><Text style={[styles.otherTime, isCustomTime && styles.timeTextSelected]}>Outro{String.fromCharCode(10)}horário</Text><ArrowRight color={isCustomTime ? COLORS.paper : COLORS.wine} size={14} /></Pressable></View>{isCustomTime && <View style={styles.customTimeCard}><Text style={styles.fieldLabel}>Digite o horário</Text><View style={styles.customTimeRow}><TextInput autoCorrect={false} keyboardType="numbers-and-punctuation" maxLength={5} onChangeText={(value) => { setCustomTime(value); setSelectedTime(''); setTimeError(''); }} placeholder="19:30" placeholderTextColor={COLORS.muted} style={styles.customTimeInput} value={customTime} /><Pressable onPress={useCustomTime} style={styles.useTimeButton}><Text style={styles.useTimeText}>Usar horário</Text></Pressable></View>{timeError ? <Text style={styles.errorText}>{timeError}</Text> : null}</View>}<Pressable disabled={!canContinue} onPress={goNext} style={[styles.primaryButton, !canContinue && styles.buttonDisabled]}><Text style={styles.primaryButtonText}>Próximo</Text><ArrowRight color={COLORS.paper} size={18} /></Pressable></View>}

    {step === 3 && <View><Text style={styles.sectionTitle}>Escolha um local</Text><View style={styles.searchBox}><Search color={COLORS.muted} size={17} /><TextInput onChangeText={setSearch} placeholder="Buscar local..." placeholderTextColor={COLORS.muted} style={styles.searchInput} value={search} /></View>{loadingVenues ? <View style={styles.venueLoading}><ActivityIndicator color={COLORS.wine} /></View> : <View style={styles.venueGrid}>{filteredVenues.map((venue) => { const selected = selectedVenue?.id === venue.id; return <Pressable key={venue.id} onPress={() => chooseVenue(venue)} style={[styles.venueCard, selected && styles.venueCardSelected]}><View style={styles.venueImage}>{venue.image_url ? <Image source={{ uri: venue.image_url }} style={styles.image} /> : <Building2 color={COLORS.wine} size={30} strokeWidth={1.7} />}</View><Text numberOfLines={2} style={styles.venueName}>{venue.name}</Text>{selected && <View style={styles.selectedBadge}><Check color={COLORS.paper} size={13} strokeWidth={3} /></View>}</Pressable>; })}</View>}{selectedSuggestion && <View style={styles.suggestionSelected}><MapPin color={COLORS.wine} size={17} /><View style={styles.suggestionSelectedCopy}><Text style={styles.suggestionSelectedTitle}>{selectedSuggestion.name}</Text><Text style={styles.suggestionSelectedText}>Local sugerido para este encontro</Text></View><Check color={COLORS.wine} size={18} /></View>}{suggestionSuccess ? <Text style={styles.successText}>{suggestionSuccess}</Text> : null}<Pressable onPress={() => setSuggestionOpen((open) => !open)} style={styles.suggestButton}><MapPin color={COLORS.wine} size={17} /><Text style={styles.suggestText}>{suggestionOpen ? 'Fechar sugestão' : 'Sugerir outro local'}</Text></Pressable>{suggestionOpen && <View style={styles.suggestionForm}><Text style={styles.formTitle}>Sugerir outro local</Text><Text style={styles.formHint}>A sugestão será analisada antes de entrar no catálogo oficial.</Text><TextInput onChangeText={setSuggestionName} placeholder="Nome do local" placeholderTextColor={COLORS.muted} style={styles.formInput} value={suggestionName} /><TextInput multiline onChangeText={setSuggestionDetails} placeholder="Endereço ou observação (opcional)" placeholderTextColor={COLORS.muted} style={[styles.formInput, styles.multilineInput]} value={suggestionDetails} /><Pressable disabled={suggestionSaving} onPress={() => void saveSuggestion()} style={[styles.smallPrimary, suggestionSaving && styles.buttonDisabled]}>{suggestionSaving ? <ActivityIndicator color={COLORS.paper} /> : <Text style={styles.smallPrimaryText}>Enviar sugestão</Text>}</Pressable></View>}{error ? <Text style={styles.errorText}>{error}</Text> : null}<Pressable disabled={!canContinue || saving} onPress={() => void confirmEncounter()} style={[styles.primaryButton, (!canContinue || saving) && styles.buttonDisabled]}>{saving ? <ActivityIndicator color={COLORS.paper} /> : <><Text style={styles.primaryButtonText}>Confirmar encontro</Text><Check color={COLORS.paper} size={18} strokeWidth={2.8} /></>}</Pressable></View>}
  </ScreenFrame>;
}

const styles = StyleSheet.create({
  topBar: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 23, paddingTop: 9 },
  backButton: { alignItems: 'center', height: 38, justifyContent: 'center', width: 38 },
  topSpacer: { width: 38 },
  screenTitle: { color: COLORS.ink, fontSize: 17, fontWeight: '900', letterSpacing: -0.4 },
  steps: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 27, paddingHorizontal: 4 },
  stepItem: { alignItems: 'center', flex: 1, position: 'relative' },
  stepCircle: { alignItems: 'center', backgroundColor: COLORS.paper, borderColor: '#BFA9B0', borderRadius: 20, borderWidth: 1.5, height: 28, justifyContent: 'center', width: 28, zIndex: 2 },
  stepCircleActive: { backgroundColor: COLORS.wine, borderColor: COLORS.wine },
  stepNumber: { color: COLORS.ink, fontSize: 12, fontWeight: '900' },
  stepNumberActive: { color: COLORS.paper },
  stepLine: { backgroundColor: '#D7C2C8', height: 2, left: '50%', position: 'absolute', right: '-50%', top: 13 },
  stepLineActive: { backgroundColor: COLORS.wine },
  stepLabel: { color: COLORS.muted, fontSize: 10, fontWeight: '800', marginTop: 6 },
  stepLabelActive: { color: COLORS.wine },
  sectionTitle: { color: COLORS.ink, fontSize: 18, fontWeight: '900', letterSpacing: -0.5, marginBottom: 13 },
  helperText: { color: COLORS.muted, fontSize: 12, marginTop: -6, marginBottom: 17 },
  calendarCard: { backgroundColor: COLORS.paper, borderColor: COLORS.border, borderRadius: 19, borderWidth: 1, padding: 13 },
  calendarHeader: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 14 },
  monthButton: { alignItems: 'center', height: 32, justifyContent: 'center', width: 32 },
  monthLabel: { color: COLORS.ink, fontSize: 14, fontWeight: '900' },
  weekRow: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 6 },
  weekday: { color: COLORS.muted, fontSize: 10, fontWeight: '900', textAlign: 'center', width: '14.28%' },
  calendarGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  day: { alignItems: 'center', borderRadius: 20, height: 39, justifyContent: 'center', marginVertical: 2, width: '14.28%' },
  daySelected: { backgroundColor: COLORS.wine },
  dayDisabled: { opacity: 0.35 },
  dayText: { color: COLORS.ink, fontSize: 13, fontWeight: '700' },
  dayTextSelected: { color: COLORS.paper, fontWeight: '900' },
  dayTextDisabled: { color: COLORS.muted },
  primaryButton: { alignItems: 'center', backgroundColor: COLORS.wine, borderRadius: 18, flexDirection: 'row', gap: 10, justifyContent: 'center', marginTop: 19, minHeight: 52, paddingHorizontal: 18 },
  primaryButtonText: { color: COLORS.paper, flex: 1, fontSize: 14, fontWeight: '900', textAlign: 'center' },
  buttonDisabled: { backgroundColor: '#D9B6BF' },
  timeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  timeCard: { alignItems: 'center', backgroundColor: COLORS.paper, borderColor: COLORS.border, borderRadius: 14, borderWidth: 1, flexDirection: 'row', gap: 5, justifyContent: 'center', minHeight: 54, width: '31%' },
  timeCardSelected: { backgroundColor: COLORS.wine, borderColor: COLORS.wine },
  timeText: { color: COLORS.ink, fontSize: 13, fontWeight: '900' },
  timeTextSelected: { color: COLORS.paper },
  otherTime: { color: COLORS.wine, fontSize: 11, fontWeight: '800', lineHeight: 14, textAlign: 'center' },
  customTimeCard: { backgroundColor: COLORS.pale, borderRadius: 16, marginTop: 13, padding: 13 },
  fieldLabel: { color: COLORS.ink, fontSize: 11, fontWeight: '900', marginBottom: 7 },
  customTimeRow: { alignItems: 'center', flexDirection: 'row', gap: 8 },
  customTimeInput: { backgroundColor: COLORS.paper, borderColor: COLORS.border, borderRadius: 12, borderWidth: 1, color: COLORS.ink, flex: 1, fontSize: 15, minHeight: 43, paddingHorizontal: 12 },
  useTimeButton: { backgroundColor: COLORS.wine, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 13 },
  useTimeText: { color: COLORS.paper, fontSize: 11, fontWeight: '900' },
  searchBox: { alignItems: 'center', backgroundColor: COLORS.paper, borderColor: COLORS.border, borderRadius: 16, borderWidth: 1, flexDirection: 'row', gap: 8, marginBottom: 12, paddingHorizontal: 13 },
  searchInput: { color: COLORS.ink, flex: 1, fontSize: 13, height: 43 },
  venueGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  venueCard: { backgroundColor: COLORS.paper, borderColor: COLORS.border, borderRadius: 17, borderWidth: 1, overflow: 'hidden', position: 'relative', width: '48%' },
  venueCardSelected: { borderColor: COLORS.wine, borderWidth: 2 },
  venueImage: { alignItems: 'center', backgroundColor: COLORS.pink, height: 85, justifyContent: 'center' },
  image: { height: '100%', width: '100%' },
  venueName: { color: COLORS.ink, fontSize: 11, fontWeight: '900', lineHeight: 15, minHeight: 39, paddingHorizontal: 9, paddingVertical: 8 },
  selectedBadge: { alignItems: 'center', backgroundColor: COLORS.wine, borderColor: COLORS.paper, borderRadius: 13, borderWidth: 2, height: 25, justifyContent: 'center', position: 'absolute', right: 7, top: 7, width: 25 },
  suggestionSelected: { alignItems: 'center', backgroundColor: COLORS.pale, borderColor: COLORS.border, borderRadius: 16, borderWidth: 1, flexDirection: 'row', gap: 9, marginTop: 12, padding: 11 },
  suggestionSelectedCopy: { flex: 1 },
  suggestionSelectedTitle: { color: COLORS.ink, fontSize: 12, fontWeight: '900' },
  suggestionSelectedText: { color: COLORS.muted, fontSize: 10, marginTop: 3 },
  suggestButton: { alignItems: 'center', borderColor: COLORS.wine, borderRadius: 15, borderWidth: 1, flexDirection: 'row', gap: 7, justifyContent: 'center', marginTop: 12, minHeight: 38 },
  suggestText: { color: COLORS.wine, fontSize: 11, fontWeight: '900' },
  suggestionForm: { backgroundColor: COLORS.pale, borderRadius: 17, marginTop: 10, padding: 13 },
  formTitle: { color: COLORS.ink, fontSize: 13, fontWeight: '900' },
  formHint: { color: COLORS.muted, fontSize: 10, lineHeight: 15, marginBottom: 10, marginTop: 4 },
  formInput: { backgroundColor: COLORS.paper, borderColor: COLORS.border, borderRadius: 12, borderWidth: 1, color: COLORS.ink, fontSize: 12, marginTop: 8, minHeight: 43, paddingHorizontal: 12 },
  multilineInput: { minHeight: 70, paddingTop: 12, textAlignVertical: 'top' },
  smallPrimary: { alignItems: 'center', backgroundColor: COLORS.wine, borderRadius: 13, justifyContent: 'center', marginTop: 10, minHeight: 42, paddingHorizontal: 14 },
  smallPrimaryText: { color: COLORS.paper, fontSize: 11, fontWeight: '900' },
  successText: { color: '#3C7A4A', fontSize: 11, lineHeight: 16, marginTop: 9 },
  venueLoading: { alignItems: 'center', paddingVertical: 70 },
  errorText: { color: COLORS.wine, fontSize: 12, lineHeight: 17, marginTop: 9 },
  confirmedScreen: { alignItems: 'center', paddingTop: 95 },
  confirmedIcon: { alignItems: 'center', backgroundColor: COLORS.wine, borderRadius: 42, height: 84, justifyContent: 'center', width: 84 },
  confirmedTitle: { color: COLORS.ink, fontSize: 24, fontWeight: '900', marginTop: 22 },
  confirmedText: { color: COLORS.muted, fontSize: 14, lineHeight: 21, marginTop: 8, maxWidth: 280, textAlign: 'center' },
  confirmedCard: { alignItems: 'center', backgroundColor: COLORS.pale, borderRadius: 19, marginTop: 28, padding: 18, width: '100%' },
  confirmedDate: { color: COLORS.wine, fontSize: 16, fontWeight: '900' },
  confirmedVenue: { color: COLORS.ink, fontSize: 13, marginTop: 7 },
});
