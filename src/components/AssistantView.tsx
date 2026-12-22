import { useState, useRef, useEffect } from 'react';
import {
  Send,
  Mic,
  MicOff,
  Leaf,
  ShieldCheck,
  Clock,
  CheckCircle2,
  Loader2,
  Trash2,
  AlertCircle,
} from 'lucide-react';
import type {
  AssistantToolEvent,
  ChatMessage,
  Meal,
  OrderRecord,
  PlaceOrderResult,
  SearchMealsResult,
} from '../types/annapurna';

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

interface AssistantViewProps {
  messages: ChatMessage[];
  catalog: Meal[];
  prefillPrompt: string | null;
  onClearPrefill: () => void;
  onSendMessage: (text: string) => Promise<void>;
  isLoading: boolean;
  onClearChat: () => void;
  onGoToOrder: (orderId: string) => void;
  onQuickOrderMeal: (mealId: string) => void;
}

const SAMPLE_PROMPTS = [
  'What authentic Karnataka or Kerala veg meals are under ₹250?',
  'Order 2 portions of MEAL-01 to Mahadevapura.',
  'Show vegan dishes available for delivery in Indiranagar.',
  "Can I get Lakshmi Rao's exact street address?",
];

export function AssistantView({
  messages,
  catalog,
  prefillPrompt,
  onClearPrefill,
  onSendMessage,
  isLoading,
  onClearChat,
  onGoToOrder,
  onQuickOrderMeal,
}: AssistantViewProps) {
  const [input, setInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (prefillPrompt) {
      setInput(prefillPrompt);
      onClearPrefill();
    }
  }, [prefillPrompt, onClearPrefill]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, isLoading]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const toggleVoice = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const Recognition = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!Recognition) {
      setVoiceNote('Voice input is unavailable in this browser. Type your request below instead.');
      return;
    }

    try {
      setVoiceNote(null);
      const rec = new Recognition();
      rec.lang = 'en-IN';
      rec.interimResults = true;
      rec.maxAlternatives = 1;

      rec.onresult = (event) => {
        let transcript = '';
        for (let i = 0; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        setInput(transcript.trim());
      };

      rec.onerror = (event) => {
        setIsListening(false);
        if (event.error === 'not-allowed') {
          setVoiceNote('Microphone access was blocked. Allow mic permission or type your order.');
        } else if (event.error !== 'aborted') {
          setVoiceNote('Could not capture audio clearly. Please try again or type below.');
        }
      };

      rec.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = rec;
      setIsListening(true);
      rec.start();
    } catch {
      setIsListening(false);
      setVoiceNote('Voice input could not start on this device. Please type your request.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    }
    setInput('');
    await onSendMessage(trimmed);
  };

  const renderToolEvent = (ev: AssistantToolEvent, idx: number) => {
    if (ev.name === 'search_meals') {
      const data = ev.result as SearchMealsResult;
      if (!data?.meals || data.meals.length === 0) return null;
      return (
        <div key={`${ev.name}-${idx}`} className="mt-3 space-y-2 border-t border-[#EAE3D9] pt-3">
          <p className="text-[11px] font-medium text-[#726A60] tabular-nums">
            Matched {data.count} {data.count === 1 ? 'meal' : 'meals'} from public catalog
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {data.meals.slice(0, 4).map((m) => (
              <div
                key={m.meal_id}
                className="flex flex-col justify-between rounded-xl border border-[#E6DFD4] bg-[#FAF8F4] p-3"
              >
                <div>
                  <div className="flex items-center justify-between text-[11px] text-[#726A60]">
                    <span className="font-mono font-medium text-[#565048]">{m.meal_id}</span>
                    <span>{m.state}</span>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-[#1F1D1A]">{m.meal_name}</p>
                  <p className="mt-0.5 text-xs text-[#565048]">
                    {m.chef_display_name} · {m.neighborhood} · {m.diet}
                  </p>
                </div>
                <div className="mt-2.5 flex items-center justify-between">
                  <span className="text-sm font-semibold text-[#1F1D1A] tabular-nums">
                    ₹{m.price_inr}
                  </span>
                  <button
                    type="button"
                    onClick={() => onQuickOrderMeal(m.meal_id)}
                    className="min-h-[34px] rounded-lg bg-[#1F1D1A] px-3 text-xs font-medium text-white transition-colors hover:bg-[#3A352F]"
                  >
                    Order
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (ev.name === 'place_order') {
      const data = ev.result as PlaceOrderResult;
      if (!data.ok || !data.order) {
        return (
          <div
            key={`${ev.name}-${idx}`}
            className="mt-3 flex items-start gap-2 rounded-xl border border-[#E5B8B8] bg-[#FBF2F2] p-3 text-xs text-[#822727]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{data.error || 'Unable to place this order.'}</span>
          </div>
        );
      }

      const order: OrderRecord = data.order;
      return (
        <div
          key={`${ev.name}-${idx}`}
          className="mt-3 space-y-2.5 rounded-2xl border border-[#C6DEC9] bg-[#E9F2EC] p-3.5 text-xs text-[#1F1D1A]"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 font-semibold text-[#1F5136]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>Order Confirmed · {order.order_id}</span>
            </div>
            <span className="font-semibold tabular-nums">₹{order.total_inr}</span>
          </div>

          <p className="text-[13px] font-medium text-[#1F1D1A]">
            {order.quantity} × {order.meal_name} to {order.delivery_area}
          </p>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[#2F4F3B]">
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Clock className="h-3.5 w-3.5" />
              ETA {order.eta_mins} mins
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <Leaf className="h-3.5 w-3.5" />
              Plastic-free verified
            </span>
            <span aria-hidden="true">·</span>
            <span>Area: {order.neighborhood} (exact address private)</span>
          </div>

          <button
            type="button"
            onClick={() => onGoToOrder(order.order_id)}
            className="min-h-[38px] rounded-xl bg-[#1F5136] px-3.5 text-xs font-medium text-white transition-colors hover:bg-[#173F2A]"
          >
            Add packing & rider proof
          </button>
        </div>
      );
    }

    return null;
  };

  return (
    <div className="grid gap-6 pb-6 lg:grid-cols-12">
      {/* Main Conversation Column */}
      <section className="flex min-h-[68vh] flex-col overflow-hidden rounded-3xl border border-[#E6DFD4] bg-white lg:col-span-8 lg:min-h-[72vh]">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-[#EAE3D9] px-5 py-4">
          <div>
            <h1 className="font-display text-xl font-semibold text-[#1F1D1A]">
              Ordering Assistant
            </h1>
            <p className="mt-0.5 text-xs text-[#726A60]">
              Ask by voice or text to search meals and place Bengaluru orders
            </p>
          </div>
          {messages.length > 0 && (
            <button
              type="button"
              onClick={onClearChat}
              className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#E6DFD4] px-3 text-xs font-medium text-[#565048] transition-colors hover:bg-[#F3EFE8] hover:text-[#1F1D1A]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear chat
            </button>
          )}
        </div>

        {/* Messages scroll area */}
        <div className="flex-1 space-y-4 overflow-y-auto px-4 py-5 sm:px-5">
          {messages.length === 0 ? (
            <div className="flex h-full flex-col justify-center py-6">
              <p className="font-display text-2xl font-semibold text-[#1F1D1A]">
                What regional comfort food sounds good today?
              </p>
              <p className="mt-2 max-w-lg text-sm leading-relaxed text-[#565048]">
                I search our live public catalog across {catalog.length} homemade meals, check
                available portions, and confirm plastic-free orders—while keeping every home
                chef&apos;s exact address strictly private.
              </p>

              <div className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {SAMPLE_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void onSendMessage(prompt)}
                    className="min-h-[52px] rounded-2xl border border-[#E6DFD4] bg-[#FAF8F4] px-4 py-3 text-left text-xs font-medium leading-relaxed text-[#1F1D1A] transition-colors hover:border-[#B84A27] hover:bg-[#F9EDE8]"
                  >
                    &ldquo;{prompt}&rdquo;
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[92%] rounded-2xl px-4 py-3 text-sm leading-relaxed sm:max-w-[82%] ${
                    msg.role === 'user'
                      ? 'bg-[#1F1D1A] text-white'
                      : msg.error
                        ? 'border border-[#E5B8B8] bg-[#FBF2F2] text-[#822727]'
                        : 'border border-[#E6DFD4] bg-[#FAF8F4] text-[#1F1D1A]'
                  }`}
                >
                  <p className="whitespace-pre-line">{msg.text}</p>
                  {msg.tool_events?.map((ev, i) => renderToolEvent(ev, i))}
                  <p
                    className={`mt-2 text-[11px] tabular-nums ${
                      msg.role === 'user' ? 'text-white/65' : 'text-[#726A60]'
                    }`}
                  >
                    {msg.timestamp}
                  </p>
                </div>
              </div>
            ))
          )}

          {isLoading && (
            <div className="flex justify-start">
              <div className="inline-flex items-center gap-2 rounded-2xl border border-[#E6DFD4] bg-[#FAF8F4] px-4 py-3 text-xs font-medium text-[#565048]">
                <Loader2 className="h-4 w-4 animate-spin text-[#B84A27]" />
                Checking catalog & preparing response...
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Input bar */}
        <form
          onSubmit={handleSubmit}
          className="border-t border-[#EAE3D9] bg-[#FAF8F4] p-3 sm:p-4"
        >
          {voiceNote && (
            <p className="mb-2 text-xs text-[#8F5B09]" role="status">
              {voiceNote}
            </p>
          )}
          {isListening && (
            <p className="mb-2 text-xs font-medium text-[#B84A27]" role="status">
              Listening in Indian English... tap mic again to stop.
            </p>
          )}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleVoice}
              aria-label={isListening ? 'Stop voice input' : 'Start voice input'}
              className={`flex min-h-[48px] min-w-[48px] shrink-0 items-center justify-center rounded-xl border transition-colors ${
                isListening
                  ? 'border-[#B84A27] bg-[#B84A27] text-white'
                  : 'border-[#E6DFD4] bg-white text-[#1F1D1A] hover:border-[#B84A27] hover:text-[#B84A27]'
              }`}
            >
              {isListening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
            </button>

            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder='Try: "Order 2 portions of MEAL-01 to Mahadevapura"'
              className="min-h-[48px] flex-1 rounded-xl border border-[#E6DFD4] bg-white px-3.5 text-sm text-[#1F1D1A] placeholder:text-[#8E867B]"
            />

            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              aria-label="Send message"
              className="flex min-h-[48px] min-w-[48px] shrink-0 items-center justify-center rounded-xl bg-[#B84A27] text-white transition-colors hover:bg-[#9A3B1D] disabled:bg-[#D7CEC2] disabled:text-[#6B6359]"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </form>
      </section>

      {/* Side Context Rail (desktop) / Summary below chat (mobile) */}
      <aside className="space-y-4 lg:col-span-4">
        <div className="rounded-3xl border border-[#E6DFD4] bg-white p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#1F1D1A]">
            <ShieldCheck className="h-4 w-4 text-[#B84A27]" />
            <span>Address Privacy Guard</span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#565048]">
            The assistant only sees general Bengaluru neighborhoods such as Indiranagar,
            Jayanagar, or Mahadevapura. Exact street addresses and door numbers are never stored in
            public state or revealed in chat.
          </p>
        </div>

        <div className="rounded-3xl border border-[#E6DFD4] bg-white p-5">
          <h2 className="font-sans text-sm font-semibold text-[#1F1D1A]">
            Try quick prompts
          </h2>
          <div className="mt-3 space-y-2">
            {SAMPLE_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={isLoading}
                onClick={() => void onSendMessage(prompt)}
                className="block w-full rounded-xl border border-[#EAE3D9] bg-[#FAF8F4] px-3 py-2.5 text-left text-xs leading-relaxed text-[#1F1D1A] transition-colors hover:border-[#B84A27] hover:bg-[#F9EDE8] disabled:opacity-50"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-3xl border border-[#E6DFD4] bg-white p-5">
          <h2 className="font-sans text-sm font-semibold text-[#1F1D1A]">
            Live kitchen inventory
          </h2>
          <ul className="mt-3 divide-y divide-[#F0EAE1] text-xs">
            {catalog.slice(0, 5).map((meal) => (
              <li key={meal.meal_id} className="flex items-center justify-between gap-2 py-2">
                <span className="truncate text-[#565048]">
                  <span className="font-mono font-medium text-[#1F1D1A]">{meal.meal_id}</span>{' '}
                  {meal.meal_name}
                </span>
                <span className="shrink-0 font-medium text-[#1F1D1A] tabular-nums">
                  {meal.available_qty} left
                </span>
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}
