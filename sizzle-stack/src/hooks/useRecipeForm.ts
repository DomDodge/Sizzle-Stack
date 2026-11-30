import { useState } from 'react';
import { Alert, Platform } from 'react-native';
import { Ingredient, Recipe, useRecipes } from '../context/recipe_context';
import { emptyIngredient } from '../utils/ingredients';
import { prepareRecipe } from '../utils/recipes';

// Holds the recipe form state and saves it to the database.
// Pass an existing recipe to edit it instead of creating a new one,
// or a folderId to create the new recipe inside that folder.
export function useRecipeForm(onSaved: () => void, existing?: Recipe, onDeleted?: () => void, folderId?: number) {
  const { addRecipe, updateRecipe, deleteRecipe } = useRecipes();
  const [title, setTitle] = useState(existing?.title ?? '');
  const [image, setImage] = useState(existing?.image ?? '');
  const [ingredients, setIngredients] = useState<Ingredient[]>(
    existing?.ingredients.length ? existing.ingredients : [emptyIngredient()]
  );
  const [instructions, setInstructions] = useState(existing?.instructions ?? '');
  const [readyInMinutes, setReadyInMinutes] = useState(existing?.readyInMinutes?.toString() ?? '');
  const [servings, setServings] = useState(existing?.servings?.toString() ?? '');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const busy = saving || deleting;

  const recipe = prepareRecipe({
    title, image, ingredients, instructions, readyInMinutes, servings,
    folderId: existing ? existing.folderId : folderId,
  });
  const isFormValid = !!recipe && !busy;

  // What the form held when it opened, so we can tell if anything has been typed since.
  const fields = { title, image, ingredients, instructions, readyInMinutes, servings };
  const [initialFields] = useState(() => JSON.stringify(fields));
  const hasChanges = JSON.stringify(fields) !== initialFields;

  const submit = async () => {
    if (!recipe || busy) return;

    setSaving(true);
    try {
      await (existing ? updateRecipe(existing.id, recipe) : addRecipe(recipe));
      onSaved();
    } catch (e) {
      console.warn('Failed to save recipe', e);
      Alert.alert('Could not save recipe', e instanceof Error ? e.message : String(e));
      setSaving(false);
    }
  };

  const deleteExisting = async () => {
    if (!existing || busy) return;

    setDeleting(true);
    try {
      await deleteRecipe(existing.id);
      onDeleted?.();
    } catch (e) {
      console.warn('Failed to delete recipe', e);
      Alert.alert('Could not delete recipe', e instanceof Error ? e.message : String(e));
      setDeleting(false);
    }
  };

  // Asks first, since a deleted recipe can't be brought back.
  const confirmDelete = () => {
    if (!existing || busy) return;
    // Alert.alert does nothing on web.
    if (Platform.OS === 'web') return deleteExisting();
    Alert.alert('Delete recipe?', `"${existing.title}" will be removed for good.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: deleteExisting },
    ]);
  };

  return {
    title, setTitle,
    image, setImage,
    ingredients, setIngredients,
    instructions, setInstructions,
    readyInMinutes, setReadyInMinutes,
    servings, setServings,
    saving, isFormValid, submit, hasChanges,
    deleting, busy, confirmDelete,
  };
}

export type RecipeFormState = ReturnType<typeof useRecipeForm>;
