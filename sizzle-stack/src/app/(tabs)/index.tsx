import { useRouter } from "expo-router";
import { useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, View } from "react-native";
import { AppText } from '../../components/AppText';
import FolderBar from '../../components/folders/FolderBar';
import FolderForm from '../../components/folders/FolderForm';
import NewItemChooser from '../../components/folders/NewItemChooser';
import { DragProvider, DragScrollView } from '../../components/recipes/DragProvider';
import RecipeGrid from '../../components/recipes/RecipeGrid';
import BottomSheet, { useAfterSheetClose } from '../../components/ui/BottomSheet';
import EmptyState from '../../components/ui/EmptyState';
import FloatingButton from '../../components/ui/FloatingButton';
import { Colors, FolderColors } from '../../constants/Colors';
import { Recipe, useColors, useRecipes } from '../../context/recipe_context';

export default function Index() {
  const router = useRouter();
  const c = useColors();
  const { recipes, folders, loading, addFolder, moveRecipe } = useRecipes();
  const [sheet, setSheet] = useState<'choose' | 'folder' | null>(null);
  const { runAfterClose, onDismiss } = useAfterSheetClose();

  // Recipes in a folder only show when that folder is opened.
  const looseRecipes = recipes.filter((r) => r.folderId == null);

  const openNewRecipe = () => {
    runAfterClose(() => router.push('/add-recipe'));
    setSheet(null);
  };

  const moveInto = (folderId: number) => (recipe: Recipe) => {
    moveRecipe(recipe.id, folderId).catch((e) => {
      console.warn('Failed to move recipe', e);
      Alert.alert('Could not move recipe', 'Please try again.');
    });
  };

  return (
    <DragProvider>
      <DragScrollView contentContainerStyle={styles.container}>
        {loading ? (
          <ActivityIndicator color={Colors.volsOrange} />
        ) : recipes.length === 0 && folders.length === 0 ? (
          <EmptyState icon="restaurant-outline" message="No recipes yet. Tap + to add your first one!" style={styles.empty} />
        ) : (
          <>
            {folders.length > 0 && (
              <View style={styles.folders}>
                {folders.map((folder) => (
                  <FolderBar
                    key={folder.id}
                    folder={folder}
                    recipes={recipes.filter((r) => r.folderId === folder.id)}
                    onPress={() => router.push({ pathname: '/folder', params: { id: String(folder.id) } })}
                    dropKey={`folder-${folder.id}`}
                    onDropRecipe={moveInto(folder.id)}
                  />
                ))}
                {looseRecipes.length > 0 && (
                  <AppText variant="caption" style={[styles.hint, { color: c.textMuted }]}>
                    Press and hold a recipe to drag it into a folder.
                  </AppText>
                )}
              </View>
            )}
            <RecipeGrid recipes={looseRecipes} />
          </>
        )}
      </DragScrollView>

      <FloatingButton icon="add" label="Add a recipe or folder" onPress={() => setSheet('choose')} />

      <BottomSheet
        visible={sheet !== null}
        onClose={() => setSheet(null)}
        onDismiss={onDismiss}
        closeLabel={sheet === 'folder' ? 'Cancel' : 'Done'}
        closeIcon={sheet === 'folder' ? 'close-circle' : 'checkmark-circle'}
      >
        {sheet === 'folder' ? (
          <FolderForm
            defaultColor={FolderColors[folders.length % FolderColors.length].value}
            onSubmit={async (folder) => {
              await addFolder(folder);
              setSheet(null);
            }}
          />
        ) : (
          <NewItemChooser onNewRecipe={openNewRecipe} onNewFolder={() => setSheet('folder')} />
        )}
      </BottomSheet>
    </DragProvider>
  );
}

const styles = StyleSheet.create({
  // Extra bottom padding so the last row of cards can scroll out from under the + button.
  container: { padding: 20, paddingBottom: 100, gap: 20 },
  empty: { paddingVertical: 40 },
  folders: { gap: 12 },
  hint: { textAlign: 'center' },
});
