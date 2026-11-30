import { Redirect, Stack } from 'expo-router';

import { useBloc } from '@/bloc/useBloc';
import { AppBindings } from '@/bindings/AppBindings';
import { Colors } from '@/theme/colors';

/**
 * Layout y Middleware de Rutas Públicas (`src/app/(auth)/_layout.tsx`)
 *
 * Si el usuario ya está autenticado en `AuthBloc`, bloquea el acceso a Login/Registro
 * y lo redirige automáticamente a la sección correspondiente a su rol.
 */

export default function AuthLayout() {
  const authState = useBloc(AppBindings.authBloc);

  if (authState.status === 'authenticated' && authState.user) {
    return <Redirect href={authState.user.isAdmin() ? '/(admin)' : '/(cliente)'} />;
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: Colors.background },
      }}>
      <Stack.Screen name="login" />
      <Stack.Screen name="register" />
    </Stack>
  );
}
