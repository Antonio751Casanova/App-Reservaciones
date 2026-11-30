import { Ionicons } from '@expo/vector-icons';
import { Redirect, Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useBloc } from '@/bloc/useBloc';
import { AppBindings } from '@/bindings/AppBindings';
import { Colors } from '@/theme/colors';

/**
 * Layout y Middleware del Módulo Administrador (`src/app/(admin)/_layout.tsx`)
 *
 * Protege todas las rutas administrativas verificando que el usuario autenticado
 * tenga rol `admin`. Ajusta la altura de la Tab Bar usando `useSafeAreaInsets()`
 * para evitar que las etiquetas se recorten con la barra de gestos del sistema.
 */

export default function AdminLayout() {
  const authState = useBloc(AppBindings.authBloc);
  const notificationState = useBloc(AppBindings.notificationBloc);
  const insets = useSafeAreaInsets();

  if (authState.status !== 'authenticated' || !authState.user) {
    return <Redirect href="/(auth)/login" />;
  }

  if (authState.user.isClient()) {
    return <Redirect href="/(cliente)" />;
  }

  const bottomPadding = Math.max(insets.bottom, 8);
  const tabBarHeight = 64 + insets.bottom;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: Colors.background },
        tabBarActiveTintColor: Colors.accent,
        tabBarInactiveTintColor: Colors.textSecondary,
        tabBarStyle: {
          backgroundColor: Colors.tabBar,
          borderTopColor: Colors.surfaceDark,
          borderTopWidth: 1,
          height: tabBarHeight,
          paddingTop: 6,
          paddingBottom: bottomPadding,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
        },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Mi Negocio',
          tabBarIcon: ({ color }) => (
            <Ionicons
              name="business-outline"
              size={22}
              color={typeof color === 'string' ? color : Colors.textSecondary}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="services"
        options={{
          title: 'Servicios',
          tabBarIcon: ({ color }) => (
            <Ionicons
              name="pricetags-outline"
              size={22}
              color={typeof color === 'string' ? color : Colors.textSecondary}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="reservations"
        options={{
          title: 'Citas',
          tabBarBadge:
            notificationState.unreadCount > 0 ? notificationState.unreadCount : undefined,
          tabBarBadgeStyle: {
            backgroundColor: Colors.accent,
            color: Colors.accentText,
            fontSize: 10,
            fontWeight: '700',
          },
          tabBarIcon: ({ color }) => (
            <Ionicons
              name="calendar-outline"
              size={22}
              color={typeof color === 'string' ? color : Colors.textSecondary}
            />
          ),
        }}
      />
    </Tabs>
  );
}
