import React, { useState } from 'react';
import { View, TextInput, Pressable, StyleSheet, Platform, ActivityIndicator } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { theme } from '@/constants/theme';

interface ChatInputProps {
  onSend: (message: string, silent?: boolean) => void;
  disabled?: boolean;
}

export function ChatInput({ onSend, disabled = false }: ChatInputProps) {
  const [message, setMessage] = useState('');

  const handleSend = () => {
    if (message.trim() && !disabled) {
      onSend(message.trim());
      setMessage('');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.outerContainer}>
        <View style={styles.inputContainer}>
          <Pressable style={styles.attachButton}>
            <MaterialIcons name="add-circle-outline" size={24} color={theme.colors.textSecondary} />
          </Pressable>

          <TextInput
            style={styles.input}
            placeholder="Type your request here..."
            placeholderTextColor={theme.colors.textLight}
            value={message}
            onChangeText={setMessage}
            multiline
            maxLength={500}
            returnKeyType="send"
            onSubmitEditing={handleSend}
            editable={!disabled}
          />

          <Pressable
            style={[styles.sendButton, (!message.trim() || disabled) && styles.sendButtonDisabled]}
            onPress={handleSend}
            disabled={!message.trim() || disabled}
          >
            {disabled ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <MaterialIcons
                name="arrow-upward"
                size={22}
                color={message.trim() ? '#ffffff' : theme.colors.textLight}
              />
            )}
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: theme.colors.background,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingTop: theme.spacing.sm,
  },
  outerContainer: {
    paddingHorizontal: theme.spacing.md,
    paddingBottom: Platform.OS === 'ios' ? 24 : 12,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: 24,
    paddingHorizontal: 12,
    paddingVertical: 6,
    gap: 8,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 5,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  attachButton: {
    padding: 4,
  },
  input: {
    flex: 1,
    fontSize: 15,
    maxHeight: 120,
    color: theme.colors.text,
    paddingVertical: 8,
    paddingHorizontal: 4,
    fontWeight: '400',
  },
  sendButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: theme.colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: {
    backgroundColor: theme.colors.surfaceLight,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
});
