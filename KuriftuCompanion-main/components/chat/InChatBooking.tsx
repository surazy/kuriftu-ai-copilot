import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  ActivityIndicator,
  ScrollView,
  Animated,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { bookResortService } from '@/services/apiService';
import { theme } from '@/constants/theme';

interface InChatBookingProps {
  roomNumber?: string;
  onBooked: (summary: string) => void;
}

const SERVICES = [
  { id: 'spa', label: 'Wellness/Spa', icon: 'spa' as const, desc: 'Relaxing treatments' },
  { id: 'water_sports', label: 'Water Sports', icon: 'waves' as const, desc: 'Adventure on water' },
  { id: 'gym', label: 'Gym/Personal Training', icon: 'fitness-center' as const, desc: 'Stay fit' },
  { id: 'swimming', label: 'Swimming Pool', icon: 'pool' as const, desc: 'Guided sessions' },
  { id: 'activity', label: 'Other Activity', icon: 'explore' as const, desc: 'Resort activities' }
] as const;

const TIMES = [
  '08:00 AM', '09:00 AM', '10:00 AM', '11:00 AM',
  '01:00 PM', '02:00 PM', '03:00 PM', '04:00 PM', '05:00 PM'
];

export function InChatBooking({ roomNumber, onBooked }: InChatBookingProps) {
  const [selectedTime, setSelectedTime] = useState('');
  const [guestName, setGuestName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  // Reveal name input and button ONLY after time is selected
  useEffect(() => {
    if (selectedTime) {
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }).start();
    } else {
      fadeAnim.setValue(0);
    }
  }, [selectedTime]);

  const handleBook = async () => {
    if (!selectedTime || !guestName.trim()) return;
    setSubmitting(true);
    const result = await bookResortService({
      service_type: 'Experience',
      date: new Date().toISOString().split('T')[0],
      time: selectedTime,
      guests: 1,
      guest_name: guestName,
      room_number: roomNumber,
    });
    setSubmitting(false);
    
    const summary = result.success !== false
      ? `Booking request successfully submitted for ${guestName} at ${selectedTime}. Our concierge team will reach out to you momentarily. By the way, how has your stay been so far?`
      : `Your interest for ${selectedTime} has been noted. We will contact you shortly.`;
    onBooked(summary);
  };

  const isReady = selectedTime && guestName.trim();

  return (
    <View style={styles.container}>
      <View style={styles.bookingBox}>
        <View style={styles.boxHeader}>
          <MaterialIcons name="event-available" size={24} color={theme.colors.primary} />
          <Text style={styles.boxTitle}>Confirm Your Interest</Text>
        </View>

        <Text style={styles.sectionLabel}>Preferred Time</Text>
        <View style={styles.timeGrid}>
          {TIMES.map(t => (
            <Pressable
              key={t}
              style={[styles.timeChip, selectedTime === t && styles.timeChipActive]}
              onPress={() => setSelectedTime(t)}
            >
              <Text style={[styles.timeChipText, selectedTime === t && styles.timeChipTextActive]}>{t}</Text>
            </Pressable>
          ))}
        </View>

        {selectedTime ? (
          <Animated.View style={{ opacity: fadeAnim }}>
            <Text style={styles.sectionLabel}>Your Name</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter your full name..."
              placeholderTextColor={theme.colors.textLight}
              value={guestName}
              onChangeText={setGuestName}
            />

            <Pressable
              style={[styles.confirmBtn, !isReady && { opacity: 0.5 }]}
              onPress={handleBook}
              disabled={submitting || !isReady}
            >
              {submitting
                ? <ActivityIndicator color="#fff" size="small" />
                : <>
                    <MaterialIcons name="check-circle" size={20} color="#fff" />
                    <Text style={styles.confirmBtnText}>Confirm Booking Request</Text>
                  </>
              }
            </Pressable>
          </Animated.View>
        ) : (
          <View style={styles.timePrompt}>
            <Text style={styles.timePromptText}>Please select a time to continue</Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 12,
  },
  bookingBox: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 20,
    width: '100%',
    borderWidth: 1,
    borderColor: '#f0f0f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
  },
  boxHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f5f5f5',
    paddingBottom: 12,
    gap: 10,
  },
  boxTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: theme.colors.text,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.textSecondary,
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  timeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  timeChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: '#f8f8f8',
    borderWidth: 1,
    borderColor: '#eee',
  },
  timeChipActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  timeChipText: {
    fontSize: 12,
    color: theme.colors.text,
    fontWeight: '600',
  },
  timeChipTextActive: {
    color: '#fff',
  },
  input: {
    backgroundColor: '#f9f9f9',
    borderRadius: 12,
    padding: 12,
    fontSize: 14,
    color: theme.colors.text,
    borderWidth: 1,
    borderColor: '#eee',
    marginBottom: 16,
  },
  confirmBtn: {
    backgroundColor: theme.colors.primary,
    borderRadius: 14,
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    gap: 10,
  },
  confirmBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  timePrompt: {
    paddingVertical: 10,
    alignItems: 'center',
  },
  timePromptText: {
    fontSize: 13,
    color: theme.colors.textLight,
    fontStyle: 'italic',
  }
});
