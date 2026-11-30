import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import Storage from 'expo-sqlite/kv-store';
import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { Appearance, useColorScheme } from 'react-native';
import { Palettes } from '../constants/Colors';
import * as RecipesDb from '../db/recipes_db';
import { addQuantity, displayName, groceryKey } from '../utils/ingredients';
import type { UnitSystem } from '../utils/units';

// Keep this as one file. Do not split up the context

export interface Ingredient {
  amount: string;
  unit: string;
  name: string;
}

export interface Recipe {
  id: number;
  title: string;
  instructions: string;
  image: string;
  ingredients: Ingredient[];
  readyInMinutes: number | null;
  servings: number | null;
  folderId: number | null; // null means it shows on the home screen
}

// A named group of recipes. `image` is '' when the folder has no photo.
export interface Folder {
  id: number;
  name: string;
  color: string;
  image: string;
}

export type NewFolder = Omit<Folder, 'id'>;

export interface Quantity {
  amount: string;
  unit: string;
}

// One row on the grocery list. `parts` holds one amount per unit that can't be converted
// into the others, e.g. "1 lb" and "2 stalk" for "1 lb + 2 stalk Celery".
export interface GroceryItem {
  id: string;
  name: string;
  parts: Quantity[];
  checked: boolean;
}

interface GroceryContextType {
  items: GroceryItem[];
  addItems: (ingredients: Ingredient[]) => void;
  toggleItem: (id: string) => void;
  removeItem: (id: string) => void;
  restoreItem: (item: GroceryItem, index: number) => void;
  clearList: () => void;
  clearChecked: () => void;
}

export interface Settings {
  units: UnitSystem;
  diet: string | null; // a Spoonacular diet, e.g. 'vegetarian'
  intolerances: string[]; // Spoonacular intolerances, e.g. ['peanut', 'dairy']
  checkedToBottom: boolean; // grocery list
}

interface SettingsContextType {
  settings: Settings;
  updateSettings: (changes: Partial<Settings>) => void;
}

export type NewRecipe = Omit<Recipe, 'id'>;

interface RecipesContextType {
  recipes: Recipe[];
  loading: boolean;
  addRecipe: (recipe: NewRecipe) => Promise<void>;
  updateRecipe: (id: number, recipe: NewRecipe) => Promise<void>;
  updateRecipeImage: (id: number, imageUri: string) => Promise<void>;
  deleteRecipe: (id: number) => Promise<void>;
  folders: Folder[];
  addFolder: (folder: NewFolder) => Promise<void>;
  updateFolder: (id: number, folder: NewFolder) => Promise<void>;
  deleteFolder: (id: number) => Promise<void>;
  moveRecipe: (recipeId: number, folderId: number | null) => Promise<void>;
}

const RecipesContext = createContext<RecipesContextType | undefined>(undefined);
const GroceryContext = createContext<GroceryContextType | undefined>(undefined);
const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export function RecipesProvider({ children }: { children: ReactNode }) {
  return (
    <SQLiteProvider databaseName={RecipesDb.DATABASE_NAME} onInit={RecipesDb.migrateDbIfNeeded}>
      <RecipesStore>{children}</RecipesStore>
    </SQLiteProvider>
  );
}

const GROCERY_KEY = 'groceryList';

// The grocery list is saved on the device so it's still there after the app is closed.
export function GroceryProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<GroceryItem[]>(() => {
    try {
      const saved = Storage.getItemSync(GROCERY_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      console.warn('Failed to read grocery list', e);
      return [];
    }
  });

  useEffect(() => {
    try {
      Storage.setItemSync(GROCERY_KEY, JSON.stringify(items));
    } catch (e) {
      console.warn('Failed to save grocery list', e);
    }
  }, [items]);

  const addItems = (ingredients: Ingredient[]) => {
    setItems((prev) =>
      ingredients.reduce((list, ing) => {
        if (!ing.name.trim()) return list;
        const key = groceryKey(ing.name);
        const existing = list.find((item) => groceryKey(item.name) === key);
        if (existing) {
          return list.map((item) =>
            item === existing ? { ...item, parts: addQuantity(item.parts, ing), checked: false } : item
          );
        }
        return [
          ...list,
          { id: `${Date.now()}-${Math.random()}`, name: displayName(ing.name), parts: addQuantity([], ing), checked: false },
        ];
      }, prev)
    );
  };

  const toggleItem = (id: string) =>
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, checked: !i.checked } : i)));

  const removeItem = (id: string) => setItems((prev) => prev.filter((i) => i.id !== id));

  // Puts a removed item back where it was, keeping its id and checked state.
  const restoreItem = (item: GroceryItem, index: number) =>
    setItems((prev) => [...prev.slice(0, index), item, ...prev.slice(index)]);

  const clearList = () => setItems([]);

  const clearChecked = () => setItems((prev) => prev.filter((i) => !i.checked));

  return (
    <GroceryContext.Provider value={{ items, addItems, toggleItem, removeItem, restoreItem, clearList, clearChecked }}>
      {children}
    </GroceryContext.Provider>
  );
}

const SETTINGS_KEY = 'settings';

const DEFAULT_SETTINGS: Settings = { units: 'us', diet: null, intolerances: [], checkedToBottom: true };

// Settings are saved on the device and read back when the app opens.
export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(() => {
    try {
      const saved = Storage.getItemSync(SETTINGS_KEY);
      return saved ? { ...DEFAULT_SETTINGS, ...JSON.parse(saved) } : DEFAULT_SETTINGS;
    } catch (e) {
      console.warn('Failed to read settings', e);
      return DEFAULT_SETTINGS;
    }
  });

  const updateSettings = (changes: Partial<Settings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...changes };
      Storage.setItemSync(SETTINGS_KEY, JSON.stringify(next));
      return next;
    });
  };

  return <SettingsContext.Provider value={{ settings, updateSettings }}>{children}</SettingsContext.Provider>;
}

const SCHEME_KEY = 'colorScheme';

export function restoreColorScheme() {
  const saved = Storage.getItemSync(SCHEME_KEY);
  if (saved === 'light' || saved === 'dark') Appearance.setColorScheme(saved);
}

export function useColors() {
  return Palettes[useColorScheme() === 'dark' ? 'dark' : 'light'];
}

export function useDarkMode() {
  const dark = useColorScheme() === 'dark';
  const setDark = (on: boolean) => {
    const scheme = on ? 'dark' : 'light';
    Appearance.setColorScheme(scheme);
    Storage.setItemSync(SCHEME_KEY, scheme);
  };
  return [dark, setDark] as const;
}

function RecipesStore({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([RecipesDb.getAllRecipes(db), RecipesDb.getAllFolders(db)])
      .then(([savedRecipes, savedFolders]) => {
        setRecipes(savedRecipes);
        setFolders(savedFolders);
      })
      .catch((e) => console.warn('Failed to load recipes', e))
      .finally(() => setLoading(false));
  }, [db]);

  const addRecipe = async (recipe: NewRecipe) => {
    const saved = await RecipesDb.insertRecipe(db, recipe);
    setRecipes((prev) => [...prev, saved]);
  };

  const updateRecipe = async (id: number, recipe: NewRecipe) => {
    const saved = await RecipesDb.updateRecipe(db, id, recipe);
    // The edit form doesn't change folders, so keep whatever folder the recipe is in now.
    setRecipes((prev) => prev.map((r) => (r.id === id ? { ...saved, folderId: r.folderId } : r)));
  };

  const updateRecipeImage = async (id: number, imageUri: string) => {
    const image = await RecipesDb.updateRecipeImage(db, id, imageUri);
    setRecipes((prev) => prev.map((r) => (r.id === id ? { ...r, image } : r)));
  };

  const deleteRecipe = async (id: number) => {
    await RecipesDb.deleteRecipe(db, id);
    setRecipes((prev) => prev.filter((r) => r.id !== id));
  };

  const addFolder = async (folder: NewFolder) => {
    const saved = await RecipesDb.insertFolder(db, folder);
    setFolders((prev) => [...prev, saved]);
  };

  const updateFolder = async (id: number, folder: NewFolder) => {
    const saved = await RecipesDb.updateFolder(db, id, folder);
    setFolders((prev) => prev.map((f) => (f.id === id ? saved : f)));
  };

  // Its recipes go back to the home screen rather than being deleted.
  const deleteFolder = async (id: number) => {
    await RecipesDb.deleteFolder(db, id);
    setFolders((prev) => prev.filter((f) => f.id !== id));
    setRecipes((prev) => prev.map((r) => (r.folderId === id ? { ...r, folderId: null } : r)));
  };

  // Moves on screen right away so a drop feels instant, and moves back if saving fails.
  const moveRecipe = async (recipeId: number, folderId: number | null) => {
    const previous = recipes.find((r) => r.id === recipeId)?.folderId ?? null;
    const setFolder = (value: number | null) =>
      setRecipes((prev) => prev.map((r) => (r.id === recipeId ? { ...r, folderId: value } : r)));
    setFolder(folderId);
    try {
      await RecipesDb.moveRecipeToFolder(db, recipeId, folderId);
    } catch (e) {
      setFolder(previous);
      throw e;
    }
  };

  return (
    <RecipesContext.Provider
      value={{
        recipes, loading, addRecipe, updateRecipe, updateRecipeImage, deleteRecipe,
        folders, addFolder, updateFolder, deleteFolder, moveRecipe,
      }}
    >
      {children}
    </RecipesContext.Provider>
  );
}

export function useRecipes() {
  const ctx = useContext(RecipesContext);
  if (!ctx) throw new Error('useRecipes must be used within a RecipesProvider');
  return ctx;
}

export function useGrocery() {
  const ctx = useContext(GroceryContext);
  if (!ctx) throw new Error('useGrocery must be used within a GroceryProvider');
  return ctx;
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used within a SettingsProvider');
  return ctx;
}
