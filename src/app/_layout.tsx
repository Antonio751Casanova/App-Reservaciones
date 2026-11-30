import { useEffect, useRef } from 'react';
import { router, Stack, useRootNavigationState, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View } from 'react-native';

import { useBloc } from '@/bloc/useBloc';
import { AppBindings } from '@/bindings/AppBindings';
import { NotificationBanner } from '@/components/NotificationBanner';
import { Colors } from '@/theme/colors';

/**
 * Layout Raíz y Middleware de Autenticación/Roles (`src/app/_layout.tsx`)
 *
 * Inspirado en el patrón `GetMiddleware` de GetX combinado con `AuthBloc` (RxJS):
 * 1. Inicializa el contenedor `AppBindings` al arrancar la aplicación.
 * 2. Dispara `RESTORE_SESSION` para recuperar una sesión persistida en AsyncStorage/Supabase.
 * 3. Observa reactivamente `AuthBloc` y protege las rutas según el rol:
 *    - Sin sesión -> redirige a `/(auth)/login`.
 *    - Rol `cliente` -> redirige a `/(cliente)`.
 *    - Rol `admin` -> redirige a `/(admin)`.
 * 4. Conecta `NotificationBloc` al canal Realtime de Supabase para el usuario activo.
 */

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const authState = useBloc(AppBindings.authBloc);
  const segments = useSegments();
  const rootNavigationState = useRootNavigationState();
  const hasRestoredRef = useRef(false);
  const initialCheckDoneRef = useRef(false);

  // 1. Inicializar DI (AppBindings) y restaurar sesión una sola vez al montar
  useEffect(() => {
    AppBindings.init();
    if (!hasRestoredRef.current) {
      hasRestoredRef.current = true;
      AppBindings.authBloc.add({ type: 'RESTORE_SESSION' });
    }
  }, []);

  // 2. Ocultar SplashScreen en cuanto finaliza la primera comprobación de sesión
  useEffect(() => {
    if (authState.status !== 'initial' && authState.status !== 'loading') {
      initialCheckDoneRef.current = true;
      void SplashScreen.hideAsync();
    }
  }, [authState.status]);

  // 3. Conectar o desconectar notificaciones Realtime según sesión activa
  useEffect(() => {
    if (authState.status === 'authenticated' && authState.user) {
      if (authState.user.isClient()) {
        AppBindings.notificationBloc.add({
          type: 'CONNECT_REALTIME',
          payload: {
            userId: authState.user.id,
            role: 'cliente',
          },
        });
      } else {
        AppBindings.notificationBloc.add({
          type: 'CONNECT_REALTIME',
          payload: {
            userId: authState.user.id,
            role: 'admin',
          },
        });
      }
      return;
    }

    if (authState.status === 'unauthenticated') {
      AppBindings.notificationBloc.add({ type: 'DISCONNECT_REALTIME' });
    }
  }, [authState.status, authState.user]);

  // 4. Middleware global de protección de rutas y redirección automática por rol
  useEffect(() => {
    if (!rootNavigationState?.key) {
      return;
    }

    if (authState.status === 'initial') {
      return;
    }

    if (authState.status === 'loading' && !initialCheckDoneRef.current) {
      return;
    }

    const routeSegments: readonly string[] = segments;
    const currentGroup = routeSegments[0];
    const inAuthGroup = currentGroup === '(auth)';
    const inClientGroup =
      currentGroup === '(cliente)' ||
      routeSegments.includes('establishment') ||
      routeSegments.includes('reservations');
    const inAdminGroup = currentGroup === '(admin)';

    if (authState.status === 'authenticated' && authState.user) {
      if (authState.user.isAdmin()) {
        if (!inAdminGroup) {
          router.replace('/(admin)');
        }
        return;
      }

      if (authState.user.isClient()) {
        // Si ya está navegando dentro de `(cliente)` (p. ej. `establishment/[id]` o `reservations`),
        // no ejecutar ninguna redirección para preservar la subruta actual.
        if (inClientGroup) {
          return;
        }
        router.replace('/(cliente)');
      }
      return;
    }

    if (
      (authState.status === 'unauthenticated' ||
        authState.status === 'error' ||
        authState.status === 'pending_confirmation') &&
      !inAuthGroup
    ) {
      router.replace('/(auth)/login');
    }
  }, [authState.status, authState.user, rootNavigationState?.key, segments]);

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: Colors.background },
        }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(cliente)" />
        <Stack.Screen name="(admin)" />
      </Stack>
      <NotificationBanner />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
});
