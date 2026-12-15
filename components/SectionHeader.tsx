import { ChevronRight } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

const COLORS = {
  wine: '#8D1F43',
  ink: '#30242A',
};

type SectionHeaderProps = {
  title: string;
  onPress?: () => void;
};

export function SectionHeader({ title, onPress }: SectionHeaderProps) {
  return (
    <View style={styles.row}>
      <Text style={styles.title}>{title}</Text>
      {onPress && (
        <Pressable accessibilityRole="button" onPress={onPress} style={styles.action}>
          <ChevronRight size={19} color={COLORS.wine} strokeWidth={2.8} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  title: {
    color: COLORS.ink,
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  action: {
    alignItems: 'center',
    height: 32,
    justifyContent: 'center',
    width: 32,
  },
});
