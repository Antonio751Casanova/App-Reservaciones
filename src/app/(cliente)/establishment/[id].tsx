import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { useClientController } from '@/hooks/useClientController';
import { ReservationModel, type TimeSlot } from '@/models/ReservationModel';
import { Colors } from '@/theme/colors';
import { confirmAction } from '@/utils/alerts';

/**
 * Detalle de Establecimiento y Reserva Visual (`src/app/(cliente)/establishment/[id].tsx`)
 *
 * Flujo en 3 bloques numerados (`1. Servicio`, `2. Fecha`, `3. Horario`) con
 * selector horizontal de los próximos 14 días, cuadrícula táctil de horarios y
 * barra inferior fija con resumen y CTA `Confirmar cita`.
 */

interface DateOption {
  weekday: string;
  dayNumber: string;
  value: string;
}

function buildNextDays(count: number): DateOption[] {
  const days: DateOption[] = [];
  const base = new Date();
  const weekdays = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

  for (let i = 0; i < count; i += 1) {
    const candidate = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
    const value = ReservationModel.getTodayDateString(candidate);
    days.push({
      weekday: i === 0 ? 'Hoy' : weekdays[candidate.getDay()],
      dayNumber: String(candidate.getDate()),
      value,
    });
  }

  return days;
}

export default function EstablishmentDetailScreen() {
  const insets = useSafeAreaInsets();
  const { id, serviceId: rawServiceId } = useLocalSearchParams<{
    id: string;
    serviceId?: string;
  }>();
  const establishmentId = Array.isArray(id) ? (id[0] ?? '') : (id ?? '');
  const preselectedServiceId = Array.isArray(rawServiceId)
    ? (rawServiceId[0] ?? '')
    : (rawServiceId ?? '');

  const {
    establishmentState,
    serviceState,
    reservationState,
    loadEstablishmentDetail,
    loadAvailableSlots,
    createReservation,
    clearReservationFeedback,
  } = useClientController();

  const [selectedServiceId, setSelectedServiceId] = useState<string>(preselectedServiceId);
  const [selectedDate, setSelectedDate] = useState<string>(() =>
    ReservationModel.getTodayDateString(),
  );
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);

  const dateOptions = useMemo(() => buildNextDays(14), []);

  useEffect(() => {
    if (establishmentId) {
      loadEstablishmentDetail(establishmentId);
    }
    return () => {
      clearReservationFeedback();
    };
  }, [establishmentId, loadEstablishmentDetail, clearReservationFeedback]);

  useEffect(() => {
    if (preselectedServiceId) {
      setSelectedServiceId(preselectedServiceId);
    }
  }, [preselectedServiceId]);

  const establishmentServices = useMemo(
    () => serviceState.services.filter((svc) => svc.establishment_id === establishmentId),
    [serviceState.services, establishmentId],
  );

  useEffect(() => {
    if (establishmentServices.length === 0) {
      if (selectedServiceId) {
        setSelectedServiceId('');
      }
      return;
    }
    const stillExists = establishmentServices.some((svc) => svc.id === selectedServiceId);
    if (!stillExists) {
      setSelectedServiceId(establishmentServices[0].id);
    }
  }, [establishmentServices, selectedServiceId]);

  const isSelectedServiceValid = useMemo(
    () =>
      Boolean(
        selectedServiceId &&
          establishmentServices.some((svc) => svc.id === selectedServiceId),
      ),
    [establishmentServices, selectedServiceId],
  );

  useEffect(() => {
    if (
      establishmentId &&
      selectedServiceId &&
      isSelectedServiceValid &&
      ReservationModel.isValidDateFormat(selectedDate)
    ) {
      setSelectedSlot(null);
      loadAvailableSlots({
        establishmentId,
        serviceId: selectedServiceId,
        reservationDate: selectedDate,
      });
    }
  }, [
    establishmentId,
    selectedServiceId,
    selectedDate,
    isSelectedServiceValid,
    loadAvailableSlots,
  ]);

  const establishment = useMemo(() => {
    if (establishmentState.selectedEstablishment?.id === establishmentId) {
      return establishmentState.selectedEstablishment;
    }
    return (
      establishmentState.establishments.find((item) => item.id === establishmentId) ?? null
    );
  }, [
    establishmentState.selectedEstablishment,
    establishmentState.establishments,
    establishmentId,
  ]);

  const selectedService = useMemo(
    () => establishmentServices.find((item) => item.id === selectedServiceId) ?? null,
    [establishmentServices, selectedServiceId],
  );

  const handleConfirmBooking = () => {
    if (!establishmentId || !selectedService || !selectedSlot) {
      return;
    }
    confirmAction({
      title: 'Confirmar cita',
      message: `${selectedService.name} · ${selectedDate} · ${selectedSlot.startTime} (${selectedService.getFormattedPrice()})`,
      confirmText: 'Confirmar cita',
      onConfirm: () => {
        createReservation({
          establishmentId,
          serviceId: selectedService.id,
          reservationDate: selectedDate,
          startTime: selectedSlot.startTime,
        });
        setSelectedSlot(null);
      },
    });
  };

  const isLoadingMeta =
    establishmentState.status === 'loading' || serviceState.status === 'loading';
  const isLoadingSlots = reservationState.status === 'loading';

  const getSlotReasonLabel = (reason?: TimeSlot['reason']) => {
    switch (reason) {
      case 'pasado':
        return 'Pasado';
      case 'ocupado':
        return 'Ocupado';
      case 'fuera_horario':
        return 'Cerrado';
      default:
        return 'No disp.';
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: 120 + insets.bottom },
        ]}>
        <View style={styles.container}>
          {/* Barra superior */}
          <View style={styles.navBar}>
            <Pressable
              style={styles.navBtn}
              onPress={() =>
                router.canGoBack() ? router.back() : router.replace('/(cliente)')
              }>
              <Ionicons name="arrow-back-outline" size={18} color={Colors.textPrimary} />
              <Text style={styles.navBtnText}>Volver</Text>
            </Pressable>

            <Pressable
              style={styles.navBtnAccent}
              onPress={() => router.push('/(cliente)/reservations')}>
              <Ionicons name="calendar-outline" size={16} color={Colors.accent} />
              <Text style={styles.navBtnAccentText}>Mis citas</Text>
            </Pressable>
          </View>

          {isLoadingMeta && !establishment ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="large" color={Colors.accent} />
              <Text style={styles.loadingText}>Cargando...</Text>
            </View>
          ) : null}

          {establishment ? (
            <View style={styles.heroCard}>
              <View style={styles.heroHeader}>
                <Text style={styles.heroTitle}>{establishment.name}</Text>
                <View style={styles.schedulePill}>
                  <Ionicons name="time-outline" size={13} color={Colors.textOnLight} />
                  <Text style={styles.schedulePillText}>
                    {establishment.getFormattedSchedule()}
                  </Text>
                </View>
              </View>
              <View style={styles.heroMetaRow}>
                <Ionicons
                  name="location-outline"
                  size={15}
                  color={Colors.textMutedOnLight}
                />
                <Text style={styles.heroAddress}>{establishment.address}</Text>
              </View>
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
              <Pressable onPress={() => router.push('/(cliente)/reservations')}>
                <Text style={styles.viewAppointmentsText}>Ver citas</Text>
              </Pressable>
            </View>
          ) : null}

          {reservationState.errorMessage ? (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle-outline" size={18} color={Colors.danger} />
              <Text style={styles.errorText}>{reservationState.errorMessage}</Text>
            </View>
          ) : null}

          {/* 1. Servicio */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>1. Servicio</Text>
            {establishmentServices.length === 0 && !isLoadingMeta ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyText}>Sin servicios disponibles</Text>
              </View>
            ) : (
              establishmentServices.map((service) => {
                const isSelected = service.id === selectedServiceId;
                return (
                  <Pressable
                    key={service.id}
                    style={[styles.serviceCard, isSelected && styles.serviceCardActive]}
                    onPress={() => {
                      clearReservationFeedback();
                      setSelectedServiceId(service.id);
                    }}>
                    <View style={styles.serviceTopRow}>
                      <Text style={styles.serviceTitle} numberOfLines={1}>
                        {service.name}
                      </Text>
                      <View
                        style={[
                          styles.pricePill,
                          isSelected && styles.pricePillActive,
                        ]}>
                        <Text
                          style={[
                            styles.pricePillText,
                            isSelected && styles.pricePillTextActive,
                          ]}>
                          {service.getFormattedPrice()}
                        </Text>
                      </View>
                    </View>
                    <View style={styles.durationRow}>
                      <Ionicons
                        name="time-outline"
                        size={14}
                        color={Colors.textMutedOnLight}
                      />
                      <Text style={styles.serviceMeta}>
                        {service.getFormattedDuration()}
                      </Text>
                    </View>
                  </Pressable>
                );
              })
            )}
          </View>

          {/* 2. Fecha (14 días) */}
          {selectedService ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>2. Fecha</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.daysRow}>
                {dateOptions.map((day) => {
                  const active = selectedDate === day.value;
                  return (
                    <Pressable
                      key={day.value}
                      style={[styles.dayCard, active && styles.dayCardActive]}
                      onPress={() => {
                        clearReservationFeedback();
                        setSelectedDate(day.value);
                      }}>
                      <Text
                        style={[
                          styles.dayWeekday,
                          active && styles.dayTextActive,
                        ]}>
                        {day.weekday}
                      </Text>
                      <Text
                        style={[
                          styles.dayNumber,
                          active && styles.dayTextActive,
                        ]}>
                        {day.dayNumber}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          ) : null}

          {/* 3. Horario */}
          {selectedService ? (
            <View style={styles.section}>
              <View style={styles.slotsHeaderRow}>
                <Text style={styles.sectionTitle}>3. Horario</Text>
                <Pressable
                  style={styles.refreshBtn}
                  onPress={() =>
                    loadAvailableSlots({
                      establishmentId,
                      serviceId: selectedService.id,
                      reservationDate: selectedDate,
                    })
                  }>
                  <Ionicons name="refresh-outline" size={15} color={Colors.accent} />
                  <Text style={styles.refreshSlotsText}>Actualizar</Text>
                </Pressable>
              </View>

              {isLoadingSlots ? (
                <View style={styles.loadingBox}>
                  <ActivityIndicator color={Colors.accent} />
                  <Text style={styles.loadingText}>Consultando horarios...</Text>
                </View>
              ) : reservationState.slots.length === 0 ? (
                <View style={styles.emptyCard}>
                  <Text style={styles.emptyText}>Sin horarios para esta fecha</Text>
                </View>
              ) : (
                <View style={styles.slotsGrid}>
                  {reservationState.slots.map((slot) => {
                    const isPicked = selectedSlot?.startTime === slot.startTime;
                    return (
                      <Pressable
                        key={`${slot.startTime}-${slot.endTime}`}
                        disabled={!slot.available}
                        style={[
                          styles.slotPill,
                          !slot.available && styles.slotPillDisabled,
                          isPicked && styles.slotPillSelected,
                        ]}
                        onPress={() => setSelectedSlot(slot)}>
                        <Text
                          style={[
                            styles.slotTimeText,
                            !slot.available && styles.slotTimeTextDisabled,
                            isPicked && styles.slotTimeTextSelected,
                          ]}>
                          {slot.startTime}
                        </Text>
                        {!slot.available ? (
                          <Text style={styles.slotReasonText}>
                            {getSlotReasonLabel(slot.reason)}
                          </Text>
                        ) : null}
                      </Pressable>
                    );
                  })}
                </View>
              )}
            </View>
          ) : null}
        </View>
      </ScrollView>

      {/* Barra fija inferior de resumen y confirmación */}
      {selectedService ? (
        <View
          style={[
            styles.bottomBar,
            { paddingBottom: Math.max(insets.bottom, 12) },
          ]}>
          <View style={styles.bottomBarContent}>
            <View style={styles.summaryBlock}>
              <Text style={styles.summaryMain} numberOfLines={1}>
                {selectedService.name}
                {selectedSlot ? ` · ${selectedSlot.startTime}` : ''}
              </Text>
              <Text style={styles.summaryPrice}>
                {selectedSlot
                  ? `${selectedDate} · ${selectedService.getFormattedPrice()}`
                  : `Selecciona un horario · ${selectedService.getFormattedPrice()}`}
              </Text>
            </View>

            <Pressable
              style={[
                styles.confirmButton,
                (!selectedSlot || isLoadingSlots) && styles.confirmButtonDisabled,
              ]}
              onPress={handleConfirmBooking}
              disabled={!selectedSlot || isLoadingSlots}>
              {isLoadingSlots ? (
                <ActivityIndicator color={Colors.accentText} size="small" />
              ) : (
                <Text style={styles.confirmButtonText}>Confirmar cita</Text>
              )}
            </Pressable>
          </View>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    padding: 16,
  },
  container: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    gap: 18,
  },
  navBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  navBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.surfaceDark,
    borderWidth: 1,
    borderColor: Colors.borderDark,
    borderRadius: 10,
    paddingHorizontal: 14,
    height: 38,
  },
  navBtnText: {
    color: Colors.textPrimary,
    fontWeight: '700',
    fontSize: 13,
  },
  navBtnAccent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.accentMuted,
    borderWidth: 1,
    borderColor: Colors.accentBorder,
    borderRadius: 10,
    paddingHorizontal: 14,
    height: 38,
  },
  navBtnAccentText: {
    color: Colors.accent,
    fontWeight: '700',
    fontSize: 13,
  },
  heroCard: {
    backgroundColor: Colors.card,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 8,
  },
  heroHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  heroTitle: {
    flex: 1,
    fontSize: 20,
    fontWeight: '800',
    color: Colors.textOnLight,
  },
  schedulePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.input,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  schedulePillText: {
    color: Colors.textOnLight,
    fontSize: 12,
    fontWeight: '700',
  },
  heroMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  heroAddress: {
    flex: 1,
    fontSize: 13,
    color: Colors.textMutedOnLight,
    fontWeight: '600',
  },
  section: {
    gap: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  serviceCard: {
    backgroundColor: Colors.card,
    borderRadius: 14,
    padding: 14,
    borderWidth: 2,
    borderColor: Colors.border,
    gap: 6,
  },
  serviceCardActive: {
    borderColor: Colors.accent,
    backgroundColor: Colors.input,
  },
  serviceTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  serviceTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '800',
    color: Colors.textOnLight,
  },
  pricePill: {
    backgroundColor: Colors.input,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  pricePillActive: {
    backgroundColor: Colors.accent,
    borderColor: Colors.accent,
  },
  pricePillText: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.textOnLight,
  },
  pricePillTextActive: {
    color: Colors.accentText,
  },
  durationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  serviceMeta: {
    fontSize: 12,
    color: Colors.textMutedOnLight,
    fontWeight: '600',
  },
  daysRow: {
    gap: 8,
    paddingVertical: 2,
  },
  dayCard: {
    backgroundColor: Colors.card,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: 14,
    width: 64,
    paddingVertical: 10,
    alignItems: 'center',
    gap: 2,
  },
  dayCardActive: {
    backgroundColor: Colors.accent,
    borderColor: Colors.accent,
  },
  dayWeekday: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textMutedOnLight,
  },
  dayNumber: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.textOnLight,
  },
  dayTextActive: {
    color: Colors.accentText,
  },
  slotsHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  refreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  refreshSlotsText: {
    color: Colors.accent,
    fontSize: 13,
    fontWeight: '700',
  },
  slotsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  slotPill: {
    backgroundColor: Colors.card,
    borderWidth: 1.5,
    borderColor: Colors.textOnLight,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    minWidth: 92,
    alignItems: 'center',
  },
  slotPillDisabled: {
    backgroundColor: Colors.surfaceDark,
    borderColor: Colors.borderDark,
    opacity: 0.55,
  },
  slotPillSelected: {
    backgroundColor: Colors.accent,
    borderColor: Colors.accent,
  },
  slotTimeText: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.textOnLight,
  },
  slotTimeTextDisabled: {
    color: Colors.textSecondary,
    textDecorationLine: 'line-through',
  },
  slotTimeTextSelected: {
    color: Colors.accentText,
  },
  slotReasonText: {
    fontSize: 10,
    color: Colors.textSecondary,
    fontWeight: '600',
    marginTop: 2,
  },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: Colors.surfaceDark,
    borderTopWidth: 1,
    borderTopColor: Colors.borderDark,
    paddingTop: 12,
    paddingHorizontal: 16,
  },
  bottomBarContent: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  summaryBlock: {
    flex: 1,
    gap: 2,
  },
  summaryMain: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  summaryPrice: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  confirmButton: {
    backgroundColor: Colors.accent,
    borderRadius: 12,
    paddingHorizontal: 18,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 136,
  },
  confirmButtonDisabled: {
    opacity: 0.45,
  },
  confirmButtonText: {
    color: Colors.accentText,
    fontSize: 14,
    fontWeight: '800',
  },
  loadingBox: {
    padding: 24,
    alignItems: 'center',
    gap: 8,
  },
  loadingText: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  emptyCard: {
    backgroundColor: Colors.card,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  emptyText: {
    color: Colors.textMutedOnLight,
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  successBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.successBg,
    borderColor: Colors.successBorder,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
  },
  successText: {
    flex: 1,
    color: Colors.textPrimary,
    fontSize: 13,
    fontWeight: '600',
  },
  viewAppointmentsText: {
    color: Colors.success,
    fontSize: 13,
    fontWeight: '800',
    textDecorationLine: 'underline',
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
