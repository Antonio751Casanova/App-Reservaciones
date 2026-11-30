import { Ionicons } from '@expo/vector-icons';
import { Link } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuthController } from '@/hooks/useAuthController';
import { type UserRole } from '@/models/UserModel';
import { Colors } from '@/theme/colors';

/**
 * Pantalla de Registro (`src/app/(auth)/register.tsx`)
 *
 * Fondo Negro Metalizado (`#14161A`), tarjeta Blanco Neblina (`#EEF1F5`)
 * y selector de rol mediante dos tarjetas táctiles visuales (`Cliente` vs `Administrador`).
 */

export default function RegisterScreen() {
  const { authState, errorMessage, infoMessage, register, clearFeedback } =
    useAuthController();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('cliente');

  useEffect(() => {
    return () => {
      clearFeedback();
    };
  }, [clearFeedback]);

  const submitting = authState.status === 'loading';

  const handleRegister = () => {
    register({ fullName, email, password, role });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled">
          <View style={styles.brandHeader}>
            <View style={styles.logoBox}>
              <Ionicons name="calendar-outline" size={26} color={Colors.accentText} />
            </View>
            <Text style={styles.brandName}>Reservas</Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.title}>Crear cuenta</Text>

            {errorMessage ? (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle-outline" size={18} color={Colors.danger} />
                <Text style={styles.errorText}>{errorMessage}</Text>
              </View>
            ) : null}

            {infoMessage ? (
              <View style={styles.infoBox}>
                <Ionicons
                  name="information-circle-outline"
                  size={18}
                  color={Colors.accent}
                />
                <Text style={styles.infoText}>{infoMessage}</Text>
              </View>
            ) : null}

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Rol</Text>
              <View style={styles.roleGrid}>
                <Pressable
                  style={[styles.roleCard, role === 'cliente' && styles.roleCardActive]}
                  onPress={() => setRole('cliente')}
                  disabled={submitting}>
                  <View
                    style={[
                      styles.roleIconBox,
                      role === 'cliente' && styles.roleIconBoxActive,
                    ]}>
                    <Ionicons
                      name="compass-outline"
                      size={24}
                      color={role === 'cliente' ? Colors.accentText : Colors.textOnLight}
                    />
                  </View>
                  <Text
                    style={[
                      styles.roleTitle,
                      role === 'cliente' && styles.roleTitleActive,
                    ]}>
                    Cliente
                  </Text>
                  <Text style={styles.roleSubtitle}>Agendar citas</Text>
                </Pressable>

                <Pressable
                  style={[styles.roleCard, role === 'admin' && styles.roleCardActive]}
                  onPress={() => setRole('admin')}
                  disabled={submitting}>
                  <View
                    style={[
                      styles.roleIconBox,
                      role === 'admin' && styles.roleIconBoxActive,
                    ]}>
                    <Ionicons
                      name="business-outline"
                      size={24}
                      color={role === 'admin' ? Colors.accentText : Colors.textOnLight}
                    />
                  </View>
                  <Text
                    style={[styles.roleTitle, role === 'admin' && styles.roleTitleActive]}>
                    Administrador
                  </Text>
                  <Text style={styles.roleSubtitle}>Gestionar negocio</Text>
                </Pressable>
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Nombre completo</Text>
              <View style={styles.inputWrapper}>
                <Ionicons name="person-outline" size={18} color={Colors.textSecondary} />
                <TextInput
                  style={styles.input}
                  placeholder="María González"
                  placeholderTextColor={Colors.textSecondary}
                  value={fullName}
                  onChangeText={setFullName}
                  editable={!submitting}
                />
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Correo</Text>
              <View style={styles.inputWrapper}>
                <Ionicons name="mail-outline" size={18} color={Colors.textSecondary} />
                <TextInput
                  style={styles.input}
                  placeholder="ejemplo@correo.com"
                  placeholderTextColor={Colors.textSecondary}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                  value={email}
                  onChangeText={setEmail}
                  editable={!submitting}
                />
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Contraseña</Text>
              <View style={styles.inputWrapper}>
                <Ionicons
                  name="lock-closed-outline"
                  size={18}
                  color={Colors.textSecondary}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Mínimo 6 caracteres"
                  placeholderTextColor={Colors.textSecondary}
                  secureTextEntry
                  value={password}
                  onChangeText={setPassword}
                  editable={!submitting}
                />
              </View>
            </View>

            <Pressable
              style={({ pressed }) => [
                styles.primaryButton,
                submitting && styles.buttonDisabled,
                pressed && styles.buttonPressed,
              ]}
              onPress={handleRegister}
              disabled={submitting}>
              {submitting ? (
                <ActivityIndicator color={Colors.accentText} />
              ) : (
                <Text style={styles.primaryButtonText}>Registrarme</Text>
              )}
            </Pressable>

            <View style={styles.footerRow}>
              <Text style={styles.footerText}>¿Ya tienes cuenta?</Text>
              <Link href="/(auth)/login" asChild>
                <Pressable hitSlop={8}>
                  <Text style={styles.linkText}>Iniciar sesión</Text>
                </Pressable>
              </Link>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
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
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
    gap: 18,
  },
  brandHeader: {
    alignItems: 'center',
    gap: 8,
  },
  logoBox: {
    width: 50,
    height: 50,
    borderRadius: 15,
    backgroundColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  card: {
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
    backgroundColor: Colors.card,
    borderRadius: 20,
    padding: 22,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 14,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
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
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.accentMuted,
    borderColor: Colors.accentBorder,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  infoText: {
    flex: 1,
    color: Colors.textOnLight,
    fontSize: 13,
    fontWeight: '600',
  },
  fieldGroup: {
    gap: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textOnLight,
  },
  roleGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  roleCard: {
    flex: 1,
    backgroundColor: Colors.input,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: 14,
    padding: 14,
    alignItems: 'center',
    gap: 6,
  },
  roleCardActive: {
    borderColor: Colors.accent,
    backgroundColor: Colors.accentMuted,
  },
  roleIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: Colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleIconBoxActive: {
    backgroundColor: Colors.accent,
  },
  roleTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.textOnLight,
  },
  roleTitleActive: {
    color: Colors.accent,
  },
  roleSubtitle: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textMutedOnLight,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.input,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
  },
  input: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 15,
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
    fontSize: 16,
    fontWeight: '800',
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  footerText: {
    color: Colors.textMutedOnLight,
    fontSize: 14,
  },
  linkText: {
    color: Colors.accent,
    fontSize: 14,
    fontWeight: '700',
  },
});
