import { Redirect } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { useBloc } from '@/bloc/useBloc';
import { AppBindings } from '@/bindings/AppBindings';
import { Colors } from '@/theme/colors';

/**
 * Ruta Inicial (`src/app/index.tsx`)
 *
 * Muestra una pantalla de carga mientras `AuthBloc` resuelve la sesión inicial
 * y redirige de forma declarativa según el estado de autenticación y rol.
 */

export default function IndexScreen() {
  const authState = useBloc(AppBindings.authBloc);

  if (authState.status === 'authenticated' && authState.user) {
    if (authState.user.isAdmin()) {
      return <Redirect href="/(admin)" />;
    }
    return <Redirect href="/(cliente)" />;
  }

  if (
    authState.status === 'unauthenticated' ||
    authState.status === 'error' ||
    authState.status === 'pending_confirmation'
  ) {
    return <Redirect href="/(auth)/login" />;
  }

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={Colors.accent} />
      <Text style={styles.subtitle}>Verificando sesión...</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
    gap: 12,
  },
  subtitle: {
    fontSize: 15,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
});
