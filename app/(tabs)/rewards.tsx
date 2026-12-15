import { useCallback, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { ArrowLeft, Diamond, Gift, LockKeyhole, Star, Trophy } from 'lucide-react-native';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { ScreenFrame } from '@/components/ScreenFrame';
import { Reward, loadEncounters, loadRewards } from '@/lib/data';

const COLORS = {
  wine: '#8D1F43',
  pink: '#F8D5DC',
  pale: '#FCEAED',
  paper: '#FFF9FA',
  ink: '#30242A',
  muted: '#836F77',
  border: '#EFCED6',
  silver: '#A89CA1',
};

function RewardIcon({ iconKey, unlocked }: { iconKey: Reward['icon_key']; unlocked: boolean }) {
  const color = unlocked ? COLORS.wine : COLORS.silver;
  if (iconKey === 'star') return <Star color={color} fill={unlocked ? COLORS.pink : 'transparent'} size={28} strokeWidth={2.2} />;
  if (iconKey === 'diamond') return <Diamond color={color} fill={unlocked ? COLORS.pink : 'transparent'} size={28} strokeWidth={2.2} />;
  return <Gift color={color} size={28} strokeWidth={2.2} />;
}

export default function RewardsScreen() {
  const router = useRouter();
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [completedCount, setCompletedCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [nextRewards, encounters] = await Promise.all([loadRewards(), loadEncounters()]);
      setRewards(nextRewards);
      setCompletedCount(encounters.filter((encounter) => encounter.status === 'completed').length);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => {
    void load();
  }, [load]));

  return (
    <ScreenFrame>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.backButton}><ArrowLeft color={COLORS.wine} size={21} /></Pressable>
        <Text style={styles.screenTitle}>Suas Recompensas</Text>
        <View style={styles.topSpacer} />
      </View>
      <View style={styles.introCard}>
        <View style={styles.trophy}><Trophy color={COLORS.paper} size={27} strokeWidth={2.2} /></View>
        <View style={styles.introCopy}>
          <Text style={styles.introTitle}>Cada encontro vale um carinho</Text>
          <Text style={styles.introText}>Continuem criando memórias para desbloquear novas surpresas.</Text>
        </View>
      </View>
      {loading ? <View style={styles.loading}><ActivityIndicator color={COLORS.wine} /></View> : (
        <View style={styles.list}>
          {rewards.map((reward) => {
            const unlocked = completedCount >= reward.target_count;
            const current = Math.min(completedCount, reward.target_count);
            return (
              <View key={reward.id} style={[styles.rewardCard, unlocked && styles.rewardCardUnlocked]}>
                <View style={[styles.rewardIcon, !unlocked && styles.rewardIconLocked]}><RewardIcon iconKey={reward.icon_key} unlocked={unlocked} /></View>
                <View style={styles.rewardCopy}>
                  <View style={styles.rewardHeading}>
                    <Text style={styles.rewardName}>{reward.name}</Text>
                    {unlocked ? <View style={styles.unlockedBadge}><Text style={styles.unlockedText}>Desbloqueada</Text></View> : <LockKeyhole color={COLORS.muted} size={15} />}
                  </View>
                  <Text style={styles.rewardDescription}>{reward.description}</Text>
                  <View style={styles.rewardProgressRow}>
                    <View style={styles.progressLine}><View style={[styles.progressFill, { width: String(Math.max(current ? 8 : 0, (current / reward.target_count) * 100)) + '%' }]} /></View>
                    <Text style={styles.progressText}>{current} / {reward.target_count}</Text>
                  </View>
                </View>
              </View>
            );
          })}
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
  introCard: { alignItems: 'center', backgroundColor: COLORS.pink, borderRadius: 22, flexDirection: 'row', gap: 14, padding: 18 },
  trophy: { alignItems: 'center', backgroundColor: COLORS.wine, borderRadius: 24, height: 49, justifyContent: 'center', width: 49 },
  introCopy: { flex: 1 },
  introTitle: { color: COLORS.ink, fontSize: 15, fontWeight: '900', marginBottom: 4 },
  introText: { color: COLORS.ink, fontSize: 11, lineHeight: 16 },
  list: { gap: 12, marginTop: 20 },
  rewardCard: { alignItems: 'center', backgroundColor: COLORS.pale, borderColor: COLORS.border, borderRadius: 20, borderWidth: 1, flexDirection: 'row', gap: 13, padding: 14 },
  rewardCardUnlocked: { backgroundColor: '#FADBE1' },
  rewardIcon: { alignItems: 'center', backgroundColor: COLORS.pink, borderRadius: 26, height: 52, justifyContent: 'center', width: 52 },
  rewardIconLocked: { backgroundColor: '#E6DDE0' },
  rewardCopy: { flex: 1 },
  rewardHeading: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  rewardName: { color: COLORS.ink, flex: 1, fontSize: 14, fontWeight: '900' },
  rewardDescription: { color: COLORS.muted, fontSize: 11, lineHeight: 16, marginTop: 3 },
  rewardProgressRow: { alignItems: 'center', flexDirection: 'row', gap: 8, marginTop: 10 },
  progressLine: { backgroundColor: '#E7C4CC', borderRadius: 4, flex: 1, height: 6, overflow: 'hidden' },
  progressFill: { backgroundColor: COLORS.wine, borderRadius: 4, height: '100%' },
  progressText: { color: COLORS.wine, fontSize: 11, fontWeight: '900' },
  unlockedBadge: { backgroundColor: COLORS.wine, borderRadius: 11, paddingHorizontal: 9, paddingVertical: 5 },
  unlockedText: { color: COLORS.paper, fontSize: 9, fontWeight: '900' },
  loading: { alignItems: 'center', paddingVertical: 150 },
});
