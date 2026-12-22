import {
  BengaluruArea,
  DietType,
  IndianState,
  Meal,
  OrderRecord,
  PlaceOrderResult,
  SearchMealsResult,
} from '../types/annapurna.ts';

export const ALLOWED_STATES: readonly IndianState[] = [
  'Karnataka',
  'Kerala',
  'Tamil Nadu',
  'West Bengal',
  'Maharashtra',
  'Punjab',
];

export const ALLOWED_DIETS: readonly DietType[] = ['Veg', 'Non-Veg', 'Vegan'];

export const ALLOWED_AREAS: readonly BengaluruArea[] = [
  'Indiranagar',
  'Koramangala',
  'Jayanagar',
  'Whitefield',
  'Mahadevapura',
  'Malleshwaram',
  'HSR Layout',
];

const AREA_TRANSIT_MINS: Record<BengaluruArea, number> = {
  Indiranagar: 16,
  Koramangala: 18,
  Jayanagar: 20,
  Whitefield: 24,
  Mahadevapura: 22,
  Malleshwaram: 21,
  'HSR Layout': 19,
};

/**
 * Strip any unknown fields from incoming catalog items so no private info can ever
 * enter tool logic or AI prompts.
 */
export function sanitizePublicMeal(raw: unknown): Meal | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const meal_id = typeof r.meal_id === 'string' ? r.meal_id.trim().toUpperCase() : '';
  const meal_name = typeof r.meal_name === 'string' ? r.meal_name.trim() : '';
  const state = ALLOWED_STATES.includes(r.state as IndianState) ? (r.state as IndianState) : null;
  const neighborhood = ALLOWED_AREAS.includes(r.neighborhood as BengaluruArea)
    ? (r.neighborhood as BengaluruArea)
    : null;
  const chef_display_name =
    typeof r.chef_display_name === 'string' ? r.chef_display_name.trim() : '';
  const diet = ALLOWED_DIETS.includes(r.diet as DietType) ? (r.diet as DietType) : null;
  const price_inr =
    typeof r.price_inr === 'number' && Number.isFinite(r.price_inr) ? Math.round(r.price_inr) : -1;
  const available_qty =
    typeof r.available_qty === 'number' && Number.isFinite(r.available_qty)
      ? Math.max(0, Math.floor(r.available_qty))
      : -1;
  const prep_time_mins =
    typeof r.prep_time_mins === 'number' && Number.isFinite(r.prep_time_mins)
      ? Math.max(5, Math.round(r.prep_time_mins))
      : 25;

  if (!meal_id || !meal_name || !state || !neighborhood || !chef_display_name || !diet) {
    return null;
  }
  if (price_inr <= 0 || available_qty < 0) return null;

  const serves_areas = Array.isArray(r.serves_areas)
    ? r.serves_areas.filter((a): a is BengaluruArea => ALLOWED_AREAS.includes(a as BengaluruArea))
    : [neighborhood];

  return {
    meal_id,
    meal_name,
    state,
    neighborhood,
    chef_display_name,
    diet,
    price_inr,
    available_qty,
    prep_time_mins,
    plastic_free_packaging: Boolean(r.plastic_free_packaging),
    packaging_material:
      typeof r.packaging_material === 'string'
        ? r.packaging_material.trim()
        : 'Compostable areca-leaf tray & kraft wrap',
    spice_level:
      r.spice_level === 'Mild' || r.spice_level === 'Medium' || r.spice_level === 'Rich Spice'
        ? r.spice_level
        : 'Medium',
    description: typeof r.description === 'string' ? r.description.trim() : '',
    serves_areas: serves_areas.length > 0 ? serves_areas : [neighborhood],
  };
}

export function normalizeArea(input?: string | null): BengaluruArea | undefined {
  if (!input) return undefined;
  const clean = input.trim().toLowerCase();
  return ALLOWED_AREAS.find((area) => area.toLowerCase() === clean || area.toLowerCase().includes(clean));
}

export function executeSearchMeals(
  catalog: Meal[],
  args: {
    state?: string | string[];
    diet?: string;
    max_price?: number;
    neighborhood?: string;
  }
): SearchMealsResult {
  const statesList = Array.isArray(args.state)
    ? args.state.map((s) => s.trim().toLowerCase()).filter(Boolean)
    : typeof args.state === 'string' && args.state.trim()
      ? args.state
          .split(/[,/&]|\bor\b/i)
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean)
      : [];

  const dietFilter = typeof args.diet === 'string' ? args.diet.trim().toLowerCase() : '';
  const maxPrice =
    typeof args.max_price === 'number' && Number.isFinite(args.max_price) && args.max_price > 0
      ? args.max_price
      : undefined;
  const areaQuery = typeof args.neighborhood === 'string' ? args.neighborhood.trim().toLowerCase() : '';

  const filtered = catalog.filter((meal) => {
    if (statesList.length > 0) {
      const matchesState = statesList.some(
        (st) => meal.state.toLowerCase() === st || meal.state.toLowerCase().includes(st)
      );
      if (!matchesState) return false;
    }

    if (dietFilter) {
      if (dietFilter === 'veg' || dietFilter === 'vegetarian') {
        if (meal.diet === 'Non-Veg') return false;
      } else if (dietFilter === 'vegan') {
        if (meal.diet !== 'Vegan') return false;
      } else if (dietFilter === 'non-veg' || dietFilter === 'non veg' || dietFilter === 'nonveg') {
        if (meal.diet !== 'Non-Veg') return false;
      }
    }

    if (maxPrice !== undefined && meal.price_inr > maxPrice) return false;

    if (areaQuery) {
      const inKitchenArea = meal.neighborhood.toLowerCase().includes(areaQuery);
      const inServes = meal.serves_areas.some((a) => a.toLowerCase().includes(areaQuery));
      if (!inKitchenArea && !inServes) return false;
    }

    return true;
  });

  return {
    count: filtered.length,
    meals: filtered.map((m) => ({
      meal_id: m.meal_id,
      meal_name: m.meal_name,
      state: m.state,
      diet: m.diet,
      price_inr: m.price_inr,
      available_qty: m.available_qty,
      prep_time_mins: m.prep_time_mins,
      neighborhood: m.neighborhood,
      chef_display_name: m.chef_display_name,
      plastic_free_packaging: m.plastic_free_packaging,
      packaging_material: m.packaging_material,
      serves_areas: m.serves_areas,
    })),
    privacy_note:
      'Public catalog only. Home chef street addresses and door numbers are never stored or shared.',
  };
}

export function executePlaceOrder(
  catalog: Meal[],
  args: {
    meal_id?: string;
    quantity?: number;
    delivery_area?: string;
  },
  source: 'catalog' | 'assistant' = 'assistant'
): PlaceOrderResult {
  const mealId = typeof args.meal_id === 'string' ? args.meal_id.trim().toUpperCase() : '';
  const meal = catalog.find((m) => m.meal_id.toUpperCase() === mealId);
  if (!meal) {
    return {
      ok: false,
      error: `Meal "${mealId || 'unknown'}" was not found in the public catalog. Please choose a valid meal ID like MEAL-01.`,
    };
  }

  const rawQty = typeof args.quantity === 'number' ? Math.floor(args.quantity) : Number(args.quantity);
  if (!Number.isFinite(rawQty) || rawQty < 1 || rawQty > 5) {
    return {
      ok: false,
      error: 'Quantity must be between 1 and 5 portions per order.',
    };
  }

  if (meal.available_qty < rawQty) {
    return {
      ok: false,
      error:
        meal.available_qty === 0
          ? `${meal.meal_name} (${meal.meal_id}) is currently sold out for this batch.`
          : `Only ${meal.available_qty} portion${meal.available_qty === 1 ? '' : 's'} of ${meal.meal_name} (${meal.meal_id}) remain right now.`,
    };
  }

  const matchedArea = normalizeArea(args.delivery_area);
  if (!matchedArea) {
    return {
      ok: false,
      error: `Please provide a supported Bengaluru delivery area: ${ALLOWED_AREAS.join(', ')}.`,
    };
  }

  const sameArea = matchedArea === meal.neighborhood;
  const transitMins = sameArea ? 12 : AREA_TRANSIT_MINS[matchedArea];
  const etaMins = meal.prep_time_mins + transitMins;
  const orderNumber = Math.floor(1000 + Math.random() * 8999);
  const orderId = `ORD-${orderNumber}`;
  const updatedQty = meal.available_qty - rawQty;

  const order: OrderRecord = {
    order_id: orderId,
    meal_id: meal.meal_id,
    meal_name: meal.meal_name,
    state: meal.state,
    chef_display_name: meal.chef_display_name,
    neighborhood: meal.neighborhood,
    delivery_area: matchedArea,
    quantity: rawQty,
    unit_price_inr: meal.price_inr,
    total_inr: meal.price_inr * rawQty,
    eta_mins: etaMins,
    status: 'Confirmed',
    status_message: `Order confirmed with ${meal.chef_display_name} (${meal.neighborhood}). Packed exclusively in plastic-free ${meal.packaging_material.toLowerCase()}.`,
    plastic_free_packaging: meal.plastic_free_packaging,
    packaging_material: meal.packaging_material,
    created_at: new Date().toISOString(),
    source,
    chef_packing_proof: null,
    rider_handoff_proof: null,
  };

  // Mutate working catalog copy in place so sequential tool calls see updated qty
  meal.available_qty = updatedQty;

  return {
    ok: true,
    order,
    updated_available_qty: updatedQty,
  };
}
