import { ShieldCheck, Leaf, EyeOff, Lock, Bike, Camera, RotateCcw } from 'lucide-react';
import type { AssistantMode, OrderRecord } from '../types/annapurna';
import { McpArchitecturePanel } from './McpArchitecturePanel';

interface TrustViewProps {
  orders: OrderRecord[];
  assistantMode: AssistantMode;
  onGoToOrders: () => void;
  onResetDemo: () => void;
}

const PACKAGING_STANDARDS = [
  {
    material: 'Areca & Sal Leaf Trays',
    detail: 'Pressed from naturally fallen sheaths for curries, rice bowls, and warm dry sabzis.',
  },
  {
    material: 'Banana-Leaf Inner Folds',
    detail: 'Freshly wiped leaf liners lock in aroma for South Indian sambar, appam, and bisi bele bath.',
  },
  {
    material: 'Unbleached Kraft & Bagasse',
    detail: 'Breathable paper sleeves and sugarcane fiber lids prevent soggy parottas and luchis.',
  },
  {
    material: 'Earthenware Kulhads',
    detail: 'Used for slow-simmered gravies and dals with zero plastic film or zip-locks.',
  },
];

export function TrustView({ orders, assistantMode, onGoToOrders, onResetDemo }: TrustViewProps) {
  const verifiedChefProofs = orders.filter((o) => o.chef_packing_proof?.verified).length;
  const verifiedRiderProofs = orders.filter((o) => o.rider_handoff_proof?.verified).length;

  return (
    <div className="space-y-8 pb-8">
      <section className="rounded-3xl border border-[#E6DFD4] bg-white px-5 py-7 md:px-8">
        <p className="text-xs font-medium tracking-wide text-[#B84A27]">
          Privacy & Packaging Promise
        </p>
        <h1 className="mt-2 font-display text-3xl font-semibold text-[#1F1D1A] md:text-4xl">
          Built to protect home chefs and eliminate plastic delivery waste.
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#565048]">
          Annapurna separates what customers see from sensitive kitchen pickup details, while
          pairing every meal handoff with photo or video proof.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-4 border-t border-[#EAE3D9] pt-6 sm:grid-cols-3">
          <div>
            <p className="text-2xl font-semibold text-[#1F1D1A] tabular-nums">100%</p>
            <p className="mt-0.5 text-xs text-[#726A60]">Meals packed without plastic</p>
          </div>
          <div>
            <p className="text-2xl font-semibold text-[#1F1D1A] tabular-nums">0</p>
            <p className="mt-0.5 text-xs text-[#726A60]">Exact chef addresses stored publicly</p>
          </div>
          <div>
            <p className="text-2xl font-semibold text-[#1F1D1A] tabular-nums">
              {verifiedChefProofs + verifiedRiderProofs} / {Math.max(orders.length * 2, 2)}
            </p>
            <p className="mt-0.5 text-xs text-[#726A60]">Demo handoff proofs verified</p>
          </div>
        </div>
      </section>

      {/* Strict Producer Address Privacy Architecture */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#1F1D1A]">
            Producer address privacy
          </h2>
          <p className="mt-1 text-sm text-[#726A60]">
            Neither the customer UI nor the AI assistant has access to street addresses or door numbers.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-[#E6DFD4] bg-white p-5">
            <ShieldCheck className="h-5 w-5 text-[#1F5136]" />
            <h3 className="mt-3 font-sans text-sm font-semibold text-[#1F1D1A]">
              Visible to customers & AI
            </h3>
            <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-[#565048]">
              <li>Chef display name (e.g., Lakshmi Rao)</li>
              <li>General Bengaluru area (e.g., Jayanagar)</li>
              <li>Regional state, diet, price & prep time</li>
              <li>Packaging material & batch availability</li>
            </ul>
          </div>

          <div className="rounded-2xl border border-[#E6DFD4] bg-white p-5">
            <EyeOff className="h-5 w-5 text-[#B84A27]" />
            <h3 className="mt-3 font-sans text-sm font-semibold text-[#1F1D1A]">
              Never exposed in UI or chat
            </h3>
            <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-[#565048]">
              <li>Exact street name or cross road</li>
              <li>Apartment, building, or door number</li>
              <li>Live GPS pins or pickup maps</li>
              <li>Personal phone numbers or IDs</li>
            </ul>
          </div>

          <div className="rounded-2xl border border-[#E6DFD4] bg-white p-5">
            <Bike className="h-5 w-5 text-[#B97614]" />
            <h3 className="mt-3 font-sans text-sm font-semibold text-[#1F1D1A]">
              Verified delivery partners only
            </h3>
            <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-[#565048]">
              <li>Pickup pin unlocked only during active trip</li>
              <li>Masked calling between rider and kitchen</li>
              <li>Token expires immediately after pickup</li>
              <li>Full pickup audit trail for safety</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Plastic-Free Packaging Materials */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Leaf className="h-5 w-5 text-[#266041]" />
          <h2 className="font-display text-2xl font-semibold text-[#1F1D1A]">
            Plastic-free packaging standard
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {PACKAGING_STANDARDS.map((item) => (
            <div key={item.material} className="rounded-2xl border border-[#E6DFD4] bg-white p-5">
              <h3 className="font-sans text-sm font-semibold text-[#1F1D1A]">{item.material}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#565048]">{item.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* MCP & Privacy Architecture */}
      <section>
        <McpArchitecturePanel mode={assistantMode} />
      </section>

      {/* Demo Proof Action Card */}
      <section className="space-y-4 rounded-3xl border border-[#E6DFD4] bg-white p-5 md:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Camera className="mt-0.5 h-5 w-5 shrink-0 text-[#B84A27]" />
            <div>
              <h2 className="font-sans text-sm font-semibold text-[#1F1D1A]">
                Two-step handoff verification
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#565048]">
                Every order confirmation includes both upload and preview slots for live trust demos.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onGoToOrders}
              className="min-h-[44px] whitespace-nowrap rounded-xl bg-[#B84A27] px-4 text-xs font-medium text-white transition-colors hover:bg-[#9A3B1D]"
            >
              Open proof slots
            </button>
            <button
              type="button"
              onClick={onResetDemo}
              className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#E6DFD4] bg-white px-4 text-xs font-medium text-[#565048] transition-colors hover:bg-[#F3EFE8] hover:text-[#1F1D1A]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset demo data
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 border-t border-[#EAE3D9] pt-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-[#EAE3D9] bg-[#FAF8F4] p-4">
            <p className="text-xs font-semibold text-[#1F1D1A]">
              1. Chef Packing Proof (Photo/Video)
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[#565048]">
              Confirms compostable leaf, bagasse, kraft, or kulhad sealing before the rider arrives.
            </p>
            <p className="mt-2 text-xs font-medium text-[#1F5136] tabular-nums">
              {verifiedChefProofs} verified across {orders.length} {orders.length === 1 ? 'order' : 'orders'}
            </p>
          </div>
          <div className="rounded-2xl border border-[#EAE3D9] bg-[#FAF8F4] p-4">
            <p className="text-xs font-semibold text-[#1F1D1A]">
              2. Rider Pickup/Drop Verification (Photo/Video)
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[#565048]">
              Verifies tamper-free pickup from the masked neighborhood pin and contactless delivery.
            </p>
            <p className="mt-2 text-xs font-medium text-[#1F5136] tabular-nums">
              {verifiedRiderProofs} verified across {orders.length} {orders.length === 1 ? 'order' : 'orders'}
            </p>
          </div>
        </div>
      </section>

      <div className="flex items-center gap-2 text-xs text-[#726A60]">
        <Lock className="h-3.5 w-3.5 shrink-0" />
        <span>
          Prototype notice: All catalog stock, orders, and uploaded proofs are stored locally in
          your browser.
        </span>
      </div>
    </div>
  );
}
