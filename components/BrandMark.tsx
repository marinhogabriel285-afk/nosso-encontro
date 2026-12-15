import { CalendarHeart } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

const COLORS = {
  wine: '#8D1F43',
  ink: '#30242A',
};

type BrandMarkProps = {
  compact?: boolean;
};

export function BrandMark({ compact = false }: BrandMarkProps) {
  return (
    <View style={[styles.wrapper, compact && styles.compactWrapper]}>
      <View style={[styles.icon, compact && styles.compactIcon]}>
        <CalendarHeart size={compact ? 18 : 20} color={COLORS.wine} strokeWidth={2.4} />
      </View>
      {!compact && <Text style={styles.name}>Nosso Encontro</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  compactWrapper: {
    gap: 0,
  },
  icon: {
    alignItems: 'center',
    backgroundColor: '#F8D5DC',
    borderRadius: 11,
    height: 38,
    justifyContent: 'center',
    width: 38,
  },
  compactIcon: {
    height: 32,
    width: 32,
  },
  name: {
    color: COLORS.ink,
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
});
