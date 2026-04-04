import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, TextInput, ActivityIndicator } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { submitFeedback } from '@/services/apiService';
import { theme } from '@/constants/theme';

interface InChatFeedbackProps {
  onSubmitted: (summary: string) => void;
}

const TYPES = ['feedback', 'help', 'complaint', 'request'] as const;
type FeedbackType = typeof TYPES[number];

const TYPE_CONFIG: Record<FeedbackType, { icon: keyof typeof MaterialIcons.glyphMap; label: string }> = {
  feedback: { icon: 'star-outline', label: 'Feedback' },
  help: { icon: 'help-outline', label: 'Help' },
  complaint: { icon: 'warning-amber', label: 'Complaint' },
  request: { icon: 'add-circle-outline', label: 'Request' },
};

export function InChatFeedback({ onSubmitted }: InChatFeedbackProps) {
  const [type, setType] = useState<FeedbackType>('feedback');
  const [message, setMessage] = useState('');
  const [guestName, setGuestName] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!message.trim()) return;
    setSubmitting(true);
    const result = await submitFeedback({ type, message, guest_name: guestName });
    setSubmitting(false);
    const summary = result.success !== false
      ? `Your ${type} has been received. Our team will respond shortly — thank you for helping us serve you better.`
      : `Your ${type} has been noted. We sincerely appreciate you sharing this with us.`;
    onSubmitted(summary);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <MaterialIcons name="feedback" size={16} color={theme.colors.primary} />
        <Text style={styles.title}>Share Your Thoughts</Text>
      </View>

      <View style={styles.body}>
        <Text style={styles.label}>Type</Text>
        <View style={styles.typeRow}>
          {TYPES.map(t => (
            <Pressable
              key={t}
              style={[styles.typeChip, type === t && styles.typeChipActive]}
              onPress={() => setType(t)}
            >
              <MaterialIcons
                name={TYPE_CONFIG[t].icon}
                size={13}
                color={type === t ? '#fff' : theme.colors.primary}
              />
              <Text style={[styles.typeChipText, type === t && styles.typeChipTextActive]}>
                {TYPE_CONFIG[t].label}
              </Text>
            </Pressable>
          ))}
        </View>

        <TextInput
          style={styles.messageInput}
          placeholder="Share your thoughts, concerns, or requests..."
          placeholderTextColor={theme.colors.textLight}
          value={message}
          onChangeText={setMessage}
          multiline
          textAlignVertical="top"
        />
        <TextInput
          style={styles.nameInput}
          placeholder="Your Name (optional)"
          placeholderTextColor={theme.colors.textLight}
          value={guestName}
          onChangeText={setGuestName}
        />

        <Pressable
          style={[styles.submitBtn, !message.trim() && styles.submitBtnDisabled]}
          onPress={handleSubmit}
          disabled={submitting || !message.trim()}
        >
          {submitting
            ? <ActivityIndicator color="#fff" size="small" />
            : <>
                <MaterialIcons name="send" size={16} color="#fff" />
                <Text style={styles.submitBtnText}>Submit</Text>
              </>
          }
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: theme.colors.surface, borderRadius: theme.borderRadius.md, borderWidth: 1, borderColor: theme.colors.border, marginTop: theme.spacing.sm },
  header: { flexDirection: 'row', alignItems: 'center', gap: 6, padding: 12, borderBottomWidth: 1, borderBottomColor: theme.colors.border },
  title: { fontSize: 14, fontWeight: '700', color: theme.colors.text },
  body: { padding: 12, gap: 10 },
  label: { fontSize: 12, fontWeight: '700', color: theme.colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5 },
  typeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  typeChip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: theme.borderRadius.full, backgroundColor: theme.colors.surfaceLight, borderWidth: 1, borderColor: theme.colors.border },
  typeChipActive: { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
  typeChipText: { fontSize: 12, color: theme.colors.primary, fontWeight: '600' },
  typeChipTextActive: { color: '#fff' },
  messageInput: { backgroundColor: theme.colors.surfaceLight, borderWidth: 1, borderColor: theme.colors.border, borderRadius: theme.borderRadius.sm, padding: 10, fontSize: 14, color: theme.colors.text, height: 80 },
  nameInput: { backgroundColor: theme.colors.surfaceLight, borderWidth: 1, borderColor: theme.colors.border, borderRadius: theme.borderRadius.sm, padding: 10, fontSize: 14, color: theme.colors.text },
  submitBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: theme.colors.primary, paddingVertical: 12, borderRadius: theme.borderRadius.md },
  submitBtnDisabled: { opacity: 0.5 },
  submitBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },
});
