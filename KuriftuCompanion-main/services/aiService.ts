import { Message, ParsedAIResponse } from '@/types';
import {
  sendChatMessage,
  inferActionFromMessage,
  detectLanguage,
} from './apiService';

const localImages = {
  pineValley: require('@/assets/images/pine-valley.jpg'),
};

// ─── Build conversation history for the API ───────────────────────────────────
function buildHistory(messages: Message[]): { role: 'user' | 'assistant'; content: string }[] {
  return messages
    .filter(m => !m.isLoading && m.text.trim().length > 0)
    .slice(-12)
    .map(m => ({
      role: m.isAI ? ('assistant' as const) : ('user' as const),
      content: m.text,
    }));
}

// ─── Extract trail recommendation from AI reply text ─────────────────────────
function extractRecommendation(responseText: string) {
  const lower = responseText.toLowerCase();
  if (lower.includes('pine valley')) {
    return {
      title: 'Pine Valley Path',
      image: localImages.pineValley,
      distance: '3.2 KM LOOP',
      description: 'Gentle elevation with soft mossy terrain. Ideal for mindful walking.',
      type: 'trail' as const,
    };
  }
  if (lower.includes('lake shore') || lower.includes('lake bishoftu')) {
    return {
      title: 'Lake Shore Trail',
      image: localImages.pineValley,
      distance: '2.5 KM LOOP',
      description: 'Peaceful waterside path with sunset views. Perfect for evening reflection.',
      type: 'trail' as const,
    };
  }
  if (lower.includes('forest meditation') || lower.includes('meditation walk')) {
    return {
      title: 'Forest Meditation Walk',
      image: localImages.pineValley,
      distance: '1.8 KM LOOP',
      description: 'A quiet, shaded path designed for mindful presence and grounding.',
      type: 'trail' as const,
    };
  }
  return undefined;
}

// ─── Main: generate AI response via /api/chat with roomNumber ─────────────────
export async function generateAIResponse(
  userMessage: string,
  roomNumber: string,
  conversationHistory: Message[]
): Promise<Message> {
  const history = buildHistory(conversationHistory);
  const parsed: ParsedAIResponse = await sendChatMessage(userMessage, roomNumber, history);

  const resolvedAction = parsed.action ?? inferActionFromMessage(userMessage);

  const recommendation =
    resolvedAction === 'show_recommendation'
      ? extractRecommendation(parsed.reply + ' ' + userMessage) ??
        extractRecommendation('pine valley')
      : extractRecommendation(parsed.reply);

  return {
    id: Date.now().toString(),
    text: parsed.reply,
    isAI: true,
    timestamp: new Date(),
    recommendation,
    action: resolvedAction
      ? {
          type: resolvedAction,
          data: {
            intent: parsed.intent,
            items: parsed.items,
            sentiment: parsed.sentiment,
            urgency: parsed.urgency,
          },
        }
      : undefined,
    language: parsed.language ?? detectLanguage(userMessage),
    // Rich content from API
    menuItems: parsed.menuItems,
    servicesList: parsed.servicesList,
    iotConfirm: parsed.iotConfirm,
    bookingInfo: parsed.bookingInfo,
  };
}

// ─── Initial greeting ─────────────────────────────────────────────────────────
export function getInitialGreeting(): Message {
  return {
    id: 'initial',
    text: "Welcome back to your Kuriftu sanctuary. I've prepared some natural wellness recommendations based on your recent activity. Would you like to explore herbal infusions or forest bathing paths today?",
    isAI: true,
    timestamp: new Date(),
    language: 'en',
  };
}

// ─── Typing / loading placeholder ────────────────────────────────────────────
export function getLoadingMessage(): Message {
  return {
    id: 'loading-' + Date.now(),
    text: '',
    isAI: true,
    timestamp: new Date(),
    isLoading: true,
  };
}
