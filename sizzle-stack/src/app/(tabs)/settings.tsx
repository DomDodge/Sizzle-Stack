import Constants from 'expo-constants';
import { Ionicons } from '@expo/vector-icons';
import { ReactNode } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Switch, View } from "react-native";
import { DIETS, INTOLERANCES } from '../../api/recipes_api';
import { AppText } from '../../components/AppText';
import OptionChips from '../../components/ui/OptionChips';
import { Colors } from '../../constants/Colors';
import { useColors, useDarkMode, useSettings } from '../../context/recipe_context';

const UNIT_OPTIONS = [
  { label: 'US (cups, oz, lb)', value: 'us' },
  { label: 'Metric (ml, g, kg)', value: 'metric' },
];

export default function Settings() {
  const c = useColors();
  const [dark, setDark] = useDarkMode();
  const { settings, updateSettings } = useSettings();
  const { units, diet, intolerances, checkedToBottom } = settings;

  const toggleIntolerance = (value: string) =>
    updateSettings({
      intolerances: intolerances.includes(value) ? intolerances.filter((i) => i !== value) : [...intolerances, value],
    });

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Section title="Appearance">
        <Row label="Dark Mode">
          <Switch value={dark} onValueChange={setDark} trackColor={{ true: Colors.volsOrange }} />
        </Row>
      </Section>

      <Section
        title="Units"
        note="Changes how amounts show on recipes and your grocery list. What you typed is kept, so you can switch back anytime."
      >
        <OptionChips
          options={UNIT_OPTIONS}
          isSelected={(value) => value === units}
          onPress={(value) => updateSettings({ units: value as 'us' | 'metric' })}
        />
      </Section>

      <Section title="Discover" note="Discover only shows recipes that fit your diet and leave out your allergies.">
        <AppText variant="itemTitle">Diet</AppText>
        <OptionChips
          options={[{ label: 'Any', value: '' }, ...DIETS]}
          isSelected={(value) => value === (diet ?? '')}
          onPress={(value) => updateSettings({ diet: value || null })}
        />
        <AppText variant="itemTitle" style={styles.subheading}>Allergies</AppText>
        <OptionChips options={INTOLERANCES} isSelected={(value) => intolerances.includes(value)} onPress={toggleIntolerance} multiple />
      </Section>

      <Section title="Grocery List">
        <Row label="Move checked items to bottom">
          <Switch
            value={checkedToBottom}
            onValueChange={(on) => updateSettings({ checkedToBottom: on })}
            trackColor={{ true: Colors.volsOrange }}
          />
        </Row>
      </Section>

      <Section title="About">
        <Row label="Version">
          <AppText style={{ color: c.textMuted }}>{Constants.expoConfig?.version ?? '–'}</AppText>
        </Row>
        <Pressable
          style={({ pressed }) => [styles.row, pressed && styles.pressed]}
          onPress={() => Linking.openURL('https://spoonacular.com/food-api')}
          accessibilityRole="link"
          accessibilityLabel="Recipe data from Spoonacular"
        >
          <AppText>Recipe data from Spoonacular</AppText>
          <Ionicons name="open-outline" size={18} color={Colors.link} />
        </Pressable>
      </Section>
    </ScrollView>
  );
}

function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  const c = useColors();
  return (
    <View style={styles.section}>
      <AppText variant="sectionTitle">{title}</AppText>
      {note && <AppText variant="secondary" style={{ color: c.textMuted }}>{note}</AppText>}
      {children}
    </View>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={styles.row}>
      <AppText style={styles.rowLabel}>{label}</AppText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, paddingBottom: 40, gap: 32 },
  section: { gap: 12 },
  subheading: { marginTop: 8 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 44 },
  rowLabel: { flex: 1 },
  pressed: { opacity: 0.6 },
});
