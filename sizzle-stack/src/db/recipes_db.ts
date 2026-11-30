import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';
import type { SQLiteDatabase } from 'expo-sqlite';
import type { Folder, Ingredient, NewFolder, NewRecipe, Recipe } from '../context/recipe_context';

export const DATABASE_NAME = 'sizzle-stack.db';

const DATABASE_VERSION = 4;

// Picked photos live in the image picker's cache, which the OS can clear,
// so they are copied into the app's document directory before being saved.
const imagesDir = new Directory(Paths.document, 'recipe-images');

interface RecipeRow {
  id: number;
  title: string;
  instructions: string;
  image: string;
  ingredients: string;
  ready_in_minutes: number | null;
  servings: number | null;
  folder_id: number | null;
}

// Runs once when the database opens. Bump DATABASE_VERSION and add a step
// below whenever the schema changes.
export async function migrateDbIfNeeded(db: SQLiteDatabase) {
  const result = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let currentVersion = result?.user_version ?? 0;

  if (currentVersion >= DATABASE_VERSION) return;

  if (currentVersion === 0) {
    await db.execAsync(`
      PRAGMA journal_mode = 'wal';
      CREATE TABLE IF NOT EXISTS recipes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        instructions TEXT NOT NULL,
        image TEXT NOT NULL DEFAULT '',
        ingredients TEXT NOT NULL DEFAULT '[]',
        created_at INTEGER NOT NULL
      );
    `);
    currentVersion = 1;
  }

  // Versions 1 and 2: add the time and servings columns. Some databases were
  // marked as version 2 during development without getting these columns,
  // so this checks which columns exist instead of trusting the version number.
  if (currentVersion < 3) {
    const columns = await db.getAllAsync<{ name: string }>('PRAGMA table_info(recipes)');
    const has = (name: string) => columns.some((c) => c.name === name);
    if (!has('ready_in_minutes')) await db.execAsync('ALTER TABLE recipes ADD COLUMN ready_in_minutes INTEGER');
    if (!has('servings')) await db.execAsync('ALTER TABLE recipes ADD COLUMN servings INTEGER');
    currentVersion = 3;
  }

  // Version 4: folders. A recipe points at the one folder it's in, or NULL for the home screen.
  if (currentVersion < 4) {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS folders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        color TEXT NOT NULL,
        image TEXT NOT NULL DEFAULT '',
        created_at INTEGER NOT NULL
      );
    `);
    const columns = await db.getAllAsync<{ name: string }>('PRAGMA table_info(recipes)');
    if (!columns.some((c) => c.name === 'folder_id')) {
      await db.execAsync('ALTER TABLE recipes ADD COLUMN folder_id INTEGER');
    }
    currentVersion = 4;
  }

  await db.execAsync(`PRAGMA user_version = ${DATABASE_VERSION}`);
}

export async function getAllRecipes(db: SQLiteDatabase): Promise<Recipe[]> {
  const rows = await db.getAllAsync<RecipeRow>(
    'SELECT id, title, instructions, image, ingredients, ready_in_minutes, servings, folder_id FROM recipes ORDER BY created_at ASC'
  );
  return rows.map(rowToRecipe);
}

export async function insertRecipe(db: SQLiteDatabase, recipe: NewRecipe): Promise<Recipe> {
  const image = await persistImage(recipe.image);
  const result = await db.runAsync(
    'INSERT INTO recipes (title, instructions, image, ingredients, ready_in_minutes, servings, folder_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    recipe.title,
    recipe.instructions,
    image,
    JSON.stringify(recipe.ingredients),
    recipe.readyInMinutes,
    recipe.servings,
    recipe.folderId,
    Date.now()
  );
  return { ...recipe, id: result.lastInsertRowId, image: resolveImageUri(image) };
}

// Saves a new photo for a recipe and removes the one it replaces.
// Returns the uri to display.
export async function updateRecipeImage(db: SQLiteDatabase, id: number, imageUri: string): Promise<string> {
  const existing = await db.getFirstAsync<{ image: string }>('SELECT image FROM recipes WHERE id = ?', id);
  const image = await persistImage(imageUri);
  await db.runAsync('UPDATE recipes SET image = ? WHERE id = ?', image, id);
  if (existing?.image) deleteImage(existing.image);
  return resolveImageUri(image);
}

// Saves edits to every field of a recipe except its folder, which only moveRecipeToFolder changes. The photo is only re-copied when it changed.
export async function updateRecipe(db: SQLiteDatabase, id: number, recipe: NewRecipe): Promise<Recipe> {
  const existing = await db.getFirstAsync<{ image: string }>('SELECT image FROM recipes WHERE id = ?', id);
  const oldImage = existing?.image ?? '';
  // The form passes back the displayed uri when the photo wasn't changed.
  const imageChanged = recipe.image !== resolveImageUri(oldImage);
  const image = imageChanged ? await persistImage(recipe.image) : oldImage;
  await db.runAsync(
    'UPDATE recipes SET title = ?, instructions = ?, image = ?, ingredients = ?, ready_in_minutes = ?, servings = ? WHERE id = ?',
    recipe.title,
    recipe.instructions,
    image,
    JSON.stringify(recipe.ingredients),
    recipe.readyInMinutes,
    recipe.servings,
    id
  );
  if (imageChanged && oldImage) deleteImage(oldImage);
  return { ...recipe, id, image: resolveImageUri(image) };
}

export async function deleteRecipe(db: SQLiteDatabase, id: number) {
  const existing = await db.getFirstAsync<{ image: string }>('SELECT image FROM recipes WHERE id = ?', id);
  await db.runAsync('DELETE FROM recipes WHERE id = ?', id);
  if (existing?.image) deleteImage(existing.image);
}

function rowToRecipe(row: RecipeRow): Recipe {
  let ingredients: Ingredient[] = [];
  try {
    ingredients = JSON.parse(row.ingredients);
  } catch (e) {
    console.warn(`Failed to parse ingredients for recipe ${row.id}`, e);
  }
  return {
    id: row.id,
    title: row.title,
    instructions: row.instructions,
    image: resolveImageUri(row.image),
    ingredients,
    readyInMinutes: row.ready_in_minutes,
    servings: row.servings,
    folderId: row.folder_id,
  };
}

// Puts a recipe in a folder, or back on the home screen with null.
export async function moveRecipeToFolder(db: SQLiteDatabase, recipeId: number, folderId: number | null) {
  await db.runAsync('UPDATE recipes SET folder_id = ? WHERE id = ?', folderId, recipeId);
}

export async function getAllFolders(db: SQLiteDatabase): Promise<Folder[]> {
  const rows = await db.getAllAsync<Folder>('SELECT id, name, color, image FROM folders ORDER BY created_at ASC');
  return rows.map((row) => ({ ...row, image: resolveImageUri(row.image) }));
}

export async function insertFolder(db: SQLiteDatabase, folder: NewFolder): Promise<Folder> {
  const image = await persistImage(folder.image);
  const result = await db.runAsync(
    'INSERT INTO folders (name, color, image, created_at) VALUES (?, ?, ?, ?)',
    folder.name,
    folder.color,
    image,
    Date.now()
  );
  return { ...folder, id: result.lastInsertRowId, image: resolveImageUri(image) };
}

// Same photo handling as updateRecipe: only re-copied when it changed, and the old file is removed.
export async function updateFolder(db: SQLiteDatabase, id: number, folder: NewFolder): Promise<Folder> {
  const existing = await db.getFirstAsync<{ image: string }>('SELECT image FROM folders WHERE id = ?', id);
  const oldImage = existing?.image ?? '';
  const imageChanged = folder.image !== resolveImageUri(oldImage);
  const image = imageChanged ? await persistImage(folder.image) : oldImage;
  await db.runAsync('UPDATE folders SET name = ?, color = ?, image = ? WHERE id = ?', folder.name, folder.color, image, id);
  if (imageChanged && oldImage) deleteImage(oldImage);
  return { ...folder, id, image: resolveImageUri(image) };
}

// Deletes only the folder. Its recipes go back to the home screen.
export async function deleteFolder(db: SQLiteDatabase, id: number) {
  const existing = await db.getFirstAsync<{ image: string }>('SELECT image FROM folders WHERE id = ?', id);
  await db.withTransactionAsync(async () => {
    await db.runAsync('UPDATE recipes SET folder_id = NULL WHERE folder_id = ?', id);
    await db.runAsync('DELETE FROM folders WHERE id = ?', id);
  });
  if (existing?.image) deleteImage(existing.image);
}

// Copies a picked image into app storage and returns the stored file name.
// Only the name is stored because the documents path can change between
// app updates on iOS. Web URLs (e.g. Discover recipes) are stored as-is.
async function persistImage(uri: string): Promise<string> {
  if (!uri || Platform.OS === 'web' || /^https?:/.test(uri)) return uri;

  imagesDir.create({ idempotent: true, intermediates: true });
  const source = new File(uri);
  const extension = source.extension || '.jpg';
  const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${extension}`;
  await source.copy(new File(imagesDir, fileName));
  return fileName;
}

function resolveImageUri(image: string): string {
  if (!image || image.includes(':')) return image;
  return new File(imagesDir, image).uri;
}

function deleteImage(image: string) {
  if (image.includes(':')) return;
  try {
    const file = new File(imagesDir, image);
    if (file.exists) file.delete();
  } catch (e) {
    console.warn('Failed to delete recipe image', e);
  }
}
