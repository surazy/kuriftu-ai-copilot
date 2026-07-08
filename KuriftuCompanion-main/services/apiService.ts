import {
  MenuResponse,
  BookingPayload,
  BookingResponse,
  OrderPayload,
  OrderResponse,
  FeedbackPayload,
  FeedbackResponse,
  ParsedAIResponse,
} from '@/types';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Linking from 'expo-linking';

// Dynamically determine backend host so the app works on device, emulator, and simulator.
function getBackendHost() {
  // 1. Try extracting host from expo-linking
  try {
    const url = Linking.createURL('/');
    // exp://192.168.1.2:8081/ or exp://localhost:8081/
    const match = url.match(/:\/\/(.*?)(:|\/|$)/);
    if (match && match[1] && match[1] !== 'localhost') {
      return match[1];
    }
  } catch (e) {
    console.warn('[apiService] Failed to get host from expo-linking:', e);
  }

  // 2. Try extracting from Expo Constants
  const manifest = Constants.expoConfig ?? (Constants as any).manifest ?? {};
  const debuggerHost = 
    (manifest as any).hostUri ?? 
    (manifest as any).debuggerHost ?? 
    Constants.hostUri ?? 
    null;
  
  const hostFromDebugger = debuggerHost ? String(debuggerHost).split(':')[0] : null;
  const host = hostFromDebugger || process.env.EXPO_DEV_SERVER_HOST || 'localhost';

  if (Platform.OS === 'android') {
    // Android emulators often need 10.0.2.2 to reach the host machine
    return host === 'localhost' ? '10.0.2.2' : host;
  }
  return host;
}

// Determine base URL: prefer explicit Expo extra / env override, otherwise
// use local packager host during development, or fallback to production URL.
const EXPO_EXTRA_API = (Constants as any)?.expoConfig?.extra?.API_BASE_URL ?? (Constants as any)?.manifest?.extra?.API_BASE_URL ?? process.env.EXPO_PUBLIC_API_BASE_URL ?? process.env.API_BASE_URL;
const IS_DEV = __DEV__;
const HOST = getBackendHost();
const PROD_URL = 'http://localhost:3000/api';
const BASE_URL = EXPO_EXTRA_API
  ? EXPO_EXTRA_API.replace(/\/$/, '')
  : IS_DEV
    ? `http://${HOST}:3000/api`
    : PROD_URL;

console.log(`[apiService] BASE_URL resolved to: ${BASE_URL} (IS_DEV: ${IS_DEV})`);

// ─── Shared fetch helper ──────────────────────────────────────────────────────
async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!response.ok) {
    const errText = await response.text().catch(() => response.statusText);
    throw new Error(`[${response.status}] ${path}: ${errText}`);
  }
  return response.json();
}

// ─── Detect language from message ────────────────────────────────────────────
export function detectLanguage(message: string): 'en' {
  return 'en';
}

// ─── Infer action from user message keywords ──────────────────────────────────
export function inferActionFromMessage(message: string): ParsedAIResponse['action'] {
  const lower = message.toLowerCase();
  if (lower.match(/\b(food|eat|hungry|menu|coffee|order|sandwich|breakfast|lunch|dinner|meal|drink|juice|tibs|injera|shiro|kitfo|beyaynet|macchiato|sambusa|baklava|kategna)\b/)) {
    return 'show_menu';
  }
  if (lower.match(/\b(spa|massage|treatment|facial|herbal|wellness|therapy|steam|sauna)\b/)) {
    return 'show_booking';
  }
  if (lower.match(/\b(trail|walk|hike|forest|nature|path|lake|outdoor|grounding)\b/)) {
    return 'show_recommendation';
  }
  if (lower.match(/\b(complaint|problem|broken|not working|issue|feedback|review|rate)\b/)) {
    return 'show_feedback';
  }
  if (lower.match(/\b(help|urgent|emergency|need|assist)\b/)) {
    return 'show_feedback';
  }
  if (lower.match(/\b(book|reserve|schedule|appointment|yoga|ceremony|activity)\b/)) {
    return 'show_booking';
  }
  return null;
}

// ─── Parse raw API response into ParsedAIResponse ────────────────────────────
export function parseAIResponse(data: any, userMessage: string): ParsedAIResponse {
  // 1. Extract the actual payload from the 'data' field (standard for our API)
  const payload = data.data || data;

  // If payload is a string, wrap it
  if (typeof payload === 'string') {
    return {
      reply: payload,
      action: inferActionFromMessage(userMessage),
      intent: 'general_chat',
      language: detectLanguage(userMessage),
      urgency: 'low',
      sentiment: 'neutral',
    };
  }

  // Extract reply from common field names in the payload
  let replyText: string =
    payload.response ??
    payload.reply ??
    payload.message ??
    payload.content ??
    payload.text ??
    payload.choices?.[0]?.message?.content ??
    '';

  // Extract rich content from either top level or payload
  const menuItems = data.menuItems ?? payload.menuItems ?? payload.menu_items ?? undefined;
  const servicesList = data.servicesList ?? payload.servicesList ?? payload.services_list ?? payload.services ?? undefined;
  const iotConfirm = data.iotConfirm ?? payload.iotConfirm ?? payload.iot_confirm ?? payload.iot ?? undefined;
  const bookingInfo = data.booking_info ?? payload.booking_info ?? payload.bookingInfo ?? undefined;

  // Derive action: prefer API-returned, then infer
  let action: ParsedAIResponse['action'] = payload.action ?? data.action ?? null;
  if (!action) {
    if (menuItems && menuItems.length > 0) action = 'show_menu';
    else if (servicesList && servicesList.length > 0) action = 'show_booking';
    else if (bookingInfo) action = 'booking_confirmed';
    else action = inferActionFromMessage(userMessage);
  }

  // FIXED: If we are showing a menu or booking form (manual choice), 
  // clear the AI's "confirmed" reply text so it doesn't sound like it happened already.
  if ((action === 'show_menu' || action === 'show_booking') && !bookingInfo) {
    if (action === 'show_menu') replyText = "I've brought up our delightful dining selections for you. What would you like to enjoy?";
    if (action === 'show_booking') replyText = "Certainly. Please select your preferred experience and time below, and I will arrange it immediately.";
  }

  return {
    reply: replyText || generateFallbackResponse(userMessage).reply,
    action,
    intent: payload.intent || data.intent || 'general_chat',
    language: payload.language || data.language || detectLanguage(userMessage),
    urgency: payload.urgency || data.urgency || 'low',
    sentiment: payload.sentiment || data.sentiment || 'neutral',
    items: payload.items || data.items || [],
    menuItems,
    servicesList,
    iotConfirm,
    bookingInfo,
  };
}

// ─── Local Fallback Response ──────────────────────────────────────────────────
export function generateFallbackResponse(message: string): ParsedAIResponse {
  const lang = detectLanguage(message);
  const action = inferActionFromMessage(message);
  let reply = '';

  if (action === 'show_menu') {
    reply = 'A wonderful choice. Allow me to show you our curated dining menu — crafted with the finest Ethiopian ingredients.';
  } else if (action === 'show_booking') {
    reply = 'A restorative choice. Our Forest Spa and activity experiences await you. Let me show you what is available.';
  } else if (action === 'show_recommendation') {
    reply = 'A wonderful choice. Here is a curated trail in the Pine Valley — known for its ancient cedar trees and quiet brooks, ideal for mindful walking.';
  } else if (action === 'show_feedback') {
    reply = 'I sincerely apologize for any inconvenience. Your comfort is our highest priority. Please share the details and our team will attend to you immediately.';
  } else {
    reply = 'Welcome back to your Kuriftu sanctuary. I am here to help you discover grounding experiences — a forest trail, herbal wellness, or a dining journey through Ethiopian flavors. What calls to you today?';
  }

  return { reply, action, intent: action || 'general_chat', language: lang, urgency: 'low', sentiment: 'neutral', items: [] };
}

export async function sendChatMessage(
  message: string,
  roomNumber: string,
  history: { role: 'user' | 'assistant'; content: string }[]
): Promise<ParsedAIResponse> {
  try {
    const data = await apiFetch<any>('/chat', {
      method: 'POST',
      body: JSON.stringify({ roomNumber, message, history }),
    });
    return parseAIResponse(data, message);
  } catch (error) {
    console.warn('[apiService] sendChatMessage error:', error);
    // Return a local fallback so the UI remains responsive when offline or misconfigured
    return generateFallbackResponse(message);
  }
}

// ─── Personalized Recommendations — /api/recommend GET ───────────────────────
export async function getRecommendations(): Promise<any[]> {
  try {
    const data = await apiFetch<any>('/recommend');
    return data.data ?? data.recommendations ?? (Array.isArray(data) ? data : []);
  } catch (error) {
    console.warn('Recommendations API error:', error);
    return [];
  }
}

// ─── Digital Dining Menu — /api/menu GET ─────────────────────────────────────
export async function getDiningMenu(): Promise<MenuResponse> {
  try {
    return await apiFetch<MenuResponse>('/menu');
  } catch (error) {
    console.warn('Menu API error, using local fallback');
    return { success: false, data: [] };
  }
}

// ─── Submit New Order — /api/orders POST ─────────────────────────────────────
export async function submitOrder(payload: OrderPayload): Promise<OrderResponse> {
  try {
    // Normalize payload to match server expectations.
    const items = payload.items ?? [];
    const roomNumber = (payload as any).roomNumber || (payload as any).room_number || (payload as any).room || 'WALK-IN';

    if (!Array.isArray(items) || items.length === 0) {
      return { success: false, message: 'No items in order.' };
    }

    const normalized = {
      ...payload,
      items,
      roomNumber,
      room_number: roomNumber,
    } as any;

    return await apiFetch<OrderResponse>('/orders', {
      method: 'POST',
      body: JSON.stringify(normalized),
    });
  } catch (error) {
    console.error('Orders API critical error:', error);
    return { success: false, message: 'Ordering system currently offline. Please call concierge.' };
  }
}

// ─── Book Resort Service — /api/bookings POST ────────────────────────────────
export async function bookResortService(payload: BookingPayload): Promise<BookingResponse> {
  try {
    // Normalize payload to ensure roomNumber/serviceName are provided correctly to the backend
    const roomNumber = payload.roomNumber || payload.room_number || 'WALK-IN';
    const serviceName = payload.service_type || (payload as any).serviceName || (payload as any).service;

    const normalized = {
      ...payload,
      roomNumber,
      serviceName,
    };

    const data = await apiFetch<BookingResponse>('/bookings', {
      method: 'POST',
      body: JSON.stringify(normalized),
    });
    return data;
  } catch (error) {
    console.warn('Bookings API error:', error);
    return { success: false, message: 'Unable to complete booking. Please try again.' };
  }
}

// ─── Submit Feedback / Help — /api/requests POST ─────────────────────────────
export async function submitFeedback(payload: FeedbackPayload): Promise<FeedbackResponse> {
  try {
    const data = await apiFetch<FeedbackResponse>('/requests', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return data;
  } catch (error) {
    console.warn('Feedback API error:', error);
    return { success: false, message: 'Unable to submit request. Please try again.' };
  }
}
