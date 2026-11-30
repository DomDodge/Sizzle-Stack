import { useCallback, useState } from 'react';
import { Alert, FlatList, Platform, StyleSheet, View } from "react-native";
import GroceryRow from '../../components/grocery/GroceryRow';
import EmptyState from '../../components/ui/EmptyState';
import PrimaryButton from '../../components/ui/PrimaryButton';
import Snackbar from '../../components/ui/Snackbar';
import { GroceryItem, useGrocery, useSettings } from '../../context/recipe_context';
import { Colors } from '../../constants/Colors';
import { formatGroceryItem } from '../../utils/ingredients';

export default function Grocery() {
  const { items, toggleItem, removeItem, restoreItem, clearList, clearChecked } = useGrocery();
  const { units, checkedToBottom } = useSettings().settings;
  // Checked items sink below the rest, keeping their order, when that setting is on.
  const shown = checkedToBottom ? [...items.filter((i) => !i.checked), ...items.filter((i) => i.checked)] : items;
  const checkedCount = items.filter((i) => i.checked).length;
  // The most recently removed item, kept while its Undo snackbar is showing.
  const [removed, setRemoved] = useState<{ item: GroceryItem; index: number } | null>(null);
  const dismissSnackbar = useCallback(() => setRemoved(null), []);

  // The index is the item's place in the saved list, not on screen, so Undo puts it back exactly.
  const handleRemove = (item: GroceryItem) => {
    const index = items.findIndex((i) => i.id === item.id);
    removeItem(item.id);
    setRemoved({ item, index });
  };

  const handleUndo = () => {
    if (removed) restoreItem(removed.item, removed.index);
    setRemoved(null);
  };

  const clearAll = () => {
    setRemoved(null);
    clearList();
  };

  const confirmClear = () => {
    // Alert.alert does nothing on web.
    if (Platform.OS === 'web') return clearAll();
    Alert.alert('Clear grocery list?', 'This removes every item from your list.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear', style: 'destructive', onPress: clearAll },
    ]);
  };

  return (
    <View style={styles.screen}>
      {items.length === 0 ? (
        <EmptyState icon="cart-outline" message="Your grocery list is empty." style={styles.empty} />
      ) : (
        <FlatList
          data={shown}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.container}
          renderItem={({ item }) => (
            <GroceryRow item={item} onToggle={() => toggleItem(item.id)} onRemove={() => handleRemove(item)} />
          )}
          ListFooterComponent={
            <View style={styles.footer}>
              {checkedCount > 0 && (
                <PrimaryButton
                  label={`Clear Checked (${checkedCount})`}
                  onPress={() => {
                    setRemoved(null);
                    clearChecked();
                  }}
                  style={styles.clearChecked}
                />
              )}
              <PrimaryButton label="Clear List" onPress={confirmClear} />
            </View>
          }
        />
      )}
      {removed && (
        <Snackbar
          key={removed.item.id}
          message={`Removed ${formatGroceryItem(removed.item, units)}`}
          actionLabel="UNDO"
          onAction={handleUndo}
          onDismiss={dismissSnackbar}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  // Extra bottom padding so the snackbar can't cover the Clear List button.
  container: { padding: 20, paddingBottom: 80, gap: 10 },
  empty: { flex: 1 },
  footer: { marginTop: 10, gap: 10 },
  clearChecked: { backgroundColor: Colors.link },
});
