import { Alert, Platform } from 'react-native';

/**
 * Utilidad de Alertas Multiplataforma (`src/utils/alerts.ts`)
 *
 * Garantiza alertas y diálogos de confirmación claros en iOS, Android y Web.
 */

export function showAlert(title: string, message: string): void {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.alert(`${title}\n\n${message}`);
    return;
  }
  Alert.alert(title, message, [{ text: 'Entendido', style: 'default' }]);
}

export function confirmAction(params: {
  title: string;
  message: string;
  confirmText?: string;
  destructive?: boolean;
  onConfirm: () => void;
}): void {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const confirmed = window.confirm(`${params.title}\n\n${params.message}`);
    if (confirmed) {
      params.onConfirm();
    }
    return;
  }

  Alert.alert(params.title, params.message, [
    { text: 'Cancelar', style: 'cancel' },
    {
      text: params.confirmText ?? 'Confirmar',
      style: params.destructive ? 'destructive' : 'default',
      onPress: params.onConfirm,
    },
  ]);
}
