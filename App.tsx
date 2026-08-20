import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProvider, useApp } from './src/context/AppContext';
import { DialogProvider, useDialog } from './src/context/DialogContext';
import { ThemeProvider, useTheme } from './src/context/ThemeContext';
import RootNavigator from './src/navigation/RootNavigator';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

function UnlockWatcher() {
  const { newlyUnlocked, clearNewlyUnlocked } = useApp();
  const { medals } = useDialog();

  useEffect(() => {
    if (newlyUnlocked.length === 0) return;
    let cancelled = false;
    medals(newlyUnlocked).then(() => {
      if (!cancelled) clearNewlyUnlocked();
    });
    return () => {
      cancelled = true;
    };
  }, [newlyUnlocked, medals, clearNewlyUnlocked]);

  return null;
}

function ThemedApp() {
  const { isDark } = useTheme();
  const { ready } = useApp();

  useEffect(() => {
    if (!ready) return;
    SplashScreen.hideAsync().catch(() => undefined);
  }, [ready]);

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <UnlockWatcher />
      <RootNavigator />
    </>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <ThemeProvider>
          <DialogProvider>
            <ThemedApp />
          </DialogProvider>
        </ThemeProvider>
      </AppProvider>
    </SafeAreaProvider>
  );
}
