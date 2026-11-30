import * as Haptics from 'expo-haptics';
import { ComponentRef, createContext, ReactNode, RefObject, useContext, useEffect, useRef, useState } from 'react';
import { Platform, ScrollViewProps, StyleSheet, View } from 'react-native';
import { ScrollView as GestureScrollView } from 'react-native-gesture-handler';
import Animated, {
  scrollTo,
  SharedValue,
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useDerivedValue,
  useFrameCallback,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Colors } from '../../constants/Colors';
import type { Recipe } from '../../context/recipe_context';
import { RecipeCardFace } from './RecipeCard';

// Lets recipe cards be pressed, held and dragged onto drop targets (folder bars,
// the "move out of folder" bar). Wrap a screen in DragProvider, use DragScrollView
// for its scrolling content, and register targets with useDropTarget.

type ViewInstance = ComponentRef<typeof View>;

interface Rect {
  key: string;
  x: number;
  y: number;
  width: number;
  height: number;
  inScroll: boolean; // moves with the scroll view, so its position shifts when auto-scrolling
}

interface DropTarget {
  ref: RefObject<ViewInstance | null>;
  inScroll: boolean;
  onDrop: RefObject<(recipe: Recipe) => void>;
}

export interface DragContextType {
  dragging: Recipe | null;
  fingerX: SharedValue<number>;
  fingerY: SharedValue<number>;
  active: SharedValue<boolean>;
  hoverKey: SharedValue<string | null>;
  startDrag: (recipe: Recipe, grabX: number, grabY: number, size: { width: number; height: number }) => void;
  finishDrag: (targetKey: string | null) => void;
  registerTarget: (key: string, target: DropTarget) => () => void;
  scrollRef: ReturnType<typeof useAnimatedRef<Animated.ScrollView>>;
  scrollY: SharedValue<number>;
  contentHeight: SharedValue<number>;
}

const DragContext = createContext<DragContextType | null>(null);

// Null outside a DragProvider, where cards are tap-only.
export function useDrag() {
  return useContext(DragContext);
}

// Distance from the top or bottom edge where holding a card scrolls the list, and the top speed.
const EDGE = 80;
const MAX_SCROLL_STEP = 12;

export function DragProvider({ children }: { children: ReactNode }) {
  const [dragging, setDragging] = useState<Recipe | null>(null);
  const draggingRef = useRef<Recipe | null>(null);
  const targets = useRef(new Map<string, DropTarget>());
  const rootRef = useRef<ViewInstance>(null);
  const scrollRef = useAnimatedRef<Animated.ScrollView>();

  const fingerX = useSharedValue(0);
  const fingerY = useSharedValue(0);
  const active = useSharedValue(false);
  const hoverKey = useSharedValue<string | null>(null);
  const rects = useSharedValue<Rect[]>([]);
  // Where the screen sits in the window, and its size.
  const root = useSharedValue({ x: 0, y: 0, width: 0, height: 0 });
  // Where the finger grabbed the card, so the card doesn't jump to center on the finger.
  const grab = useSharedValue({ x: 0, y: 0, width: 0, height: 0 });
  const lift = useSharedValue(0);
  const scrollY = useSharedValue(0);
  const scrollYWhenMeasured = useSharedValue(0);
  const contentHeight = useSharedValue(0);

  // Each frame while dragging: find the target under the finger, and scroll when near an edge.
  const frame = useFrameCallback(() => {
    const x = fingerX.value;
    const y = fingerY.value;
    const scrolledBy = scrollY.value - scrollYWhenMeasured.value;

    let hit: string | null = null;
    for (const r of rects.value) {
      const top = r.inScroll ? r.y - scrolledBy : r.y;
      if (x >= r.x && x <= r.x + r.width && y >= top && y <= top + r.height) {
        hit = r.key;
        break;
      }
    }
    if (hoverKey.value !== hit) hoverKey.value = hit;

    // Don't scroll out from under a fixed target the finger is resting on.
    const overFixedTarget = rects.value.some((r) => r.key === hit && !r.inScroll);
    if (overFixedTarget) return;

    const top = root.value.y;
    const bottom = root.value.y + root.value.height;
    let step = 0;
    if (y < top + EDGE) step = -MAX_SCROLL_STEP * Math.min(1, (top + EDGE - y) / EDGE);
    else if (y > bottom - EDGE) step = MAX_SCROLL_STEP * Math.min(1, (y - (bottom - EDGE)) / EDGE);
    if (step === 0) return;

    const maxScroll = Math.max(0, contentHeight.value - root.value.height);
    const next = Math.min(maxScroll, Math.max(0, scrollY.value + step));
    if (next !== scrollY.value) {
      scrollTo(scrollRef, 0, next, false);
      scrollY.value = next;
    }
  }, false);

  // A light tick each time the card moves over a new target.
  useAnimatedReaction(
    () => hoverKey.value,
    (current, previous) => {
      if (current && current !== previous) scheduleOnRN(tick);
    }
  );

  const startDrag: DragContextType['startDrag'] = (recipe, grabX, grabY, size) => {
    draggingRef.current = recipe;
    setDragging(recipe);
    grab.value = { x: grabX, y: grabY, ...size };
    lift.value = 0;
    lift.value = withSpring(1, { damping: 14, stiffness: 220 });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});

    measureRoot();
    const scrollAtStart = scrollY.value;
    Promise.all(
      [...targets.current].map(async ([key, t]) => {
        const r = await measure(t.ref);
        return r ? { key, ...r, inScroll: t.inScroll } : null;
      })
    ).then((measured) => {
      if (draggingRef.current !== recipe) return; // already dropped
      // Fixed targets first: they sit on top of the scrolling ones.
      const found = measured.filter((r): r is Rect => r !== null).sort((a, b) => Number(a.inScroll) - Number(b.inScroll));
      scrollYWhenMeasured.value = scrollAtStart;
      rects.value = found;
      frame.setActive(true);
    });
  };

  const finishDrag = (targetKey: string | null) => {
    frame.setActive(false);
    const recipe = draggingRef.current;
    const target = targetKey ? targets.current.get(targetKey) : undefined;
    draggingRef.current = null;
    setDragging(null);
    hoverKey.value = null;
    rects.value = [];
    if (recipe && target) {
      target.onDrop.current(recipe);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    }
  };

  const measureRoot = () =>
    measure(rootRef).then((r) => {
      if (r) root.value = r;
    });

  const registerTarget = (key: string, target: DropTarget) => {
    targets.current.set(key, target);
    return () => {
      if (targets.current.get(key) === target) targets.current.delete(key);
    };
  };

  const ghostStyle = useAnimatedStyle(() => ({
    width: grab.value.width,
    height: grab.value.height,
    transform: [
      { translateX: fingerX.value - grab.value.x - root.value.x },
      { translateY: fingerY.value - grab.value.y - root.value.y },
      { scale: 1 + lift.value * 0.06 },
      { rotate: `${lift.value * -3}deg` },
    ],
  }));

  return (
    <DragContext.Provider
      value={{
        dragging, fingerX, fingerY, active, hoverKey, startDrag, finishDrag, registerTarget,
        scrollRef, scrollY, contentHeight,
      }}
    >
      <View ref={rootRef} style={styles.root} collapsable={false} onLayout={measureRoot}>
        {children}
        {dragging && (
          <Animated.View pointerEvents="none" style={[styles.ghost, ghostStyle]}>
            {/* Clipping happens on an inner view so the shadow isn't clipped too. */}
            <View style={styles.ghostClip}>
              <RecipeCardFace recipe={dragging} />
            </View>
          </Animated.View>
        )}
      </View>
    </DragContext.Provider>
  );
}

const AnimatedGestureScrollView = Animated.createAnimatedComponent(GestureScrollView);

// The screen's scrolling content. Uses the gesture-handler ScrollView so scrolling and
// press-and-hold dragging don't fight, and reports its scroll position for auto-scrolling.
export function DragScrollView(props: ScrollViewProps) {
  const drag = useContext(DragContext);
  if (!drag) throw new Error('DragScrollView must be used within a DragProvider');
  const { scrollRef, scrollY, contentHeight } = drag;

  const onScroll = useAnimatedScrollHandler((e) => {
    scrollY.value = e.contentOffset.y;
  });

  return (
    <AnimatedGestureScrollView
      {...props}
      ref={scrollRef}
      onScroll={onScroll}
      scrollEventThrottle={16}
      onContentSizeChange={(w: number, h: number) => {
        contentHeight.value = h;
        props.onContentSizeChange?.(w, h);
      }}
    />
  );
}

// Makes a view a place recipes can be dropped. Attach the returned ref to it.
// `isHovered` is true while a dragged card is over it, for highlighting.
// Pass a null key to turn it off, e.g. for a preview.
export function useDropTarget(key: string | null, onDrop: (recipe: Recipe) => void, { inScroll = true } = {}) {
  const drag = useContext(DragContext);
  const ref = useRef<ViewInstance>(null);
  const onDropRef = useRef(onDrop);
  onDropRef.current = onDrop;
  const hoverKey = drag?.hoverKey;
  const registerTarget = drag?.registerTarget;

  useEffect(() => {
    if (!key || !registerTarget) return;
    return registerTarget(key, { ref, inScroll, onDrop: onDropRef });
  }, [key, registerTarget, inScroll]);

  const isHovered = useDerivedValue(() => (hoverKey && key ? hoverKey.value === key : false));

  return { ref, isHovered, dragging: drag?.dragging ?? null };
}

function measure(ref: RefObject<ViewInstance | null>) {
  return new Promise<{ x: number; y: number; width: number; height: number } | null>((resolve) => {
    const view = ref.current;
    if (!view) return resolve(null);
    view.measureInWindow((x, y, width, height) => resolve({ x, y, width, height }));
  });
}

function tick() {
  if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  ghost: {
    position: 'absolute',
    left: 0,
    top: 0,
    borderRadius: 12,
    boxShadow: '0 12px 24px rgba(0, 0, 0, 0.35)',
  },
  ghostClip: { flex: 1, borderRadius: 12, overflow: 'hidden', backgroundColor: Colors.mintGreen },
});
