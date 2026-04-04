import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  TextInput,
  Animated,
  ActivityIndicator
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { MessageBubble } from '@/components/chat/MessageBubble';
import { ChatInput } from '@/components/chat/ChatInput';
import { generateAIResponse, getInitialGreeting, getLoadingMessage } from '@/services/aiService';
import { supabase } from '@/services/supabase';
import { Message } from '@/types';
import { theme } from '@/constants/theme';
import { useAuth } from '../context/AuthContext';

const QUICK_ACTIONS = [
  { label: "I'm hungry", icon: 'restaurant' as const },
  { label: 'Book a spa', icon: 'self-improvement' as const },
  { label: 'Nature walk', icon: 'hiking' as const },
  { label: 'I need help', icon: 'help-outline' as const },
];

function IotToast({ message, onDismiss }: { message: string; onDismiss: () => void }) {
  const opacity = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.sequence([
      Animated.timing(opacity, { toValue: 1, duration: 300, useNativeDriver: true }),
      Animated.delay(3000),
      Animated.timing(opacity, { toValue: 0, duration: 300, useNativeDriver: true }),
    ]).start(onDismiss);
  }, []);
  return (
    <Animated.View style={[styles.toast, { opacity }]}>
      <MaterialIcons name="check-circle" size={18} color="#fff" />
      <Text style={styles.toastText}>{message}</Text>
    </Animated.View>
  );
}

export default function ChatScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const flatListRef = useRef<FlatList>(null);
  const { roomNumber: authRoomNumber, user } = useAuth();

  const [messages, setMessages] = useState<Message[]>([]);
  const [isThinking, setIsThinking] = useState(false);
  const [showQuickActions, setShowQuickActions] = useState(true);
  const [iotToast, setIotToast] = useState<string | null>(null);

  useEffect(() => {
    if (authRoomNumber) {
      setMessages([getInitialGreeting()]);
    }
  }, [authRoomNumber]);

  const handleSendMessage = useCallback(async (text: string, silent: boolean = false) => {
    if (isThinking || !text.trim() || !authRoomNumber) return;
    setShowQuickActions(false);

    const userMessageAdded = silent ? [] : [{
      id: Date.now().toString(),
      text,
      isAI: false,
      timestamp: new Date(),
    }];

    const loadingMsg = getLoadingMessage();
    setMessages(prev => [...prev, ...userMessageAdded, loadingMsg]);
    setIsThinking(true);

    try {
      const aiResponse = await generateAIResponse(text, authRoomNumber, [...messages, ...(userMessageAdded as any)]);

      if (user) {
        supabase.from('guest_interactions').insert({
          room_number: authRoomNumber,
          user_id: user.id,
          content: text,
          metadata: aiResponse
        }).then(({ error }) => {
          if (error) console.error('Persistence failed:', error);
        });
      }

      if (aiResponse.iotConfirm) {
        setIotToast(aiResponse.iotConfirm);
      }

      setMessages(prev => [
        ...prev.filter(m => m.id !== loadingMsg.id),
        aiResponse,
      ]);
    } catch {
      setMessages(prev => prev.filter(m => m.id !== loadingMsg.id));
    } finally {
      setIsThinking(false);
    }
  }, [isThinking, messages, authRoomNumber, user]);

  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 150);
    }
  }, [messages]);

  useEffect(() => {
    if (!authRoomNumber || !supabase) return;
    const subscription = supabase
      .channel(`room-${authRoomNumber}-bookings`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'bookings',
          filter: `room_number=eq.${authRoomNumber}`,
        },
        (payload) => {
          const { old: oldRow, new: newRow } = payload;
          if (oldRow.status === 'Pending' && newRow.status === 'Confirmed') {
            handleSendMessage(`I'm excited about my ${newRow.service_name} booking! How has my stay been so far?`, true);
          }
        }
      )
      .subscribe();
    return () => {
      supabase.removeChannel(subscription);
    };
  }, [authRoomNumber, handleSendMessage]);

  const handleActionComplete = useCallback(async (summary: string, type?: 'order' | 'booking' | 'feedback', data?: any) => {
    const actionType = type === 'order' ? 'order_confirmed' : type === 'booking' ? 'booking_confirmed' : type === 'feedback' ? 'feedback_confirmed' : null;
    
    // ─── Trigger heavy-duty processing ─────────────────────────────────────
    try {
      if (type === 'order' && data?.items) {
        const { submitOrder } = await import('@/services/apiService');
        await submitOrder({
          items: data.items,
          room_number: authRoomNumber || 'QUICK-ROOM',
        });
      } else if (type === 'booking' && data) {
        const { bookResortService } = await import('@/services/apiService');
        await bookResortService({
          service_type: data.service_type,
          time: data.time,
          date: data.date,
          room_number: authRoomNumber || 'QUICK-ROOM',
          guest_name: user?.email || 'Guest'
        });
      }
    } catch (err) {
      console.error('Background Action Failed:', err);
    }

    const confirmationMsg: Message = {
      id: 'confirm-' + Date.now(),
      text: summary,
      isAI: true,
      timestamp: new Date(),
      action: { type: actionType as any },
    };
    setMessages(prev => [...prev, confirmationMsg]);
  }, [authRoomNumber, user]);

  if (!authRoomNumber) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' }}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
      style={[styles.container, { paddingTop: insets.top }]} 
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
    >
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.headerBtn}>
          <MaterialIcons name="close" size={24} color={theme.colors.text} />
        </Pressable>
        <View style={styles.headerTitleContainer}>
          <Text style={styles.headerTitle}>Guest Concierge</Text>
          <Text style={styles.headerSubtitle}>Sanctuary Room {authRoomNumber}</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>
      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <MessageBubble
            message={item}
            roomNumber={authRoomNumber}
            onActionComplete={handleActionComplete}
            onQuickOrder={(t, silent) => handleSendMessage(t, silent)}
          />
        )}
        contentContainerStyle={[styles.chatList, { paddingBottom: 20 }]}
        showsVerticalScrollIndicator={false}
      />
      {iotToast && <IotToast message={iotToast} onDismiss={() => setIotToast(null)} />}
      <View style={styles.inputWrapper}>
        <View style={{ paddingBottom: Math.max(insets.bottom, 20) }}>
          {showQuickActions && (
            <View style={styles.quickActions}>
              {QUICK_ACTIONS.map((action) => (
                <Pressable key={action.label} style={styles.actionChip} onPress={() => handleSendMessage(action.label)}>
                  <MaterialIcons name={action.icon} size={16} color={theme.colors.primary} />
                  <Text style={styles.actionLabel}>{action.label}</Text>
                </Pressable>
              ))}
            </View>
          )}
          <ChatInput onSend={(t) => handleSendMessage(t)} disabled={isThinking} />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: theme.colors.border },
  headerBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitleContainer: { flex: 1, alignItems: 'center' },
  headerTitle: { fontSize: 16, fontWeight: '700', color: theme.colors.text },
  headerSubtitle: { fontSize: 11, color: theme.colors.textSecondary, marginTop: 2 },
  chatList: { paddingHorizontal: 16, paddingTop: 20 },
  inputWrapper: { paddingHorizontal: 16, paddingTop: 12, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: theme.colors.border },
  quickActions: { flexDirection: 'row', gap: 8, marginBottom: 16, flexWrap: 'wrap' },
  actionChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.border },
  actionLabel: { fontSize: 13, fontWeight: '600', color: theme.colors.textSecondary },
  toast: { position: 'absolute', top: 80, alignSelf: 'center', backgroundColor: 'rgba(0,0,0,0.8)', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 25, flexDirection: 'row', alignItems: 'center', gap: 8, zIndex: 1000 },
  toastText: { color: '#fff', fontSize: 13, fontWeight: '600' }
});
