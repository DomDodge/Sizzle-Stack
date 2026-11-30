import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { Recipe, useColors } from '../../context/recipe_context';
import { AppText } from '../AppText';
import { useDropTarget } from '../recipes/DragProvider';

// Shown across the top of a folder while a recipe is being dragged.
// Dropping on it sends the recipe back to the Recipes screen.
// Always mounted (just invisible) so it can be measured the moment a drag starts.
export default function MoveOutBar({ color, onDrop }: { color: string; onDrop: (recipe: Recipe) => void }) {
  const c = useColors();
  const { ref, isHovered, dragging } = useDropTarget('move-out', onDrop, { inScroll: false });
  const visible = !!dragging;

  const fillStyle = useAnimatedStyle(() => ({ opacity: withTiming(isHovered.value ? 0.25 : 0, { duration: 120 }) }));

  return (
    <View
      ref={ref}
      collapsable={false}
      pointerEvents="none"
      style={[styles.bar, { backgroundColor: c.surface, borderColor: color, opacity: visible ? 1 : 0 }]}
    >
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: color }, fillStyle]} />
      <Ionicons name="arrow-up-circle" size={26} color={color} />
      <AppText variant="itemTitle">Drop here to move out of folder</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    top: 12,
    left: 20,
    right: 20,
    height: 64,
    zIndex: 10,
    borderRadius: 12,
    borderWidth: 2,
    borderStyle: 'dashed',
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.2)',
  },
});
