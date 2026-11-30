import { StyleSheet, Text, View } from 'react-native';

import { type ReservationStatus } from '@/models/ReservationModel';
import { Colors } from '@/theme/colors';

interface StatusBadgeProps {
  status: ReservationStatus;
}

const STATUS_STYLES: Record<
  ReservationStatus,
  { bg: string; text: string; border: string; label: string }
> = {
  pendiente: {
    bg: Colors.warningBg,
    text: Colors.warning,
    border: Colors.warningBorder,
    label: 'Pendiente',
  },
  confirmada: {
    bg: Colors.successBg,
    text: Colors.success,
    border: Colors.successBorder,
    label: 'Confirmada',
  },
  cancelada: {
    bg: Colors.dangerBg,
    text: Colors.danger,
    border: Colors.dangerBorder,
    label: 'Cancelada',
  },
  finalizada: {
    bg: Colors.neutralBg,
    text: Colors.neutral,
    border: Colors.neutralBorder,
    label: 'Finalizada',
  },
};

export function getStatusColor(status: ReservationStatus): string {
  return STATUS_STYLES[status].text;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const palette = STATUS_STYLES[status];

  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: palette.bg, borderColor: palette.border },
      ]}>
      <Text style={[styles.label, { color: palette.text }]}>{palette.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
  },
});
