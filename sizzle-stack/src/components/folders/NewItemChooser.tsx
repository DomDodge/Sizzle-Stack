import { Ionicons } from '@expo/vector-icons';
import { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Colors } from '../../constants/Colors';
import { useColors } from '../../context/recipe_context';
import { AppText } from '../AppText';

interface NewItemChooserProps {
  onNewRecipe: () => void;
  onNewFolder: () => void;
}

// What the + button offers on the Recipes screen.
export default function NewItemChooser({ onNewRecipe, onNewFolder }: NewItemChooserProps) {
  return (
    <View style={styles.container}>
      <Row icon="restaurant-outline" title="New recipe" detail="Add ingredients, steps and a photo" onPress={onNewRecipe} />
      <Row icon="folder-outline" title="New folder" detail="Group recipes together, then drag them in" onPress={onNewFolder} />
    </View>
  );
}

interface RowProps {
  icon: ComponentProps<typeof Ionicons>['name'];
  title: string;
  detail: string;
  onPress: () => void;
}

function Row({ icon, title, detail, onPress }: RowProps) {
  const c = useColors();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      android_ripple={{ color: Colors.rippleNeutral }}
      accessibilityRole="button"
      accessibilityLabel={title}
    >
      <View style={styles.icon}>
        <Ionicons name={icon} size={24} color="#FFFFFF" />
      </View>
      <View style={styles.text}>
        <AppText variant="itemTitle">{title}</AppText>
        <AppText variant="secondary" style={{ color: c.textMuted }}>{detail}</AppText>
      </View>
      <Ionicons name="chevron-forward" size={20} color={c.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { paddingVertical: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 12 },
  pressed: { opacity: 0.7 },
  icon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.volsOrange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1, gap: 2 },
});
