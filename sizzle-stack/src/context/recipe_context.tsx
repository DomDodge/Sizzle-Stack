import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import Storage from 'expo-sqlite/kv-store';
import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { Appearance, useColorScheme } from 'react-native';
import { Palettes } from '../constants/Colors';
import * as RecipesDb from '../db/recipes_db';
import { addQuantity, displayName, groceryKey } from '../utils/ingredients';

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
}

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
}

export type NewRecipe = Omit<Recipe, 'id'>;

interface RecipesContextType {
  recipes: Recipe[];
  loading: boolean;
  addRecipe: (recipe: NewRecipe) => Promise<void>;
  updateRecipe: (id: number, recipe: NewRecipe) => Promise<void>;
  updateRecipeImage: (id: number, imageUri: string) => Promise<void>;
  deleteRecipe: (id: number) => Promise<void>;
}

const RecipesContext = createContext<RecipesContextType | undefined>(undefined);
const GroceryContext = createContext<GroceryContextType | undefined>(undefined);

export function RecipesProvider({ children }: { children: ReactNode }) {
  return (
    <SQLiteProvider databaseName={RecipesDb.DATABASE_NAME} onInit={RecipesDb.migrateDbIfNeeded}>
      <RecipesStore>{children}</RecipesStore>
    </SQLiteProvider>
  );
}

export function GroceryProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<GroceryItem[]>([]);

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

  return (
    <GroceryContext.Provider value={{ items, addItems, toggleItem, removeItem, restoreItem, clearList }}>
      {children}
    </GroceryContext.Provider>
  );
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
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    RecipesDb.getAllRecipes(db)
      .then(setRecipes)
      .catch((e) => console.warn('Failed to load recipes', e))
      .finally(() => setLoading(false));
  }, [db]);

  const addRecipe = async (recipe: NewRecipe) => {
    const saved = await RecipesDb.insertRecipe(db, recipe);
    setRecipes((prev) => [...prev, saved]);
  };

  const updateRecipe = async (id: number, recipe: NewRecipe) => {
    const saved = await RecipesDb.updateRecipe(db, id, recipe);
    setRecipes((prev) => prev.map((r) => (r.id === id ? saved : r)));
  };

  const updateRecipeImage = async (id: number, imageUri: string) => {
    const image = await RecipesDb.updateRecipeImage(db, id, imageUri);
    setRecipes((prev) => prev.map((r) => (r.id === id ? { ...r, image } : r)));
  };

  const deleteRecipe = async (id: number) => {
    await RecipesDb.deleteRecipe(db, id);
    setRecipes((prev) => prev.filter((r) => r.id !== id));
  };

  return (
    <RecipesContext.Provider value={{ recipes, loading, addRecipe, updateRecipe, updateRecipeImage, deleteRecipe }}>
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
