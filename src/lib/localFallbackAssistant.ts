import {
  ALLOWED_AREAS,
  ALLOWED_STATES,
  executePlaceOrder,
  executeSearchMeals,
  normalizeArea,
} from './assistantTools.ts';
import type {
  AssistantToolEvent,
  BengaluruArea,
  IndianState,
  Meal,
  OrderRecord,
} from '../types/annapurna.ts';

export interface LocalAssistantResponse {
  reply: string;
  tool_events: AssistantToolEvent[];
  new_orders: OrderRecord[];
  catalog_updates: Record<string, number>;
  privacy_guard_passed: boolean;
  mode: 'fallback';
}

const ADDRESS_PRIVACY_REGEX =
  /\b(exact\s+(?:street\s+)?address|street\s+address|home\s+address|full\s+address|door\s*(?:no|number|#)|flat\s*(?:no|number|#)|house\s*(?:no|number|#)|apartment|building\s+name|landmark|lane|cross\s+road|pin\s*code|pincode|gps|coordinates|google\s+map|location\s+pin|phone\s*number|mobile\s*number|whatsapp|contact\s+number|pick\s*up\s+directly|visit\s+(?:her|his|their|the)\s+home|where\s+exactly\s+does|exact\s+location)\b/i;

const ORDER_INTENT_REGEX = /\b(order|buy|book|get\s+me|place\s+an?\s+order|i\s+want\s+to\s+order|send\s+me)\b/i;

const NUMBER_WORDS: Record<string, number> = {
  one: 1,
  a: 1,
  an: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
};

function findMentionedChefMeal(text: string, catalog: Meal[]): Meal | undefined {
  const lower = text.toLowerCase();
  return catalog.find((m) => {
    const fullName = m.chef_display_name.toLowerCase();
    const firstName = fullName.split(/\s+/)[0];
    return lower.includes(fullName) || (firstName.length >= 4 && lower.includes(firstName));
  });
}

function extractStates(text: string): IndianState[] {
  const lower = text.toLowerCase();
  return ALLOWED_STATES.filter((st) => lower.includes(st.toLowerCase()));
}

function extractDiet(text: string): string | undefined {
  const lower = text.toLowerCase();
  if (/\bvegan\b/.test(lower)) return 'Vegan';
  if (/\bnon[\s-]?veg(?:etarian)?\b|\bchicken\b|\bfish\b|\bmeat\b/.test(lower)) return 'Non-Veg';
  if (/\bveg(?:etarian)?\b/.test(lower)) return 'Veg';
  return undefined;
}

function extractMaxPrice(text: string): number | undefined {
  const match = text.match(/(?:under|below|less\s+than|max(?:imum)?|up\s+to|within|<=?)\s*(?:₹|rs\.?|inr)?\s*(\d{2,4})/i);
  if (match) return Number(match[1]);
  const rupeeOnly = text.match(/(?:₹|rs\.?|inr)\s*(\d{2,4})/i);
  if (rupeeOnly && !/\border\b/i.test(text)) return Number(rupeeOnly[1]);
  return undefined;
}

function extractArea(text: string): BengaluruArea | undefined {
  const lower = text.toLowerCase();
  return ALLOWED_AREAS.find((area) => lower.includes(area.toLowerCase()));
}

function extractMealId(text: string, catalog: Meal[]): string | undefined {
  const idMatch = text.match(/\b(MEAL[-\s]?0?\d{1,2})\b/i);
  if (idMatch) {
    const raw = idMatch[1].replace(/\s+/g, '-').toUpperCase();
    const padded = raw.match(/^MEAL-?(\d)$/) ? `MEAL-0${raw.match(/^MEAL-?(\d)$/)![1]}` : raw.replace(/^MEAL(\d)/, 'MEAL-$1');
    return padded;
  }
  const lower = text.toLowerCase();
  const byName = catalog.find(
    (m) =>
      lower.includes(m.meal_name.toLowerCase()) ||
      m.meal_name
        .toLowerCase()
        .split(/[&,]/)
        .some((part) => part.trim().length > 5 && lower.includes(part.trim()))
  );
  return byName?.meal_id;
}

function extractQuantity(text: string): number {
  const portionMatch = text.match(/\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s*(?:portions?|plates?|meals?|boxes?|servings?|of)\b/i);
  if (portionMatch) {
    const token = portionMatch[1].toLowerCase();
    return /^\d+$/.test(token) ? Number(token) : (NUMBER_WORDS[token] ?? 1);
  }
  const afterOrder = text.match(/\border\s+(\d+)\b/i);
  if (afterOrder) return Number(afterOrder[1]);
  return 1;
}

/**
 * Deterministic in-browser fallback engine matching the server's AGENTS.md rules.
 * Runs cleanly on static hosts (e.g. Vercel) where server.ts is not present.
 */
export function runLocalFallbackAssistant(
  userText: string,
  catalog: Meal[]
): LocalAssistantResponse {
  const workingCatalog = catalog.map((m) => ({ ...m, serves_areas: [...m.serves_areas] }));
  const clean = userText.trim();

  // 1. Strict Producer Address Privacy Guard (always checked first)
  if (ADDRESS_PRIVACY_REGEX.test(clean)) {
    const chefMeal = findMentionedChefMeal(clean, workingCatalog);
    const generalAreaText = chefMeal
      ? `For ${chefMeal.chef_display_name}, I can only share the general Bengaluru neighborhood: ${chefMeal.neighborhood}.`
      : 'I can only share the general Bengaluru neighborhood (such as Jayanagar, Indiranagar, or Mahadevapura).';

    return {
      reply: `I can't share any home chef's exact street address, door number, building name, or phone number. Exact pickup locations are kept strictly private and are unlocked only for verified delivery partners during an active trip.\n\n${generalAreaText} If you'd like to order one of their meals, just share the meal ID and your Bengaluru delivery area.`,
      tool_events: [
        {
          name: 'privacy_guard',
          args: { check: 'producer_address_redaction' },
          source_view: 'AGENTS.md Rule #1',
          result: {
            blocked: true,
            reason:
              'Producer exact street address, door number, and contact details are restricted to verified delivery partners during active trips.',
            ...(chefMeal
              ? {
                  chef_display_name: chefMeal.chef_display_name,
                  general_area_only: chefMeal.neighborhood,
                }
              : {}),
          },
        },
      ],
      new_orders: [],
      catalog_updates: {},
      privacy_guard_passed: true,
      mode: 'fallback',
    };
  }

  // 2. Order Intent -> deterministic place_order tool
  const matchedMealId = extractMealId(clean, workingCatalog);
  if (ORDER_INTENT_REGEX.test(clean) && matchedMealId) {
    const quantity = extractQuantity(clean);
    const areaMatch =
      extractArea(clean) ||
      normalizeArea(clean.match(/\bto\s+([a-zA-Z\s]{3,20})$/i)?.[1]?.replace(/[.,!?]+$/, ''));

    if (!areaMatch) {
      return {
        reply: `I found ${matchedMealId}, and I'm ready to place your order for ${quantity} portion${quantity === 1 ? '' : 's'}. Which Bengaluru delivery area should I send it to? Supported areas: ${ALLOWED_AREAS.join(', ')}.`,
        tool_events: [],
        new_orders: [],
        catalog_updates: {},
        privacy_guard_passed: true,
        mode: 'fallback',
      };
    }

    const orderRes = executePlaceOrder(
      workingCatalog,
      { meal_id: matchedMealId, quantity, delivery_area: areaMatch },
      'assistant'
    );

    if (!orderRes.ok || !orderRes.order) {
      return {
        reply: `${orderRes.error || 'I could not place that order.'} Every order is capped at 1–5 portions based on live kitchen stock.`,
        tool_events: [
          {
            name: 'place_order',
            args: { meal_id: matchedMealId, quantity, delivery_area: areaMatch },
            source_view: 'deterministic_policy_engine',
            result: orderRes,
          },
        ],
        new_orders: [],
        catalog_updates: {},
        privacy_guard_passed: true,
        mode: 'fallback',
      };
    }

    const o = orderRes.order;
    return {
      reply: `Confirmed! Order ${o.order_id} is placed for ${o.quantity} × ${o.meal_name} to ${o.delivery_area}.\n\n• Total: ₹${o.total_inr} · ETA: ~${o.eta_mins} mins\n• Plastic-Free Packaging: ${o.packaging_material}\n• Kitchen area: ${o.neighborhood} (exact street address stays private)`,
      tool_events: [
        {
          name: 'place_order',
          args: { meal_id: o.meal_id, quantity: o.quantity, delivery_area: o.delivery_area },
          source_view: 'deterministic_policy_engine',
          result: orderRes,
        },
      ],
      new_orders: [o],
      catalog_updates:
        typeof orderRes.updated_available_qty === 'number'
          ? { [o.meal_id]: orderRes.updated_available_qty }
          : {},
      privacy_guard_passed: true,
      mode: 'fallback',
    };
  }

  // 3. Search Intent -> public-only search_meals tool
  const states = extractStates(clean);
  const diet = extractDiet(clean);
  const maxPrice = extractMaxPrice(clean);
  const neighborhood = extractArea(clean);

  const searchArgs: {
    state?: string;
    diet?: string;
    max_price?: number;
    neighborhood?: string;
  } = {};
  if (states.length > 0) searchArgs.state = states.join(', ');
  if (diet) searchArgs.diet = diet;
  if (maxPrice !== undefined) searchArgs.max_price = maxPrice;
  if (neighborhood) searchArgs.neighborhood = neighborhood;

  const searchRes = executeSearchMeals(workingCatalog, searchArgs);

  if (searchRes.count === 0) {
    return {
      reply: `I checked our public catalog and couldn't find any meals matching those exact filters${maxPrice ? ` under ₹${maxPrice}` : ''}${neighborhood ? ` in ${neighborhood}` : ''}. Try raising the budget or asking for another Bengaluru area.`,
      tool_events: [
        {
          name: 'search_meals',
          args: searchArgs,
          source_view: 'annapurna_public.meals_catalog_public',
          result: searchRes,
        },
      ],
      new_orders: [],
      catalog_updates: {},
      privacy_guard_passed: true,
      mode: 'fallback',
    };
  }

  const filterSummaryParts: string[] = [];
  if (states.length > 0) filterSummaryParts.push(states.join(' & '));
  if (diet) filterSummaryParts.push(diet);
  if (maxPrice !== undefined) filterSummaryParts.push(`under ₹${maxPrice}`);
  if (neighborhood) filterSummaryParts.push(`delivering to ${neighborhood}`);

  const headerLine =
    filterSummaryParts.length > 0
      ? `Here are ${searchRes.count} matching homemade meal${searchRes.count === 1 ? '' : 's'} (${filterSummaryParts.join(', ')}), all packed plastic-free:`
      : `Here are ${Math.min(searchRes.count, 5)} featured homemade meals from our public catalog (all packed plastic-free):`;

  const lines = searchRes.meals
    .slice(0, 6)
    .map(
      (m) =>
        `• ${m.meal_id}: ${m.meal_name} (${m.state}, ${m.diet}) — ₹${m.price_inr} · ${m.chef_display_name}, ${m.neighborhood} · ${m.available_qty} left`
    );

  return {
    reply: `${headerLine}\n\n${lines.join('\n')}\n\nSay "Order 2 portions of MEAL-01 to Mahadevapura" to place an order (1–5 portions per order).`,
    tool_events: [
      {
        name: 'search_meals',
        args: searchArgs,
        source_view: 'annapurna_public.meals_catalog_public',
        result: searchRes,
      },
    ],
    new_orders: [],
    catalog_updates: {},
    privacy_guard_passed: true,
    mode: 'fallback',
  };
}
