import { useCallback, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { ArrowLeft, CalendarDays, ChevronRight } from 'lucide-react-native';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { ScreenFrame } from '@/components/ScreenFrame';
import { Encounter, EncounterStatus, loadEncounters } from '@/lib/data';

const COLORS = {
  wine: '#8D1F43',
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

type Filter = 'all' | EncounterStatus;

const filters: { label: string; value: Filter }[] = [
  { label: 'Todos', value: 'all' },
  { label: 'Agendados', value: 'scheduled' },
  { label: 'Realizados', value: 'completed' },
  { label: 'Cancelados', value: 'cancelled' },
];

function formatDate(date: string) {
  const [year, month, day] = date.split('-').map(Number);
  return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit' }).format(new Date(year, month - 1, day));
}

function statusLabel(status: EncounterStatus) {
  if (status === 'completed') return 'Realizado';
  if (status === 'cancelled') return 'Cancelado';
  return 'Agendado';
}

export default function HistoryScreen() {
  const router = useRouter();
  const [encounters, setEncounters] = useState<Encounter[]>([]);
  const [filter, setFilter] = useState<Filter>('all');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setEncounters(await loadEncounters());
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => {
    void load();
  }, [load]));

  const visibleEncounters = filter === 'all' ? encounters : encounters.filter((encounter) => encounter.status === filter);

  return (
    <ScreenFrame>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.backButton}><ArrowLeft color={COLORS.wine} size={21} /></Pressable>
        <Text style={styles.screenTitle}>Histórico de Encontros</Text>
        <View style={styles.topSpacer} />
      </View>
      <View style={styles.filters}>
        {filters.map((item) => (
          <Pressable key={item.value} onPress={() => setFilter(item.value)} style={[styles.filter, filter === item.value && styles.filterActive]}>
            <Text style={[styles.filterText, filter === item.value && styles.filterTextActive]}>{item.label}</Text>
          </Pressable>
        ))}
      </View>
      {loading ? <View style={styles.loading}><ActivityIndicator color={COLORS.wine} /></View> : visibleEncounters.length ? (
        <View style={styles.list}>
          {visibleEncounters.map((encounter) => (
            <View key={encounter.id} style={styles.encounterCard}>
              <View style={styles.calendarIcon}><CalendarDays color={COLORS.wine} size={20} strokeWidth={2.2} /></View>
              <View style={styles.encounterCopy}>
                <Text style={styles.encounterDate}>{formatDate(encounter.encounter_date)} · {encounter.encounter_time.slice(0, 5)}</Text>
                <Text numberOfLines={1} style={styles.venueName}>{encounter.venue?.name ?? (encounter.suggestion ? 'Local sugerido: ' + encounter.suggestion.name : 'Local a definir')}</Text>
              </View>
              <View style={[styles.status, encounter.status === 'completed' ? styles.statusCompleted : encounter.status === 'cancelled' ? styles.statusCancelled : styles.statusScheduled]}>
                <Text style={[styles.statusText, encounter.status === 'completed' ? styles.statusCompletedText : encounter.status === 'cancelled' ? styles.statusCancelledText : styles.statusScheduledText]}>{statusLabel(encounter.status)}</Text>
              </View>
              <ChevronRight color={COLORS.wine} size={18} strokeWidth={2.4} />
            </View>
          ))}
        </View>
      ) : (
        <View style={styles.emptyCard}>
          <CalendarDays color={COLORS.wine} size={28} />
          <Text style={styles.emptyTitle}>Nenhum encontro encontrado</Text>
          <Text style={styles.emptyText}>Quando vocês marcarem um encontro, ele aparecerá aqui.</Text>
        </View>
      )}
    </ScreenFrame>
  );
}

const styles = StyleSheet.create({
  topBar: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 27, paddingTop: 9 },
  backButton: { alignItems: 'center', height: 38, justifyContent: 'center', width: 38 },
  topSpacer: { width: 38 },
  screenTitle: { color: COLORS.ink, fontSize: 17, fontWeight: '900', letterSpacing: -0.4 },
  filters: { flexDirection: 'row', gap: 6, marginBottom: 18 },
  filter: { backgroundColor: COLORS.paper, borderColor: COLORS.border, borderRadius: 15, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 8 },
  filterActive: { backgroundColor: COLORS.wine, borderColor: COLORS.wine },
  filterText: { color: COLORS.ink, fontSize: 10, fontWeight: '800' },
  filterTextActive: { color: COLORS.paper },
  list: { gap: 10 },
  encounterCard: { alignItems: 'center', backgroundColor: COLORS.paper, borderColor: COLORS.border, borderRadius: 17, borderWidth: 1, flexDirection: 'row', gap: 10, minHeight: 67, paddingHorizontal: 12, paddingVertical: 10 },
  calendarIcon: { alignItems: 'center', backgroundColor: COLORS.pale, borderRadius: 14, height: 38, justifyContent: 'center', width: 38 },
  encounterCopy: { flex: 1, minWidth: 80 },
  encounterDate: { color: COLORS.ink, fontSize: 12, fontWeight: '900', marginBottom: 4 },
  venueName: { color: COLORS.muted, fontSize: 10 },
  status: { borderRadius: 12, paddingHorizontal: 8, paddingVertical: 6 },
  statusCompleted: { backgroundColor: COLORS.green },
  statusCancelled: { backgroundColor: COLORS.gray },
  statusScheduled: { backgroundColor: COLORS.pink },
  statusText: { fontSize: 9, fontWeight: '900' },
  statusCompletedText: { color: COLORS.greenText },
  statusCancelledText: { color: COLORS.muted },
  statusScheduledText: { color: COLORS.wine },
  emptyCard: { alignItems: 'center', backgroundColor: COLORS.pale, borderRadius: 20, padding: 28 },
  emptyTitle: { color: COLORS.ink, fontSize: 15, fontWeight: '900', marginTop: 12 },
  emptyText: { color: COLORS.muted, fontSize: 12, lineHeight: 18, marginTop: 6, textAlign: 'center' },
  loading: { alignItems: 'center', paddingVertical: 150 },
});
