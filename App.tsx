import React, { useEffect, useRef } from 'react';
import { StatusBar, StyleSheet, View, Text, ActivityIndicator } from 'react-native';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { DashboardScreen } from './src/screens/DashboardScreen';
import { RuleFormScreen } from './src/screens/RuleFormScreen';
import { HistoryScreen } from './src/screens/HistoryScreen';
import { ErrorLogsScreen } from './src/screens/ErrorLogsScreen';
import { RootStackParamList } from './src/types/navigation';
import { ForwarderProvider, useForwarder } from './src/context/ForwarderProvider';
import { smsEmitter, IncomingSmsEvent, startForegroundService } from './src/native/SmsForwarderModule';
import { processSmsPayload } from './src/services/forwarder';
import { ErrorBoundary } from './src/components/ErrorBoundary';
import { requestNotificationPermission } from './src/hooks/useSmsPermissions';

const Stack = createNativeStackNavigator<RootStackParamList>();

const navigationTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: '#f8fafc',
  },
};

const AppNavigator = () => {
  const { state, refresh, addErrorLog } = useForwarder();
  const stateRef = useRef(state);
  const refreshRef = useRef(refresh);
  const addErrorLogRef = useRef(addErrorLog);

  useEffect(() => {
    stateRef.current = state;
    refreshRef.current = refresh;
    addErrorLogRef.current = addErrorLog;
  }, [state, refresh, addErrorLog]);

  useEffect(() => {
    let isMounted = true;
    
    const initApp = async () => {
      try {
        await requestNotificationPermission();
      } catch (err) {
        console.error('Notification izni hatası:', err);
      }
    };

    initApp();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (state.isLoading) {
      return;
    }

    let isMounted = true;
    let serviceTimeout: ReturnType<typeof setTimeout>;
    
    const handleService = async () => {
      try {
        await new Promise<void>(resolve => setTimeout(() => resolve(), 2000));
        if (!isMounted) return;
        
        if (state.serviceActive === true) {
          try {
            console.log('Foreground service başlatılıyor...');
            await startForegroundService();
            console.log('Foreground service başlatıldı');
          } catch (err) {
            console.error('Foreground service başlatılamadı:', err);
            const errorMessage = err instanceof Error ? err.message : 'Bilinmeyen hata';
            const errorStack = err instanceof Error ? err.stack : undefined;
            if (isMounted) {
              try {
                await addErrorLog({
                  message: `Foreground service başlatılamadı: ${errorMessage}`,
                  stack: errorStack,
                  timestamp: new Date().toISOString(),
                  source: 'App.tsx - handleService',
                });
              } catch (logError) {
                console.error('Hata log kaydedilemedi:', logError);
              }
            }
          }
        }
      } catch (err) {
        console.error('Foreground service hatası:', err);
        const errorMessage = err instanceof Error ? err.message : 'Bilinmeyen hata';
        const errorStack = err instanceof Error ? err.stack : undefined;
        if (isMounted) {
          try {
            await addErrorLog({
              message: `Foreground service genel hatası: ${errorMessage}`,
              stack: errorStack,
              timestamp: new Date().toISOString(),
              source: 'App.tsx - handleService',
            });
          } catch (logError) {
            console.error('Hata log kaydedilemedi:', logError);
          }
        }
      }
    };

    serviceTimeout = setTimeout(handleService, 3000);

    return () => {
      isMounted = false;
      if (serviceTimeout) {
        clearTimeout(serviceTimeout);
      }
    };
  }, [state.isLoading]);

  useEffect(() => {
    if (state.isLoading) {
      return;
    }

    let isMounted = true;
    let subscription: { remove: () => void } | null = null;
    
    const handleSms = async (payload: IncomingSmsEvent) => {
      if (!isMounted) {
        return;
      }

      try {
        if (!payload || !payload.sender || !payload.body) {
          console.warn('Geçersiz SMS payload:', payload);
          return;
        }

        const currentState = stateRef.current;
        if (currentState.isLoading) {
          console.warn('State henüz yüklenmedi, SMS işlenemiyor');
          return;
        }

        if (!currentState.serviceActive) {
          return;
        }

        const rules = Array.isArray(currentState.rules) ? currentState.rules : [];
        
        try {
          await processSmsPayload(payload, rules);
        } catch (processError) {
          console.error('processSmsPayload hatası:', processError);
          const errorMessage = processError instanceof Error ? processError.message : 'Bilinmeyen hata';
          if (isMounted && addErrorLogRef.current) {
            addErrorLogRef.current({
              message: `processSmsPayload hatası: ${errorMessage}`,
              stack: processError instanceof Error ? processError.stack : undefined,
              timestamp: new Date().toISOString(),
              source: 'App.tsx - processSmsPayload',
            }).catch(() => {});
          }
        }
        
        if (isMounted) {
          setTimeout(() => {
            if (isMounted && refreshRef.current) {
              refreshRef.current().catch(() => {
                console.error('Refresh hatası (silent)');
              });
            }
          }, 3000);
        }
      } catch (error) {
        console.error('SMS işleme hatası (App):', error);
        const errorMessage = error instanceof Error ? error.message : 'Bilinmeyen hata';
        const errorStack = error instanceof Error ? error.stack : undefined;
        
        if (isMounted && addErrorLogRef.current) {
          setTimeout(() => {
            if (isMounted && addErrorLogRef.current) {
              addErrorLogRef.current({
                message: `SMS işleme hatası: ${errorMessage}`,
                stack: errorStack,
                timestamp: new Date().toISOString(),
                source: 'App.tsx',
              }).catch(logError => {
                console.error('Hata log kaydedilemedi:', logError);
              });
            }
          }, 100);
        }
      }
    };
    
    try {
      subscription = smsEmitter.addListener('SMS_RECEIVED', handleSms);
    } catch (error) {
      console.error('SMS listener eklenemedi:', error);
    }
    
    return () => {
      isMounted = false;
      if (subscription) {
        try {
          subscription.remove();
        } catch (e) {
          console.error('Subscription remove hatası:', e);
        }
      }
    };
  }, [state.isLoading]);

  return (
    <Stack.Navigator>
      <Stack.Screen name="Dashboard" component={DashboardScreen} options={{ title: 'SMS Yönlendirici' }} />
      <Stack.Screen name="RuleForm" component={RuleFormScreen} options={{ title: 'Yeni Kural' }} />
      <Stack.Screen name="History" component={HistoryScreen} options={{ title: 'Yönlendirme Geçmişi' }} />
      <Stack.Screen name="ErrorLogs" component={ErrorLogsScreen} options={{ title: 'Hata Logları' }} />
    </Stack.Navigator>
  );
};

function App() {
  const [isReady, setIsReady] = React.useState(false);
  const [showApp, setShowApp] = React.useState(false);

  React.useEffect(() => {
    const timer1 = setTimeout(() => {
      setIsReady(true);
    }, 500);
    
    const timer2 = setTimeout(() => {
      setShowApp(true);
    }, 2000);
    
    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
    };
  }, []);

  if (!isReady) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' }}>
        <ActivityIndicator size="large" color="#2563eb" />
        <Text style={{ marginTop: 10, color: '#64748b' }}>Yükleniyor...</Text>
      </View>
    );
  }

  if (!showApp) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f8fafc' }}>
        <ActivityIndicator size="large" color="#2563eb" />
        <Text style={{ marginTop: 10, color: '#64748b' }}>Hazırlanıyor...</Text>
      </View>
    );
  }

  return (
    <ErrorBoundary>
      <GestureHandlerRootView style={styles.root}>
        <SafeAreaProvider>
          <ErrorBoundary>
            <ForwarderProvider>
              <StatusBar barStyle="dark-content" />
              <NavigationContainer theme={navigationTheme}>
                <ErrorBoundary>
                  <AppNavigator />
                </ErrorBoundary>
              </NavigationContainer>
            </ForwarderProvider>
          </ErrorBoundary>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    </ErrorBoundary>
  );
}

export default App;

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
