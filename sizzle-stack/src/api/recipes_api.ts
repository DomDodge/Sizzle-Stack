import { Recipe } from '../context/recipe_context';
import { normalizeUnit } from '../utils/ingredients';

const API_BASE = 'https://dominicdodge.com/api/sizzle';
const SEARCH_URL = `${API_BASE}/search`;
const CUISINE_URL = `${API_BASE}/cuisine`;

// Keep in sync with $allowedCuisines in the server's cuisine endpoint.
export const CUISINES = ['Mexican', 'Asian', 'Southern', 'Italian', 'Indian', 'Mediterranean', 'Thai'];

// Diet and allergy choices for Discover. `value` is what Spoonacular expects.
// Keep in sync with $allowedDiets and $allowedIntolerances in the server's filters.php.
export const DIETS = [
  { label: 'Vegetarian', value: 'vegetarian' },
  { label: 'Vegan', value: 'vegan' },
  { label: 'Pescatarian', value: 'pescetarian' },
  { label: 'Keto', value: 'ketogenic' },
  { label: 'Paleo', value: 'paleo' },
];

export const INTOLERANCES = [
  { label: 'Dairy', value: 'dairy' },
  { label: 'Egg', value: 'egg' },
  { label: 'Gluten', value: 'gluten' },
  { label: 'Wheat', value: 'wheat' },
  { label: 'Peanut', value: 'peanut' },
  { label: 'Tree Nut', value: 'tree nut' },
  { label: 'Soy', value: 'soy' },
  { label: 'Sesame', value: 'sesame' },
  { label: 'Seafood', value: 'seafood' },
  { label: 'Shellfish', value: 'shellfish' },
];

// Only recipes that fit the diet and avoid every intolerance are returned.
export interface RecipeFilters {
  diet: string | null;
  intolerances: string[];
}

const filterParams = ({ diet, intolerances }: RecipeFilters) =>
  (diet ? `&diet=${encodeURIComponent(diet)}` : '') +
  (intolerances.length ? `&intolerances=${encodeURIComponent(intolerances.join(','))}` : '');

interface SpoonacularRecipe {
  id: number;
  title: string;
  image?: string;
  readyInMinutes?: number;
  servings?: number;
  extendedIngredients?: { name: string; measures: { us: { amount: number; unitShort: string } } }[];
  analyzedInstructions?: { steps: { step: string }[] }[];
}

export async function searchRecipes(query: string, filters: RecipeFilters): Promise<Recipe[]> {
  const res = await fetch(`${SEARCH_URL}?query=${encodeURIComponent(query)}${filterParams(filters)}`);
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  const data: { results: SpoonacularRecipe[] } = await res.json();
  return keepForDetailScreen(data.results.map(toRecipe));
}

// Random recipes for one cuisine, so each call can return different meals.
export async function getRecipesByCuisine(cuisine: string, filters: RecipeFilters): Promise<Recipe[]> {
  const res = await fetch(`${CUISINE_URL}?cuisine=${encodeURIComponent(cuisine.toLowerCase())}${filterParams(filters)}`);
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  // The newer server endpoint returns search-style `results`; the older one returned `recipes`.
  const data: { recipes?: SpoonacularRecipe[]; results?: SpoonacularRecipe[] } = await res.json();
  return keepForDetailScreen((data.results ?? data.recipes ?? []).map(toRecipe));
}

function keepForDetailScreen(recipes: Recipe[]) {
  recipes.forEach((r) => searchedRecipes.set(r.id, r));
  return recipes;
}

// Search results kept so the detail screen can show them by Spoonacular id.
const searchedRecipes = new Map<number, Recipe>();
export const getSearchedRecipe = (id: number) => searchedRecipes.get(id);

// Converts a Spoonacular result into the same shape as a saved recipe.
// The id is Spoonacular's, so it must not be used to look up saved recipes.
function toRecipe(r: SpoonacularRecipe): Recipe {
  const steps = (r.analyzedInstructions ?? []).flatMap((section) => section.steps);
  return {
    id: r.id,
    title: r.title,
    image: r.image ?? '',
    readyInMinutes: r.readyInMinutes ?? null,
    servings: r.servings ?? null,
    folderId: null,
    instructions: steps.map((s, i) => `${i + 1}. ${s.step}`).join('\n'),
    ingredients: (r.extendedIngredients ?? []).map(({ name, measures: { us } }) => ({
      amount: String(Math.round(us.amount * 100) / 100),
      unit: normalizeUnit(us.unitShort),
      name,
    })),
  };
}
