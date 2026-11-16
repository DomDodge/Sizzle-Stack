import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { Keyboard, Platform, ScrollView, StyleSheet } from 'react-native';
import RecipeForm from '../components/recipe-form/RecipeForm';
import BottomBar from '../components/ui/BottomBar';
import DismissKeyboardView from '../components/ui/DismissKeyboardView';
import HeaderButton from '../components/ui/HeaderButton';
import PrimaryButton from '../components/ui/PrimaryButton';
import { Colors } from '../constants/Colors';
import { useColors, useRecipes } from '../context/recipe_context';
import { useKeyboardVisible } from '../hooks/useKeyboardVisible';
import { useRecipeForm } from '../hooks/useRecipeForm';

// Adds a new recipe, or edits one when opened with an `id` param.
export default function AddRecipeScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { recipes } = useRecipes();
  const existing = id ? recipes.find((r) => r.id === Number(id)) : undefined;
  // After a delete, go back to the list: the detail screen underneath would show a recipe that no longer exists.
  const form = useRecipeForm(() => router.back(), existing, () => router.dismissTo('/'));
  const keyboardVisible = useKeyboardVisible();
  const c = useColors();

  return (
    // Background set here because the Stack's contentStyle didn't follow the dark mode switch.
    <DismissKeyboardView style={[styles.container, { backgroundColor: c.background }]}>
      {/* A "Done" checkmark in the header closes the keyboard, which matters for
          the number pad and multiline instructions since they have no return key to close it. */}
      <Stack.Screen
        options={{
          title: existing ? 'Edit Recipe' : 'Add New Recipe',
          headerRight: () =>
            keyboardVisible ? <HeaderButton icon="checkmark-circle" label="Done" onPress={Keyboard.dismiss} /> : null,
        }}
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        automaticallyAdjustKeyboardInsets
      >
        <RecipeForm form={form} />
      </ScrollView>

      {/* Hidden while typing so it doesn't cover the inputs. */}
      {!keyboardVisible && (
        <BottomBar>
          <PrimaryButton
            label={form.saving ? 'Saving...' : existing ? 'Save Changes' : 'Submit Recipe'}
            onPress={form.submit}
            disabled={!form.isFormValid}
            style={styles.submitButton}
          />
          {existing && (
            <PrimaryButton
              label={form.deleting ? 'Deleting...' : 'Delete Recipe'}
              onPress={form.confirmDelete}
              disabled={form.busy}
              style={styles.deleteButton}
            />
          )}
        </BottomBar>
      )}
    </DismissKeyboardView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 100 },
  submitButton: { backgroundColor: Colors.link },
  deleteButton: { backgroundColor: Colors.danger },
});
