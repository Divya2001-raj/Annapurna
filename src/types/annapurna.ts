export type IndianState =
  | 'Karnataka'
  | 'Kerala'
  | 'Tamil Nadu'
  | 'West Bengal'
  | 'Maharashtra'
  | 'Punjab';

export type DietType = 'Veg' | 'Non-Veg' | 'Vegan';

export type BengaluruArea =
  | 'Indiranagar'
  | 'Koramangala'
  | 'Jayanagar'
  | 'Whitefield'
  | 'Mahadevapura'
  | 'Malleshwaram'
  | 'HSR Layout';

export type NavTab = 'home' | 'assistant' | 'orders' | 'trust';

export type AssistantMode = 'server' | 'fallback' | 'checking';

/**
 * Strictly public-safe meal record.
 * Exact street addresses, flat/door numbers, GPS pins, and chef phone numbers
 * are intentionally absent from the data schema by design.
 */
export interface Meal {
  meal_id: string;
  meal_name: string;
  state: IndianState;
  neighborhood: BengaluruArea;
  chef_display_name: string;
  diet: DietType;
  price_inr: number;
  available_qty: number;
  prep_time_mins: number;
  plastic_free_packaging: boolean;
  packaging_material: string;
  spice_level: 'Mild' | 'Medium' | 'Rich Spice';
  description: string;
  serves_areas: BengaluruArea[];
  image_url?: string;
  accent_tone?: 'terracotta' | 'saffron' | 'leaf' | 'espresso';
  motif_note?: string;
}

export interface ProofMedia {
  file_name: string;
  media_type: 'image' | 'video';
  preview_url: string;
  uploaded_at: string;
  verified: boolean;
  source: 'upload' | 'demo';
}

export type OrderStatus =
  | 'Confirmed'
  | 'Chef Preparing'
  | 'Packed (Plastic-Free)'
  | 'Out for Delivery'
  | 'Delivered';

export interface OrderRecord {
  order_id: string;
  meal_id: string;
  meal_name: string;
  state: IndianState;
  chef_display_name: string;
  neighborhood: BengaluruArea;
  delivery_area: BengaluruArea;
  quantity: number;
  unit_price_inr: number;
  total_inr: number;
  eta_mins: number;
  status: OrderStatus;
  status_message: string;
  plastic_free_packaging: boolean;
  packaging_material: string;
  created_at: string;
  source: 'catalog' | 'assistant';
  chef_packing_proof: ProofMedia | null;
  rider_handoff_proof: ProofMedia | null;
}

export interface SearchMealsResult {
  count: number;
  meals: Array<{
    meal_id: string;
    meal_name: string;
    state: IndianState;
    diet: DietType;
    price_inr: number;
    available_qty: number;
    prep_time_mins: number;
    neighborhood: BengaluruArea;
    chef_display_name: string;
    plastic_free_packaging: boolean;
    packaging_material: string;
    serves_areas: BengaluruArea[];
  }>;
  privacy_note: string;
}

export interface PlaceOrderResult {
  ok: boolean;
  error?: string;
  order?: OrderRecord;
  updated_available_qty?: number;
}

export interface PrivacyGuardResult {
  blocked: boolean;
  reason: string;
  general_area_only?: BengaluruArea;
  chef_display_name?: string;
}

export interface AssistantToolEvent {
  name: 'search_meals' | 'place_order' | 'privacy_guard';
  args: Record<string, unknown>;
  result: SearchMealsResult | PlaceOrderResult | PrivacyGuardResult;
  source_view?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  tool_events?: AssistantToolEvent[];
  privacy_guard_passed?: boolean;
  mode?: 'server' | 'fallback';
  error?: boolean;
}
