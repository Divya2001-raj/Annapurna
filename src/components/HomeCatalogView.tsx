import { useMemo } from 'react';
import { Leaf, ShieldCheck, MessageSquareText, RotateCcw } from 'lucide-react';
import {
  BENGALURU_AREAS,
  DIET_OPTIONS,
  INDIAN_STATES,
  MAX_PRICE_OPTIONS,
  STATE_NOTES,
} from '../data/seedCatalog';
import type { BengaluruArea, DietType, IndianState, Meal } from '../types/annapurna';
import { MealCard } from './MealCard';

interface HomeCatalogViewProps {
  meals: Meal[];
  selectedState: IndianState | 'All';
  selectedDiet: DietType | 'All';
  selectedArea: BengaluruArea | 'All';
  maxPrice: number | null;
  onChangeState: (state: IndianState | 'All') => void;
  onChangeDiet: (diet: DietType | 'All') => void;
  onChangeArea: (area: BengaluruArea | 'All') => void;
  onChangeMaxPrice: (price: number | null) => void;
  onResetFilters: () => void;
  onSelectMeal: (meal: Meal) => void;
  onOpenAssistant: (prefill?: string) => void;
}

export function HomeCatalogView({
  meals,
  selectedState,
  selectedDiet,
  selectedArea,
  maxPrice,
  onChangeState,
  onChangeDiet,
  onChangeArea,
  onChangeMaxPrice,
  onResetFilters,
  onSelectMeal,
  onOpenAssistant,
}: HomeCatalogViewProps) {
  const filteredMeals = useMemo(() => {
    return meals.filter((meal) => {
      if (selectedState !== 'All' && meal.state !== selectedState) return false;
      if (selectedDiet !== 'All') {
        if (selectedDiet === 'Veg' && meal.diet === 'Non-Veg') return false;
        if (selectedDiet === 'Vegan' && meal.diet !== 'Vegan') return false;
        if (selectedDiet === 'Non-Veg' && meal.diet !== 'Non-Veg') return false;
      }
      if (maxPrice !== null && meal.price_inr > maxPrice) return false;
      if (selectedArea !== 'All') {
        const areaMatch =
          meal.neighborhood === selectedArea || meal.serves_areas.includes(selectedArea);
        if (!areaMatch) return false;
      }
      return true;
    });
  }, [meals, selectedState, selectedDiet, selectedArea, maxPrice]);

  const groupedByState = useMemo(() => {
    const map = new Map<IndianState, Meal[]>();
    for (const state of INDIAN_STATES) {
      const items = filteredMeals.filter((m) => m.state === state);
      if (items.length > 0) map.set(state, items);
    }
    return Array.from(map.entries());
  }, [filteredMeals]);

  const hasActiveFilters =
    selectedState !== 'All' ||
    selectedDiet !== 'All' ||
    selectedArea !== 'All' ||
    maxPrice !== null;

  return (
    <div className="space-y-8 pb-8">
      {/* Compact, warm editorial hero */}
      <section className="rounded-3xl border border-[#E6DFD4] bg-white px-5 py-6 md:px-10 md:py-9">
        <div className="grid items-stretch gap-6 lg:grid-cols-12">
          <div className="flex flex-col justify-center lg:col-span-7">
            <p className="text-xs font-medium tracking-wide text-[#B84A27]">
              Bengaluru home kitchens · 6 Indian states
            </p>
            <h1 className="mt-2 font-display text-[clamp(2rem,4vw,3.1rem)] leading-[1.12] font-semibold tracking-tight text-[#1F1D1A]">
              Regional meals cooked in neighbors&apos; homes, packed without plastic.
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#565048] md:text-[15px]">
              Browse verified home chefs across Bengaluru by Indian state. Every order is
              sealed in compostable leaf or kraft packaging, and exact chef addresses remain
              strictly private.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() =>
                  onOpenAssistant('What authentic Karnataka or Kerala veg meals are under ₹250?')
                }
                className="inline-flex min-h-[46px] items-center gap-2 whitespace-nowrap rounded-xl bg-[#B84A27] px-5 text-sm font-medium text-white transition-colors hover:bg-[#9A3B1D] active:scale-[0.98]"
              >
                <MessageSquareText className="h-4 w-4 shrink-0" />
                Order with voice or chat
              </button>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#565048]">
                <span className="inline-flex items-center gap-1.5">
                  <Leaf className="h-3.5 w-3.5 text-[#266041]" />
                  Zero plastic packaging
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#B84A27]" />
                  General area only
                </span>
              </div>
            </div>
          </div>

          <div className="relative hidden overflow-hidden rounded-2xl bg-[#F3EFE8] lg:col-span-5 lg:block">
            <img
              src="/src/assets/images/meal_kerala_sadya_1797938393790.jpg"
              alt="Fresh Kerala appam and vegetable stew on a banana leaf"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Interactive Filter Chips */}
      <section aria-label="Filter meals" className="space-y-3">
        {/* State chips row */}
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => onChangeState('All')}
            className={`min-h-[40px] whitespace-nowrap shrink-0 rounded-xl px-4 text-sm font-medium transition-colors ${
              selectedState === 'All'
                ? 'bg-[#1F1D1A] text-white'
                : 'border border-[#E6DFD4] bg-white text-[#565048] hover:border-[#CFC4B4] hover:text-[#1F1D1A]'
            }`}
          >
            All states
          </button>
          {INDIAN_STATES.map((state) => (
            <button
              key={state}
              type="button"
              onClick={() => onChangeState(selectedState === state ? 'All' : state)}
              className={`min-h-[40px] whitespace-nowrap shrink-0 rounded-xl px-4 text-sm font-medium transition-colors ${
                selectedState === state
                  ? 'bg-[#1F1D1A] text-white'
                  : 'border border-[#E6DFD4] bg-white text-[#565048] hover:border-[#CFC4B4] hover:text-[#1F1D1A]'
              }`}
            >
              {state}
            </button>
          ))}
        </div>

        {/* Diet, max price, and Bengaluru delivery area row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto">
            {(['All', ...DIET_OPTIONS] as const).map((diet) => (
              <button
                key={diet}
                type="button"
                onClick={() => onChangeDiet(diet)}
                className={`min-h-[38px] whitespace-nowrap shrink-0 rounded-lg px-3.5 text-xs font-medium transition-colors ${
                  selectedDiet === diet
                    ? 'bg-[#B84A27] text-white'
                    : 'border border-[#E6DFD4] bg-[#F3EFE8] text-[#565048] hover:text-[#1F1D1A]'
                }`}
              >
                {diet === 'All' ? 'All diets' : diet}
              </button>
            ))}

            <span className="mx-1 h-5 w-px shrink-0 bg-[#DED6CA]" aria-hidden="true" />

            {MAX_PRICE_OPTIONS.map((opt) => (
              <button
                key={opt.label}
                type="button"
                onClick={() => onChangeMaxPrice(opt.value)}
                className={`min-h-[38px] whitespace-nowrap shrink-0 rounded-lg px-3.5 text-xs font-medium tabular-nums transition-colors ${
                  maxPrice === opt.value
                    ? 'bg-[#1F1D1A] text-white'
                    : 'border border-[#E6DFD4] bg-white text-[#565048] hover:text-[#1F1D1A]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="area-filter" className="text-xs font-medium text-[#726A60] whitespace-nowrap">
              Delivery area
            </label>
            <select
              id="area-filter"
              value={selectedArea}
              onChange={(e) => onChangeArea(e.target.value as BengaluruArea | 'All')}
              className="min-h-[40px] rounded-xl border border-[#E6DFD4] bg-white px-3 text-xs font-medium text-[#1F1D1A]"
            >
              <option value="All">All Bengaluru areas</option>
              {BENGALURU_AREAS.map((area) => (
                <option key={area} value={area}>
                  {area}
                </option>
              ))}
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={onResetFilters}
                className="inline-flex min-h-[40px] items-center gap-1 whitespace-nowrap rounded-xl px-2.5 text-xs font-medium text-[#B84A27] hover:bg-[#F9EDE8]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Catalog summary line */}
      <div className="flex items-baseline justify-between border-b border-[#EAE3D9] pb-3">
        <p className="text-sm font-medium text-[#1F1D1A] tabular-nums">
          {filteredMeals.length} homemade {filteredMeals.length === 1 ? 'meal' : 'meals'} across{' '}
          {groupedByState.length} {groupedByState.length === 1 ? 'state' : 'states'}
        </p>
        <p className="hidden text-xs text-[#726A60] sm:block">
          Exact chef addresses are never shown to customers
        </p>
      </div>

      {/* State-Grouped Regional Catalog */}
      {groupedByState.length === 0 ? (
        <div className="rounded-3xl border border-[#E6DFD4] bg-white px-6 py-12 text-center">
          <h2 className="font-display text-xl font-semibold text-[#1F1D1A]">
            No meals match those filters
          </h2>
          <p className="mt-2 text-sm text-[#565048]">
            Try raising your max price, selecting a nearby Bengaluru area, or resetting filters.
          </p>
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-5 min-h-[44px] rounded-xl bg-[#B84A27] px-5 text-sm font-medium text-white transition-colors hover:bg-[#9A3B1D]"
          >
            Show all meals
          </button>
        </div>
      ) : (
        <div className="space-y-10">
          {groupedByState.map(([state, stateMeals]) => (
            <section key={state} aria-labelledby={`state-heading-${state}`}>
              <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
                <div>
                  <h2
                    id={`state-heading-${state}`}
                    className="font-display text-2xl font-semibold text-[#1F1D1A]"
                  >
                    {state}
                  </h2>
                  <p className="mt-0.5 text-sm text-[#726A60]">{STATE_NOTES[state]}</p>
                </div>
                <span className="text-xs font-medium text-[#726A60] tabular-nums">
                  {stateMeals.length} {stateMeals.length === 1 ? 'kitchen' : 'kitchens'}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {stateMeals.map((meal) => (
                  <MealCard key={meal.meal_id} meal={meal} onOrder={onSelectMeal} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
