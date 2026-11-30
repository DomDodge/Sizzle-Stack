import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useRef } from 'react';
import { ImageBackground, Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { GestureDetector, useCompetingGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import { scheduleOnRN } from 'react-native-worklets';
import { Colors } from '../../constants/Colors';
import { Recipe } from '../../context/recipe_context';
import { AppText } from '../AppText';
import { DragContextType, useDrag } from './DragProvider';

interface RecipeCardProps {
  recipe: Recipe;
  onPress?: () => void;
}

// Opens the recipe's detail screen unless an onPress is given.
// Inside a DragProvider the card can also be pressed and held, then dragged into a folder.
export default function RecipeCard({ recipe, onPress }: RecipeCardProps) {
  const router = useRouter();
  const drag = useDrag();
  const open = onPress ?? (() => router.push({ pathname: '/recipe-detail', params: { id: String(recipe.id) } }));

  if (drag) return <DraggableRecipeCard recipe={recipe} onPress={open} drag={drag} />;

  return (
    <Pressable
      style={styles.card}
      onPress={open}
      android_ripple={{ color: Colors.rippleOnBrand, foreground: true }}
      accessibilityRole="button"
      accessibilityLabel={recipe.title}
    >
      <RecipeCardFace recipe={recipe} />
    </Pressable>
  );
}

// How long a finger has to rest on a card before it lifts for dragging.
const LONG_PRESS_MS = 300;

function DraggableRecipeCard({ recipe, onPress, drag }: { recipe: Recipe; onPress: () => void; drag: DragContextType }) {
  const size = useRef({ width: 0, height: 0 });
  const { fingerX, fingerY, active, hoverKey, startDrag, finishDrag } = drag;

  // Called from the gesture worklets, which run on the UI thread.
  const begin = (grabX: number, grabY: number) => startDrag(recipe, grabX, grabY, size.current);
  const end = (targetKey: string | null) => finishDrag(targetKey);

  const tap = useTapGesture({ runOnJS: true, onActivate: onPress });

  const pan = usePanGesture({
    activateAfterLongPress: LONG_PRESS_MS,
    onActivate: (e) => {
      fingerX.value = e.absoluteX;
      fingerY.value = e.absoluteY;
      active.value = true;
      scheduleOnRN(begin, e.x, e.y);
    },
    onUpdate: (e) => {
      fingerX.value = e.absoluteX;
      fingerY.value = e.absoluteY;
    },
    // Also runs for taps, which never activate the pan, so only finish a drag that started.
    onFinalize: (e) => {
      if (!active.value) return;
      active.value = false;
      scheduleOnRN(end, e.canceled ? null : hoverKey.value);
    },
  });

  const gesture = useCompetingGestures(pan, tap);
  const isDragged = drag.dragging?.id === recipe.id;

  return (
    <GestureDetector gesture={gesture}>
      <View
        style={[styles.card, isDragged && styles.dragged]}
        onLayout={(e) => (size.current = { width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
        accessibilityRole="button"
        accessibilityLabel={recipe.title}
        accessibilityHint="Press and hold to drag into a folder"
      >
        <RecipeCardFace recipe={recipe} />
      </View>
    </GestureDetector>
  );
}

// The look of a card on its own, also used for the copy that follows the finger while dragging.
export function RecipeCardFace({ recipe, style }: { recipe: Recipe; style?: StyleProp<ViewStyle> }) {
  const { title, image } = recipe;
  return (
    <ImageBackground
      source={image ? { uri: image } : undefined}
      style={[styles.imageBackground, style]}
      imageStyle={styles.imageStyle}
    >
      <LinearGradient
        colors={['rgba(24, 28, 36, 0.0)', 'rgba(22, 22, 22, 1)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={styles.gradientOverlay}
      >
        <AppText variant="itemTitle" style={styles.title}>{title}</AppText>
      </LinearGradient>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '47%',
    height: 115,
    backgroundColor: Colors.mintGreen,
    borderRadius: 12,
    overflow: 'hidden',
  },
  dragged: { opacity: 0.3 },
  imageBackground: {
    flex: 1,
    justifyContent: 'flex-end', // Aligns overlay container to bottom
  },
  imageStyle: { borderRadius: 12 },
  gradientOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '60%',
    padding: 10,
    justifyContent: 'flex-end',
    alignItems: 'flex-start', // Pins text to left
  },
  title: {
    color: '#FFFFFF', // White text contrast against image
  },
});
