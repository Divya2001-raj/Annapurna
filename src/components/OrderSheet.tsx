import { useState, useEffect } from 'react';
import { X, Minus, Plus, Leaf, ShieldCheck, CheckCircle2, MapPin, Clock } from 'lucide-react';
import type { BengaluruArea, Meal, OrderRecord } from '../types/annapurna';
import { BENGALURU_AREAS } from '../data/seedCatalog';
import { DietMark } from './DietMark';

interface OrderSheetProps {
  meal: Meal | null;
  defaultArea: BengaluruArea;
  onClose: () => void;
  onConfirm: (mealId: string, quantity: number, deliveryArea: BengaluruArea) => {
    ok: boolean;
    error?: string;
    order?: OrderRecord;
  };
  onGoToOrders: (orderId: string) => void;
}

export function OrderSheet({
  meal,
  defaultArea,
  onClose,
  onConfirm,
  onGoToOrders,
}: OrderSheetProps) {
  const [quantity, setQuantity] = useState(1);
  const [deliveryArea, setDeliveryArea] = useState<BengaluruArea>(defaultArea);
  const [error, setError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);

  useEffect(() => {
    setQuantity(1);
    setDeliveryArea(defaultArea);
    setError(null);
    setConfirmedOrder(null);
  }, [meal?.meal_id, defaultArea]);

  if (!meal) return null;

  const maxQty = Math.min(5, meal.available_qty);
  const totalInr = meal.price_inr * quantity;

  const handleSubmit = () => {
    setError(null);
    const res = onConfirm(meal.meal_id, quantity, deliveryArea);
    if (!res.ok || !res.order) {
      setError(res.error || 'Could not place order. Please check quantity and try again.');
      return;
    }
    setConfirmedOrder(res.order);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#1F1D1A]/45 backdrop-blur-[2px] md:items-center md:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-sheet-title"
    >
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />

      <div className="relative z-10 flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl border border-[#E6DFD4] bg-[#FAF8F4] md:max-w-lg md:rounded-3xl">
        {/* Grab handle on mobile */}
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-[#D7CEC2] md:hidden" aria-hidden="true" />

        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#EAE3D9] px-5 py-4">
          <div className="min-w-0">
            <p className="font-mono text-xs text-[#726A60]">
              {confirmedOrder ? `Confirmed · ${confirmedOrder.order_id}` : `${meal.meal_id} · ${meal.state}`}
            </p>
            <h2 id="order-sheet-title" className="mt-0.5 truncate font-display text-xl font-semibold text-[#1F1D1A]">
              {confirmedOrder ? 'Order placed' : meal.meal_name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close order panel"
            className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full text-[#565048] transition-colors hover:bg-[#EAE3D9]/60"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto px-5 py-5">
          {confirmedOrder ? (
            <div className="space-y-4">
              <div className="flex items-start gap-3 rounded-2xl border border-[#C6DEC9] bg-[#E9F2EC] p-4">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#1F5136]" />
                <div className="text-sm text-[#1F1D1A]">
                  <p className="font-semibold">
                    {confirmedOrder.quantity} × {confirmedOrder.meal_name}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#2F4F3B]">
                    {confirmedOrder.status_message}
                  </p>
                </div>
              </div>

              <dl className="grid grid-cols-2 gap-3 rounded-2xl border border-[#E6DFD4] bg-white p-4 text-sm">
                <div>
                  <dt className="text-xs text-[#726A60]">Order ID</dt>
                  <dd className="mt-0.5 font-mono font-medium text-[#1F1D1A] tabular-nums">
                    {confirmedOrder.order_id}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#726A60]">Total paid</dt>
                  <dd className="mt-0.5 font-semibold text-[#1F1D1A] tabular-nums">
                    ₹{confirmedOrder.total_inr}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#726A60]">Delivery area</dt>
                  <dd className="mt-0.5 text-[#1F1D1A]">{confirmedOrder.delivery_area}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#726A60]">Estimated arrival</dt>
                  <dd className="mt-0.5 inline-flex items-center gap-1 text-[#1F1D1A] tabular-nums">
                    <Clock className="h-3.5 w-3.5 text-[#B84A27]" />
                    {confirmedOrder.eta_mins} mins
                  </dd>
                </div>
              </dl>

              <div className="space-y-2 rounded-2xl border border-[#E6DFD4] bg-white p-4 text-xs text-[#565048]">
                <div className="flex items-center gap-2 font-medium text-[#1F5136]">
                  <Leaf className="h-4 w-4 shrink-0" />
                  <span>Plastic-Free Packaging: {confirmedOrder.packaging_material}</span>
                </div>
                <div className="flex items-start gap-2 pt-1">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#B84A27]" />
                  <span>
                    Kitchen neighborhood: <strong className="text-[#1F1D1A]">{confirmedOrder.neighborhood}</strong>.
                    Exact street address stays private and is shared only with your verified delivery partner at pickup.
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-3 text-sm">
                <div className="text-[#565048]">
                  Prepared by <span className="font-medium text-[#1F1D1A]">{meal.chef_display_name}</span>
                  <span aria-hidden="true"> · </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {meal.neighborhood}
                  </span>
                </div>
                <DietMark diet={meal.diet} />
              </div>

              <p className="text-sm leading-relaxed text-[#565048]">{meal.description}</p>

              {/* Quantity selector (1-5 max rule) */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-sm font-medium text-[#1F1D1A]">Portions</span>
                  <span className="text-xs text-[#726A60] tabular-nums">
                    Max 5 per order · {meal.available_qty} available
                  </span>
                </div>
                <div className="inline-flex items-center rounded-xl border border-[#E6DFD4] bg-white p-1">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    disabled={quantity <= 1}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[#1F1D1A] transition-colors hover:bg-[#F3EFE8] disabled:opacity-40"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-12 text-center text-base font-semibold text-[#1F1D1A] tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    disabled={quantity >= maxQty}
                    onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                    className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[#1F1D1A] transition-colors hover:bg-[#F3EFE8] disabled:opacity-40"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Bengaluru delivery area */}
              <div>
                <label htmlFor="delivery-area-select" className="mb-2 block text-sm font-medium text-[#1F1D1A]">
                  Bengaluru delivery area
                </label>
                <select
                  id="delivery-area-select"
                  value={deliveryArea}
                  onChange={(e) => setDeliveryArea(e.target.value as BengaluruArea)}
                  className="min-h-[48px] w-full rounded-xl border border-[#E6DFD4] bg-white px-3.5 text-sm text-[#1F1D1A]"
                >
                  {BENGALURU_AREAS.map((area) => (
                    <option key={area} value={area}>
                      {area}
                    </option>
                  ))}
                </select>
              </div>

              {/* Trust & Packaging summary */}
              <div className="space-y-2.5 border-t border-[#EAE3D9] pt-4 text-xs text-[#565048]">
                <div className="flex items-start gap-2">
                  <Leaf className="mt-0.5 h-4 w-4 shrink-0 text-[#266041]" />
                  <span>
                    <strong className="text-[#1F5136]">Plastic-free packaging:</strong> {meal.packaging_material}.
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#B84A27]" />
                  <span>
                    For home chef safety, only the general neighborhood ({meal.neighborhood}) is shown. Exact street addresses are never displayed.
                  </span>
                </div>
              </div>

              {error && (
                <p role="alert" className="rounded-xl border border-[#E5B8B8] bg-[#FBF2F2] px-3.5 py-2.5 text-xs font-medium text-[#822727]">
                  {error}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Footer CTA */}
        <div className="border-t border-[#EAE3D9] bg-white px-5 py-4">
          {confirmedOrder ? (
            <div className="flex gap-3">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[48px] flex-1 rounded-xl border border-[#E6DFD4] bg-white px-4 text-sm font-medium text-[#1F1D1A] transition-colors hover:bg-[#F3EFE8]"
              >
                Keep browsing
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onGoToOrders(confirmedOrder.order_id);
                }}
                className="min-h-[48px] flex-1 rounded-xl bg-[#B84A27] px-4 text-sm font-medium text-white transition-colors hover:bg-[#9A3B1D]"
              >
                View proof & track
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              className="min-h-[48px] w-full rounded-xl bg-[#B84A27] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#9A3B1D] active:scale-[0.99]"
            >
              Confirm order · ₹{totalInr}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
