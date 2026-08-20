import { Ionicons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { DarkTheme, DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import AboutScreen from '../screens/AboutScreen';
import AchievementsScreen from '../screens/AchievementsScreen';
import CreateGoalScreen from '../screens/CreateGoalScreen';
import DashboardScreen from '../screens/DashboardScreen';
import DepositScreen from '../screens/DepositScreen';
import EditProfileScreen from '../screens/EditProfileScreen';
import GoalDetailScreen from '../screens/GoalDetailScreen';
import HistoryScreen from '../screens/HistoryScreen';
import LocaleConfigScreen from '../screens/LocaleConfigScreen';
import OnboardingScreen from '../screens/OnboardingScreen';
import PreferencesScreen from '../screens/PreferencesScreen';
import RemindersConfigScreen from '../screens/RemindersConfigScreen';
import SettingsScreen from '../screens/SettingsScreen';
import ThemeConfigScreen from '../screens/ThemeConfigScreen';
import WithdrawScreen from '../screens/WithdrawScreen';
import ScreenLoader from '../components/ScreenLoader';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { useI18n } from '../i18n/useI18n';
import { shadow } from '../theme';

export type RootStackParamList = {
  Tabs: undefined;
  CreateGoal: { goalId?: number } | undefined;
  GoalDetail: { goalId: number };
  Deposit: undefined;
  Withdraw: { goalId: number };
  EditProfile: undefined;
  RemindersConfig: undefined;
  ThemeConfig: undefined;
  Preferences: undefined;
  LocaleConfig: undefined;
  History: { tab?: 'tx' | 'progress' | 'goals' } | undefined;
  About: undefined;
};

export type TabParamList = {
  Dashboard: undefined;
  Achievements: undefined;
  Settings: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tabs = createBottomTabNavigator<TabParamList>();

function TabNavigator() {
  const { colors } = useTheme();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(insets.bottom, 10);
  return (
    <Tabs.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopWidth: 0,
          height: 58 + bottomPad,
          paddingBottom: bottomPad,
          paddingTop: 8,
          ...shadow.card,
        },
        tabBarLabelStyle: { fontSize: 12, fontWeight: '800' },
      }}
    >
      <Tabs.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{
          title: t('tabs.goals'),
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons name={focused ? 'albums' : 'albums-outline'} size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="Achievements"
        component={AchievementsScreen}
        options={{
          title: t('tabs.medals'),
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons name={focused ? 'ribbon' : 'ribbon-outline'} size={size} color={focused ? colors.gold : color} />
          ),
        }}
      />
      <Tabs.Screen
        name="Settings"
        component={SettingsScreen}
        options={{
          title: t('tabs.settings'),
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons name={focused ? 'settings' : 'settings-outline'} size={size} color={focused ? colors.azure : color} />
          ),
        }}
      />
    </Tabs.Navigator>
  );
}

export default function RootNavigator() {
  const { ready, profile } = useApp();
  const { colors, isDark } = useTheme();
  const { t } = useI18n();

  if (!ready) return <ScreenLoader />;
  if (!profile) return <OnboardingScreen />;

  const navTheme = {
    ...(isDark ? DarkTheme : DefaultTheme),
    colors: {
      ...(isDark ? DarkTheme.colors : DefaultTheme.colors),
      background: colors.bg,
      card: colors.surface,
      text: colors.ink,
      border: colors.line,
      primary: colors.primary,
    },
  };

  return (
    <NavigationContainer theme={navTheme}>
      <Stack.Navigator
        screenOptions={{
          headerShadowVisible: false,
          headerStyle: { backgroundColor: colors.bg },
          headerTintColor: colors.ink,
          contentStyle: { backgroundColor: colors.bg },
          headerTitleStyle: { fontWeight: '800' },
        }}
      >
        <Stack.Screen name="Tabs" component={TabNavigator} options={{ headerShown: false }} />
        <Stack.Screen
          name="CreateGoal"
          component={CreateGoalScreen}
          options={({ route }) => ({
            title: route.params?.goalId ? t('nav.editGoal') : t('nav.newGoal'),
          })}
        />
        <Stack.Screen name="GoalDetail" component={GoalDetailScreen} options={{ title: t('nav.goal') }} />
        <Stack.Screen name="Deposit" component={DepositScreen} options={{ title: t('nav.walletDeposit') }} />
        <Stack.Screen name="Withdraw" component={WithdrawScreen} options={{ title: t('nav.withdraw') }} />
        <Stack.Screen name="EditProfile" component={EditProfileScreen} options={{ title: t('nav.profile') }} />
        <Stack.Screen name="RemindersConfig" component={RemindersConfigScreen} options={{ title: t('nav.reminders') }} />
        <Stack.Screen name="ThemeConfig" component={ThemeConfigScreen} options={{ title: t('nav.theme') }} />
        <Stack.Screen name="Preferences" component={PreferencesScreen} options={{ title: t('nav.preferences') }} />
        <Stack.Screen name="LocaleConfig" component={LocaleConfigScreen} options={{ title: t('nav.locale') }} />
        <Stack.Screen name="History" component={HistoryScreen} options={{ title: t('nav.history') }} />
        <Stack.Screen name="About" component={AboutScreen} options={{ title: t('nav.about') }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
