import { Ionicons } from '@expo/vector-icons';
import { ComponentProps, ReactNode, useRef } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useColors } from '../../context/recipe_context';
import HeaderButton from './HeaderButton';

interface BottomSheetProps {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
  closeLabel?: string;
  closeIcon?: ComponentProps<typeof Ionicons>['name'];
  onDismiss?: () => void; // iOS only: called once the sheet has finished sliding away
}

// Slides up from the bottom with a "Done" button; tapping the backdrop closes it.
// Moves up out of the keyboard's way when it has text fields.
export default function BottomSheet({
  visible, onClose, children, closeLabel = 'Done', closeIcon = 'checkmark-circle', onDismiss,
}: BottomSheetProps) {
  const c = useColors();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} onDismiss={onDismiss}>
      <KeyboardAvoidingView style={styles.overlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {/* Sits behind the sheet so taps inside the sheet don't close it. */}
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close" />
        <View style={[styles.content, { backgroundColor: c.surface }]}>
          <View style={[styles.header, { borderBottomColor: c.border }]}>
            <HeaderButton icon={closeIcon} label={closeLabel} onPress={onClose} />
          </View>
          {children}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// Runs an action after a sheet closes. iOS can't open a new screen while a Modal
// is still sliding away, so there it waits for the sheet's onDismiss.
export function useAfterSheetClose() {
  const pending = useRef<(() => void) | null>(null);

  const runAfterClose = (action: () => void) => {
    if (Platform.OS === 'ios') pending.current = action;
    else action();
  };

  const onDismiss = () => {
    const action = pending.current;
    pending.current = null;
    action?.();
  };

  return { runAfterClose, onDismiss };
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.3)' },
  content: { paddingBottom: 20 },
  header: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: 10,
    borderBottomWidth: 1,
  },
});
