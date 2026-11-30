import { Pressable, StyleSheet, View } from 'react-native';
import { Colors } from '../../constants/Colors';
import { useColors } from '../../context/recipe_context';
import { AppText } from '../AppText';

interface OptionChipsProps {
  options: { label: string; value: string }[];
  isSelected: (value: string) => boolean;
  onPress: (value: string) => void;
  multiple?: boolean; // checkboxes rather than radio buttons, for screen readers
}

// Wrapping row of pill buttons, styled like the cuisine chips on Discover.
export default function OptionChips({ options, isSelected, onPress, multiple }: OptionChipsProps) {
  const c = useColors();
  return (
    <View style={styles.row}>
      {options.map(({ label, value }) => {
        const selected = isSelected(value);
        return (
          <Pressable
            key={value}
            style={[styles.chip, selected ? styles.chipSelected : { backgroundColor: c.surface, borderColor: c.border }]}
            onPress={() => onPress(value)}
            android_ripple={{ color: Colors.rippleNeutral }}
            accessibilityRole={multiple ? 'checkbox' : 'radio'}
            accessibilityLabel={label}
            accessibilityState={multiple ? { checked: selected } : { selected }}
          >
            {/* Dark text on orange, since white on this orange is too low contrast. */}
            <AppText variant="button" style={selected && styles.textSelected}>{label}</AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden', // Keeps the Android ripple inside the rounded shape
  },
  chipSelected: { backgroundColor: Colors.volsOrange, borderColor: Colors.volsOrange },
  textSelected: { color: '#1E1E1E' },
});
