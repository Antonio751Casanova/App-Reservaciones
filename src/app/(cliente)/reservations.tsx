import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/ScreenHeader';
import { getStatusColor, StatusBadge } from '@/components/StatusBadge';
import { useAuthController } from '@/hooks/useAuthController';
import { useClientController } from '@/hooks/useClientController';
import { type ReservationModel } from '@/models/ReservationModel';
import { Colors } from '@/theme/colors';
import { confirmAction } from '@/utils/alerts';

/**
 * Pantalla Mis Citas del Cliente (`src/app/(cliente)/reservations.tsx`)
 *
 * Pestañas limpias (`Próximas`, `Historial`), banner discreto para alertas en
 * tiempo real y tarjetas en Blanco Neblina (`#EEF1F5`) con estado visual claro.
 */

type ClientTab = 'proximas' | 'historial';

export default function ClientReservationsScreen() {
  const { logout } = useAuthController();
  const {
    reservationState,
    notificationState,
    loadMyReservations,
    cancelReservation,
    markNotificationsRead,
  } = useClientController();

  const [activeTab, setActiveTab] = useState<ClientTab>('proximas');

  useFocusEffect(
    useCallback(() => {
      loadMyReservations();
      markNotificationsRead();
    }, [loadMyReservations, markNotificationsRead]),
  );

  const upcomingReservations = useMemo(
    () => reservationState.reservations.filter((item) => item.isActive()),
    [reservationState.reservations],
  );

  const historyReservations = useMemo(
    () => reservationState.reservations.filter((item) => !item.isActive()),
    [reservationState.reservations],
  );

  const displayedReservations =
    activeTab === 'proximas' ? upcomingReservations : historyReservations;

  const handleCancel = (reservationId: string) => {
    confirmAction({
      title: 'Cancelar cita',
      message: '¿Cancelar esta reservación?',
      confirmText: 'Cancelar',
      destructive: true,
      onConfirm: () => cancelReservation(reservationId),
    });
  };

  const handleLogout = () => {
    confirmAction({
      title: 'Cerrar sesión',
      message: '¿Deseas salir de tu cuenta?',
      confirmText: 'Salir',
      destructive: true,
      onConfirm: logout,
    });
  };

  const isLoading = reservationState.status === 'loading';
  const latestAlert = notificationState.history[0] ?? null;

  const renderReservationCard = ({ item }: { item: ReservationModel }) => {
    const statusColor = getStatusColor(item.status);

    return (
      <View style={[styles.card, { borderLeftColor: statusColor }]}>
        <View style={styles.cardHeader}>
          <View style={styles.cardTitleBlock}>
            <Text style={styles.serviceName} numberOfLines={1}>
              {item.service_name ?? 'Servicio'}
            </Text>
            <Text style={styles.establishmentName} numberOfLines={1}>
              {item.establishment_name ?? 'Establecimiento'}
            </Text>
          </View>
          <StatusBadge status={item.status} />
        </View>

        <View style={styles.inlineDetailsRow}>
          <View style={styles.detailChip}>
            <Ionicons
              name="calendar-clear-outline"
              size={14}
              color={Colors.textOnLight}
            />
            <Text style={styles.detailChipText}>{item.reservation_date}</Text>
          </View>

          <View style={styles.detailChip}>
            <Ionicons name="time-outline" size={14} color={Colors.textOnLight} />
            <Text style={styles.detailChipText}>
              {item.start_time} - {item.end_time}
            </Text>
          </View>

          {typeof item.service_price === 'number' ? (
            <View style={styles.detailChip}>
              <Ionicons name="cash-outline" size={14} color={Colors.accent} />
              <Text style={styles.detailPriceText}>
                ${item.service_price.toFixed(2)}
              </Text>
            </View>
          ) : null}
        </View>

        {item.establishment_address ? (
          <View style={styles.addressRow}>
            <Ionicons
              name="location-outline"
              size={14}
              color={Colors.textMutedOnLight}
            />
            <Text style={styles.addressText} numberOfLines={1}>
              {item.establishment_address}
            </Text>
          </View>
        ) : null}

        {item.canBeCancelledByClient() ? (
          <Pressable
            style={styles.cancelButton}
            onPress={() => handleCancel(item.id)}
            disabled={isLoading}>
            <Ionicons name="close-circle-outline" size={16} color={Colors.danger} />
            <Text style={styles.cancelButtonText}>Cancelar cita</Text>
          </Pressable>
        ) : null}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <FlatList
        data={displayedReservations}
        keyExtractor={(item) => item.id}
        renderItem={renderReservationCard}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={loadMyReservations}
            tintColor={Colors.accent}
            colors={[Colors.accent]}
          />
        }
        ListHeaderComponent={
          <View style={styles.headerContainer}>
            <ScreenHeader
              title="Mis Citas"
              statusOnline={notificationState.connected}
              onLogout={handleLogout}
            />

            {/* Pestañas Próximas / Historial */}
            <View style={styles.tabsRow}>
              <Pressable
                style={[styles.tabPill, activeTab === 'proximas' && styles.tabPillActive]}
                onPress={() => setActiveTab('proximas')}>
                <Text
                  style={[
                    styles.tabPillText,
                    activeTab === 'proximas' && styles.tabPillTextActive,
                  ]}>
                  Próximas ({upcomingReservations.length})
                </Text>
              </Pressable>

              <Pressable
                style={[styles.tabPill, activeTab === 'historial' && styles.tabPillActive]}
                onPress={() => setActiveTab('historial')}>
                <Text
                  style={[
                    styles.tabPillText,
                    activeTab === 'historial' && styles.tabPillTextActive,
                  ]}>
                  Historial ({historyReservations.length})
                </Text>
              </Pressable>
            </View>

            {/* Banner discreto de notificación en tiempo real */}
            {latestAlert ? (
              <View style={styles.discreetAlert}>
                <Ionicons
                  name="notifications-outline"
                  size={16}
                  color={Colors.accent}
                />
                <Text style={styles.discreetAlertText} numberOfLines={1}>
                  {latestAlert.title}: {latestAlert.message}
                </Text>
              </View>
            ) : null}

            {reservationState.actionMessage ? (
              <View style={styles.successBox}>
                <Ionicons
                  name="checkmark-circle-outline"
                  size={18}
                  color={Colors.success}
                />
                <Text style={styles.successText}>{reservationState.actionMessage}</Text>
              </View>
            ) : null}

            {reservationState.errorMessage ? (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle-outline" size={18} color={Colors.danger} />
                <Text style={styles.errorText}>{reservationState.errorMessage}</Text>
              </View>
            ) : null}

            {isLoading && reservationState.reservations.length === 0 ? (
              <View style={styles.loadingBox}>
                <ActivityIndicator size="large" color={Colors.accent} />
                <Text style={styles.loadingText}>Cargando...</Text>
              </View>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          !isLoading ? (
            <View style={styles.emptyCard}>
              <Ionicons
                name="calendar-outline"
                size={28}
                color={Colors.textMutedOnLight}
              />
              <Text style={styles.emptyTitle}>
                {activeTab === 'proximas'
                  ? 'Sin citas próximas'
                  : 'Sin historial'}
              </Text>
            </View>
          ) : undefined
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  listContent: {
    padding: 16,
    paddingBottom: 28,
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    gap: 14,
  },
  headerContainer: {
    gap: 14,
  },
  tabsRow: {
    flexDirection: 'row',
    backgroundColor: Colors.surfaceDark,
    borderRadius: 12,
    padding: 4,
    borderWidth: 1,
    borderColor: Colors.borderDark,
    gap: 4,
  },
  tabPill: {
    flex: 1,
    borderRadius: 9,
    paddingVertical: 9,
    alignItems: 'center',
  },
  tabPillActive: {
    backgroundColor: Colors.accent,
  },
  tabPillText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  tabPillTextActive: {
    color: Colors.accentText,
  },
  discreetAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.surfaceDark,
    borderColor: Colors.borderDark,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  discreetAlertText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  card: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    borderLeftWidth: 4,
    gap: 10,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  cardTitleBlock: {
    flex: 1,
    gap: 2,
  },
  serviceName: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.textOnLight,
  },
  establishmentName: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.accent,
  },
  inlineDetailsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  detailChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.input,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  detailChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textOnLight,
  },
  detailPriceText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.accent,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  addressText: {
    flex: 1,
    fontSize: 12,
    color: Colors.textMutedOnLight,
    fontWeight: '500',
  },
  cancelButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 39,
    backgroundColor: Colors.dangerBg,
    borderColor: Colors.dangerBorder,
    borderWidth: 1,
    borderRadius: 10,
    marginTop: 2,
  },
  cancelButtonText: {
    color: Colors.danger,
    fontSize: 13,
    fontWeight: '800',
  },
  loadingBox: {
    padding: 32,
    alignItems: 'center',
    gap: 10,
  },
  loadingText: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  emptyCard: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textOnLight,
  },
  successBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.successBg,
    borderColor: Colors.successBorder,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  successText: {
    flex: 1,
    color: Colors.success,
    fontSize: 13,
    fontWeight: '700',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.dangerBg,
    borderColor: Colors.dangerBorder,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  errorText: {
    flex: 1,
    color: Colors.danger,
    fontSize: 13,
    fontWeight: '600',
  },
});
