import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  ActivityIndicator,
  Alert,
  Modal,
  TextInput,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { getDiningMenu, submitOrder } from '@/services/apiService';
import { MenuItem, CartItem } from '@/types';
import { theme } from '@/constants/theme';

const CATEGORY_ICONS: Record<string, keyof typeof MaterialIcons.glyphMap> = {
  Appetizer: 'lunch-dining',
  Breakfast: 'free-breakfast',
  'Main Course': 'restaurant',
  Dessert: 'cake',
  Beverage: 'local-cafe',
};

export default function MenuScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [orderModalVisible, setOrderModalVisible] = useState(false);
  const [guestName, setGuestName] = useState('');
  const [roomNumber, setRoomNumber] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [successVisible, setSuccessVisible] = useState(false);

  useEffect(() => {
    loadMenu();
  }, []);

  const loadMenu = async () => {
    setLoading(true);
    const response = await getDiningMenu();
    setMenuItems(response.data || []);
    setLoading(false);
  };

  const categories = ['All', ...Array.from(new Set(menuItems.map(i => i.category)))];

  const filtered = selectedCategory === 'All'
    ? menuItems
    : menuItems.filter(i => i.category === selectedCategory);

  const addToCart = useCallback((item: MenuItem) => {
    setCart(prev => {
      const existing = prev.find(c => c.id === item.id);
      if (existing) {
        return prev.map(c => c.id === item.id ? { ...c, quantity: c.quantity + 1 } : c);
      }
      return [...prev, { ...item, quantity: 1 }];
    });
  }, []);

  const removeFromCart = useCallback((itemId: string) => {
    setCart(prev => {
      const existing = prev.find(c => c.id === itemId);
      if (existing && existing.quantity > 1) {
        return prev.map(c => c.id === itemId ? { ...c, quantity: c.quantity - 1 } : c);
      }
      return prev.filter(c => c.id !== itemId);
    });
  }, []);

  const cartTotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const handleSubmitOrder = async () => {
    if (!guestName.trim()) {
      Alert.alert('Required', 'Please enter your name to place the order.');
      return;
    }
    setSubmitting(true);
    const result = await submitOrder({
      items: cart.map(c => ({ menu_item_id: c.id, quantity: c.quantity, name: c.name })),
      guest_name: guestName,
      room_number: roomNumber,
      notes: orderNotes,
    });
    setSubmitting(false);
    setOrderModalVisible(false);
    if (result.success !== false) {
      setCart([]);
      setGuestName('');
      setRoomNumber('');
      setOrderNotes('');
      setSuccessVisible(true);
      setTimeout(() => setSuccessVisible(false), 3000);
    } else {
      Alert.alert('Order Failed', result.message || 'Please try again.');
    }
  };

  const renderMenuItem = ({ item }: { item: MenuItem }) => {
    const cartItem = cart.find(c => c.id === item.id);
    return (
      <View style={styles.menuItem}>
        <View style={styles.menuItemInfo}>
          <Text style={styles.menuItemName}>{item.name}</Text>
          <Text style={styles.menuItemDesc}>{item.description}</Text>
          <Text style={styles.menuItemPrice}>ETB {item.price}</Text>
        </View>
        <View style={styles.menuItemActions}>
          {cartItem ? (
            <View style={styles.qtyControls}>
              <Pressable style={styles.qtyBtn} onPress={() => removeFromCart(item.id)}>
                <MaterialIcons name="remove" size={16} color={theme.colors.primary} />
              </Pressable>
              <Text style={styles.qtyText}>{cartItem.quantity}</Text>
              <Pressable style={styles.qtyBtn} onPress={() => addToCart(item)}>
                <MaterialIcons name="add" size={16} color={theme.colors.primary} />
              </Pressable>
            </View>
          ) : (
            <Pressable style={styles.addBtn} onPress={() => addToCart(item)}>
              <MaterialIcons name="add" size={18} color="#fff" />
            </Pressable>
          )}
        </View>
      </View>
    );
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <MaterialIcons name="arrow-back" size={24} color={theme.colors.text} />
        </Pressable>
        <View>
          <Text style={styles.headerTitle}>Dining Menu</Text>
          <Text style={styles.headerSub}>Kuriftu Resort Kitchen</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      {/* Category Tabs */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoryBar}
        style={styles.categoryScroll}
      >
        {categories.map(cat => (
          <Pressable
            key={cat}
            style={[styles.categoryChip, selectedCategory === cat && styles.categoryChipActive]}
            onPress={() => setSelectedCategory(cat)}
          >
            {cat !== 'All' && CATEGORY_ICONS[cat] && (
              <MaterialIcons
                name={CATEGORY_ICONS[cat]}
                size={14}
                color={selectedCategory === cat ? '#fff' : theme.colors.primary}
              />
            )}
            <Text style={[styles.categoryChipText, selectedCategory === cat && styles.categoryChipTextActive]}>
              {cat}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator color={theme.colors.primary} size="large" />
          <Text style={styles.loadingText}>Preparing the menu...</Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          renderItem={renderMenuItem}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Cart Footer */}
      {cartCount > 0 && (
        <View style={[styles.cartFooter, { paddingBottom: insets.bottom + 12 }]}>
          <View style={styles.cartInfo}>
            <View style={styles.cartBadge}>
              <Text style={styles.cartBadgeText}>{cartCount}</Text>
            </View>
            <Text style={styles.cartLabel}>Your Order</Text>
          </View>
          <Text style={styles.cartTotal}>ETB {cartTotal}</Text>
          <Pressable style={styles.orderBtn} onPress={() => setOrderModalVisible(true)}>
            <Text style={styles.orderBtnText}>Place Order</Text>
            <MaterialIcons name="arrow-forward" size={16} color="#fff" />
          </Pressable>
        </View>
      )}

      {/* Order Confirmation Modal */}
      <Modal visible={orderModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { paddingBottom: insets.bottom + 16 }]}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Confirm Your Order</Text>

            <ScrollView showsVerticalScrollIndicator={false}>
              {cart.map(item => (
                <View key={item.id} style={styles.orderRow}>
                  <Text style={styles.orderItemName}>{item.name} x{item.quantity}</Text>
                  <Text style={styles.orderItemPrice}>ETB {item.price * item.quantity}</Text>
                </View>
              ))}
              <View style={styles.orderDivider} />
              <View style={styles.orderRow}>
                <Text style={styles.orderTotal}>Total</Text>
                <Text style={styles.orderTotalAmount}>ETB {cartTotal}</Text>
              </View>

              <TextInput
                style={styles.textField}
                placeholder="Your Name *"
                placeholderTextColor={theme.colors.textLight}
                value={guestName}
                onChangeText={setGuestName}
              />
              <TextInput
                style={styles.textField}
                placeholder="Room Number (optional)"
                placeholderTextColor={theme.colors.textLight}
                value={roomNumber}
                onChangeText={setRoomNumber}
              />
              <TextInput
                style={[styles.textField, styles.notesField]}
                placeholder="Special notes..."
                placeholderTextColor={theme.colors.textLight}
                value={orderNotes}
                onChangeText={setOrderNotes}
                multiline
              />
            </ScrollView>

            <View style={styles.modalActions}>
              <Pressable style={styles.cancelBtn} onPress={() => setOrderModalVisible(false)}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </Pressable>
              <Pressable style={styles.confirmBtn} onPress={handleSubmitOrder} disabled={submitting}>
                {submitting ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={styles.confirmBtnText}>Confirm Order</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Success Toast */}
      {successVisible && (
        <View style={[styles.successToast, { bottom: insets.bottom + 90 }]}>
          <MaterialIcons name="check-circle" size={20} color="#fff" />
          <Text style={styles.successToastText}>Order placed successfully!</Text>
        </View>
      )}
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
  headerTitle: { fontSize: 18, fontWeight: '700', color: theme.colors.text, textAlign: 'center' },
  headerSub: { fontSize: 12, color: theme.colors.textLight, textAlign: 'center' },
  categoryScroll: { maxHeight: 60 },
  categoryBar: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 12,
    gap: 8,
    alignItems: 'center',
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: theme.borderRadius.full,
    backgroundColor: theme.colors.surfaceLight,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  categoryChipActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  categoryChipText: { fontSize: 13, color: theme.colors.text, fontWeight: '500' },
  categoryChipTextActive: { color: '#fff' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  loadingText: { color: theme.colors.textSecondary, fontSize: 15 },
  listContent: { paddingHorizontal: theme.spacing.md, paddingBottom: 120 },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  menuItemInfo: { flex: 1, marginRight: 12 },
  menuItemName: { fontSize: 16, fontWeight: '600', color: theme.colors.text, marginBottom: 3 },
  menuItemDesc: { fontSize: 13, color: theme.colors.textSecondary, lineHeight: 18, marginBottom: 6 },
  menuItemPrice: { fontSize: 15, fontWeight: '700', color: theme.colors.primary },
  menuItemActions: { alignItems: 'center' },
  addBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: theme.colors.primary,
    justifyContent: 'center', alignItems: 'center',
  },
  qtyControls: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  qtyBtn: {
    width: 30, height: 30, borderRadius: 15,
    backgroundColor: theme.colors.surfaceLight,
    borderWidth: 1, borderColor: theme.colors.border,
    justifyContent: 'center', alignItems: 'center',
  },
  qtyText: { fontSize: 15, fontWeight: '700', color: theme.colors.text, minWidth: 20, textAlign: 'center' },
  cartFooter: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: theme.colors.text,
    paddingHorizontal: theme.spacing.md,
    paddingTop: 12,
    gap: 12,
  },
  cartInfo: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  cartBadge: {
    width: 26, height: 26, borderRadius: 13,
    backgroundColor: theme.colors.primary,
    justifyContent: 'center', alignItems: 'center',
  },
  cartBadgeText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  cartLabel: { color: '#fff', fontSize: 14, fontWeight: '500' },
  cartTotal: { color: '#fff', fontSize: 15, fontWeight: '700' },
  orderBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 16, paddingVertical: 10,
    borderRadius: theme.borderRadius.full,
  },
  orderBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalSheet: {
    backgroundColor: theme.colors.background,
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    paddingHorizontal: theme.spacing.lg,
    paddingTop: 12,
    maxHeight: '85%',
  },
  modalHandle: {
    width: 40, height: 4, borderRadius: 2,
    backgroundColor: theme.colors.border,
    alignSelf: 'center', marginBottom: 16,
  },
  modalTitle: { fontSize: 20, fontWeight: '700', color: theme.colors.text, marginBottom: 16 },
  orderRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  orderItemName: { fontSize: 14, color: theme.colors.text, flex: 1 },
  orderItemPrice: { fontSize: 14, color: theme.colors.textSecondary, fontWeight: '600' },
  orderDivider: { height: 1, backgroundColor: theme.colors.border, marginVertical: 12 },
  orderTotal: { fontSize: 16, fontWeight: '700', color: theme.colors.text },
  orderTotalAmount: { fontSize: 16, fontWeight: '700', color: theme.colors.primary },
  textField: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1, borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: 14, paddingVertical: 12,
    fontSize: 15, color: theme.colors.text,
    marginTop: 12,
  },
  notesField: { height: 80, textAlignVertical: 'top' },
  modalActions: { flexDirection: 'row', gap: 12, marginTop: 16 },
  cancelBtn: {
    flex: 1, paddingVertical: 14, borderRadius: theme.borderRadius.md,
    borderWidth: 1, borderColor: theme.colors.border,
    alignItems: 'center',
  },
  cancelBtnText: { fontSize: 15, color: theme.colors.text, fontWeight: '600' },
  confirmBtn: {
    flex: 2, paddingVertical: 14, borderRadius: theme.borderRadius.md,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
  },
  confirmBtnText: { fontSize: 15, color: '#fff', fontWeight: '700' },
  successToast: {
    position: 'absolute', left: 20, right: 20,
    backgroundColor: theme.colors.primaryDark,
    borderRadius: 12, padding: 14,
    flexDirection: 'row', alignItems: 'center', gap: 10,
  },
  successToastText: { color: '#fff', fontSize: 15, fontWeight: '600' },
});
