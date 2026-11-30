import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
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
import { ServiceModel } from '@/models/ServiceModel';
import { Colors } from '@/theme/colors';
import { confirmAction } from '@/utils/alerts';

/**
 * Pantalla CRUD de Servicios del Administrador (`src/app/(admin)/services.tsx`)
 *
 * Tarjetas en Blanco Neblina (`#EEF1F5`) con nombre a la izquierda, pastilla
 * de precio en Naranja Fundido (`#FF5A1F`) a la derecha, badge de duración y
 * formulario en `Modal` con chips rápidos (`30m`, `45m`, `1h`, `1.5h`, `2h`).
 */

const DURATION_PRESETS: { label: string; value: string }[] = [
  { label: '30m', value: '30' },
  { label: '45m', value: '45' },
  { label: '1h', value: '60' },
  { label: '1.5h', value: '90' },
  { label: '2h', value: '120' },
];

export default function AdminServicesScreen() {
  const { logout } = useAuthController();
  const {
    establishmentState,
    serviceState,
    loadAdminEstablishment,
    loadServices,
    createService,
    updateService,
    deleteService,
    clearServiceMessages,
  } = useAdminController();

  const establishment = establishmentState.adminEstablishment;

  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [durationMinutes, setDurationMinutes] = useState('30');

  useFocusEffect(
    useCallback(() => {
      if (!establishment) {
        loadAdminEstablishment();
      } else {
        loadServices(establishment.id);
      }
      return () => {
        clearServiceMessages();
      };
    }, [establishment, loadAdminEstablishment, loadServices, clearServiceMessages]),
  );

  const resetForm = useCallback(() => {
    setEditingId(null);
    setName('');
    setDescription('');
    setPrice('');
    setDurationMinutes('30');
    setShowForm(false);
  }, []);

  useEffect(() => {
    if (serviceState.status === 'saved') {
      resetForm();
    }
  }, [serviceState.status, resetForm]);

  const openCreateModal = () => {
    clearServiceMessages();
    setEditingId(null);
    setName('');
    setDescription('');
    setPrice('');
    setDurationMinutes('30');
    setShowForm(true);
  };

  const startEdit = (service: ServiceModel) => {
    clearServiceMessages();
    setEditingId(service.id);
    setName(service.name);
    setDescription(service.description);
    setPrice(String(service.price));
    setDurationMinutes(String(service.duration_minutes));
    setShowForm(true);
  };

  const handleSaveService = () => {
    if (!establishment) {
      return;
    }

    const parsedPrice = Number(price);
    const parsedDuration = Number(durationMinutes);

    if (editingId) {
      updateService({
        id: editingId,
        establishmentId: establishment.id,
        name,
        description,
        price: parsedPrice,
        durationMinutes: parsedDuration,
      });
      return;
    }

    createService({
      establishmentId: establishment.id,
      name,
      description,
      price: parsedPrice,
      durationMinutes: parsedDuration,
    });
  };

  const handleDelete = (service: ServiceModel) => {
    confirmAction({
      title: 'Eliminar servicio',
      message: `¿Eliminar "${service.name}"?`,
      confirmText: 'Eliminar',
      destructive: true,
      onConfirm: () => deleteService(service.id),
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

  const isLoading = serviceState.status === 'loading';
  const isSaving = serviceState.status === 'saving';

  const renderServiceCard = ({ item }: { item: ServiceModel }) => (
    <View style={styles.serviceCard}>
      <View style={styles.serviceHeader}>
        <Text style={styles.serviceTitle} numberOfLines={1}>
          {item.name}
        </Text>
        <View style={styles.priceBadge}>
          <Text style={styles.priceBadgeText}>{item.getFormattedPrice()}</Text>
        </View>
      </View>

      {item.description ? (
        <Text style={styles.serviceDesc} numberOfLines={2}>
          {item.description}
        </Text>
      ) : null}

      <View style={styles.durationBadge}>
        <Ionicons name="time-outline" size={14} color={Colors.textOnLight} />
        <Text style={styles.durationText}>{item.getFormattedDuration()}</Text>
      </View>

      <View style={styles.cardActions}>
        <Pressable
          style={styles.editActionBtn}
          onPress={() => startEdit(item)}
          disabled={isSaving}>
          <Ionicons name="create-outline" size={16} color={Colors.textOnLight} />
          <Text style={styles.editActionText}>Editar</Text>
        </Pressable>
        <Pressable
          style={styles.deleteActionBtn}
          onPress={() => handleDelete(item)}
          disabled={isSaving}>
          <Ionicons name="trash-outline" size={16} color={Colors.danger} />
          <Text style={styles.deleteActionText}>Eliminar</Text>
        </Pressable>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <FlatList
        data={establishment ? serviceState.services : []}
        keyExtractor={(item) => item.id}
        renderItem={renderServiceCard}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={() => {
              if (establishment) {
                loadServices(establishment.id);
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
              title="Servicios"
              subtitle={
                establishment
                  ? `${establishment.name} · ${serviceState.services.length}`
                  : 'Sin negocio'
              }
              onLogout={handleLogout}
            />

            {establishment ? (
              <Pressable style={styles.addBannerBtn} onPress={openCreateModal}>
                <Ionicons name="add-circle-outline" size={20} color={Colors.accentText} />
                <Text style={styles.addBannerText}>Nuevo servicio</Text>
              </Pressable>
            ) : null}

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
                {serviceState.errorMessage && !showForm ? (
                  <View style={styles.errorBox}>
                    <Ionicons name="alert-circle-outline" size={18} color={Colors.danger} />
                    <Text style={styles.errorText}>{serviceState.errorMessage}</Text>
                  </View>
                ) : null}

                {serviceState.successMessage ? (
                  <View style={styles.successBox}>
                    <Ionicons
                      name="checkmark-circle-outline"
                      size={18}
                      color={Colors.success}
                    />
                    <Text style={styles.successText}>{serviceState.successMessage}</Text>
                  </View>
                ) : null}

                {isLoading && serviceState.services.length === 0 ? (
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
                name="pricetags-outline"
                size={28}
                color={Colors.textMutedOnLight}
              />
              <Text style={styles.emptyTitle}>Sin servicios</Text>
            </View>
          ) : undefined
        }
      />

      {/* Modal de creación / edición */}
      <Modal
        visible={showForm}
        transparent
        animationType="fade"
        onRequestClose={resetForm}>
        <View style={styles.modalOverlay}>
          <KeyboardAvoidingView
            style={styles.modalKeyboard}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <ScrollView
              contentContainerStyle={styles.modalScroll}
              keyboardShouldPersistTaps="handled">
              <View style={styles.modalCard}>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>
                    {editingId ? 'Editar servicio' : 'Nuevo servicio'}
                  </Text>
                  <Pressable onPress={resetForm} hitSlop={8} disabled={isSaving}>
                    <Ionicons name="close-outline" size={24} color={Colors.textOnLight} />
                  </Pressable>
                </View>

                {serviceState.errorMessage ? (
                  <View style={styles.errorBox}>
                    <Ionicons name="alert-circle-outline" size={18} color={Colors.danger} />
                    <Text style={styles.errorText}>{serviceState.errorMessage}</Text>
                  </View>
                ) : null}

                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Nombre</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Corte clásico"
                    placeholderTextColor={Colors.textSecondary}
                    value={name}
                    onChangeText={setName}
                    editable={!isSaving}
                  />
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Descripción</Text>
                  <TextInput
                    style={[styles.input, styles.textArea]}
                    placeholder="Detalles breves"
                    placeholderTextColor={Colors.textSecondary}
                    multiline
                    numberOfLines={2}
                    value={description}
                    onChangeText={setDescription}
                    editable={!isSaving}
                  />
                </View>

                <View style={styles.rowFields}>
                  <View style={styles.halfField}>
                    <Text style={styles.label}>Precio ($)</Text>
                    <View style={styles.inputWithIcon}>
                      <Ionicons name="cash-outline" size={16} color={Colors.textSecondary} />
                      <TextInput
                        style={styles.inlineInput}
                        placeholder="250"
                        placeholderTextColor={Colors.textSecondary}
                        keyboardType="decimal-pad"
                        value={price}
                        onChangeText={setPrice}
                        editable={!isSaving}
                      />
                    </View>
                  </View>

                  <View style={styles.halfField}>
                    <Text style={styles.label}>Minutos</Text>
                    <View style={styles.inputWithIcon}>
                      <Ionicons name="time-outline" size={16} color={Colors.textSecondary} />
                      <TextInput
                        style={styles.inlineInput}
                        placeholder="45"
                        placeholderTextColor={Colors.textSecondary}
                        keyboardType="number-pad"
                        value={durationMinutes}
                        onChangeText={setDurationMinutes}
                        editable={!isSaving}
                      />
                    </View>
                  </View>
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Duración rápida</Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.durationChipsRow}>
                    {DURATION_PRESETS.map((preset) => {
                      const active = durationMinutes.trim() === preset.value;
                      return (
                        <Pressable
                          key={preset.value}
                          style={[
                            styles.durationChip,
                            active && styles.durationChipActive,
                          ]}
                          onPress={() => setDurationMinutes(preset.value)}
                          disabled={isSaving}>
                          <Text
                            style={[
                              styles.durationChipText,
                              active && styles.durationChipTextActive,
                            ]}>
                            {preset.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                </View>

                <View style={styles.formActions}>
                  <Pressable
                    style={styles.cancelBtn}
                    onPress={resetForm}
                    disabled={isSaving}>
                    <Text style={styles.cancelBtnText}>Cancelar</Text>
                  </Pressable>
                  <Pressable
                    style={[styles.saveBtn, isSaving && styles.buttonDisabled]}
                    onPress={handleSaveService}
                    disabled={isSaving}>
                    {isSaving ? (
                      <ActivityIndicator color={Colors.accentText} />
                    ) : (
                      <Text style={styles.saveBtnText}>
                        {editingId ? 'Guardar' : 'Crear'}
                      </Text>
                    )}
                  </Pressable>
                </View>
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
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
  addBannerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.accent,
    borderRadius: 12,
    height: 44,
  },
  addBannerText: {
    color: Colors.accentText,
    fontWeight: '800',
    fontSize: 14,
  },
  serviceCard: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 10,
  },
  serviceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  serviceTitle: {
    flex: 1,
    fontSize: 17,
    fontWeight: '800',
    color: Colors.textOnLight,
  },
  priceBadge: {
    backgroundColor: Colors.accent,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  priceBadgeText: {
    color: Colors.accentText,
    fontWeight: '800',
    fontSize: 13,
  },
  serviceDesc: {
    fontSize: 13,
    color: Colors.textMutedOnLight,
    lineHeight: 18,
  },
  durationBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.input,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  durationText: {
    fontSize: 12,
    color: Colors.textOnLight,
    fontWeight: '700',
  },
  cardActions: {
    flexDirection: 'row',
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 12,
  },
  editActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 39,
    backgroundColor: Colors.input,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
  },
  editActionText: {
    color: Colors.textOnLight,
    fontWeight: '700',
    fontSize: 13,
  },
  deleteActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 39,
    backgroundColor: Colors.dangerBg,
    borderWidth: 1,
    borderColor: Colors.dangerBorder,
    borderRadius: 10,
  },
  deleteActionText: {
    color: Colors.danger,
    fontWeight: '700',
    fontSize: 13,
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
  modalOverlay: {
    flex: 1,
    backgroundColor: Colors.backdrop,
    justifyContent: 'center',
  },
  modalKeyboard: {
    flex: 1,
    justifyContent: 'center',
  },
  modalScroll: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    backgroundColor: Colors.card,
    borderRadius: 20,
    padding: 20,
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
    fontSize: 19,
    fontWeight: '800',
    color: Colors.textOnLight,
  },
  fieldGroup: {
    gap: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textOnLight,
  },
  input: {
    backgroundColor: Colors.input,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: Colors.textOnLight,
  },
  inputWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.input,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  inlineInput: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 14,
    color: Colors.textOnLight,
  },
  textArea: {
    minHeight: 68,
    textAlignVertical: 'top',
  },
  rowFields: {
    flexDirection: 'row',
    gap: 10,
  },
  halfField: {
    flex: 1,
    gap: 6,
  },
  durationChipsRow: {
    gap: 8,
    paddingVertical: 2,
  },
  durationChip: {
    backgroundColor: Colors.input,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  durationChipActive: {
    backgroundColor: Colors.accent,
    borderColor: Colors.accent,
  },
  durationChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textOnLight,
  },
  durationChipTextActive: {
    color: Colors.accentText,
  },
  formActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  cancelBtn: {
    flex: 1,
    backgroundColor: Colors.input,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    color: Colors.textOnLight,
    fontWeight: '700',
    fontSize: 14,
  },
  saveBtn: {
    flex: 2,
    backgroundColor: Colors.accent,
    borderRadius: 12,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    color: Colors.accentText,
    fontWeight: '800',
    fontSize: 14,
  },
  buttonDisabled: {
    opacity: 0.65,
  },
});
