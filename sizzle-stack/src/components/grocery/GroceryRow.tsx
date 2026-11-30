import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';
import { Colors } from '../../constants/Colors';
import { GroceryItem, useColors, useSettings } from '../../context/recipe_context';
import { formatGroceryItem } from '../../utils/ingredients';
import { AppText } from '../AppText';

interface GroceryRowProps {
  item: GroceryItem;
  onToggle: () => void;
  onRemove: () => void;
}

export default function GroceryRow({ item, onToggle, onRemove }: GroceryRowProps) {
  const c = useColors();
  const text = formatGroceryItem(item, useSettings().settings.units);
  return (
    <View style={[styles.row, { backgroundColor: c.surface, borderColor: c.border }]}>
      <Pressable
        style={styles.main}
        onPress={onToggle}
        android_ripple={{ color: Colors.rippleNeutral }}
        accessibilityRole="checkbox"
        accessibilityLabel={text}
        accessibilityState={{ checked: item.checked }}
      >
        <Ionicons
          name={item.checked ? 'checkmark-circle' : 'ellipse-outline'}
          size={24}
          color={item.checked ? Colors.freshGreen : c.textMuted}
        />
        <AppText style={[styles.text, item.checked && [styles.checked, { color: c.textMuted }]]}>{text}</AppText>
      </Pressable>
      <Pressable
        onPress={onRemove}
        hitSlop={14}
        android_ripple={{ color: Colors.rippleNeutral, borderless: true, radius: 24 }}
        accessibilityRole="button"
        accessibilityLabel={`Remove ${text}`}
      >
        <Ionicons name="trash-outline" size={20} color={c.textMuted} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 8,
    paddingRight: 12,
    gap: 12,
    overflow: 'hidden', // Keeps the Android ripple inside the rounded corners
  },
  // The padding lives here, not on the row, so taps near the row's edges still toggle the item.
  main: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingLeft: 12 },
  text: { flex: 1 },
  checked: { textDecorationLine: 'line-through' },
});
