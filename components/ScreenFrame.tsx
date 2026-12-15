import { PropsWithChildren } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export function ScreenFrame({ children }: PropsWithChildren) {
  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <View style={styles.decorTop} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.phone}>{children}</View>
      </ScrollView>
      <View style={styles.decorBottom} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: '#FFF9FA',
    flex: 1,
  },
  content: {
    flexGrow: 1,
    paddingBottom: 28,
  },
  phone: {
    alignSelf: 'center',
    maxWidth: 430,
    paddingHorizontal: 20,
    width: '100%',
  },
  decorTop: {
    backgroundColor: '#F8D5DC',
    borderBottomRightRadius: 100,
    height: 110,
    left: -34,
    opacity: 0.48,
    position: 'absolute',
    top: 0,
    transform: [{ rotate: '-12deg' }],
    width: 190,
  },
  decorBottom: {
    backgroundColor: '#F8D5DC',
    borderTopLeftRadius: 100,
    bottom: -50,
    height: 130,
    opacity: 0.35,
    position: 'absolute',
    right: -40,
    transform: [{ rotate: '-12deg' }],
    width: 190,
  },
});
