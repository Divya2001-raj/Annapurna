import { useState } from 'react';
import { Leaf, Clock, MapPin } from 'lucide-react';
import type { Meal } from '../types/annapurna';
import { DietMark } from './DietMark';

interface MealCardProps {
  meal: Meal;
  onOrder: (meal: Meal) => void;
}

const ACCENT_SURFACE: Record<NonNullable<Meal['accent_tone']>, { bg: string; ring: string; ink: string }> = {
  terracotta: {
    bg: 'bg-[#F5E6DF]',
    ring: 'border-[#E3C6B8]',
    ink: 'text-[#84331A]',
  },
  saffron: {
    bg: 'bg-[#F8EED8]',
    ring: 'border-[#E5CFA2]',
    ink: 'text-[#7F4F08]',
  },
  leaf: {
    bg: 'bg-[#E5EFE8]',
    ring: 'border-[#C2D8C8]',
    ink: 'text-[#1F5136]',
  },
  espresso: {
    bg: 'bg-[#EDE8E1]',
    ring: 'border-[#D7CDC0]',
    ink: 'text-[#4B3A2C]',
  },
};

export function MealCard({ meal, onOrder }: MealCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const soldOut = meal.available_qty <= 0;
  const tone = ACCENT_SURFACE[meal.accent_tone ?? 'espresso'];
  const hasPhoto = Boolean(meal.image_url) && !imgFailed;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-[#E6DFD4] bg-white transition-colors hover:border-[#D4C8B8]">
      {/* Visual header: either 4:3 photography or rich editorial typographic cover */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F3EFE8]">
        {hasPhoto ? (
          <img
            src={meal.image_url}
            alt={`${meal.meal_name} from ${meal.state}, prepared by ${meal.chef_display_name}`}
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className={`flex h-full w-full flex-col justify-between p-5 ${tone.bg}`}>
            <div className="flex items-center justify-between text-xs font-medium">
              <span className={`font-mono tracking-tight ${tone.ink}`}>{meal.meal_id}</span>
              <span className={tone.ink}>{meal.state}</span>
            </div>
            <div>
              <svg
                viewBox="0 0 120 36"
                className={`mb-3 h-7 w-24 opacity-60 ${tone.ink}`}
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M6 28C22 10 42 8 60 18C78 28 98 26 114 8"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
                <circle cx="60" cy="18" r="10" stroke="currentColor" strokeWidth="1.2" />
                <circle cx="60" cy="18" r="3" fill="currentColor" />
              </svg>
              <p className={`font-display text-xl leading-snug font-semibold ${tone.ink}`}>
                {meal.meal_name}
              </p>
              <p className="mt-1 text-xs text-[#565048]">
                {meal.motif_note || `Small-batch home kitchen · ${meal.neighborhood}`}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Card body: quiet unboxed metadata, zero pill sandwiches */}
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2 text-xs text-[#726A60]">
          <div className="flex min-w-0 items-center gap-1.5">
            <span className="font-mono font-medium text-[#565048] tabular-nums">{meal.meal_id}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 truncate">
              <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
              {meal.neighborhood}
            </span>
          </div>
          <DietMark diet={meal.diet} />
        </div>

        <h3 className="mt-2 font-display text-lg leading-snug font-semibold text-[#1F1D1A]">
          {meal.meal_name}
        </h3>

        <p className="mt-1 text-xs text-[#565048]">
          By <span className="font-medium text-[#1F1D1A]">{meal.chef_display_name}</span>
          <span aria-hidden="true"> · </span>
          <span>{meal.spice_level}</span>
        </p>

        <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-[#565048]">
          {meal.description}
        </p>

        <div className="mt-3 space-y-1.5 border-t border-[#F0EAE1] pt-3 text-xs text-[#565048]">
          <div className="flex items-start gap-1.5 font-medium text-[#1F5136]">
            <Leaf className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="leading-snug">
              Plastic-free · <span className="font-normal text-[#2F4F3B]">{meal.packaging_material}</span>
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {meal.prep_time_mins} mins
            </span>
            <span aria-hidden="true" className="text-[#C8BFAF]">·</span>
            <span className={`tabular-nums ${soldOut ? 'text-[#9B2C2C] font-medium' : ''}`}>
              {soldOut ? 'Sold out' : `${meal.available_qty} left`}
            </span>
          </div>
        </div>

        <div className="mt-auto flex items-center justify-between gap-3 pt-4">
          <div>
            <span className="text-lg font-semibold text-[#1F1D1A] tabular-nums">
              ₹{meal.price_inr}
            </span>
            <span className="ml-1 text-xs text-[#726A60]">/ portion</span>
          </div>

          <button
            type="button"
            disabled={soldOut}
            onClick={() => onOrder(meal)}
            className="min-h-[44px] whitespace-nowrap shrink-0 rounded-xl bg-[#B84A27] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#9A3B1D] active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-[#D7CEC2] disabled:text-[#6B6359]"
          >
            {soldOut ? 'Sold out' : 'Order'}
          </button>
        </div>
      </div>
    </article>
  );
}
