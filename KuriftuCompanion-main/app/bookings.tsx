import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { bookResortService, submitFeedback } from '@/services/apiService';
import { theme } from '@/constants/theme';

const SERVICES = [
  { id: 'spa', label: 'Forest Spa', icon: 'self-improvement' as const, desc: 'Herbal infusions & grounding treatments' },
  { id: 'trail', label: 'Guided Trail', icon: 'hiking' as const, desc: 'Guided forest & lake shore walks' },
  { id: 'yoga', label: 'Morning Yoga', icon: 'sports' as const, desc: 'Sunrise sessions with certified instructor' },
  { id: 'dining', label: 'Private Dining', icon: 'restaurant' as const, desc: 'Curated Ethiopian feast experience' },
  { id: 'ceremony', label: 'Coffee Ceremony', icon: 'local-cafe' as const, desc: 'Traditional Jebena coffee experience' },
  { id: 'meditation', label: 'Meditation Walk', icon: 'nature' as const, desc: 'Mindful forest walking with a guide' },
];

const TIMES = ['07:00', '09:00', '10:00', '11:00', '14:00', '15:00', '16:00', '17:00'];

type TabType = 'book' | 'feedback';

export default function BookingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [activeTab, setActiveTab] = useState<TabType>('book');

  // Booking state
  const [selectedService, setSelectedService] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  const [guestName, setGuestName] = useState('');
  const [guests, setGuests] = useState('1');
  const [bookingNotes, setBookingNotes] = useState('');
  const [submittingBooking, setSubmittingBooking] = useState(false);
  const [bookingRoom, setBookingRoom] = useState('');
  const [bookingSuccess, setBookingSuccess] = useState(false);

  // Feedback state
  const [feedbackType, setFeedbackType] = useState<'feedback' | 'help' | 'complaint' | 'request'>('feedback');
  const [feedbackMsg, setFeedbackMsg] = useState('');
  const [feedbackName, setFeedbackName] = useState('');
  const [feedbackRoom, setFeedbackRoom] = useState('');
  const [submittingFeedback, setSubmittingFeedback] = useState(false);
  const [feedbackSuccess, setFeedbackSuccess] = useState(false);

  const today = new Date().toISOString().split('T')[0];

  const handleBooking = async () => {
    if (!selectedService || !selectedTime || !guestName.trim()) {
      Alert.alert('Required Fields', 'Please select a service, time, and enter your name.');
      return;
    }
    setSubmittingBooking(true);
    try {
      const result = await bookResortService({
        service_type: selectedService,
        date: today,
        time: selectedTime,
        guests: parseInt(guests) || 1,
        guest_name: guestName,
        room_number: bookingRoom, // Added missing room number
        notes: bookingNotes,
      });

      if (result && result.success !== false) {
        setBookingSuccess(true);
        setSelectedService('');
        setSelectedTime('');
        setGuestName('');
        setBookingNotes('');
        setTimeout(() => setBookingSuccess(false), 4000);
      } else {
        Alert.alert('Booking Failed', result?.message || 'Please try again.');
      }
    } catch (err: any) {
      console.error('Booking error:', err);
      Alert.alert('Booking Failed', err?.message || 'Network or server error. Please try again.');
    } finally {
      setSubmittingBooking(false);
    }
  };

  const handleFeedback = async () => {
    if (!feedbackMsg.trim()) {
      Alert.alert('Required', 'Please write your message.');
      return;
    }
    setSubmittingFeedback(true);
    const result = await submitFeedback({
      type: feedbackType,
      message: feedbackMsg,
      guest_name: feedbackName,
      room_number: feedbackRoom,
    });
    setSubmittingFeedback(false);

    if (result.success !== false) {
      setFeedbackSuccess(true);
      setFeedbackMsg('');
      setTimeout(() => setFeedbackSuccess(false), 3000);
    } else {
      Alert.alert('Failed', result.message || 'Please try again.');
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <MaterialIcons name="arrow-back" size={24} color={theme.colors.text} />
        </Pressable>
        <Text style={styles.headerTitle}>Reservations</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        <Pressable
          style={[styles.tab, activeTab === 'book' && styles.tabActive]}
          onPress={() => setActiveTab('book')}
        >
          <MaterialIcons
            name="event-available"
            size={16}
            color={activeTab === 'book' ? '#fff' : theme.colors.primary}
          />
          <Text style={[styles.tabText, activeTab === 'book' && styles.tabTextActive]}>
            Book Service
          </Text>
        </Pressable>
        <Pressable
          style={[styles.tab, activeTab === 'feedback' && styles.tabActive]}
          onPress={() => setActiveTab('feedback')}
        >
          <MaterialIcons
            name="feedback"
            size={16}
            color={activeTab === 'feedback' ? '#fff' : theme.colors.primary}
          />
          <Text style={[styles.tabText, activeTab === 'feedback' && styles.tabTextActive]}>
            Feedback / Help
          </Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {activeTab === 'book' ? (
          <>
            {bookingSuccess && (
              <View style={styles.successBanner}>
                <MaterialIcons name="check-circle" size={20} color="#fff" />
                <Text style={styles.successBannerText}>Booking confirmed! We look forward to welcoming you.</Text>
              </View>
            )}

            <Text style={styles.sectionTitle}>Select a Service</Text>
            <View style={styles.serviceGrid}>
              {SERVICES.map(svc => (
                <Pressable
                  key={svc.id}
                  style={[styles.serviceCard, selectedService === svc.id && styles.serviceCardActive]}
                  onPress={() => setSelectedService(svc.id)}
                >
                  <MaterialIcons
                    name={svc.icon}
                    size={24}
                    color={selectedService === svc.id ? '#fff' : theme.colors.primary}
                  />
                  <Text style={[styles.serviceLabel, selectedService === svc.id && styles.serviceLabelActive]}>
                    {svc.label}
                  </Text>
                  <Text style={[styles.serviceDesc, selectedService === svc.id && styles.serviceDescActive]}>
                    {svc.desc}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.sectionTitle}>Preferred Time</Text>
            <View style={styles.timeGrid}>
              {TIMES.map(t => (
                <Pressable
                  key={t}
                  style={[styles.timeChip, selectedTime === t && styles.timeChipActive]}
                  onPress={() => setSelectedTime(t)}
                >
                  <Text style={[styles.timeChipText, selectedTime === t && styles.timeChipTextActive]}>
                    {t}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.sectionTitle}>Your Details</Text>
            <TextInput
              style={styles.input}
              placeholder="Full Name *"
              placeholderTextColor={theme.colors.textLight}
              value={guestName}
              onChangeText={setGuestName}
            />
            <TextInput
              style={styles.input}
              placeholder="Number of Guests"
              placeholderTextColor={theme.colors.textLight}
              value={guests}
              onChangeText={setGuests}
              keyboardType="number-pad"
            />
            <TextInput
              style={styles.input}
              placeholder="Room Number *"
              placeholderTextColor={theme.colors.textLight}
              value={bookingRoom}
              onChangeText={setBookingRoom}
            />
            <TextInput
              style={[styles.input, styles.notesInput]}
              placeholder="Special requests or notes..."
              placeholderTextColor={theme.colors.textLight}
              value={bookingNotes}
              onChangeText={setBookingNotes}
              multiline
            />

            <Pressable style={styles.submitBtn} onPress={handleBooking} disabled={submittingBooking}>
              {submittingBooking ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <MaterialIcons name="event-available" size={18} color="#fff" />
                  <Text style={styles.submitBtnText}>Confirm Booking</Text>
                </>
              )}
            </Pressable>
          </>
        ) : (
          <>
            {feedbackSuccess && (
              <View style={styles.successBanner}>
                <MaterialIcons name="check-circle" size={20} color="#fff" />
                <Text style={styles.successBannerText}>Thank you — your message has been received.</Text>
              </View>
            )}

            <Text style={styles.sectionTitle}>Type of Request</Text>
            <View style={styles.feedbackTypes}>
              {(['feedback', 'help', 'complaint', 'request'] as const).map(type => (
                <Pressable
                  key={type}
                  style={[styles.typeChip, feedbackType === type && styles.typeChipActive]}
                  onPress={() => setFeedbackType(type)}
                >
                  <Text style={[styles.typeChipText, feedbackType === type && styles.typeChipTextActive]}>
                    {type.charAt(0).toUpperCase() + type.slice(1)}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.sectionTitle}>Your Message</Text>
            <TextInput
              style={[styles.input, styles.feedbackInput]}
              placeholder="Share your thoughts, concerns, or requests..."
              placeholderTextColor={theme.colors.textLight}
              value={feedbackMsg}
              onChangeText={setFeedbackMsg}
              multiline
              textAlignVertical="top"
            />
            <TextInput
              style={styles.input}
              placeholder="Your Name (optional)"
              placeholderTextColor={theme.colors.textLight}
              value={feedbackName}
              onChangeText={setFeedbackName}
            />
            <TextInput
              style={styles.input}
              placeholder="Room Number (optional)"
              placeholderTextColor={theme.colors.textLight}
              value={feedbackRoom}
              onChangeText={setFeedbackRoom}
            />

            <Pressable style={styles.submitBtn} onPress={handleFeedback} disabled={submittingFeedback}>
              {submittingFeedback ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <MaterialIcons name="send" size={18} color="#fff" />
                  <Text style={styles.submitBtnText}>Submit</Text>
                </>
              )}
            </Pressable>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 18, fontWeight: '700', color: theme.colors.text },
  tabs: {
    flexDirection: 'row',
    margin: theme.spacing.md,
    backgroundColor: theme.colors.surfaceLight,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    overflow: 'hidden',
  },
  tab: {
    flex: 1, flexDirection: 'row', alignItems: 'center',
    justifyContent: 'center', paddingVertical: 12, gap: 6,
  },
  tabActive: { backgroundColor: theme.colors.primary },
  tabText: { fontSize: 14, fontWeight: '600', color: theme.colors.primary },
  tabTextActive: { color: '#fff' },
  content: { padding: theme.spacing.md, paddingBottom: 60 },
  successBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: theme.colors.primaryDark,
    borderRadius: theme.borderRadius.md,
    padding: 14, marginBottom: 16,
  },
  successBannerText: { color: '#fff', fontSize: 14, flex: 1 },
  sectionTitle: {
    fontSize: 16, fontWeight: '700', color: theme.colors.text,
    marginTop: 8, marginBottom: 12,
  },
  serviceGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 8 },
  serviceCard: {
    width: '47%',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: 14,
    borderWidth: 1, borderColor: theme.colors.border,
    gap: 4,
  },
  serviceCardActive: { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
  serviceLabel: { fontSize: 14, fontWeight: '700', color: theme.colors.text, marginTop: 4 },
  serviceLabelActive: { color: '#fff' },
  serviceDesc: { fontSize: 11, color: theme.colors.textSecondary, lineHeight: 15 },
  serviceDescActive: { color: 'rgba(255,255,255,0.8)' },
  timeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  timeChip: {
    paddingHorizontal: 16, paddingVertical: 9,
    borderRadius: theme.borderRadius.full,
    backgroundColor: theme.colors.surfaceLight,
    borderWidth: 1, borderColor: theme.colors.border,
  },
  timeChipActive: { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
  timeChipText: { fontSize: 13, fontWeight: '600', color: theme.colors.text },
  timeChipTextActive: { color: '#fff' },
  input: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1, borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: 14, paddingVertical: 12,
    fontSize: 15, color: theme.colors.text,
    marginBottom: 12,
  },
  notesInput: { height: 80, textAlignVertical: 'top' },
  feedbackInput: { height: 120, textAlignVertical: 'top' },
  feedbackTypes: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  typeChip: {
    paddingHorizontal: 16, paddingVertical: 8,
    borderRadius: theme.borderRadius.full,
    backgroundColor: theme.colors.surfaceLight,
    borderWidth: 1, borderColor: theme.colors.border,
  },
  typeChipActive: { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
  typeChipText: { fontSize: 13, fontWeight: '600', color: theme.colors.primary },
  typeChipTextActive: { color: '#fff' },
  submitBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, backgroundColor: theme.colors.primary,
    paddingVertical: 16, borderRadius: theme.borderRadius.md,
    marginTop: 8,
  },
  submitBtnText: { fontSize: 16, fontWeight: '700', color: '#fff' },
});
