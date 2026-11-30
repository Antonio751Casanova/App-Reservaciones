import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/ScreenHeader';
import { getStatusColor, StatusBadge } from '@/components/StatusBadge';
import { useAdminController } from '@/hooks/useAdminController';
import { useAuthController } from '@/hooks/useAuthController';
import { type ReservationModel } from '@/models/ReservationModel';
import { Colors } from '@/theme/colors';
import { confirmAction } from '@/utils/alerts';

/**
 * Panel de Reservaciones Recibidas del Administrador (`src/app/(admin)/reservations.tsx`)
 *
 * Tarjetas en Blanco Neblina (`#EEF1F5`) con borde lateral de estado,
 * bloques visuales de Servicio, Cliente, Fecha + Hora + Tarifa en una fila
 * y acciones directas (`Confirmar`, `Finalizar`, `Cancelar`).
 */

type AdminFilter = 'todas' | 'pendiente' | 'confirmada' | 'historial';

export default function AdminReservationsScreen() {
  const { logout } = useAuthController();
  const {
    establishmentState,
    reservationState,
    notificationState,
    loadAdminEstablishment,
    loadEstablishmentReservations,
    confirmReservation,
    cancelReservation,
    finalizeReservation,
    connectEstablishmentRealtime,
  } = useAdminController();

  const establishment = establishmentState.adminEstablishment;
  const [filter, setFilter] = useState<AdminFilter>('todas');

  useFocusEffect(
    useCallback(() => {
      if (!establishment) {
        loadAdminEstablishment();
      } else {
        connectEstablishmentRealtime(establishment.id);
        loadEstablishmentReservations(establishment.id);
      }
    }, [
      establishment,
      loadAdminEstablishment,
      loadEstablishmentReservations,
      connectEstablishmentRealtime,
    ]),
  );

  const counts = useMemo(() => {
    const all = reservationState.reservations;
    return {
      todas: all.length,
      pendiente: all.filter((r) => r.status === 'pendiente').length,
      confirmada: all.filter((r) => r.status === 'confirmada').length,
      historial: all.filter(
        (r) => r.status === 'cancelada' || r.status === 'finalizada',
      ).length,
    };
  }, [reservationState.reservations]);

  const filteredReservations = useMemo(() => {
    if (filter === 'pendiente') {
      return reservationState.reservations.filter((r) => r.status === 'pendiente');
    }
    if (filter === 'confirmada') {
      return reservationState.reservations.filter((r) => r.status === 'confirmada');
    }
    if (filter === 'historial') {
      return reservationState.reservations.filter(
        (r) => r.status === 'cancelada' || r.status === 'finalizada',
      );
    }
    return reservationState.reservations;
  }, [reservationState.reservations, filter]);

  const handleConfirm = (reservationId: string) => {
    confirmAction({
      title: 'Confirmar cita',
      message: '¿Confirmar esta reservación?',
      confirmText: 'Confirmar',
      onConfirm: () => confirmReservation(reservationId),
    });
  };

  const handleFinalize = (reservationId: string) => {
    confirmAction({
      title: 'Finalizar cita',
      message: '¿Marcar esta cita como finalizada?',
      confirmText: 'Finalizar',
      onConfirm: () => finalizeReservation(reservationId),
    });
  };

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
      message: '¿Deseas cerrar tu sesión?',
      confirmText: 'Salir',
      destructive: true,
      onConfirm: logout,
    });
  };

  const isLoading = reservationState.status === 'loading';

  const filterTabs: { key: AdminFilter; label: string; count: number }[] = [
    { key: 'todas', label: 'Todas', count: counts.todas },
    { key: 'pendiente', label: 'Pendientes', count: counts.pendiente },
    { key: 'confirmada', label: 'Confirmadas', count: counts.confirmada },
    { key: 'historial', label: 'Historial', count: counts.historial },
  ];

  const renderReservationCard = ({ item }: { item: ReservationModel }) => {
    const statusColor = getStatusColor(item.status);

    return (
      <View style={[styles.card, { borderLeftColor: statusColor }]}>
        <View style={styles.cardHeader}>
          <View style={styles.cardTitleBlock}>
            <Text style={styles.serviceName} numberOfLines={1}>
              {item.service_name ?? 'Servicio'}
            </Text>
            <View style={styles.clientRow}>
              <Ionicons name="person-outline" size={14} color={Colors.textMutedOnLight} />
              <Text style={styles.clientLabel} numberOfLines={1}>
                {item.client_name ?? 'Cliente'}
                {item.client_email ? ` · ${item.client_email}` : ''}
              </Text>
            </View>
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

        {(item.canBeConfirmedByAdmin() ||
          item.canBeFinalizedByAdmin() ||
          item.canBeCancelledByAdmin()) && (
          <View style={styles.actionsRow}>
            {item.canBeConfirmedByAdmin() ? (
              <Pressable
                style={styles.confirmBtn}
                onPress={() => handleConfirm(item.id)}
                disabled={isLoading}>
                <Ionicons
                  name="checkmark-circle-outline"
                  size={16}
                  color={Colors.success}
                />
                <Text style={styles.confirmBtnText}>Confirmar</Text>
              </Pressable>
            ) : null}

            {item.canBeFinalizedByAdmin() ? (
              <Pressable
                style={styles.finalizeBtn}
                onPress={() => handleFinalize(item.id)}
                disabled={isLoading}>
                <Ionicons name="checkmark-done-outline" size={16} color={Colors.accent} />
                <Text style={styles.finalizeBtnText}>Finalizar</Text>
              </Pressable>
            ) : null}

            {item.canBeCancelledByAdmin() ? (
              <Pressable
                style={styles.cancelBtn}
                onPress={() => handleCancel(item.id)}
                disabled={isLoading}>
                <Ionicons name="close-circle-outline" size={16} color={Colors.danger} />
                <Text style={styles.cancelBtnText}>Cancelar</Text>
              </Pressable>
            ) : null}
          </View>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <FlatList
        data={establishment ? filteredReservations : []}
        keyExtractor={(item) => item.id}
        renderItem={renderReservationCard}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={() => {
              if (establishment) {
                loadEstablishmentReservations(establishment.id);
              } else {
                loadAdminEstablishment();
              }
            }}
            tintColor={Colors.accent}
            colors={[Colors.accent]}
          />
        }
        ListHeaderComponent={
          <View style={styles.headerContainer}>
            <ScreenHeader
              title="Citas"
              subtitle={establishment ? establishment.name : 'Sin negocio'}
              statusOnline={notificationState.connected}
              onLogout={handleLogout}
            />

            {!establishment ? (
              <View style={styles.emptyCard}>
                <Ionicons
                  name="business-outline"
                  size={28}
                  color={Colors.textMutedOnLight}
                />
                <Text style={styles.emptyTitle}>Sin establecimiento</Text>
                <Pressable
                  style={styles.goBusinessBtn}
                  onPress={() => router.push('/(admin)')}>
                  <Text style={styles.goBusinessText}>Configurar negocio</Text>
                </Pressable>
              </View>
            ) : (
              <>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.filterRow}>
                  {filterTabs.map((tab) => {
                    const active = filter === tab.key;
                    return (
                      <Pressable
                        key={tab.key}
                        style={[styles.filterChip, active && styles.filterChipActive]}
                        onPress={() => setFilter(tab.key)}>
                        <Text
                          style={[
                            styles.filterChipText,
                            active && styles.filterChipTextActive,
                          ]}>
                          {tab.label} ({tab.count})
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>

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
              </>
            )}
          </View>
        }
        ListEmptyComponent={
          establishment && !isLoading ? (
            <View style={styles.emptyCard}>
              <Ionicons
                name="calendar-outline"
                size={28}
                color={Colors.textMutedOnLight}
              />
              <Text style={styles.emptyTitle}>Sin reservaciones</Text>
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
  filterRow: {
    gap: 8,
    paddingVertical: 2,
  },
  filterChip: {
    backgroundColor: Colors.surfaceDark,
    borderWidth: 1,
    borderColor: Colors.borderDark,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  filterChipActive: {
    backgroundColor: Colors.accent,
    borderColor: Colors.accent,
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  filterChipTextActive: {
    color: Colors.accentText,
  },
  card: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    borderLeftWidth: 4,
    gap: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  cardTitleBlock: {
    flex: 1,
    gap: 4,
  },
  serviceName: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.textOnLight,
  },
  clientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  clientLabel: {
    flex: 1,
    fontSize: 13,
    color: Colors.textMutedOnLight,
    fontWeight: '600',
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
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 10,
  },
  confirmBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    height: 39,
    backgroundColor: Colors.successBg,
    borderColor: Colors.successBorder,
    borderWidth: 1,
    borderRadius: 10,
  },
  confirmBtnText: {
    color: Colors.success,
    fontWeight: '800',
    fontSize: 12,
  },
  finalizeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    height: 39,
    backgroundColor: Colors.accentMuted,
    borderColor: Colors.accentBorder,
    borderWidth: 1,
    borderRadius: 10,
  },
  finalizeBtnText: {
    color: Colors.accent,
    fontWeight: '800',
    fontSize: 12,
  },
  cancelBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    height: 39,
    backgroundColor: Colors.dangerBg,
    borderColor: Colors.dangerBorder,
    borderWidth: 1,
    borderRadius: 10,
  },
  cancelBtnText: {
    color: Colors.danger,
    fontWeight: '800',
    fontSize: 12,
  },
  emptyCard: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    gap: 10,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textOnLight,
  },
  goBusinessBtn: {
    backgroundColor: Colors.accent,
    borderRadius: 10,
    paddingHorizontal: 16,
    height: 40,
    justifyContent: 'center',
  },
  goBusinessText: {
    color: Colors.accentText,
    fontWeight: '700',
    fontSize: 13,
  },
  loadingBox: {
    padding: 28,
    alignItems: 'center',
    gap: 8,
  },
  loadingText: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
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
});
