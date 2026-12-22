import { useState, useEffect, useCallback } from 'react';
import { Home, MessageSquareText, ShoppingBag, ShieldCheck } from 'lucide-react';
import { SEED_MEALS, SEED_ORDERS } from './data/seedCatalog';
import { executePlaceOrder } from './lib/assistantTools';
import { runLocalFallbackAssistant } from './lib/localFallbackAssistant';
import type {
  AssistantMode,
  AssistantToolEvent,
  BengaluruArea,
  ChatMessage,
  DietType,
  IndianState,
  Meal,
  NavTab,
  OrderRecord,
  OrderStatus,
  ProofMedia,
} from './types/annapurna';
import { HomeCatalogView } from './components/HomeCatalogView';
import { AssistantView } from './components/AssistantView';
import { OrdersView } from './components/OrdersView';
import { TrustView } from './components/TrustView';
import { OrderSheet } from './components/OrderSheet';

const STORAGE_KEYS = {
  meals: 'annapurna_meals_v1',
  orders: 'annapurna_orders_v1',
  chat: 'annapurna_chat_v1',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function nowLabel(): string {
  return new Date().toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function isJsonResponse(response: Response): boolean {
  const ct = response.headers.get('content-type') || '';
  return ct.toLowerCase().includes('application/json');
}

async function safeReadJson<T>(response: Response): Promise<T | null> {
  if (!isJsonResponse(response)) return null;
  try {
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [meals, setMeals] = useState<Meal[]>(() => {
    const saved = readStorage<Meal[]>(STORAGE_KEYS.meals, SEED_MEALS);
    const seedById = new Map(SEED_MEALS.map((m) => [m.meal_id, m]));
    return saved.map((m) => {
      const seed = seedById.get(m.meal_id);
      return seed?.image_url ? { ...m, image_url: seed.image_url } : m;
    });
  });
  const [orders, setOrders] = useState<OrderRecord[]>(() =>
    readStorage(STORAGE_KEYS.orders, SEED_ORDERS)
  );
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(() =>
    readStorage(STORAGE_KEYS.chat, [])
  );

  // Filters
  const [selectedState, setSelectedState] = useState<IndianState | 'All'>('All');
  const [selectedDiet, setSelectedDiet] = useState<DietType | 'All'>('All');
  const [selectedArea, setSelectedArea] = useState<BengaluruArea | 'All'>('All');
  const [maxPrice, setMaxPrice] = useState<number | null>(null);

  // Order sheet & navigation context
  const [selectedMeal, setSelectedMeal] = useState<Meal | null>(null);
  const [highlightedOrderId, setHighlightedOrderId] = useState<string | null>(null);
  const [prefillPrompt, setPrefillPrompt] = useState<string | null>(null);
  const [assistantLoading, setAssistantLoading] = useState(false);
  const [assistantMode, setAssistantMode] = useState<AssistantMode>('checking');

  // Probe backend health safely without throwing on HTML/404 (e.g. static Vercel hosting)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/health', { method: 'GET' });
        if (!res.ok) {
          if (!cancelled) setAssistantMode('fallback');
          return;
        }
        const data = await safeReadJson<{ ok?: boolean }>(res);
        if (!cancelled) {
          setAssistantMode(data?.ok ? 'server' : 'fallback');
        }
      } catch {
        if (!cancelled) setAssistantMode('fallback');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.meals, JSON.stringify(meals));
    } catch {
      // Ignore quota errors in restricted preview browsers
    }
  }, [meals]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.orders, JSON.stringify(orders));
    } catch {
      // Ignore quota errors (e.g., very large video preview uploads)
    }
  }, [orders]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.chat, JSON.stringify(chatMessages.slice(-30)));
    } catch {
      // Ignore quota errors
    }
  }, [chatMessages]);

  const handleResetFilters = () => {
    setSelectedState('All');
    setSelectedDiet('All');
    setSelectedArea('All');
    setMaxPrice(null);
  };

  const handleConfirmOrder = useCallback(
    (mealId: string, quantity: number, deliveryArea: BengaluruArea) => {
      const workingCopy = meals.map((m) => ({ ...m, serves_areas: [...m.serves_areas] }));
      const result = executePlaceOrder(
        workingCopy,
        { meal_id: mealId, quantity, delivery_area: deliveryArea },
        'catalog'
      );
      if (result.ok && result.order) {
        setMeals(workingCopy);
        setOrders((prev) => [result.order!, ...prev]);
        setHighlightedOrderId(result.order.order_id);
      }
      return result;
    },
    [meals]
  );

  const applyAssistantResult = useCallback(
    (payload: {
      reply?: string;
      tool_events?: AssistantToolEvent[];
      new_orders?: OrderRecord[];
      catalog_updates?: Record<string, number>;
      privacy_guard_passed?: boolean;
      mode: 'server' | 'fallback';
    }) => {
      if (payload.catalog_updates && Object.keys(payload.catalog_updates).length > 0) {
        setMeals((prev) =>
          prev.map((m) =>
            Object.prototype.hasOwnProperty.call(payload.catalog_updates!, m.meal_id)
              ? { ...m, available_qty: payload.catalog_updates![m.meal_id] }
              : m
          )
        );
      }

      if (Array.isArray(payload.new_orders) && payload.new_orders.length > 0) {
        setOrders((prev) => [...payload.new_orders!, ...prev]);
        setHighlightedOrderId(payload.new_orders[0].order_id);
      }

      const assistantReply: ChatMessage = {
        id: `msg-${Date.now()}-a`,
        role: 'assistant',
        text: payload.reply || 'Done! Let me know if you need anything else.',
        timestamp: nowLabel(),
        tool_events: payload.tool_events,
        privacy_guard_passed: payload.privacy_guard_passed ?? true,
        mode: payload.mode,
      };
      setChatMessages((prev) => [...prev, assistantReply]);
    },
    []
  );

  const handleSendAssistantMessage = useCallback(
    async (text: string) => {
      const userMessage: ChatMessage = {
        id: `msg-${Date.now()}-u`,
        role: 'user',
        text,
        timestamp: nowLabel(),
      };

      const nextHistory = [...chatMessages, userMessage];
      setChatMessages(nextHistory);
      setAssistantLoading(true);

      // If we already detected static hosting (no /api server), respond immediately via local engine
      if (assistantMode === 'fallback') {
        const fallbackResult = runLocalFallbackAssistant(text, meals);
        applyAssistantResult(fallbackResult);
        setAssistantLoading(false);
        return;
      }

      try {
        // Only send public-safe catalog fields (no exact addresses exist anywhere)
        const publicCatalog = meals.map((m) => ({
          meal_id: m.meal_id,
          meal_name: m.meal_name,
          state: m.state,
          neighborhood: m.neighborhood,
          chef_display_name: m.chef_display_name,
          diet: m.diet,
          price_inr: m.price_inr,
          available_qty: m.available_qty,
          prep_time_mins: m.prep_time_mins,
          plastic_free_packaging: m.plastic_free_packaging,
          packaging_material: m.packaging_material,
          spice_level: m.spice_level,
          description: m.description,
          serves_areas: m.serves_areas,
        }));

        const response = await fetch('/api/assistant', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: nextHistory.map((m) => ({ role: m.role, text: m.text })),
            catalog: publicCatalog,
          }),
        });

        // Verify content-type BEFORE calling response.json() so HTML/plain-text 404s never throw SyntaxError
        const payload = await safeReadJson<{
          reply?: string;
          tool_events?: AssistantToolEvent[];
          new_orders?: OrderRecord[];
          catalog_updates?: Record<string, number>;
          privacy_guard_passed?: boolean;
          error?: string;
        }>(response);

        const shouldFallback =
          !payload ||
          response.status === 404 ||
          response.status === 405 ||
          response.status === 502 ||
          response.status === 503;

        if (shouldFallback) {
          setAssistantMode('fallback');
          const fallbackResult = runLocalFallbackAssistant(text, meals);
          applyAssistantResult(fallbackResult);
          return;
        }

        if (!response.ok) {
          throw new Error(payload.error || 'Could not reach the ordering assistant.');
        }

        setAssistantMode('server');
        applyAssistantResult({
          reply: payload.reply,
          tool_events: payload.tool_events,
          new_orders: payload.new_orders,
          catalog_updates: payload.catalog_updates,
          privacy_guard_passed: payload.privacy_guard_passed ?? true,
          mode: 'server',
        });
      } catch (err: unknown) {
        // Network failures or missing backend fall back seamlessly; preserve explicit JSON API errors
        if (err instanceof TypeError) {
          setAssistantMode('fallback');
          const fallbackResult = runLocalFallbackAssistant(text, meals);
          applyAssistantResult(fallbackResult);
        } else {
          const message =
            err instanceof Error
              ? err.message
              : 'Unable to reach the ordering assistant right now. Please try again.';
          setChatMessages((prev) => [
            ...prev,
            {
              id: `msg-${Date.now()}-e`,
              role: 'assistant',
              text: message,
              timestamp: nowLabel(),
              error: true,
            },
          ]);
        }
      } finally {
        setAssistantLoading(false);
      }
    },
    [chatMessages, meals, assistantMode, applyAssistantResult]
  );

  const handleUpdateProof = (
    orderId: string,
    slot: 'chef_packing_proof' | 'rider_handoff_proof',
    media: ProofMedia | null
  ) => {
    setOrders((prev) =>
      prev.map((order) => (order.order_id === orderId ? { ...order, [slot]: media } : order))
    );
  };

  const handleToggleVerify = (
    orderId: string,
    slot: 'chef_packing_proof' | 'rider_handoff_proof'
  ) => {
    setOrders((prev) =>
      prev.map((order) => {
        if (order.order_id !== orderId || !order[slot]) return order;
        return {
          ...order,
          [slot]: { ...order[slot]!, verified: !order[slot]!.verified },
        };
      })
    );
  };

  const handleAdvanceStatus = (orderId: string, nextStatus: OrderStatus) => {
    setOrders((prev) =>
      prev.map((order) => (order.order_id === orderId ? { ...order, status: nextStatus } : order))
    );
  };

  const handleResetDemo = () => {
    setMeals(SEED_MEALS);
    setOrders(SEED_ORDERS);
    setChatMessages([]);
    setHighlightedOrderId(null);
    handleResetFilters();
    window.localStorage.removeItem(STORAGE_KEYS.meals);
    window.localStorage.removeItem(STORAGE_KEYS.orders);
    window.localStorage.removeItem(STORAGE_KEYS.chat);
  };

  const handleOpenAssistant = (prefill?: string) => {
    if (prefill) setPrefillPrompt(prefill);
    setActiveTab('assistant');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGoToOrder = (orderId: string) => {
    setHighlightedOrderId(orderId);
    setActiveTab('orders');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleQuickOrderMeal = (mealId: string) => {
    const found = meals.find((m) => m.meal_id === mealId);
    if (found) setSelectedMeal(found);
  };

  const navItems: Array<{ id: NavTab; label: string; mobileLabel: string; icon: typeof Home }> = [
    { id: 'home', label: 'States', mobileLabel: 'Home', icon: Home },
    { id: 'assistant', label: 'AI Assistant', mobileLabel: 'Assistant', icon: MessageSquareText },
    { id: 'orders', label: 'Orders', mobileLabel: 'Orders', icon: ShoppingBag },
    { id: 'trust', label: 'Trust & Proof', mobileLabel: 'Trust', icon: ShieldCheck },
  ];

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#1F1D1A]">
      {/* Strict 3-zone top bar contract (compact 56px on mobile) */}
      <header className="sticky top-0 z-30 border-b border-[#EAE3D9] bg-[#FAF8F4]/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:h-16 lg:px-8">
          {/* Zone 1: Single-element brand wordmark */}
          <button
            type="button"
            onClick={() => {
              setActiveTab('home');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="whitespace-nowrap shrink-0 font-display text-xl font-bold tracking-tight text-[#1F1D1A]"
          >
            Annapurna
          </button>

          {/* Zone 2: 4 concise single-line text nav links (desktop) */}
          <nav
            aria-label="Primary"
            className="hidden items-center gap-7 text-sm font-medium md:flex"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`whitespace-nowrap shrink-0 py-1 transition-colors ${
                    active
                      ? 'text-[#B84A27] underline decoration-[#B84A27] decoration-2 underline-offset-8'
                      : 'text-[#565048] hover:text-[#1F1D1A]'
                  }`}
                >
                  {item.label}
                  {item.id === 'orders' && orders.length > 0 && (
                    <span className="ml-1.5 font-mono text-xs text-[#726A60] tabular-nums">
                      ({orders.length})
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 pt-5 pb-24 sm:px-6 md:pb-12 lg:px-8 lg:pt-7">
        {activeTab === 'home' && (
          <HomeCatalogView
            meals={meals}
            selectedState={selectedState}
            selectedDiet={selectedDiet}
            selectedArea={selectedArea}
            maxPrice={maxPrice}
            onChangeState={setSelectedState}
            onChangeDiet={setSelectedDiet}
            onChangeArea={setSelectedArea}
            onChangeMaxPrice={setMaxPrice}
            onResetFilters={handleResetFilters}
            onSelectMeal={(meal) => setSelectedMeal(meal)}
            onOpenAssistant={handleOpenAssistant}
          />
        )}

        {activeTab === 'assistant' && (
          <AssistantView
            messages={chatMessages}
            catalog={meals}
            assistantMode={assistantMode}
            prefillPrompt={prefillPrompt}
            onClearPrefill={() => setPrefillPrompt(null)}
            onSendMessage={handleSendAssistantMessage}
            isLoading={assistantLoading}
            onClearChat={() => setChatMessages([])}
            onGoToOrder={handleGoToOrder}
            onQuickOrderMeal={handleQuickOrderMeal}
          />
        )}

        {activeTab === 'orders' && (
          <OrdersView
            orders={orders}
            highlightedOrderId={highlightedOrderId}
            onUpdateProof={handleUpdateProof}
            onToggleVerify={handleToggleVerify}
            onAdvanceStatus={handleAdvanceStatus}
            onBrowseCatalog={() => setActiveTab('home')}
            onOpenAssistant={() => handleOpenAssistant()}
          />
        )}

        {activeTab === 'trust' && (
          <TrustView
            orders={orders}
            assistantMode={assistantMode}
            onGoToOrders={() => setActiveTab('orders')}
            onResetDemo={handleResetDemo}
          />
        )}
      </main>

      {/* Desktop persistent floating AI Assistant launcher (hidden on assistant tab & mobile) */}
      {activeTab !== 'assistant' && (
        <button
          type="button"
          onClick={() => handleOpenAssistant()}
          className="fixed right-6 bottom-6 z-40 hidden min-h-[50px] items-center gap-2 rounded-2xl bg-[#1F1D1A] px-5 text-sm font-medium text-white shadow-lg shadow-[#1F1D1A]/15 transition-transform hover:scale-[1.02] hover:bg-[#34302A] md:flex"
        >
          <MessageSquareText className="h-4 w-4 shrink-0 text-[#E5A05D]" />
          <span>Voice & Chat Order</span>
        </button>
      )}

      {/* Mobile Bottom Navigation (64px height; combined with 56px top bar stays under 15% of standard 844px mobile viewport) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed right-0 bottom-0 left-0 z-40 border-t border-[#E6DFD4] bg-[#FAF8F4]/95 backdrop-blur-md md:hidden"
      >
        <div className="grid h-16 grid-cols-4 items-center">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`relative flex min-h-[48px] flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                  active ? 'text-[#B84A27]' : 'text-[#665F56]'
                }`}
              >
                <Icon className="h-5 w-5" strokeWidth={active ? 2.2 : 1.8} />
                <span className="leading-none">{item.mobileLabel}</span>
                {item.id === 'orders' && orders.length > 0 && (
                  <span className="absolute top-1.5 right-[22%] font-mono text-[10px] font-semibold text-[#B84A27] tabular-nums">
                    {orders.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Order Bottom Sheet / Modal */}
      <OrderSheet
        meal={selectedMeal}
        defaultArea={selectedArea === 'All' ? 'Mahadevapura' : selectedArea}
        onClose={() => setSelectedMeal(null)}
        onConfirm={handleConfirmOrder}
        onGoToOrders={handleGoToOrder}
      />
    </div>
  );
}
