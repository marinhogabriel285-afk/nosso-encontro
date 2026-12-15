import { Tabs } from 'expo-router';
import { CalendarDays, Gift, History, House } from 'lucide-react-native';
import { StyleSheet } from 'react-native';

const COLORS = {
  wine: '#8D1F43',
  muted: '#8D7880',
  paper: '#FFF9FA',
};

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: COLORS.wine,
        tabBarInactiveTintColor: COLORS.muted,
        tabBarLabelStyle: styles.label,
        tabBarStyle: styles.tabBar,
        tabBarItemStyle: styles.item,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Início',
          tabBarIcon: ({ color, focused }) => <House color={color} fill={focused ? COLORS.wine : 'transparent'} size={21} strokeWidth={focused ? 2.4 : 2} />,
        }}
      />
      <Tabs.Screen
        name="schedule"
        options={{
          title: 'Agendar',
          tabBarIcon: ({ color, focused }) => <CalendarDays color={color} fill={focused ? '#F8D5DC' : 'transparent'} size={21} strokeWidth={focused ? 2.4 : 2} />,
        }}
      />
      <Tabs.Screen
        name="rewards"
        options={{
          title: 'Recompensas',
          tabBarIcon: ({ color }) => <Gift color={color} size={21} strokeWidth={2} />,
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: 'Histórico',
          tabBarIcon: ({ color }) => <History color={color} size={21} strokeWidth={2} />,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  item: {
    paddingTop: 8,
  },
  label: {
    fontSize: 10,
    fontWeight: '700',
    marginBottom: 5,
  },
  tabBar: {
    backgroundColor: COLORS.paper,
    borderTopColor: '#F1D7DD',
    borderTopWidth: 1,
    elevation: 0,
    height: 70,
    paddingBottom: 7,
    paddingTop: 3,
  },
});
