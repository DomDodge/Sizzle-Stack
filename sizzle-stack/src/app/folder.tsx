import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet } from 'react-native';
import FolderForm from '../components/folders/FolderForm';
import MoveOutBar from '../components/folders/MoveOutBar';
import { DragProvider, DragScrollView } from '../components/recipes/DragProvider';
import RecipeGrid from '../components/recipes/RecipeGrid';
import BottomSheet, { useAfterSheetClose } from '../components/ui/BottomSheet';
import EmptyState from '../components/ui/EmptyState';
import FloatingButton from '../components/ui/FloatingButton';
import HeaderButton from '../components/ui/HeaderButton';
import { headerTitleStyle } from '../constants/Typography';
import { Recipe, useColors, useRecipes } from '../context/recipe_context';

// The recipes inside one folder. Drag a recipe onto the bar that appears at the top to move it out.
export default function FolderScreen() {
  const router = useRouter();
  const c = useColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { folders, recipes, updateFolder, deleteFolder, moveRecipe } = useRecipes();
  const [editing, setEditing] = useState(false);
  const { runAfterClose, onDismiss } = useAfterSheetClose();

  const folder = folders.find((f) => f.id === Number(id));
  const inFolder = recipes.filter((r) => r.folderId === Number(id));

  if (!folder) {
    return (
      <>
        <Stack.Screen options={{ title: 'Folder' }} />
        <EmptyState icon="folder-outline" message="This folder no longer exists." style={styles.empty} />
      </>
    );
  }

  const moveOut = (recipe: Recipe) => {
    moveRecipe(recipe.id, null).catch((e) => {
      console.warn('Failed to move recipe', e);
      Alert.alert('Could not move recipe', 'Please try again.');
    });
  };

  // Leave the screen first, so it never shows a folder that's gone.
  const remove = () => {
    runAfterClose(() => {
      router.back();
      deleteFolder(folder.id).catch((e) => {
        console.warn('Failed to delete folder', e);
        Alert.alert('Could not delete folder', 'Please try again.');
      });
    });
    setEditing(false);
  };

  return (
    <DragProvider>
      <Stack.Screen
        options={{
          title: folder.name,
          headerTitleStyle: { ...headerTitleStyle, color: folder.color },
          headerRight: () => <HeaderButton icon="create-outline" label="Edit" onPress={() => setEditing(true)} />,
        }}
      />

      {/* Background set here because the Stack's contentStyle didn't follow the dark mode switch. */}
      <DragScrollView style={{ backgroundColor: c.background }} contentContainerStyle={styles.container}>
        {inFolder.length === 0 ? (
          <EmptyState
            icon="folder-open-outline"
            message={'Nothing in here yet.\nTap + to add a recipe, or drag one in from the Recipes screen.'}
            style={styles.empty}
          />
        ) : (
          <RecipeGrid recipes={inFolder} />
        )}
      </DragScrollView>

      <MoveOutBar color={folder.color} onDrop={moveOut} />

      <FloatingButton
        icon="add"
        label={`Add a recipe to ${folder.name}`}
        onPress={() => router.push({ pathname: '/add-recipe', params: { folderId: String(folder.id) } })}
      />

      <BottomSheet
        visible={editing}
        onClose={() => setEditing(false)}
        onDismiss={onDismiss}
        closeLabel="Cancel"
        closeIcon="close-circle"
      >
        <FolderForm
          existing={folder}
          recipes={inFolder}
          defaultColor={folder.color}
          onSubmit={async (changes) => {
            await updateFolder(folder.id, changes);
            setEditing(false);
          }}
          onDelete={remove}
        />
      </BottomSheet>
    </DragProvider>
  );
}

const styles = StyleSheet.create({
  // Extra bottom padding so the last row of cards can scroll out from under the + button.
  container: { padding: 20, paddingBottom: 100, gap: 20 },
  empty: { paddingVertical: 40, paddingHorizontal: 20 },
});
