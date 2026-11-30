import { Stack, useLocalSearchParams, usePreventRemove, useRouter } from "expo-router";
import { Alert, Keyboard, Platform, ScrollView, StyleSheet } from 'react-native';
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
// A `folderId` param puts the new recipe in that folder.
export default function AddRecipeScreen() {
  const router = useRouter();
  const { id, folderId } = useLocalSearchParams<{ id?: string; folderId?: string }>();
  const { recipes } = useRecipes();
  const existing = id ? recipes.find((r) => r.id === Number(id)) : undefined;
  // After a delete, go back to the list: the detail screen underneath would show a recipe that no longer exists.
  const form = useRecipeForm(
    () => {
      allowLeave();
      router.back();
    },
    existing,
    () => {
      allowLeave();
      router.dismissTo('/');
    },
    folderId ? Number(folderId) : undefined
  );

  // Swiping the sheet down or tapping Back would throw away what's been typed,
  // so ask first. This also stops an accidental swipe from closing the sheet.
  const allowLeave = usePreventRemove(form.hasChanges && !form.busy, ({ repeat }) => {
    Alert.alert(
      existing ? 'Discard changes?' : 'Discard recipe?',
      existing ? 'Your edits to this recipe will be lost.' : 'The recipe you started will be lost.',
      [
        { text: 'Keep Editing', style: 'cancel' },
        { text: 'Discard', style: 'destructive', onPress: repeat },
      ]
    );
  });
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
