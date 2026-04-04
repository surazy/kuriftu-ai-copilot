import React from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, Platform } from 'react-native';
import { Image } from 'expo-image';
import { BlurView } from 'expo-blur';
import { MaterialIcons } from '@expo/vector-icons';
import { theme } from '@/constants/theme';
import { Message, ApiMenuItem, ApiService } from '@/types';
import { InChatMenu } from './InChatMenu';
import { InChatBooking } from './InChatBooking';
import { InChatFeedback } from './InChatFeedback';

interface MessageBubbleProps {
  message: Message;
  roomNumber?: string | null;
  onActionComplete: (summary: string, type?: 'order' | 'booking' | 'feedback', data?: any) => void;
  onQuickOrder?: (text: string, silent?: boolean) => void;
}

function TypingDots() {
  return (
    <View style={styles.typingContainer}>
      <View style={styles.dot} />
      <View style={[styles.dot, styles.dot2]} />
      <View style={[styles.dot, styles.dot3]} />
    </View>
  );
}

function ApiMenuCard({
  items,
  onOrder,
  onActionComplete,
}: {
  items: ApiMenuItem[];
  onOrder: (text: string) => void;
  onActionComplete: (summary: string, type: 'order', data: any) => void;
}) {
  const [selectedItem, setSelectedItem] = React.useState<string | null>(null);
  const [basket, setBasket] = React.useState<Record<string, number>>({});

  const [isOrdered, setIsOrdered] = React.useState(false);

  if (isOrdered) return null;

  const totalItems = Object.values(basket).reduce((sum, q) => sum + q, 0);

  const toggleBasket = (id: string) => {
    setBasket(prev => {
      const current = prev[id] || 0;
      if (current > 0) {
        const next = { ...prev };
        delete next[id];
        return next;
      }
      return { ...prev, [id]: 1 };
    });
  };

  const updateQuantity = (id: string, delta: number) => {
    setBasket(prev => {
      const current = prev[id] || 0;
      const next = Math.max(0, current + delta);
      if (next === 0) {
        const updated = { ...prev };
        delete updated[id];
        return updated;
      }
      return { ...prev, [id]: next };
    });
  };

  const handlePlaceOrder = () => {
    const basketItems = Object.entries(basket)
      .map(([id, quantity]) => {
        const item = items.find(i => i.id === id);
        return item ? { menu_item_id: id, quantity, name: item.name } : null;
      })
      .filter((i): i is { menu_item_id: string; quantity: number; name: string } => i !== null);
    
    const summary = basketItems.map(i => `${i.quantity}x ${i.name}`).join(', ');
    
    if (basketItems.length > 0) {
      onOrder(`I would like to order: ${summary}`);
      onActionComplete(`Ordering: ${summary}`, 'order', { items: basketItems });
      setBasket({});
      setIsOrdered(true);
    }
  };

  return (
    <View style={styles.apiCard}>
      <View style={styles.apiCardHeader}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
          <MaterialIcons name="restaurant-menu" size={14} color={theme.colors.primary} />
          <Text style={styles.apiCardTitle}>CURATED DINING SELECTIONS</Text>
        </View>
        {totalItems > 0 && (
          <View style={styles.basketBadge}>
            <Text style={styles.basketBadgeText}>{totalItems}</Text>
          </View>
        )}
      </View>
      <ScrollView 
        style={{ maxHeight: 320 }} 
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled={true}
      >
        {items.map((item) => {
          const quantity = basket[item.id] || 0;
          return (
            <View key={item.id}>
              <Pressable
                style={[styles.apiMenuItem, quantity > 0 && { backgroundColor: 'rgba(163, 126, 84, 0.05)' }]}
                onPress={() => setSelectedItem(selectedItem === item.id ? null : item.id)}
              >
                <View style={styles.apiMenuItemInfo}>
                  <Text style={styles.apiMenuItemName}>{item.name}</Text>
                  {item.description ? (
                    <Text style={styles.apiMenuItemDesc} numberOfLines={1}>
                      {item.description}
                    </Text>
                  ) : null}
                </View>
                <View style={styles.apiMenuItemRight}>
                  {quantity > 0 ? (
                    <View style={styles.quantityControls}>
                      <Pressable onPress={() => updateQuantity(item.id, -1)} hitSlop={10}>
                        <MaterialIcons name="remove-circle-outline" size={22} color={theme.colors.primary} />
                      </Pressable>
                      <Text style={styles.quantityText}>{quantity}</Text>
                      <Pressable onPress={() => updateQuantity(item.id, 1)} hitSlop={10}>
                        <MaterialIcons name="add-circle-outline" size={22} color={theme.colors.primary} />
                      </Pressable>
                    </View>
                  ) : (
                    <Pressable onPress={() => toggleBasket(item.id)} hitSlop={10}>
                      <MaterialIcons name="add-circle-outline" size={22} color={theme.colors.primary} />
                    </Pressable>
                  )}
                </View>
              </Pressable>

              {selectedItem === item.id && (
                <View style={styles.timeSelectionOverlay}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <View>
                      <Text style={styles.timeSelectionTitle}>PRICE</Text>
                      <Text style={styles.apiMenuItemPrice}>ETB {item.price}</Text>
                    </View>
                    {quantity === 0 && (
                      <Pressable
                        style={[styles.orderChip, { backgroundColor: theme.colors.primary }]}
                        onPress={() => toggleBasket(item.id)}
                      >
                        <Text style={styles.orderChipText}>ADD TO ORDER</Text>
                      </Pressable>
                    )}
                  </View>
                </View>
              )}
            </View>
          );
        })}
      </ScrollView>
      
      {totalItems > 0 && (
        <Pressable 
          style={styles.floatingOrderBtn}
          onPress={handlePlaceOrder}
        >
          <MaterialIcons name="shopping-basket" size={18} color="#fff" />
          <Text style={styles.floatingOrderBtnText}>ORDER {totalItems} ITEMS</Text>
        </Pressable>
      )}
    </View>
  );
}

const TIMES = ['09:00 AM', '10:30 AM', '12:00 PM', '02:00 PM', '03:30 PM', '05:00 PM', '06:30 PM'];

function ApiServicesCard({
  services,
  onBook,
  onActionComplete,
}: {
  services: ApiService[];
  onBook: (text: string) => void;
  onActionComplete: (summary: string, type: 'booking', data: any) => void;
}) {
  const [selectedService, setSelectedService] = React.useState<string | null>(null);
  const [isBooked, setIsBooked] = React.useState(false);

  if (isBooked) return null;

  return (
    <View style={styles.apiCard}>
      <View style={styles.apiCardHeader}>
        <MaterialIcons name="event-available" size={14} color={theme.colors.primary} />
        <Text style={styles.apiCardTitle}>WELLNESS & ACTIVITIES</Text>
      </View>
      <ScrollView 
        style={{ maxHeight: 350 }} 
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled={true}
      >
        {services.map((svc) => (
          <View key={svc.id}>
            <Pressable
              style={[
                styles.apiMenuItem,
                selectedService === svc.id && { borderBottomWidth: 0, backgroundColor: 'rgba(0,0,0,0.02)' }
              ]}
              onPress={() => setSelectedService(selectedService === svc.id ? null : svc.id)}
            >
              <View style={styles.apiMenuItemInfo}>
                <Text style={styles.apiMenuItemName}>{svc.name}</Text>
                {svc.description ? (
                  <Text style={styles.apiMenuItemDesc} numberOfLines={2}>
                    {svc.description}
                  </Text>
                ) : null}
              </View>
              <View style={styles.apiMenuItemRight}>
                {svc.price ? (
                  <Text style={styles.apiMenuItemPrice}>ETB {svc.price}</Text>
                ) : null}
                <MaterialIcons 
                  name={selectedService === svc.id ? "expand-less" : "expand-more"} 
                  size={20} 
                  color={theme.colors.primary} 
                />
              </View>
            </Pressable>
            
            {selectedService === svc.id && (
              <View style={styles.timeSelectionOverlay}>
                <Text style={styles.timeSelectionTitle}>SELECT PREFERRED TIME</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.timeScroll}>
                  {TIMES.map((time) => (
                    <Pressable
                      key={time}
                      style={styles.timeChip}
                      onPress={() => {
                        const summary = `Booked ${svc.name} at ${time}`;
                        onBook(`I would like to book ${svc.name} at ${time}`);
                        onActionComplete(summary, 'booking', { 
                          service_type: svc.name, 
                          time: time,
                          date: new Date().toISOString().split('T')[0]
                        });
                        setIsBooked(true);
                      }}
                    >
                      <Text style={styles.timeChipText}>{time}</Text>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
            )}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

export function MessageBubble({ message, roomNumber, onActionComplete, onQuickOrder }: MessageBubbleProps) {
  const { isAI, text, recommendation, timestamp, isLoading, action, language, menuItems, servicesList, bookingInfo } = message;

  return (
    <View style={[styles.wrapper, isAI ? styles.aiWrapper : styles.userWrapper]}>
      {isAI && (
        <View style={styles.aiIconContainer}>
          <View style={styles.aiIcon}>
            <Image 
              source={require('@/assets/images/logo.png')} 
              style={styles.aiLogo} 
              contentFit="contain"
            />
          </View>
          <Text style={styles.aiLabel}>KURIFTU AI</Text>
        </View>
      )}

      <View style={styles.contentCol}>
        {/* Main bubble */}
        {isAI ? (
          <BlurView intensity={Platform.OS === 'ios' ? 40 : 100} tint="light" style={[styles.bubble, styles.aiBubble]}>
            <View style={styles.bubbleInner}>
              {isLoading ? (
                <TypingDots />
              ) : (
                <Text style={[styles.text, styles.aiText]}>{text}</Text>
              )}
            </View>
          </BlurView>
        ) : (
          <View style={[styles.bubble, styles.userBubble]}>
            <Text style={[styles.text, styles.userText]}>{text}</Text>
          </View>
        )}

        {/* Trail recommendation card */}
        {recommendation && !isLoading ? (
          <View style={styles.recommendationCard}>
            <Image
              source={recommendation.image}
              style={styles.recommendationImage}
              contentFit="cover"
              transition={200}
            />
            <View style={styles.imgOverlay}>
              <Text style={styles.recommendationTitle}>{recommendation.title.toUpperCase()}</Text>
            </View>
            <View style={styles.recommendationDetails}>
              <View style={styles.distanceBadge}>
                <MaterialIcons name="hiking" size={13} color={theme.colors.primary} />
                <Text style={styles.distanceText}>{recommendation.distance}</Text>
              </View>
              <Text style={styles.recommendationDescription}>{recommendation.description}</Text>
              <View style={styles.actionButton}>
                <Text style={styles.actionButtonText}>View Route Map</Text>
              </View>
            </View>
          </View>
        ) : null}

        {menuItems && menuItems.length > 0 && !isLoading ? (
          <ApiMenuCard
            items={menuItems}
            onOrder={(text) => onQuickOrder && onQuickOrder(text, true)}
            onActionComplete={onActionComplete}
          />
        ) : null}

        {servicesList && servicesList.length > 0 && !isLoading ? (
          <View>
            <ApiServicesCard
              services={servicesList}
              onBook={(text) => {
                onQuickOrder && onQuickOrder(`I'd like to book ${text}`, true);
              }}
              onActionComplete={onActionComplete}
            />
          </View>
        ) : null}

        {/* Automated success summary for in-chat background bookings */}
        {bookingInfo && !isLoading ? (
          <View style={styles.confirmationCard}>
            <MaterialIcons name="event-available" size={18} color={theme.colors.primary} />
            <View style={{ flex: 1 }}>
              <Text style={styles.confirmationTitle}>EXPERIENCE SECURED</Text>
              <Text style={styles.confirmationText}>
                {bookingInfo.service} • {bookingInfo.time}
              </Text>
              <Text style={styles.confirmationSubtext}>
                We have recorded your {bookingInfo.service} reservation. Our team will prepare specifically for your visit.
              </Text>
            </View>
          </View>
        ) : null}

        {(action || bookingInfo) && !isLoading && !menuItems?.length && !servicesList?.length ? (
          <>
            {action?.type === 'show_menu' ? (
              <InChatMenu
                initialRoomNumber={roomNumber || ''}
                onOrderPlaced={(summary) => onActionComplete(summary, 'order')}
              />
            ) : null}
            {(action?.type === 'show_booking' || action?.type === 'booking') && !bookingInfo ? (
              <InChatBooking
                roomNumber={roomNumber || ''}
                onBooked={(summary) => onActionComplete(summary, 'booking')}
              />
            ) : null}
            {action.type === 'show_feedback' ? (
              <InChatFeedback
                onSubmitted={(summary) => onActionComplete(summary, 'feedback')}
              />
            ) : null}
            {action.type === 'order_confirmed' || action.type === 'booking_confirmed' || action.type === 'feedback_confirmed' ? (
              <View style={styles.confirmationCard}>
                <MaterialIcons 
                  name={action.type === 'order_confirmed' ? "check-circle" : action.type === 'booking_confirmed' ? "event-available" : "feedback"} 
                  size={20} 
                  color={theme.colors.primary} 
                />
                <Text style={styles.confirmationText}>{text}</Text>
              </View>
            ) : null}
          </>
        ) : null}

        {!isLoading ? (
          <Text style={[styles.timestamp, !isAI && styles.timestampUser]}>
            {timestamp.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: theme.spacing.lg,
    maxWidth: '85%',
  },
  aiWrapper: {
    alignSelf: 'flex-start',
    marginLeft: theme.spacing.md,
  },
  userWrapper: {
    alignSelf: 'flex-end',
    marginRight: theme.spacing.md,
    alignItems: 'flex-end',
  },
  aiIconContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
    marginLeft: 4,
  },
  aiIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: theme.colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  aiLogo: {
    width: 20,
    height: 20,
  },
  aiLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: theme.colors.textLight,
    letterSpacing: 1,
  },
  contentCol: {
    flexDirection: 'column',
  },
  bubble: {
    borderRadius: 20,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 4,
      },
      android: {
        elevation: 1,
      },
    }),
  },
  bubbleInner: {
    padding: theme.spacing.md,
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
  },
  aiBubble: {
    backgroundColor: 'rgba(232, 237, 233, 0.5)',
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.8)',
  },
  userBubble: {
    backgroundColor: theme.colors.userMessageBg,
    padding: theme.spacing.md,
    borderBottomRightRadius: 4,
  },
  langTag: {
    backgroundColor: theme.colors.primary,
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    marginBottom: 8,
  },
  langTagText: {
    color: '#fff',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  text: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '400',
  },
  aiText: {
    color: theme.colors.text,
  },
  userText: {
    color: '#ffffff',
    fontWeight: '500',
  },
  confirmationCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: 'rgba(232, 237, 233, 0.9)',
    padding: 14,
    borderRadius: theme.borderRadius.md,
    marginTop: 8,
    borderWidth: 1,
    borderColor: 'rgba(52, 78, 65, 0.1)',
  },
  confirmationTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: theme.colors.primary,
    letterSpacing: 1.2,
    marginBottom: 4,
  },
  confirmationText: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.text,
    marginBottom: 2,
  },
  confirmationSubtext: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    lineHeight: 18,
  },
  timestamp: {
    fontSize: 10,
    color: theme.colors.textLight,
    marginTop: 6,
    marginLeft: 8,
    fontWeight: '600',
  },
  timestampUser: {
    textAlign: 'right',
    marginRight: 8,
    marginLeft: 0,
  },
  typingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 4,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: theme.colors.primary,
  },
  dot2: { opacity: 0.55 },
  dot3: { opacity: 0.25 },
  apiCard: {
    marginTop: theme.spacing.sm,
    backgroundColor: theme.colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: theme.colors.border,
    overflow: 'hidden',
    elevation: 2,
  },
  apiCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    backgroundColor: theme.colors.surfaceLight,
  },
  basketBadge: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    minWidth: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  basketBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  quantityControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  quantityText: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.text,
    minWidth: 16,
    textAlign: 'center',
  },
  floatingOrderBtn: {
    backgroundColor: theme.colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    marginHorizontal: 12,
    marginBottom: 12,
    borderRadius: 12,
    gap: 8,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  floatingOrderBtnText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  apiCardTitle: {
    fontSize: 10,
    fontWeight: '900',
    color: theme.colors.textSecondary,
    letterSpacing: 1.2,
  },
  apiMenuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  apiMenuItemInfo: {
    flex: 1,
    marginRight: 8,
  },
  apiMenuItemName: {
    fontSize: 15,
    fontWeight: '600',
    color: theme.colors.text,
  },
  apiMenuItemDesc: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: 4,
    lineHeight: 18,
  },
  apiMenuItemRight: {
    alignItems: 'flex-end',
    gap: 6,
  },
  apiMenuItemPrice: {
    fontSize: 13,
    fontWeight: '800',
    color: theme.colors.primary,
  },
  timeSelectionOverlay: {
    backgroundColor: 'rgba(0,0,0,0.02)',
    paddingHorizontal: 16,
    paddingBottom: 16,
    paddingTop: 8,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  timeSelectionTitle: {
    fontSize: 9,
    fontWeight: '900',
    color: theme.colors.textSecondary,
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  timeScroll: {
    flexDirection: 'row',
  },
  timeChip: {
    backgroundColor: theme.colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginRight: 8,
  },
  timeChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.text,
  },
  orderChip: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 6,
  },
  orderChipText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '900',
  },
  bookChip: {
    backgroundColor: theme.colors.primaryDark,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 6,
  },
  bookChipText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '900',
  },
  recommendationCard: {
    marginTop: theme.spacing.sm,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    elevation: 3,
  },
  recommendationImage: {
    width: '100%',
    height: 180,
  },
  imgOverlay: {
    position: 'absolute',
    bottom: 84,
    left: 0,
    right: 0,
    padding: theme.spacing.md,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  recommendationTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: 1.5,
  },
  recommendationDetails: {
    padding: theme.spacing.md,
  },
  distanceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 8,
  },
  distanceText: {
    fontSize: 11,
    fontWeight: '900',
    color: theme.colors.primary,
    letterSpacing: 0.8,
  },
  recommendationDescription: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    lineHeight: 20,
    marginBottom: 16,
  },
  actionButton: {
    backgroundColor: theme.colors.primary,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  actionButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ffffff',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  confirmationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: theme.colors.surface,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: theme.colors.primary,
    padding: 16,
    marginTop: theme.spacing.sm,
    borderStyle: 'dashed',
  },
  confirmationTitle: {
    fontSize: 10,
    fontWeight: '900',
    color: theme.colors.primary,
    letterSpacing: 1.5,
    marginBottom: 2,
  },
  confirmationText: {
    flex: 1,
    fontSize: 14,
    color: theme.colors.text,
    fontWeight: '600',
    lineHeight: 21,
  },
});
