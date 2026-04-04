export type ActionType =
  | 'show_menu'
  | 'place_order'
  | 'order_confirmed'
  | 'show_booking'
  | 'booking_confirmed'
  | 'show_recommendation'
  | 'show_feedback';

export interface ChatAction {
  type: ActionType;
  data?: any;
}

export interface Message {
  id: string;
  text: string;
  isAI: boolean;
  timestamp: Date;
  recommendation?: Recommendation;
  isLoading?: boolean;
  action?: ChatAction;
  language?: 'en' | 'am';
  // API-returned rich content
  menuItems?: ApiMenuItem[];
  servicesList?: ApiService[];
  iotConfirm?: string;
  bookingInfo?: { service: string; time: string; notes: string };
}

export interface Recommendation {
  title: string;
  image: any;
  distance: string;
  description: string;
  type: 'trail' | 'spa' | 'dining' | 'activity';
}

export interface ConversationContext {
  sentiment: 'stressed' | 'curious' | 'relaxed' | 'energetic';
  preferredActivities: string[];
  timeOfDay: 'morning' | 'afternoon' | 'evening';
}

// ─── API MenuItem (returned by /api/chat menuItems field) ─────────────────────
export interface ApiMenuItem {
  id: string;
  name: string;
  description?: string;
  price: number;
  category?: string;
}

// ─── API Service (returned by /api/chat servicesList field) ───────────────────
export interface ApiService {
  id: string;
  name: string;
  description?: string;
  duration?: string;
  price?: number;
}

// ─── DB MenuItem (from /api/menu) ─────────────────────────────────────────────
export interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  available: boolean;
  image_url: string | null;
  created_at: string;
}

export interface MenuResponse {
  success: boolean;
  data: MenuItem[];
}

export interface RecommendationItem {
  id: string;
  title: string;
  description: string;
  type: string;
  location?: string;
  duration?: string;
  price?: number;
  image_url?: string | null;
}

export interface BookingPayload {
  service_type: string;
  date: string;
  time: string;
  guests?: number;
  notes?: string;
  guest_name: string;
  guest_email?: string;
  room_number?: string;
  roomNumber?: string;
}

export interface BookingResponse {
  success: boolean;
  booking_id?: string;
  message?: string;
  data?: any;
}

export interface OrderItem {
  menu_item_id: string;
  quantity: number;
  name?: string;
}

export interface OrderPayload {
  items: OrderItem[];
  room_number?: string;
  notes?: string;
  guest_name?: string;
}

export interface OrderResponse {
  success: boolean;
  order_id?: string;
  message?: string;
  data?: any;
}

export interface FeedbackPayload {
  type: 'feedback' | 'help' | 'complaint' | 'request';
  message: string;
  guest_name?: string;
  room_number?: string;
  priority?: 'low' | 'medium' | 'high';
}

export interface FeedbackResponse {
  success: boolean;
  request_id?: string;
  message?: string;
}

export interface CartItem extends MenuItem {
  quantity: number;
}

export interface ParsedAIResponse {
  reply: string;
  action: ActionType | null;
  intent: string;
  language: 'en' | 'am';
  urgency: 'low' | 'medium' | 'high';
  sentiment: string;
  items?: string[];
  // Rich API fields
  menuItems?: ApiMenuItem[];
  servicesList?: ApiService[];
  iotConfirm?: string;
  bookingInfo?: { service: string; time: string; notes: string };
}
