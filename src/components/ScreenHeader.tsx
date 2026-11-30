import { Ionicons } from '@expo/vector-icons';
import { type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors } from '@/theme/colors';

/**
 * Encabezado Minimalista (`src/components/ScreenHeader.tsx`)
 *
 * Título corto en `#F8F9FB`, indicador compacto de conexión y botón `Salir`
 * alineado a la derecha sobre fondo Negro Metalizado (`#14161A`).
 */

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  statusOnline?: boolean;
  onLogout?: () => void;
  rightSlot?: ReactNode;
}

export function ScreenHeader({
  title,
  subtitle,
  statusOnline,
  onLogout,
  rightSlot,
}: ScreenHeaderProps) {
  return (
    <View style={styles.container}>
      <View style={styles.textBlock}>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        {subtitle || typeof statusOnline === 'boolean' ? (
          <View style={styles.metaRow}>
            {typeof statusOnline === 'boolean' ? (
              <View style={styles.statusPill}>
                <View
                  style={[
                    styles.statusDot,
                    { backgroundColor: statusOnline ? Colors.success : Colors.textSecondary },
                  ]}
                />
                <Text style={styles.statusText}>
                  {statusOnline ? 'En línea' : 'Sin conexión'}
                </Text>
              </View>
            ) : null}
            {subtitle ? (
              <Text style={styles.subtitle} numberOfLines={1}>
                {subtitle}
              </Text>
            ) : null}
          </View>
        ) : null}
      </View>

      <View style={styles.actionsBlock}>
        {rightSlot}
        {onLogout ? (
          <Pressable
            style={({ pressed }) => [styles.logoutButton, pressed && styles.pressed]}
            onPress={onLogout}
            hitSlop={6}>
            <Ionicons name="log-out-outline" size={17} color={Colors.textPrimary} />
            <Text style={styles.logoutText}>Salir</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  textBlock: {
    flex: 1,
    gap: 4,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.surfaceDark,
    borderWidth: 1,
    borderColor: Colors.borderDark,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  subtitle: {
    flex: 1,
    fontSize: 13,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  actionsBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 0,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    height: 36,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: Colors.surfaceDark,
    borderWidth: 1,
    borderColor: Colors.borderDark,
  },
  logoutText: {
    color: Colors.textPrimary,
    fontSize: 13,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.78,
  },
});
