import { Alert } from 'react-native';

/** Pide confirmación antes de una acción importante o que no se puede deshacer. */
export function confirmAction(title: string, message: string, confirmLabel: string, onConfirm: () => void, destructive = false) {
  Alert.alert(title, message, [
    { text: 'Cancelar', style: 'cancel' },
    { text: confirmLabel, style: destructive ? 'destructive' : 'default', onPress: onConfirm },
  ]);
}
