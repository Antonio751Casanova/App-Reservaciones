import { Ionicons } from '@expo/vector-icons';
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useBloc } from '@/bloc/useBloc';
import { AppBindings } from '@/bindings/AppBindings';
import { StatusBadge } from '@/components/StatusBadge';
import { Colors } from '@/theme/colors';

/**
 * Banner Global de Notificaciones en Tiempo Real (`src/components/NotificationBanner.tsx`)
 *
 * Muestra alertas compactas sobre fondo Negro Metalizado secundario (`#1E222A`)
 * con acento Naranja Fundido (`#FF5A1F`) al recibir cambios de estado en citas.
 */

export function NotificationBanner() {
  const insets = useSafeAreaInsets();
  const notificationState = useBloc(AppBindings.notificationBloc);
  const banner = notificationState.latestBanner;

  useEffect(() => {
    if (!banner) {
      return;
    }
    const timer = setTimeout(() => {
      AppBindings.notificationBloc.add({ type: 'DISMISS_BANNER' });
    }, 6000);

    return () => clearTimeout(timer);
  }, [banner]);

  if (!banner) {
    return null;
  }

  return (
    <View style={[styles.wrapper, { top: insets.top + 8 }]} pointerEvents="box-none">
      <View style={styles.card}>
        <View style={styles.header}>
          <View style={styles.titleRow}>
            <View style={styles.iconContainer}>
              <Ionicons name="notifications-outline" size={16} color={Colors.accent} />
            </View>
            <Text style={styles.title} numberOfLines={1}>
              {banner.title}
            </Text>
          </View>
          <StatusBadge status={banner.status} />
          <Pressable
            onPress={() => AppBindings.notificationBloc.add({ type: 'DISMISS_BANNER' })}
            hitSlop={8}>
            <Ionicons name="close-outline" size={20} color={Colors.textSecondary} />
          </Pressable>
        </View>

        <Text style={styles.message} numberOfLines={2}>
          {banner.message}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 999,
    alignItems: 'center',
  },
  card: {
    width: '100%',
    maxWidth: 540,
    backgroundColor: Colors.surfaceDark,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.accent,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 10,
    gap: 6,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  iconContainer: {
    width: 26,
    height: 26,
    borderRadius: 8,
    backgroundColor: Colors.accentMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    color: Colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
    flex: 1,
  },
  message: {
    color: Colors.textSecondary,
    fontSize: 12,
    lineHeight: 17,
  },
});
