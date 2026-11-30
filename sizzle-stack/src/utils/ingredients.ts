import { GroceryItem, Ingredient, Quantity } from '../context/recipe_context';
import { displayQuantities, displayQuantity, UnitSystem } from './units';

export const UNITS = ['tsp', 'tbsp', 'cup', 'oz', 'lb', 'g', 'ml', 'clove', 'pinch', 'piece'];

// Spelled-out unit names, mapped to the short form used in the grocery list.
const UNIT_ALIASES: Record<string, string> = {
  ounce: 'oz',
  pound: 'lb',
  teaspoon: 'tsp',
  tablespoon: 'tbsp',
  tb: 'tbsp',
  gram: 'g',
  kilogram: 'kg',
  milliliter: 'ml',
  millilitre: 'ml',
  liter: 'l',
  litre: 'l',
};

// Matches outside spellings like "Tbsps", "cups" or "ounces" to a short unit. Unknown units are kept as-is.
export const normalizeUnit = (unit: string) => {
  const lower = unit.trim().toLowerCase();
  const singular = lower.replace(/s$/, '');
  return UNITS.find((u) => u === lower || u === singular) ?? UNIT_ALIASES[lower] ?? UNIT_ALIASES[singular] ?? lower;
};

export const emptyIngredient =(): Ingredient => ({ amount: '', unit: 'tsp', name: '' });

// "2 cup flour" — skips any blank parts. With a unit system, amounts are shown in it.
export const formatIngredient = (ingredient: Ingredient, system?: UnitSystem) => {
  const { amount, unit } = system ? displayQuantity(ingredient, system) : ingredient;
  return [amount, unit, ingredient.name].filter(Boolean).join(' ');
};

// Two grocery items are the same when their names match, ignoring case, extra spaces and a trailing "s".
export const groceryKey = (name: string) => name.trim().replace(/\s+/g, ' ').toLowerCase().replace(/s$/, '');

// "celery" -> "Celery". Only the first letter is changed.
export const displayName = (name: string) => {
  const text = name.trim().replace(/\s+/g, ' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
};

// Parses "2", "1.5", "1/2" or "1 1/2". Returns null for anything else.
// A comma counts as a decimal point, since iPhones in some regions type "0,5".
export const parseAmount = (amount: string): number | null => {
  const text = amount.trim().replace(',', '.');
  const mixed = text.match(/^(?:(\d+(?:\.\d+)?)\s+)?(\d+)\/(\d+)$/);
  if (mixed) {
    const denominator = Number(mixed[3]);
    if (denominator === 0) return null;
    return Number(mixed[1] ?? 0) + Number(mixed[2]) / denominator;
  }
  return /^\d*\.?\d+$/.test(text) ? Number(text) : null;
};

// Adds two amounts together, e.g. "1/2" + "1" = "1.5".
// Blank amounts count as nothing; amounts that aren't numbers are joined with "+".
export const addAmounts = (a: string, b: string) => {
  if (!a.trim()) return b;
  if (!b.trim()) return a;
  const x = parseAmount(a);
  const y = parseAmount(b);
  if (x === null || y === null) return `${a.trim()} + ${b.trim()}`;
  return toFraction(x + y);
};

// Smallest first, so each match is already reduced (0.5 is found as 1/2, never 2/4).
const DENOMINATORS = [2, 3, 4, 8];

// Writes a number as a cooking amount: 0.5 -> "1/2", 1.5 -> "1 1/2", 0.33 -> "1/3".
// Amounts that aren't near a common fraction are rounded to 2 decimals.
export const toFraction = (value: number) => {
  const whole = Math.floor(value);
  const rest = value - whole;
  for (const d of DENOMINATORS) {
    const n = Math.round(rest * d);
    if (Math.abs(rest - n / d) < 0.01) {
      if (n === 0) return String(whole);
      if (n === d) return String(whole + 1);
      return whole ? `${whole} ${n}/${d}` : `${n}/${d}`;
    }
  }
  return String(Math.round(value * 100) / 100);
};

// Tidies a typed amount, e.g. "0.5" -> "1/2". Text that isn't a number is left as typed.
export const formatAmount = (amount: string) => {
  const value = parseAmount(amount);
  return value === null ? amount : toFraction(value);
};

// Units that convert into each other, with each unit's size in the family's smallest unit.
// Listed smallest first. US and metric are kept apart, so ounces never turn into grams.
const UNIT_FAMILIES: Record<string, number>[] = [
  { oz: 1, lb: 16 },
  { g: 1, kg: 1000 },
  { tsp: 1, tbsp: 3, cup: 48 },
  { ml: 1, l: 1000 },
];

const inFamily = (unit: string, family: Record<string, number>) => Object.prototype.hasOwnProperty.call(family, unit);
const familyOf = (unit: string) => UNIT_FAMILIES.find((family) => inFamily(unit, family));

// Writes an amount in the biggest unit it fills at least once, e.g. 16 oz -> "1 lb", 4 tbsp stays "4 tbsp".
const toBestUnit = (base: number, family: Record<string, number>): Quantity => {
  const units = Object.keys(family);
  const unit = [...units].reverse().find((u) => base / family[u] >= 1) ?? units[0];
  return { amount: toFraction(base / family[unit]), unit };
};

// Adds an amount to a grocery item's amounts.
// Units that convert are added together (8 oz + 8 oz = 1 lb). The same unit is added with addAmounts.
// Anything else is kept as its own amount, shown as "2 stalk + 1 cup".
export const addQuantity = (parts: Quantity[], next: Quantity): Quantity[] => {
  const unit = normalizeUnit(next.unit);
  const amount = next.amount.trim();
  const family = familyOf(unit);
  const value = parseAmount(amount);

  if (family && value !== null) {
    const index = parts.findIndex((p) => inFamily(p.unit, family) && parseAmount(p.amount) !== null);
    if (index === -1) return [...parts, toBestUnit(value * family[unit], family)];
    const existing = parts[index];
    const total = parseAmount(existing.amount)! * family[existing.unit] + value * family[unit];
    return parts.map((p, i) => (i === index ? toBestUnit(total, family) : p));
  }

  const index = parts.findIndex((p) => p.unit === unit);
  if (index === -1) return [...parts, { amount, unit }];
  return parts.map((p, i) => (i === index ? { ...p, amount: addAmounts(p.amount, amount) } : p));
};

// "1 lb + 2 stalk Celery". With a unit system, amounts are shown in it.
export const formatGroceryItem = ({ parts, name }: GroceryItem, system?: UnitSystem) => {
  const shown = system ? displayQuantities(parts, system) : parts;
  const amounts = shown.map((p) => [p.amount, p.unit].filter(Boolean).join(' ')).filter(Boolean);
  return [amounts.join(' + '), name].filter(Boolean).join(' ');
};
