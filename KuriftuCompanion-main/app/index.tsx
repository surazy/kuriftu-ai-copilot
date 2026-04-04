import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Platform, ActivityIndicator } from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { FeatureCard } from '@/components/ui/FeatureCard';
import { theme } from '@/constants/theme';
import { useAuth } from '../context/AuthContext';

export default function WelcomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { session, isLoading, user, roomNumber } = useAuth();

  React.useEffect(() => {
    if (!isLoading && !session) {
      router.replace('/auth');
    }
  }, [session, isLoading]);

  if (isLoading || !session) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' }}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.logoContainer}>
            <MaterialIcons name="spa" size={20} color={theme.colors.primary} />
            <Text style={styles.logo}>Kuriftu</Text>
          </View>
          <Pressable style={styles.menuButton}>
            <MaterialIcons name="menu" size={24} color={theme.colors.text} />
          </Pressable>
        </View>

        {/* Badge */}
        <View style={styles.badge}>
          <MaterialIcons name="auto-awesome" size={14} color={theme.colors.primary} />
          <Text style={styles.badgeText}>YOUR ORGANIC AI COMPANION</Text>
        </View>

        {/* Main Title */}
        <View style={styles.titleSection}>
          <Text style={styles.titlePart1}>Welcome to</Text>
          <Text style={styles.titlePart2}>Kuriftu</Text>
        </View>

        {/* Subtitle */}
        <Text style={styles.subtitle}>
          Experience intelligence that feels natural. Grounded insights, warm conversations, and peaceful productivity.
        </Text>

        {/* Feature Cards */}
        <FeatureCard
          icon="eco"
          title="Organic UI"
          description="Soft shapes and earthy tones for reduced digital eye strain."
        />

        <FeatureCard
          icon="psychology"
          title="Human Logic"
          description="An AI that understands nuance and subtle context."
        />

        <FeatureCard
          icon="security"
          title="Private by Nature"
          description="Local-first processing ensures your data stays rooted with you."
        />

        {/* Hero Image */}
        <View style={styles.heroSection}>
          <Image
            source={require('@/assets/images/welcome-hero.jpg')}
            style={styles.heroImage}
            contentFit="cover"
            transition={200}
          />
        </View>

        {/* Quick Access */}
        <View style={styles.quickAccessRow}>
          <Pressable style={styles.quickAccessCard} onPress={() => router.push('/menu')}>
            <MaterialIcons name="restaurant-menu" size={22} color={theme.colors.primary} />
            <Text style={styles.quickAccessLabel}>Dining Menu</Text>
            <Text style={styles.quickAccessSub}>Order to your room</Text>
          </Pressable>
          <Pressable style={styles.quickAccessCard} onPress={() => router.push('/bookings')}>
            <MaterialIcons name="event-available" size={22} color={theme.colors.primary} />
            <Text style={styles.quickAccessLabel}>Reservations</Text>
            <Text style={styles.quickAccessSub}>Spa, trails & more</Text>
          </Pressable>
        </View>

        {/* Privacy Notice */}
        <Text style={styles.privacyNotice}>
          No sign-up required. Start your first session instantly.
        </Text>
      </ScrollView>

      {/* Floating CTA Button */}
      <View style={[styles.floatingButtonContainer, { paddingBottom: insets.bottom + 16 }]}>
        <Pressable 
          style={({ pressed }) => [
            styles.ctaButtonWrapper,
            pressed && styles.ctaButtonPressed
          ]}
          onPress={() => router.push('/chat')}
        >
          <BlurView 
            intensity={Platform.OS === 'ios' ? 40 : 80}
            tint="light"
            style={styles.ctaButton}
          >
            <Text style={styles.ctaButtonText}>Start Chatting</Text>
            <MaterialIcons name="arrow-forward" size={20} color="#ffffff" />
          </BlurView>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.xxl,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: theme.spacing.md,
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  logo: {
    fontSize: 20,
    fontWeight: '700',
    color: theme.colors.primary,
    letterSpacing: 0.5,
  },
  menuButton: {
    padding: theme.spacing.xs,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: theme.colors.surfaceLight,
    alignSelf: 'flex-start',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.full,
    marginTop: theme.spacing.xl,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: theme.colors.primary,
    letterSpacing: 1,
  },
  titleSection: {
    marginTop: theme.spacing.xl,
    marginBottom: theme.spacing.md,
  },
  titlePart1: {
    fontSize: 40,
    fontWeight: '400',
    color: theme.colors.text,
    lineHeight: 48,
  },
  titlePart2: {
    fontSize: 48,
    fontWeight: '700',
    color: theme.colors.primary,
    lineHeight: 56,
    fontStyle: 'italic',
  },
  subtitle: {
    ...theme.typography.bodyLarge,
    color: theme.colors.textSecondary,
    lineHeight: 28,
    marginBottom: theme.spacing.xl,
  },
  heroSection: {
    marginTop: theme.spacing.lg,
    borderRadius: theme.borderRadius.xl,
    overflow: 'hidden',
    height: 280,
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  floatingButtonContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: theme.spacing.lg,
    alignItems: 'center',
  },
  ctaButtonWrapper: {
    borderRadius: theme.borderRadius.full,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    backgroundColor: 'rgba(90, 122, 94, 0.3)',
    minWidth: 200,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 12 },
        shadowOpacity: 0.5,
        shadowRadius: 20,
      },
      android: {
        elevation: 16,
      },
    }),
  },
  ctaButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    paddingHorizontal: theme.spacing.lg,
    backgroundColor: 'rgba(90, 122, 94, 0.6)',
  },
  ctaButtonPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.96 }],
  },
  ctaButtonText: {
    ...theme.typography.button,
    fontSize: 18,
    color: '#ffffff',
  },
  quickAccessRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: theme.spacing.lg,
  },
  quickAccessCard: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    gap: 4,
  },
  quickAccessLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.text,
    marginTop: 4,
  },
  quickAccessSub: {
    fontSize: 12,
    color: theme.colors.textSecondary,
  },
  privacyNotice: {
    ...theme.typography.caption,
    color: theme.colors.textLight,
    textAlign: 'center',
    marginTop: theme.spacing.lg,
  },
});
