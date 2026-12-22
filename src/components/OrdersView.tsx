import { Leaf, ShieldCheck, Clock, MapPin, ShoppingBag, MessageSquareText } from 'lucide-react';
import type { OrderRecord, OrderStatus, ProofMedia } from '../types/annapurna';
import { ProofUploadSlot } from './ProofUploadSlot';

interface OrdersViewProps {
  orders: OrderRecord[];
  highlightedOrderId: string | null;
  onUpdateProof: (
    orderId: string,
    slot: 'chef_packing_proof' | 'rider_handoff_proof',
    media: ProofMedia | null
  ) => void;
  onToggleVerify: (
    orderId: string,
    slot: 'chef_packing_proof' | 'rider_handoff_proof'
  ) => void;
  onAdvanceStatus: (orderId: string, nextStatus: OrderStatus) => void;
  onBrowseCatalog: () => void;
  onOpenAssistant: () => void;
}

const STATUS_STEPS: OrderStatus[] = [
  'Confirmed',
  'Chef Preparing',
  'Packed (Plastic-Free)',
  'Out for Delivery',
  'Delivered',
];

const DEMO_PACKING_URL = '/src/assets/images/meal_karnataka_bisibele_1797938391543.jpg';
const DEMO_RIDER_URL = '/src/assets/images/meal_maharashtra_pithla_1797938393738.jpg';

export function OrdersView({
  orders,
  highlightedOrderId,
  onUpdateProof,
  onToggleVerify,
  onAdvanceStatus,
  onBrowseCatalog,
  onOpenAssistant,
}: OrdersViewProps) {
  if (orders.length === 0) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-[#E6DFD4] bg-white px-6 py-14 text-center">
        <ShoppingBag className="mx-auto h-9 w-9 text-[#B84A27]" />
        <h1 className="mt-4 font-display text-2xl font-semibold text-[#1F1D1A]">
          No orders yet
        </h1>
        <p className="mt-2 text-sm text-[#565048]">
          Order a homemade regional meal to preview plastic-free verification, chef packing proof,
          and rider handoff checks.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={onBrowseCatalog}
            className="min-h-[46px] rounded-xl bg-[#B84A27] px-5 text-sm font-medium text-white transition-colors hover:bg-[#9A3B1D]"
          >
            Browse regional meals
          </button>
          <button
            type="button"
            onClick={onOpenAssistant}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-[#E6DFD4] bg-white px-5 text-sm font-medium text-[#1F1D1A] transition-colors hover:bg-[#F3EFE8]"
          >
            <MessageSquareText className="h-4 w-4" />
            Ask Assistant
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#1F1D1A]">Orders</h1>
          <p className="mt-1 text-sm text-[#726A60]">
            Track plastic-free packing and rider pickup/drop verification for every meal.
          </p>
        </div>
        <p className="text-xs font-medium text-[#726A60] tabular-nums">
          {orders.length} {orders.length === 1 ? 'order' : 'orders'}
        </p>
      </div>

      <div className="space-y-6">
        {orders.map((order) => {
          const isHighlighted = order.order_id === highlightedOrderId;
          const currentIndex = Math.max(0, STATUS_STEPS.indexOf(order.status));
          const nextStatus =
            currentIndex < STATUS_STEPS.length - 1 ? STATUS_STEPS[currentIndex + 1] : null;

          return (
            <article
              key={order.order_id}
              className={`overflow-hidden rounded-3xl border bg-white ${
                isHighlighted ? 'border-[#B84A27]' : 'border-[#E6DFD4]'
              }`}
            >
              {/* Confirmation header */}
              <div className="border-b border-[#EAE3D9] p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#726A60]">
                      <span className="font-mono font-semibold text-[#1F1D1A] tabular-nums">
                        {order.order_id}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{order.state}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {order.source === 'assistant' ? 'Ordered via Assistant' : 'Ordered from Catalog'}
                      </span>
                    </div>
                    <h2 className="mt-1.5 font-display text-xl font-semibold text-[#1F1D1A]">
                      {order.quantity} × {order.meal_name}
                    </h2>
                    <p className="mt-1 text-xs text-[#565048]">
                      Chef <span className="font-medium text-[#1F1D1A]">{order.chef_display_name}</span>
                      <span aria-hidden="true"> · </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        From {order.neighborhood} to {order.delivery_area}
                      </span>
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-lg font-semibold text-[#1F1D1A] tabular-nums">
                      ₹{order.total_inr}
                    </p>
                    <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-[#B84A27] tabular-nums">
                      <Clock className="h-3.5 w-3.5" />
                      ETA {order.eta_mins} mins
                    </p>
                  </div>
                </div>

                {/* Progress strip */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
                    {STATUS_STEPS.map((step, idx) => {
                      const active = idx <= currentIndex;
                      return (
                        <span
                          key={step}
                          className={`font-medium ${
                            idx === currentIndex
                              ? 'text-[#B84A27]'
                              : active
                                ? 'text-[#1F1D1A]'
                                : 'text-[#A0978B]'
                          }`}
                        >
                          {idx + 1}. {step}
                        </span>
                      );
                    })}
                  </div>

                  {nextStatus && (
                    <button
                      type="button"
                      onClick={() => onAdvanceStatus(order.order_id, nextStatus)}
                      className="min-h-[38px] whitespace-nowrap rounded-lg border border-[#E6DFD4] bg-[#FAF8F4] px-3 text-xs font-medium text-[#1F1D1A] transition-colors hover:border-[#B84A27] hover:text-[#B84A27]"
                    >
                      Move to {nextStatus}
                    </button>
                  )}
                </div>

                <p className="mt-3 text-xs leading-relaxed text-[#565048]">
                  {order.status_message}
                </p>
              </div>

              {/* Packaging verification badge bar + Privacy note */}
              <div className="flex flex-col gap-2 border-b border-[#EAE3D9] bg-[#E9F2EC]/65 px-5 py-3 text-xs sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2 font-medium text-[#1F5136]">
                  <Leaf className="h-4 w-4 shrink-0" />
                  <span>Plastic-Free Packaging verified · {order.packaging_material}</span>
                </div>
                <div className="flex items-center gap-1.5 text-[#565048]">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#B84A27]" />
                  <span>Chef street address hidden</span>
                </div>
              </div>

              {/* Two Upload/Preview Trust Workflow Slots */}
              <div className="grid grid-cols-1 gap-4 p-5 md:grid-cols-2">
                <ProofUploadSlot
                  title="Chef Packing Proof (Photo/Video)"
                  subtitle="Shows plastic-free tray sealing before rider handoff."
                  proof={order.chef_packing_proof}
                  demoImageUrl={DEMO_PACKING_URL}
                  onUpload={(media) => onUpdateProof(order.order_id, 'chef_packing_proof', media)}
                  onToggleVerify={() => onToggleVerify(order.order_id, 'chef_packing_proof')}
                  onRemove={() => onUpdateProof(order.order_id, 'chef_packing_proof', null)}
                />

                <ProofUploadSlot
                  title="Rider Pickup/Drop Verification (Photo/Video)"
                  subtitle="Confirms tamper-free transit and contactless drop-off."
                  proof={order.rider_handoff_proof}
                  demoImageUrl={DEMO_RIDER_URL}
                  onUpload={(media) => onUpdateProof(order.order_id, 'rider_handoff_proof', media)}
                  onToggleVerify={() => onToggleVerify(order.order_id, 'rider_handoff_proof')}
                  onRemove={() => onUpdateProof(order.order_id, 'rider_handoff_proof', null)}
                />
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
