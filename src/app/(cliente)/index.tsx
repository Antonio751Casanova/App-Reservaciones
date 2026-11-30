import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/ScreenHeader';
import { useAuthController } from '@/hooks/useAuthController';
import { useClientController } from '@/hooks/useClientController';
import { type EstablishmentModel } from '@/models/EstablishmentModel';
import { type ServiceModel } from '@/models/ServiceModel';
import { Colors } from '@/theme/colors';
import { confirmAction } from '@/utils/alerts';

/**
 * Pantalla Explorar del Cliente (`src/app/(cliente)/index.tsx`)
 *
 * Diseño minimalista: buscador superior limpio, tarjetas en Blanco Neblina (`#EEF1F5`)
 * con nombre, badge de horario, ubicación en una línea, hasta 3 chips de servicios
 * y botón compacto `Reservar` en Naranja Fundido (`#FF5A1F`).
 */

export default function ClientExploreScreen() {
  const { user, logout } = useAuthController();
  const {
    establishmentState,
    serviceState,
    notificationState,
    loadExploreData,
    searchServices,
  } = useClientController();

  const [query, setQuery] = useState('');
  const [manualRefreshing, setManualRefreshing] = useState(false);

  useEffect(() => {
    loadExploreData();
  }, [loadExploreData]);

  const isLoading =
    establishmentState.status === 'loading' || serviceState.status === 'loading';

  useEffect(() => {
    if (!isLoading && manualRefreshing) {
      setManualRefreshing(false);
    }
  }, [isLoading, manualRefreshing]);

  const handleManualRefresh = () => {
    setManualRefreshing(true);
    loadExploreData();
  };

  const catalogServices = useMemo(
    () =>
      serviceState.allServices.length > 0
        ? serviceState.allServices
        : serviceState.services,
    [serviceState.allServices, serviceState.services],
  );

  const servicesByEstablishment = useMemo(() => {
    const map = new Map<string, ServiceModel[]>();
    for (const service of catalogServices) {
      const current = map.get(service.establishment_id) ?? [];
      current.push(service);
      map.set(service.establishment_id, current);
    }
    return map;
  }, [catalogServices]);

  const trimmedQuery = query.trim().toLowerCase();
  const isSearching = trimmedQuery.length > 0;

  const filteredEstablishments = useMemo(() => {
    if (!trimmedQuery) {
      return establishmentState.establishments;
    }

    return establishmentState.establishments.filter((est) => {
      const estMatches =
        est.name.toLowerCase().includes(trimmedQuery) ||
        est.description.toLowerCase().includes(trimmedQuery) ||
        est.address.toLowerCase().includes(trimmedQuery);

      const estServices = servicesByEstablishment.get(est.id) ?? [];
      const serviceMatches = estServices.some((svc) => svc.matchesSearch(trimmedQuery));

      return estMatches || serviceMatches;
    });
  }, [establishmentState.establishments, servicesByEstablishment, trimmedQuery]);

  const handleSearchChange = (text: string) => {
    setQuery(text);
    searchServices(text);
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

  const getFeaturedServices = (establishmentId: string): ServiceModel[] => {
    const list = servicesByEstablishment.get(establishmentId) ?? [];
    if (!trimmedQuery) {
      return list.slice(0, 3);
    }
    const matching = list.filter((svc) => svc.matchesSearch(trimmedQuery));
    const others = list.filter((svc) => !svc.matchesSearch(trimmedQuery));
    return [...matching, ...others].slice(0, 3);
  };

  const openEstablishment = (id: string) => {
    router.push({
      pathname: '/(cliente)/establishment/[id]',
      params: { id },
    });
  };

  const renderEstablishmentCard = ({ item }: { item: EstablishmentModel }) => {
    const featuredServices = getFeaturedServices(item.id);

    return (
      <Pressable
        style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
        onPress={() => openEstablishment(item.id)}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle} numberOfLines={1}>
            {item.name}
          </Text>
          <View style={styles.schedulePill}>
            <Ionicons name="time-outline" size={13} color={Colors.textOnLight} />
            <Text style={styles.schedulePillText}>{item.getFormattedSchedule()}</Text>
          </View>
        </View>

        <View style={styles.metaRow}>
          <Ionicons
            name="location-outline"
            size={15}
            color={Colors.textMutedOnLight}
          />
          <Text style={styles.addressText} numberOfLines={1}>
            {item.address}
          </Text>
        </View>

        {featuredServices.length > 0 ? (
          <View style={styles.serviceChipsWrap}>
            {featuredServices.map((svc) => {
              const isMatch = Boolean(trimmedQuery && svc.matchesSearch(trimmedQuery));
              return (
                <View
                  key={svc.id}
                  style={[styles.serviceChip, isMatch && styles.serviceChipHighlighted]}>
                  <Text style={styles.serviceChipName} numberOfLines={1}>
                    {svc.name}
                  </Text>
                  <Text style={styles.serviceChipPrice}>{svc.getFormattedPrice()}</Text>
                </View>
              );
            })}
          </View>
        ) : null}

        <View style={styles.cardFooter}>
          <Text style={styles.servicesCountText}>
            {(servicesByEstablishment.get(item.id) ?? []).length} servicios
          </Text>
          <Pressable
            style={styles.reserveBtn}
            onPress={() => openEstablishment(item.id)}>
            <Text style={styles.reserveBtnText}>Reservar</Text>
            <Ionicons
              name="chevron-forward-outline"
              size={14}
              color={Colors.accentText}
            />
          </Pressable>
        </View>
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <FlatList
        data={filteredEstablishments}
        keyExtractor={(item) => item.id}
        renderItem={renderEstablishmentCard}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={manualRefreshing}
            onRefresh={handleManualRefresh}
            tintColor={Colors.accent}
            colors={[Colors.accent]}
          />
        }
        ListHeaderComponent={
          <View style={styles.headerContainer}>
            <ScreenHeader
              title="Explorar"
              subtitle={user?.full_name ?? 'Cliente'}
              statusOnline={notificationState.connected}
              onLogout={handleLogout}
            />

            <View style={styles.searchInputWrapper}>
              <Ionicons name="search-outline" size={18} color={Colors.textSecondary} />
              <TextInput
                style={styles.searchInput}
                placeholder="Buscar servicios o negocios"
                placeholderTextColor={Colors.textSecondary}
                value={query}
                onChangeText={handleSearchChange}
              />
              {isSearching ? (
                <Pressable onPress={() => handleSearchChange('')} hitSlop={8}>
                  <Ionicons
                    name="close-circle-outline"
                    size={20}
                    color={Colors.textSecondary}
                  />
                </Pressable>
              ) : null}
            </View>

            {establishmentState.errorMessage ? (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle-outline" size={18} color={Colors.danger} />
                <Text style={styles.errorText}>{establishmentState.errorMessage}</Text>
              </View>
            ) : null}

            {serviceState.errorMessage ? (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle-outline" size={18} color={Colors.danger} />
                <Text style={styles.errorText}>{serviceState.errorMessage}</Text>
              </View>
            ) : null}

            <Text style={styles.sectionTitle}>
              {isSearching
                ? `Resultados (${filteredEstablishments.length})`
                : `Establecimientos (${filteredEstablishments.length})`}
            </Text>

            {isLoading &&
            establishmentState.establishments.length === 0 &&
            catalogServices.length === 0 ? (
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
                name={isSearching ? 'search-outline' : 'business-outline'}
                size={28}
                color={Colors.textMutedOnLight}
              />
              <Text style={styles.emptyTitle}>
                {isSearching ? 'Sin coincidencias' : 'Sin establecimientos'}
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
  searchInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.input,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 46,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: Colors.textOnLight,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  card: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 10,
  },
  cardPressed: {
    opacity: 0.92,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  cardTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '800',
    color: Colors.textOnLight,
  },
  schedulePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.input,
    borderColor: Colors.border,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  schedulePillText: {
    color: Colors.textOnLight,
    fontSize: 12,
    fontWeight: '700',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  addressText: {
    flex: 1,
    fontSize: 13,
    color: Colors.textMutedOnLight,
    fontWeight: '500',
  },
  serviceChipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  serviceChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.input,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  serviceChipHighlighted: {
    borderColor: Colors.accent,
    backgroundColor: Colors.accentMuted,
  },
  serviceChipName: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textOnLight,
    maxWidth: 140,
  },
  serviceChipPrice: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.accent,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 10,
    marginTop: 2,
  },
  servicesCountText: {
    fontSize: 12,
    color: Colors.textMutedOnLight,
    fontWeight: '600',
  },
  reserveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.accent,
    borderRadius: 10,
    paddingHorizontal: 14,
    height: 36,
  },
  reserveBtnText: {
    fontSize: 13,
    color: Colors.accentText,
    fontWeight: '800',
  },
  loadingBox: {
    padding: 32,
    alignItems: 'center',
    gap: 10,
  },
  loadingText: {
    color: Colors.textSecondary,
    fontSize: 14,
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
