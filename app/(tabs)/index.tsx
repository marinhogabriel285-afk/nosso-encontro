import { useCallback, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { CalendarCheck, CalendarDays, ChevronRight, Gift, History, MapPin, RefreshCw, Settings } from 'lucide-react-native';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { BrandMark } from '@/components/BrandMark';
import { ScreenFrame } from '@/components/ScreenFrame';
import { SectionHeader } from '@/components/SectionHeader';
import { Encounter, Reward, loadEncounters, loadRewards } from '@/lib/data';

const COLORS = {
  wine: '#8D1F43',
  darkWine: '#68152F',
  pink: '#F8D5DC',
  pale: '#FCEAED',
  paper: '#FFF9FA',
  ink: '#30242A',
  muted: '#836F77',
  border: '#EFCED6',
};

function formatDate(date: string) {
  const [year, month, day] = date.split('-').map(Number);
  return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit' }).format(new Date(year, month - 1, day));
}

function findNextEncounter(encounters: Encounter[]) {
  return encounters
    .filter((encounter) => encounter.status === 'scheduled')
    .sort((a, b) => (a.encounter_date + a.encounter_time).localeCompare(b.encounter_date + b.encounter_time))[0] ?? null;
}

export default function HomeScreen() {
  const router = useRouter();
  const [encounters, setEncounters] = useState<Encounter[]>([]);
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadHome = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [nextEncounters, nextRewards] = await Promise.all([loadEncounters(), loadRewards()]);
      setEncounters(nextEncounters);
      setRewards(nextRewards);
    } catch {
      setError('Não foi possível carregar seus encontros agora.');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => {
    void loadHome();
  }, [loadHome]));

  const completedCount = encounters.filter((encounter) => encounter.status === 'completed').length;
  const nextEncounter = findNextEncounter(encounters);
  const featuredReward = rewards[0];
  const progress = featuredReward ? Math.min(completedCount, featuredReward.target_count) : 0;

  return (
    <ScreenFrame>
      <View style={styles.header}>
        <BrandMark />
        <Pressable accessibilityRole="button" onPress={() => router.push('/history')} style={styles.historyButton}>
          <History color={COLORS.wine} size={17} strokeWidth={2.4} />
          <Text style={styles.historyText}>Histórico</Text>
        </Pressable>
      </View>
      {loading ? (
        <View style={styles.loading}><ActivityIndicator color={COLORS.wine} /></View>
      ) : error ? (
        <View style={styles.errorCard}>
          <Text style={styles.errorText}>{error}</Text>
          <Pressable onPress={() => void loadHome()} style={styles.retryButton}>
            <RefreshCw color={COLORS.wine} size={16} />
            <Text style={styles.retryText}>Tentar novamente</Text>
          </Pressable>
        </View>
      ) : (
        <>
          <View style={styles.greetingRow}>
            <View style={styles.greetingCopy}>
              <Text style={styles.eyebrow}>UM TEMPO SÓ DE VOCÊS</Text>
              <Text style={styles.greeting}>Olá!</Text>
              <Text style={styles.subtitle}>Vamos planejar o próximo encontro?</Text>
            </View>
            <View style={styles.countCard}>
              <View style={styles.countIcon}><CalendarCheck color={COLORS.paper} size={17} strokeWidth={2.5} /></View>
              <Text style={styles.count}>{completedCount}</Text>
              <Text style={styles.countLabel}>encontros{String.fromCharCode(10)}realizados</Text>
            </View>
          </View>
          <View style={styles.sectionGap} />
          <View style={styles.nextCard}>
            <View style={styles.nextHeading}>
              <Text style={styles.nextTitle}>Próximo encontro</Text>
              <ChevronRight color={COLORS.paper} size={22} strokeWidth={2.5} />
            </View>
            {nextEncounter ? (
              <View style={styles.nextInner}>
                <View style={styles.detailRow}>
                  <CalendarDays color={COLORS.wine} size={19} strokeWidth={2.4} />
                  <Text style={styles.detailText}>{formatDate(nextEncounter.encounter_date)} · {nextEncounter.encounter_time.slice(0, 5)}</Text>
                </View>
                <View style={styles.detailRow}>
                  <MapPin color={COLORS.wine} size={19} strokeWidth={2.4} />
                  <Text numberOfLines={1} style={styles.detailText}>{nextEncounter.venue?.name ?? 'Local a definir'}</Text>
                </View>
                <Pressable onPress={() => router.push('/history')} style={styles.detailsButton}>
                  <Text style={styles.detailsButtonText}>Ver detalhes</Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.emptyNext}>
                <Text style={styles.emptyNextTitle}>Ainda não há um próximo encontro.</Text>
                <Text style={styles.emptyNextText}>Escolham uma data para criar um momento especial.</Text>
              </View>
            )}
          </View>
          <Pressable accessibilityRole="button" onPress={() => router.push('/schedule')} style={({ pressed }) => [styles.scheduleButton, pressed && styles.pressed]}>
            <CalendarDays color={COLORS.paper} size={21} strokeWidth={2.4} />
            <Text style={styles.scheduleButtonText}>Marcar encontro</Text>
            <ChevronRight color={COLORS.paper} size={19} strokeWidth={2.6} />
          </Pressable>
          <View style={styles.sectionSpace} />
          <SectionHeader onPress={() => router.push('/rewards')} title="Suas Recompensas" />
          {featuredReward ? (
            <Pressable onPress={() => router.push('/rewards')} style={styles.rewardCard}>
              <View style={styles.rewardIcon}><Gift color={COLORS.wine} size={25} strokeWidth={2.2} /></View>
              <View style={styles.rewardContent}>
                <Text style={styles.rewardName}>{featuredReward.name}</Text>
                <Text numberOfLines={2} style={styles.rewardDescription}>{featuredReward.description}</Text>
                <View style={styles.progressLine}>
                  <View style={[styles.progressFill, { width: String(Math.max(8, (progress / featuredReward.target_count) * 100)) + '%' }]} />
                </View>
              </View>
              <Text style={styles.progressText}>{progress} / {featuredReward.target_count}</Text>
            </Pressable>
          ) : (
            <View style={styles.rewardCard}><Text style={styles.emptyText}>Suas próximas recompensas aparecerão aqui.</Text></View>
          )}
          <Pressable accessibilityRole="button" onPress={() => router.push('/admin')} style={({ pressed }) => [styles.adminLink, pressed && styles.pressed]}>
            <Settings color={COLORS.muted} size={13} strokeWidth={2.2} />
            <Text style={styles.adminLinkText}>Área administrativa</Text>
          </Pressable>
        </>
      )}
    </ScreenFrame>
  );
}

const styles = StyleSheet.create({
  header: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 28, paddingTop: 8 },
  historyButton: { alignItems: 'center', backgroundColor: COLORS.pale, borderColor: COLORS.border, borderRadius: 18, borderWidth: 1, flexDirection: 'row', gap: 6, paddingHorizontal: 13, paddingVertical: 9 },
  historyText: { color: COLORS.wine, fontSize: 12, fontWeight: '800' },
  greetingRow: { alignItems: 'flex-start', flexDirection: 'row', justifyContent: 'space-between' },
  greetingCopy: { flex: 1, paddingRight: 10 },
  eyebrow: { color: COLORS.wine, fontSize: 9, fontWeight: '800', letterSpacing: 1.2, marginBottom: 8 },
  greeting: { color: COLORS.ink, fontSize: 31, fontWeight: '900', letterSpacing: -1.2, lineHeight: 35 },
  subtitle: { color: COLORS.ink, fontSize: 15, lineHeight: 20, marginTop: 3, maxWidth: 175 },
  countCard: { alignItems: 'center', backgroundColor: COLORS.pink, borderRadius: 17, minHeight: 92, paddingHorizontal: 15, paddingVertical: 11, width: 108 },
  countIcon: { alignItems: 'center', backgroundColor: COLORS.wine, borderRadius: 20, height: 32, justifyContent: 'center', marginBottom: 3, width: 32 },
  count: { color: COLORS.wine, fontSize: 22, fontWeight: '900', lineHeight: 24 },
  countLabel: { color: COLORS.ink, fontSize: 10, fontWeight: '700', lineHeight: 12, textAlign: 'center' },
  sectionGap: { height: 22 },
  nextCard: { backgroundColor: COLORS.wine, borderRadius: 22, padding: 14 },
  nextHeading: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 5, paddingBottom: 10 },
  nextTitle: { color: COLORS.paper, fontSize: 16, fontWeight: '900' },
  nextInner: { backgroundColor: COLORS.paper, borderRadius: 17, padding: 14 },
  detailRow: { alignItems: 'center', flexDirection: 'row', gap: 12, marginBottom: 12 },
  detailText: { color: COLORS.ink, flex: 1, fontSize: 14, fontWeight: '700' },
  detailsButton: { alignItems: 'center', backgroundColor: COLORS.pink, borderRadius: 16, marginTop: 3, paddingVertical: 10 },
  detailsButtonText: { color: COLORS.wine, fontSize: 12, fontWeight: '900' },
  emptyNext: { backgroundColor: COLORS.paper, borderRadius: 17, padding: 18 },
  emptyNextTitle: { color: COLORS.ink, fontSize: 14, fontWeight: '800', marginBottom: 5 },
  emptyNextText: { color: COLORS.muted, fontSize: 12, lineHeight: 18 },
  scheduleButton: { alignItems: 'center', backgroundColor: COLORS.wine, borderRadius: 18, flexDirection: 'row', gap: 10, justifyContent: 'center', marginTop: 14, paddingVertical: 15 },
  scheduleButtonText: { color: COLORS.paper, flex: 1, fontSize: 15, fontWeight: '900' },
  pressed: { opacity: 0.82, transform: [{ scale: 0.99 }] },
  sectionSpace: { height: 27 },
  rewardCard: { alignItems: 'center', backgroundColor: COLORS.paper, borderColor: COLORS.border, borderRadius: 20, borderWidth: 1, flexDirection: 'row', gap: 12, minHeight: 92, padding: 13, shadowColor: COLORS.darkWine, shadowOffset: { height: 5, width: 0 }, shadowOpacity: 0.07, shadowRadius: 10 },
  rewardIcon: { alignItems: 'center', backgroundColor: COLORS.pink, borderRadius: 18, height: 52, justifyContent: 'center', width: 52 },
  rewardContent: { flex: 1 },
  rewardName: { color: COLORS.ink, fontSize: 13, fontWeight: '900', marginBottom: 3 },
  rewardDescription: { color: COLORS.muted, fontSize: 10, lineHeight: 14 },
  progressLine: { backgroundColor: COLORS.pink, borderRadius: 3, height: 5, marginTop: 7, overflow: 'hidden' },
  progressFill: { backgroundColor: COLORS.wine, borderRadius: 3, height: '100%' },
  progressText: { alignSelf: 'flex-end', color: COLORS.wine, fontSize: 12, fontWeight: '900', marginTop: 37 },
  loading: { alignItems: 'center', paddingVertical: 180 },
  errorCard: { backgroundColor: COLORS.pale, borderColor: COLORS.border, borderRadius: 18, padding: 18 },
  errorText: { color: COLORS.ink, fontSize: 13, lineHeight: 20 },
  retryButton: { alignItems: 'center', flexDirection: 'row', gap: 8, marginTop: 14 },
  retryText: { color: COLORS.wine, fontSize: 12, fontWeight: '900' },
  emptyText: { color: COLORS.muted, fontSize: 13, paddingVertical: 12 },
  adminLink: { alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 34, opacity: 0.7, paddingVertical: 8 },
  adminLinkText: { color: COLORS.muted, fontSize: 11, fontWeight: '600' },
});
