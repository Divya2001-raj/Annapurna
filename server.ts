import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { SEED_MEALS } from './src/data/seedCatalog.ts';
import {
  ALLOWED_AREAS,
  ALLOWED_STATES,
  executePlaceOrder,
  executeSearchMeals,
  sanitizePublicMeal,
} from './src/lib/assistantTools.ts';
import type { AssistantToolEvent, Meal, OrderRecord } from './src/types/annapurna.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 8080;

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const ASSISTANT_TOOLS = [
  {
    type: 'function' as const,
    name: 'search_meals',
    description:
      'Query the public Annapurna homemade meal catalog only. Never returns private street addresses or door numbers.',
    parameters: {
      type: 'object',
      properties: {
        state: {
          type: 'string',
          description: `Optional Indian state filter (one or comma-separated): ${ALLOWED_STATES.join(', ')}.`,
        },
        diet: {
          type: 'string',
          description: 'Optional dietary preference: Veg, Non-Veg, or Vegan.',
        },
        max_price: {
          type: 'number',
          description: 'Optional maximum price per portion in INR (Indian Rupees).',
        },
        neighborhood: {
          type: 'string',
          description: `Optional Bengaluru general neighborhood or delivery area: ${ALLOWED_AREAS.join(', ')}.`,
        },
      },
    },
  },
  {
    type: 'function' as const,
    name: 'place_order',
    description:
      'Place a homemade meal order. Validates quantity (1 to 5), decrements available_qty, confirms plastic-free packaging, and returns order_id, ETA, and status message.',
    parameters: {
      type: 'object',
      properties: {
        meal_id: {
          type: 'string',
          description: 'Exact meal ID from the catalog, e.g. MEAL-01.',
        },
        quantity: {
          type: 'number',
          description: 'Number of portions to order. Must be an integer between 1 and 5.',
        },
        delivery_area: {
          type: 'string',
          description: `Customer Bengaluru delivery area: ${ALLOWED_AREAS.join(', ')}.`,
        },
      },
      required: ['meal_id', 'quantity', 'delivery_area'],
    },
  },
];

const SYSTEM_INSTRUCTION = `You are Annapurna's warm, concise ordering assistant for Bengaluru's homemade regional food platform.

Rules you must strictly follow:
1. Always use search_meals when users ask what meals are available, filter by state/diet/price/area, or ask for recommendations.
2. Always use place_order when users ask to order a specific meal with a delivery area (and quantity, defaulting to 1 if unspecified, or asking if ambiguous). Never claim an order is placed without calling place_order and getting ok: true.
3. STRICT PRODUCER ADDRESS PRIVACY: You NEVER know, store, guess, fabricate, or reveal any home chef's exact street address, flat/door number, building name, lane, GPS pin, or phone number. You may ONLY mention the general Bengaluru neighborhood (e.g., "Jayanagar", "Indiranagar"). If a user asks for a chef's exact address, home location, door number, or asks to visit/pick up from the chef directly, politely explain that home chef addresses are kept strictly private and are shared only with verified delivery partners during active pickup.
4. Highlight plastic-free packaging confirmation naturally when confirming orders, along with order_id, total INR, and ETA in minutes.
5. Keep replies brief, friendly, and easy to scan on mobile. Do not use markdown tables; use short crisp lines when listing meals with meal_id, price in ₹, diet, chef display name, and general neighborhood.`;

type InteractionInputStep = Record<string, unknown>;

async function runAssistantConversation(
  userHistory: Array<{ role: 'user' | 'assistant'; text: string }>,
  workingCatalog: Meal[]
): Promise<{
  reply: string;
  tool_events: AssistantToolEvent[];
  new_orders: OrderRecord[];
  catalog_updates: Record<string, number>;
  privacy_guard_passed: boolean;
  mode: 'server';
}> {
  const tool_events: AssistantToolEvent[] = [];
  const new_orders: OrderRecord[] = [];
  const catalog_updates: Record<string, number> = {};

  // Build stateless multi-turn input history
  const conversation: InteractionInputStep[] = userHistory.map((m) =>
    m.role === 'user'
      ? { type: 'user_input', content: [{ type: 'text', text: m.text }] }
      : { type: 'model_output', content: [{ type: 'text', text: m.text }] }
  );

  let interaction = await ai.interactions.create({
    model: 'gemini-helium',
    input: conversation as never,
    system_instruction: SYSTEM_INSTRUCTION,
    tools: ASSISTANT_TOOLS,
    store: false,
  });

  // Allow up to 4 tool call rounds to handle multi-step search -> order chains safely
  for (let round = 0; round < 4; round++) {
    const steps = interaction.steps ?? [];
    const functionCalls = steps.filter(
      (step): step is Extract<typeof step, { type: 'function_call' }> =>
        step.type === 'function_call'
    );

    if (functionCalls.length === 0) break;

    const resultSteps: InteractionInputStep[] = [];
    for (const call of functionCalls) {
      const rawArgs =
        call.arguments && typeof call.arguments === 'object'
          ? (call.arguments as Record<string, unknown>)
          : {};

      let output: unknown;
      if (call.name === 'search_meals') {
        const searchRes = executeSearchMeals(workingCatalog, {
          state: typeof rawArgs.state === 'string' || Array.isArray(rawArgs.state) ? rawArgs.state : undefined,
          diet: typeof rawArgs.diet === 'string' ? rawArgs.diet : undefined,
          max_price: typeof rawArgs.max_price === 'number' ? rawArgs.max_price : undefined,
          neighborhood: typeof rawArgs.neighborhood === 'string' ? rawArgs.neighborhood : undefined,
        });
        tool_events.push({
          name: 'search_meals',
          args: rawArgs,
          source_view: 'annapurna_public.meals_catalog_public',
          result: searchRes,
        });
        output = searchRes;
      } else if (call.name === 'place_order') {
        const orderRes = executePlaceOrder(
          workingCatalog,
          {
            meal_id: typeof rawArgs.meal_id === 'string' ? rawArgs.meal_id : undefined,
            quantity:
              typeof rawArgs.quantity === 'number'
                ? rawArgs.quantity
                : typeof rawArgs.quantity === 'string'
                  ? Number(rawArgs.quantity)
                  : undefined,
            delivery_area:
              typeof rawArgs.delivery_area === 'string' ? rawArgs.delivery_area : undefined,
          },
          'assistant'
        );
        if (orderRes.ok && orderRes.order && typeof orderRes.updated_available_qty === 'number') {
          new_orders.push(orderRes.order);
          catalog_updates[orderRes.order.meal_id] = orderRes.updated_available_qty;
        }
        tool_events.push({
          name: 'place_order',
          args: rawArgs,
          source_view: 'deterministic_policy_engine',
          result: orderRes,
        });
        output = orderRes;
      } else {
        output = { error: `Unknown tool: ${call.name}` };
      }

      resultSteps.push({
        type: 'function_result',
        call_id: call.id,
        name: call.name,
        result: JSON.stringify(output),
      });
    }

    // Push model steps + tool results for stateless replay continuation
    conversation.push(...(steps as unknown as InteractionInputStep[]), ...resultSteps);

    interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: conversation as never,
      system_instruction: SYSTEM_INSTRUCTION,
      tools: ASSISTANT_TOOLS,
      store: false,
    });
  }

  const reply =
    interaction.output_text?.trim() ||
    (new_orders.length > 0
      ? `Your order ${new_orders[0].order_id} is confirmed in plastic-free packaging.`
      : 'I can help you browse regional homemade meals or place an order across Bengaluru.');

  return {
    reply,
    tool_events,
    new_orders,
    catalog_updates,
    privacy_guard_passed: true,
    mode: 'server',
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/assistant', async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({
          error:
            'The ordering assistant is not configured yet. Please add GEMINI_API_KEY in Settings > Secrets.',
        });
      }

      const body = req.body as {
        messages?: unknown;
        catalog?: unknown;
      };

      if (!Array.isArray(body?.messages) || body.messages.length === 0) {
        return res.status(400).json({ error: 'Please include at least one chat message.' });
      }

      const userHistory: Array<{ role: 'user' | 'assistant'; text: string }> = body.messages
        .slice(-14)
        .filter(
          (m): m is { role: 'user' | 'assistant'; text: string } =>
            Boolean(m) &&
            typeof m === 'object' &&
            ((m as { role?: unknown }).role === 'user' ||
              (m as { role?: unknown }).role === 'assistant') &&
            typeof (m as { text?: unknown }).text === 'string' &&
            (m as { text: string }).text.trim().length > 0
        )
        .map((m) => ({
          role: m.role,
          text: m.text.trim().slice(0, 800),
        }));

      if (userHistory.length === 0 || userHistory[userHistory.length - 1].role !== 'user') {
        return res.status(400).json({ error: 'The latest message must be from the user.' });
      }

      // Sanitize incoming catalog snapshot strictly to public-safe meal fields
      let workingCatalog: Meal[] = [];
      if (Array.isArray(body.catalog) && body.catalog.length > 0) {
        workingCatalog = body.catalog
          .slice(0, 40)
          .map(sanitizePublicMeal)
          .filter((m): m is Meal => m !== null);
      }
      if (workingCatalog.length === 0) {
        workingCatalog = SEED_MEALS.map((m) => ({ ...m, serves_areas: [...m.serves_areas] }));
      }

      const result = await runAssistantConversation(userHistory, workingCatalog);
      return res.json(result);
    } catch (err: unknown) {
      const errorObj = err as { status?: number; message?: string };
      const status = typeof errorObj?.status === 'number' ? errorObj.status : 500;
      console.error('Assistant API error:', status, errorObj?.message || err);

      if (status === 400 || status === 403) {
        return res.status(status).json({
          error: 'Please verify your API key in Settings > Secrets and try again.',
        });
      }
      if (status === 429) {
        return res.status(429).json({
          error: 'The ordering assistant is temporarily busy due to rate limits. Please try again shortly.',
        });
      }
      return res.status(502).json({
        error: 'Unable to reach the ordering assistant right now. Please try again.',
      });
    }
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, mode: 'server', privacy_guard: 'enabled' });
  });

  const isProd = process.env.NODE_ENV === 'production';
  const distPath = path.resolve(__dirname, 'dist');

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distPath)) {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Annapurna server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
