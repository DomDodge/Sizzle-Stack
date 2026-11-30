import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Image, ImageBackground, Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, withSpring, withTiming } from 'react-native-reanimated';
import { Colors } from '../../constants/Colors';
import { Fonts } from '../../constants/Typography';
import { NewFolder, Recipe, useColors } from '../../context/recipe_context';
import { AppText } from '../AppText';
import { useDropTarget } from '../recipes/DragProvider';

interface FolderBarProps {
  folder: NewFolder;
  recipes: Recipe[]; // the recipes inside it
  onPress?: () => void;
  dropKey?: string | null; // set to make the bar a drop target
  onDropRecipe?: (recipe: Recipe) => void;
}

// A full-width bar for a folder on the Recipes screen. Without a photo it shows the
// folder's color and small round photos of its first recipes; with one, the color
// fades from the left into the photo.
export default function FolderBar({ folder, recipes, onPress, dropKey = null, onDropRecipe }: FolderBarProps) {
  const c = useColors();
  const { ref, isHovered } = useDropTarget(dropKey, (recipe) => onDropRecipe?.(recipe));
  const { name, color, image } = folder;
  const hasImage = !!image;
  const textColor = hasImage ? '#FFFFFF' : c.text;
  const subColor = hasImage ? 'rgba(255, 255, 255, 0.85)' : c.textMuted;
  const thumbnails = recipes.filter((r) => r.image).slice(0, 3);
  const count = recipes.length === 0
    ? 'Empty – drag recipes here'
    : `${recipes.length} ${recipes.length === 1 ? 'recipe' : 'recipes'}`;

  const scaleStyle = useAnimatedStyle(() => ({ transform: [{ scale: withSpring(isHovered.value ? 1.03 : 1) }] }));
  const highlightStyle = useAnimatedStyle(() => ({ opacity: withTiming(isHovered.value ? 1 : 0, { duration: 120 }) }));
  const closedIconStyle = useAnimatedStyle(() => ({ opacity: isHovered.value ? 0 : 1 }));
  const openIconStyle = useAnimatedStyle(() => ({ opacity: isHovered.value ? 1 : 0 }));

  const content = (
    <>
      {!hasImage && <View style={[styles.stripe, { backgroundColor: color }]} />}
      <View style={[styles.iconTile, { backgroundColor: hasImage ? 'rgba(255, 255, 255, 0.22)' : color }]}>
        <Animated.View style={closedIconStyle}>
          <Ionicons name="folder" size={24} color="#FFFFFF" />
        </Animated.View>
        <Animated.View style={[StyleSheet.absoluteFill, styles.iconCenter, openIconStyle]}>
          <Ionicons name="folder-open" size={24} color="#FFFFFF" />
        </Animated.View>
      </View>
      <View style={styles.text}>
        <AppText style={[styles.name, { color: textColor }]} numberOfLines={1}>{name || 'Folder name'}</AppText>
        <AppText variant="caption" style={{ color: subColor }} numberOfLines={1}>{count}</AppText>
      </View>
      {!hasImage && thumbnails.length > 0 && (
        <View style={styles.thumbs}>
          {thumbnails.map((r, i) => (
            <Image
              key={r.id}
              source={{ uri: r.image }}
              style={[styles.thumb, { borderColor: c.surface, marginLeft: i === 0 ? 0 : -12, zIndex: 3 - i }]}
            />
          ))}
        </View>
      )}
      <Ionicons name="chevron-forward" size={20} color={hasImage ? '#FFFFFF' : c.textMuted} style={hasImage && styles.chevronShadow} />
    </>
  );

  return (
    <View ref={ref} collapsable={false}>
      <Animated.View style={scaleStyle}>
        <Pressable
          onPress={onPress}
          disabled={!onPress}
          style={({ pressed }) => [
            styles.bar,
            !hasImage && { backgroundColor: c.surface, borderColor: c.border, borderWidth: 1 },
            pressed && styles.pressed,
          ]}
          android_ripple={{ color: Colors.rippleNeutral, foreground: true }}
          accessibilityRole="button"
          accessibilityLabel={`${name} folder, ${count}`}
        >
          {hasImage ? (
            <ImageBackground source={{ uri: image }} style={styles.fill} imageStyle={styles.radius}>
              <LinearGradient
                colors={[color, color, `${color}00`]}
                locations={[0, 0.35, 0.72]}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={StyleSheet.absoluteFill}
              />
              <View style={styles.row}>{content}</View>
            </ImageBackground>
          ) : (
            <View style={styles.row}>{content}</View>
          )}
        </Pressable>
        {/* Outline shown while a dragged recipe is over the bar. */}
        <Animated.View pointerEvents="none" style={[styles.highlight, { borderColor: color }, highlightStyle]} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { height: 72, borderRadius: 12, overflow: 'hidden' },
  pressed: { opacity: 0.85 },
  fill: { flex: 1 },
  radius: { borderRadius: 12 },
  row: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 14, paddingRight: 12 },
  stripe: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 6 },
  iconTile: { width: 44, height: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  iconCenter: { alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, gap: 2 },
  name: { fontFamily: Fonts.display, fontSize: 24, lineHeight: 26 },
  thumbs: { flexDirection: 'row', alignItems: 'center' },
  thumb: { width: 34, height: 34, borderRadius: 17, borderWidth: 2 },
  chevronShadow: { textShadowColor: 'rgba(0, 0, 0, 0.5)', textShadowRadius: 4 },
  highlight: { ...StyleSheet.absoluteFill, borderRadius: 12, borderWidth: 3 },
});
