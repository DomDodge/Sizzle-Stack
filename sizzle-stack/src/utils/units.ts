import type { Quantity } from '../context/recipe_context';
import { normalizeUnit, parseAmount, toFraction } from './ingredients';

export type UnitSystem = 'us' | 'metric';

// Each unit's size in grams (weight) or milliliters (volume).
const WEIGHT: Record<string, number> = { oz: 28.3495, lb: 453.592, g: 1, kg: 1000 };
const VOLUME: Record<string, number> = { tsp: 4.92892, tbsp: 14.7868, cup: 236.588, ml: 1, l: 1000 };

// Units that get converted when shown in the other system. Teaspoons and tablespoons
// are used in metric kitchens too, so they're left alone in metric.
const FOREIGN: Record<UnitSystem, string[]> = {
  metric: ['oz', 'lb', 'cup'],
  us: ['g', 'kg', 'ml', 'l'],
};

type Dimension = 'weight' | 'volume';
const has = (table: Record<string, number>, unit: string) => Object.prototype.hasOwnProperty.call(table, unit);
const dimensionOf = (unit: string): Dimension | null =>
  has(WEIGHT, unit) ? 'weight' : has(VOLUME, unit) ? 'volume' : null;

// Shows amounts in the chosen system without changing what's saved, so switching back is lossless.
// Weights (or volumes) in both systems are added together, so "1 lb + 200 g" shows as
// "1 1/2 lb" in US and "655 g" in metric.
// Amounts that aren't plain numbers ("a handful") and units like "clove" are left as they are.
export function displayQuantities(parts: Quantity[], system: UnitSystem): Quantity[] {
  const out: Quantity[] = [];
  const totals: Partial<Record<Dimension, { index: number; base: number; count: number; unit: string }>> = {};

  for (const part of parts) {
    const unit = normalizeUnit(part.unit);
    const dimension = dimensionOf(unit);
    const value = parseAmount(part.amount);
    if (!dimension || value === null) {
      out.push(part);
      continue;
    }
    const base = value * (dimension === 'weight' ? WEIGHT : VOLUME)[unit];
    const total = totals[dimension];
    if (total) {
      total.base += base;
      total.count += 1;
    } else {
      totals[dimension] = { index: out.length, base, count: 1, unit };
      out.push(part);
    }
  }

  for (const dimension of ['weight', 'volume'] as const) {
    const total = totals[dimension];
    // A single amount that's already in the right system is shown exactly as typed.
    if (!total || (total.count === 1 && !FOREIGN[system].includes(total.unit))) continue;
    out[total.index] = format(total.base, dimension, system);
  }
  return out;
}

export function displayQuantity(quantity: Quantity, system: UnitSystem): Quantity {
  return displayQuantities([quantity], system)[0];
}

// Rounds converted amounts to what a cook would measure, e.g. 7.05 oz -> "7 oz", 473 ml -> "475 ml".
function format(base: number, dimension: Dimension, system: UnitSystem): Quantity {
  if (system === 'metric') {
    const [small, large] = dimension === 'weight' ? ['g', 'kg'] : ['ml', 'l'];
    if (base >= 1000) return { amount: decimal(base / 1000, 100), unit: large };
    return { amount: decimal(base, base >= 100 ? 1 / 5 : base >= 10 ? 1 : 10), unit: small };
  }

  if (dimension === 'weight') {
    const oz = base / WEIGHT.oz;
    if (oz >= 16) return { amount: fraction(oz / 16, 4), unit: 'lb' };
    return { amount: fraction(oz, 4), unit: 'oz' };
  }
  const tsp = base / VOLUME.tsp;
  if (tsp >= 12) return { amount: fraction(base / VOLUME.cup, 8), unit: 'cup' }; // 1/4 cup and up
  if (tsp >= 3) return { amount: fraction(base / VOLUME.tbsp, 2), unit: 'tbsp' };
  return { amount: fraction(tsp, 8), unit: 'tsp' };
}

// Rounds to the nearest 1/steps and writes it as a fraction, never rounding down to 0.
const fraction = (value: number, steps: number) => toFraction(Math.max(1 / steps, Math.round(value * steps) / steps));

// Rounds to the nearest 1/steps and writes it as a decimal, e.g. 1.5, never rounding down to 0.
const decimal = (value: number, steps: number) => String(Math.max(1 / steps, Math.round(value * steps) / steps));
