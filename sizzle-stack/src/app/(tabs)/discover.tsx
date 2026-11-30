import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { CUISINES, DIETS, INTOLERANCES } from '../../api/recipes_api';
import { AppText } from '../../components/AppText';
import CuisineChips from '../../components/recipes/CuisineChips';
import RecipeGrid from '../../components/recipes/RecipeGrid';
import PrimaryButton from '../../components/ui/PrimaryButton';
import { Colors } from '../../constants/Colors';
import { fieldBorder } from '../../constants/Styles';
import { Recipe, useColors, useSettings } from '../../context/recipe_context';
import { useDiscoverRecipes } from '../../hooks/useDiscoverRecipes';

export default function Discover() {
  const c = useColors();
  const [query, setQuery] = useState('');
  const router = useRouter();
  const [cuisine, setCuisine] = useState<string | null>(null);
  const { results, loading, error, search, browseCuisine } = useDiscoverRecipes();
  const { diet, intolerances } = useSettings().settings;
  const labelOf = (list: { label: string; value: string }[], value: string) =>
    list.find((o) => o.value === value)?.label ?? value;
  // e.g. "Vegetarian · No Peanut, Dairy"
  const filterSummary = [
    diet && labelOf(DIETS, diet),
    intolerances.length > 0 && `No ${intolerances.map((i) => labelOf(INTOLERANCES, i)).join(', ')}`,
  ].filter(Boolean).join(' · ');

  const handleSearch = () => {
    if (!query.trim()) return;
    setCuisine(null);
    search(query);
  };

  const handleSelectCuisine = (selected: string) => {
    setQuery('');
    setCuisine(selected);
    browseCuisine(selected);
  };

  const openRecipe = (recipe: Recipe) =>
    router.push({ pathname: '/recipe-detail', params: { id: String(recipe.id), source: 'discover' } });

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardDismissMode="on-drag" keyboardShouldPersistTaps="handled">
      <AppText variant="sectionTitle">Discover New Recipes:</AppText>
      <View style={styles.row}>
        <TextInput
          style={[styles.input, { color: c.text }]}
          placeholder="Search recipes..."
          placeholderTextColor={c.textMuted}
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={handleSearch}
          returnKeyType="search"
          autoCapitalize="none"
        />
        <PrimaryButton label="Search" onPress={handleSearch} disabled={loading} style={styles.button} />
      </View>
      <CuisineChips cuisines={CUISINES} selected={cuisine} onSelect={handleSelectCuisine} />
      {filterSummary !== '' && (
        <View style={styles.filters}>
          <AppText variant="secondary" style={[styles.filterText, { color: c.textMuted }]}>Filters: {filterSummary}</AppText>
          <Pressable onPress={() => router.navigate('/settings')} hitSlop={8} accessibilityRole="button" accessibilityLabel="Change filters">
            <AppText variant="button" style={styles.change}>Change</AppText>
          </Pressable>
        </View>
      )}

      {loading && <ActivityIndicator color={Colors.volsOrange} />}
      {error && <AppText style={{ color: 'red' }}>{error}</AppText>}
      <RecipeGrid recipes={results} onPressRecipe={openRecipe} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, gap: 20 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  input: { ...fieldBorder, flex: 1, padding: 12, fontSize: 16 },
  button: { paddingHorizontal: 16 },
  filters: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  filterText: { flex: 1 },
  change: { color: Colors.link },
});
