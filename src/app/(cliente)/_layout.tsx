import { Ionicons } from '@expo/vector-icons';
import { Redirect, router, Stack, useSegments } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useBloc } from '@/bloc/useBloc';
import { AppBindings } from '@/bindings/AppBindings';
import { Colors } from '@/theme/colors';

/**
 * Layout y Middleware del Módulo Cliente (`src/app/(cliente)/_layout.tsx`)
 *
 * Protege todas las rutas de cliente verificando sesión con rol `cliente`
 * y dimensiona la barra inferior con `useSafeAreaInsets()` para que las
 * etiquetas nunca se recorten en Android o iOS.
 */

export default function ClientLayout() {
  const authState = useBloc(AppBindings.authBloc);
  const notificationState = useBloc(AppBindings.notificationBloc);
  const segments = useSegments();
  const insets = useSafeAreaInsets();

  if (authState.status !== 'authenticated' || !authState.user) {
    return <Redirect href="/(auth)/login" />;
  }

  if (authState.user.isAdmin()) {
    return <Redirect href="/(admin)" />;
  }

  const routeSegments: readonly string[] = segments;
  const isEstablishmentDetail = routeSegments.includes('establishment');
  const isReservationsTab = routeSegments.includes('reservations');
  const isExploreTab = !isReservationsTab && !isEstablishmentDetail;

  const bottomPadding = Math.max(insets.bottom, 8);
  const tabBarHeight = 64 + insets.bottom;

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: Colors.background },
          }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="reservations" />
          <Stack.Screen name="establishment/[id]" />
        </Stack>
      </View>

      {!isEstablishmentDetail ? (
        <View
          style={[
            styles.tabBar,
            {
              height: tabBarHeight,
              paddingTop: 6,
              paddingBottom: bottomPadding,
            },
          ]}>
          <Pressable
            style={styles.tabItem}
            onPress={() => {
              if (!isExploreTab) {
                router.replace('/(cliente)');
              }
            }}>
            <Ionicons
              name="compass-outline"
              size={22}
              color={isExploreTab ? Colors.accent : Colors.textSecondary}
            />
            <Text style={[styles.tabLabel, isExploreTab && styles.tabTextActive]}>
              Explorar
            </Text>
          </Pressable>

          <Pressable
            style={styles.tabItem}
            onPress={() => {
              if (!isReservationsTab) {
                router.replace('/(cliente)/reservations');
              }
            }}>
            <View style={styles.iconWrapper}>
              <Ionicons
                name="calendar-outline"
                size={22}
                color={isReservationsTab ? Colors.accent : Colors.textSecondary}
              />
              {notificationState.unreadCount > 0 ? (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>
                    {notificationState.unreadCount > 99
                      ? '99+'
                      : notificationState.unreadCount}
                  </Text>
                </View>
              ) : null}
            </View>
            <Text style={[styles.tabLabel, isReservationsTab && styles.tabTextActive]}>
              Mis Citas
            </Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    flex: 1,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: Colors.tabBar,
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceDark,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  iconWrapper: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  tabTextActive: {
    color: Colors.accent,
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -14,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    color: Colors.accentText,
    fontSize: 10,
    fontWeight: '700',
  },
});
