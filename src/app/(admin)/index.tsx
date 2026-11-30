import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/ScreenHeader';
import { useAdminController } from '@/hooks/useAdminController';
import { useAuthController } from '@/hooks/useAuthController';
import { Colors } from '@/theme/colors';
import { confirmAction } from '@/utils/alerts';

/**
 * Panel Principal del Administrador (`src/app/(admin)/index.tsx`)
 *
 * Interfaz minimalista sin párrafos descriptivos: tarjeta en Blanco Neblina
 * (`#EEF1F5`), inputs elevados en `#FFFFFF` y selectores táctiles de horario
 * en intervalos de 30 minutos (`07:00` - `22:00`).
 */

function generateHalfHourOptions(): string[] {
  const options: string[] = [];
  for (let hour = 7; hour <= 22; hour += 1) {
    const hh = String(hour).padStart(2, '0');
    options.push(`${hh}:00`);
    if (hour < 22) {
      options.push(`${hh}:30`);
    }
  }
  return options;
}

const TIME_OPTIONS = generateHalfHourOptions();

type PickerTarget = 'open' | 'close' | null;

export default function AdminEstablishmentScreen() {
  const { user, logout } = useAuthController();
  const {
    establishmentState,
    notificationState,
    loadAdminEstablishment,
    saveEstablishment,
    connectEstablishmentRealtime,
    clearEstablishmentMessages,
  } = useAdminController();

  const existing = establishmentState.adminEstablishment;

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [openTime, setOpenTime] = useState('09:00');
  const [closeTime, setCloseTime] = useState('18:00');
  const [pickerTarget, setPickerTarget] = useState<PickerTarget>(null);

  useEffect(() => {
    loadAdminEstablishment();
    return () => {
      clearEstablishmentMessages();
    };
  }, [loadAdminEstablishment, clearEstablishmentMessages]);

  useEffect(() => {
    if (existing) {
      setName(existing.name);
      setDescription(existing.description);
      setAddress(existing.address);
      setOpenTime(existing.open_time);
      setCloseTime(existing.close_time);
      connectEstablishmentRealtime(existing.id);
    }
  }, [existing, connectEstablishmentRealtime]);

  const handleSave = () => {
    saveEstablishment({
      id: existing?.id,
      name,
      description,
      address,
      openTime,
      closeTime,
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

  const handleSelectTime = (selected: string) => {
    if (pickerTarget === 'open') {
      setOpenTime(selected);
    } else if (pickerTarget === 'close') {
      setCloseTime(selected);
    }
    setPickerTarget(null);
  };

  const isLoading = establishmentState.status === 'loading';
  const isSaving = establishmentState.status === 'saving';
  const activeTimeValue = pickerTarget === 'open' ? openTime : closeTime;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl
              refreshing={isLoading}
              onRefresh={loadAdminEstablishment}
              tintColor={Colors.accent}
              colors={[Colors.accent]}
            />
          }>
          <View style={styles.container}>
            <ScreenHeader
              title="Mi Negocio"
              subtitle={user?.full_name ?? 'Admin'}
              statusOnline={notificationState.connected}
              onLogout={handleLogout}
            />

            {isLoading && !existing ? (
              <View style={styles.loadingBox}>
                <ActivityIndicator size="large" color={Colors.accent} />
                <Text style={styles.loadingText}>Cargando...</Text>
              </View>
            ) : null}

            <View style={styles.card}>
              <View style={styles.cardTitleRow}>
                <Text style={styles.cardTitle}>
                  {existing ? 'Datos del negocio' : 'Registrar negocio'}
                </Text>
                {existing ? (
                  <View style={styles.activeBadge}>
                    <Ionicons
                      name="checkmark-circle-outline"
                      size={14}
                      color={Colors.success}
                    />
                    <Text style={styles.activeBadgeText}>Activo</Text>
                  </View>
                ) : null}
              </View>

              {establishmentState.errorMessage ? (
                <View style={styles.errorBox}>
                  <Ionicons name="alert-circle-outline" size={18} color={Colors.danger} />
                  <Text style={styles.errorText}>{establishmentState.errorMessage}</Text>
                </View>
              ) : null}

              {establishmentState.successMessage ? (
                <View style={styles.successBox}>
                  <Ionicons
                    name="checkmark-circle-outline"
                    size={18}
                    color={Colors.success}
                  />
                  <Text style={styles.successText}>
                    {establishmentState.successMessage}
                  </Text>
                </View>
              ) : null}

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Nombre</Text>
                <View style={styles.inputWrapper}>
                  <Ionicons
                    name="business-outline"
                    size={17}
                    color={Colors.textSecondary}
                  />
                  <TextInput
                    style={styles.input}
                    placeholder="Barbería Central"
                    placeholderTextColor={Colors.textSecondary}
                    value={name}
                    onChangeText={setName}
                    editable={!isSaving}
                  />
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Descripción</Text>
                <TextInput
                  style={styles.textArea}
                  placeholder="Especialidad del negocio"
                  placeholderTextColor={Colors.textSecondary}
                  multiline
                  numberOfLines={2}
                  value={description}
                  onChangeText={setDescription}
                  editable={!isSaving}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Dirección</Text>
                <View style={styles.inputWrapper}>
                  <Ionicons
                    name="location-outline"
                    size={17}
                    color={Colors.textSecondary}
                  />
                  <TextInput
                    style={styles.input}
                    placeholder="Av. Reforma #120"
                    placeholderTextColor={Colors.textSecondary}
                    value={address}
                    onChangeText={setAddress}
                    editable={!isSaving}
                  />
                </View>
              </View>

              <View style={styles.hoursRow}>
                <View style={styles.hourField}>
                  <Text style={styles.label}>Apertura</Text>
                  <Pressable
                    style={styles.timeSelector}
                    onPress={() => setPickerTarget('open')}
                    disabled={isSaving}>
                    <Ionicons name="time-outline" size={18} color={Colors.accent} />
                    <Text style={styles.timeSelectorText}>{openTime}</Text>
                    <Ionicons
                      name="chevron-down-outline"
                      size={16}
                      color={Colors.textSecondary}
                    />
                  </Pressable>
                </View>

                <View style={styles.hourField}>
                  <Text style={styles.label}>Cierre</Text>
                  <Pressable
                    style={styles.timeSelector}
                    onPress={() => setPickerTarget('close')}
                    disabled={isSaving}>
                    <Ionicons name="time-outline" size={18} color={Colors.accent} />
                    <Text style={styles.timeSelectorText}>{closeTime}</Text>
                    <Ionicons
                      name="chevron-down-outline"
                      size={16}
                      color={Colors.textSecondary}
                    />
                  </Pressable>
                </View>
              </View>

              <Pressable
                style={({ pressed }) => [
                  styles.primaryButton,
                  isSaving && styles.buttonDisabled,
                  pressed && styles.buttonPressed,
                ]}
                onPress={handleSave}
                disabled={isSaving}>
                {isSaving ? (
                  <ActivityIndicator color={Colors.accentText} />
                ) : (
                  <Text style={styles.primaryButtonText}>
                    {existing ? 'Guardar cambios' : 'Registrar negocio'}
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Selector táctil de horarios (07:00 - 22:00 en pasos de 30 min) */}
      <Modal
        visible={pickerTarget !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setPickerTarget(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {pickerTarget === 'open' ? 'Hora de apertura' : 'Hora de cierre'}
              </Text>
              <Pressable onPress={() => setPickerTarget(null)} hitSlop={8}>
                <Ionicons name="close-outline" size={24} color={Colors.textOnLight} />
              </Pressable>
            </View>

            <ScrollView contentContainerStyle={styles.timeGrid}>
              {TIME_OPTIONS.map((slot) => {
                const selected = slot === activeTimeValue;
                return (
                  <Pressable
                    key={slot}
                    style={[styles.timeChip, selected && styles.timeChipSelected]}
                    onPress={() => handleSelectTime(slot)}>
                    <Text
                      style={[
                        styles.timeChipText,
                        selected && styles.timeChipTextSelected,
                      ]}>
                      {slot}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  container: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    gap: 16,
  },
  card: {
    backgroundColor: Colors.card,
    borderRadius: 18,
    padding: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 14,
  },
  cardTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  cardTitle: {
    flex: 1,
    fontSize: 19,
    fontWeight: '800',
    color: Colors.textOnLight,
  },
  activeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.successBg,
    borderColor: Colors.successBorder,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  activeBadgeText: {
    color: Colors.success,
    fontSize: 12,
    fontWeight: '700',
  },
  fieldGroup: {
    gap: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textOnLight,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.input,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  input: {
    flex: 1,
    paddingVertical: 11,
    fontSize: 15,
    color: Colors.textOnLight,
  },
  textArea: {
    backgroundColor: Colors.input,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    color: Colors.textOnLight,
    minHeight: 72,
    textAlignVertical: 'top',
  },
  hoursRow: {
    flexDirection: 'row',
    gap: 12,
  },
  hourField: {
    flex: 1,
    gap: 6,
  },
  timeSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.input,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 46,
  },
  timeSelectorText: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.textOnLight,
  },
  primaryButton: {
    backgroundColor: Colors.accent,
    borderRadius: 12,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonPressed: {
    opacity: 0.88,
  },
  primaryButtonText: {
    color: Colors.accentText,
    fontSize: 15,
    fontWeight: '800',
  },
  loadingBox: {
    padding: 24,
    alignItems: 'center',
    gap: 8,
  },
  loadingText: {
    fontSize: 13,
    color: Colors.textSecondary,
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
  modalOverlay: {
    flex: 1,
    backgroundColor: Colors.backdrop,
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '72%',
    alignSelf: 'center',
    backgroundColor: Colors.card,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 14,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.textOnLight,
  },
  timeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingBottom: 6,
  },
  timeChip: {
    width: '31%',
    backgroundColor: Colors.input,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
  },
  timeChipSelected: {
    backgroundColor: Colors.accent,
    borderColor: Colors.accent,
  },
  timeChipText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textOnLight,
  },
  timeChipTextSelected: {
    color: Colors.accentText,
  },
});
