import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  ActivityIndicator,
  TextInput,
  ScrollView,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { getDiningMenu, submitOrder } from '@/services/apiService';
import { MenuItem, CartItem } from '@/types';
import { theme } from '@/constants/theme';

interface InChatMenuProps {
  initialRoomNumber?: string;
  onOrderPlaced: (summary: string, items: CartItem[]) => void;
}

const CATEGORY_ICONS: Record<string, keyof typeof MaterialIcons.glyphMap> = {
  Appetizer: 'lunch-dining',
  Breakfast: 'free-breakfast',
  'Main Course': 'restaurant',
  Dessert: 'cake',
  Beverage: 'local-cafe',
};

export function InChatMenu({ initialRoomNumber = '', onOrderPlaced }: InChatMenuProps) {
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [showCheckout, setShowCheckout] = useState(false);
  const [guestName, setGuestName] = useState('');
  const [roomNumber, setRoomNumber] = useState(initialRoomNumber);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    getDiningMenu().then(r => {
      setMenuItems(r.data || []);
      setLoading(false);
    });
  }, []);

  const categories = ['All', ...Array.from(new Set(menuItems.map(i => i.category)))];
  const filtered = selectedCategory === 'All' ? menuItems : menuItems.filter(i => i.category === selectedCategory);

  const addToCart = useCallback((item: MenuItem) => {
    setCart(prev => {
      const ex = prev.find(c => c.id === item.id);
      return ex
        ? prev.map(c => c.id === item.id ? { ...c, quantity: c.quantity + 1 } : c)
        : [...prev, { ...item, quantity: 1 }];
    });
  }, []);

  const removeFromCart = useCallback((id: string) => {
    setCart(prev => {
      const ex = prev.find(c => c.id === id);
      return ex && ex.quantity > 1
        ? prev.map(c => c.id === id ? { ...c, quantity: c.quantity - 1 } : c)
        : prev.filter(c => c.id !== id);
    });
  }, []);

  const cartTotal = cart.reduce((s, i) => s + i.price * i.quantity, 0);
  const cartCount = cart.reduce((s, i) => s + i.quantity, 0);

  const handlePlaceOrder = async () => {
    if (!guestName.trim()) return;
    setSubmitting(true);
    const result = await submitOrder({
      items: cart.map(c => ({ menu_item_id: c.id, quantity: c.quantity, name: c.name })),
      guest_name: guestName,
      room_number: roomNumber,
    });
    setSubmitting(false);
    const summary = result.success !== false
      ? `Order placed! ${cart.map(i => `${i.name} x${i.quantity}`).join(', ')} — ETB ${cartTotal}`
      : 'Order submitted. Our kitchen will prepare your meal shortly.';
    onOrderPlaced(summary, cart);
  };

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={theme.colors.primary} />
        <Text style={styles.loadingText}>Preparing the menu...</Text>
      </View>
    );
  }

  if (showCheckout) {
    return (
      <View style={styles.checkout}>
        <Text style={styles.sectionTitle}>Your Order</Text>
        {cart.map(item => (
          <View key={item.id} style={styles.orderRow}>
            <Text style={styles.orderItemName}>{item.name} x{item.quantity}</Text>
            <Text style={styles.orderItemPrice}>ETB {item.price * item.quantity}</Text>
          </View>
        ))}
        <View style={styles.divider} />
        <View style={styles.orderRow}>
          <Text style={styles.totalLabel}>Total</Text>
          <Text style={styles.totalAmount}>ETB {cartTotal}</Text>
        </View>
        <TextInput
          style={styles.input}
          placeholder="Your Name *"
          placeholderTextColor={theme.colors.textLight}
          value={guestName}
          onChangeText={setGuestName}
        />
        <TextInput
          style={styles.input}
          placeholder="Room Number (optional)"
          placeholderTextColor={theme.colors.textLight}
          value={roomNumber}
          onChangeText={setRoomNumber}
        />
        <View style={styles.checkoutActions}>
          <Pressable style={styles.backBtn} onPress={() => setShowCheckout(false)}>
            <Text style={styles.backBtnText}>Back</Text>
          </Pressable>
          <Pressable
            style={[styles.confirmBtn, !guestName.trim() && styles.confirmBtnDisabled]}
            onPress={handlePlaceOrder}
            disabled={submitting || !guestName.trim()}
          >
            {submitting
              ? <ActivityIndicator color="#fff" size="small" />
              : <Text style={styles.confirmBtnText}>Confirm Order</Text>
            }
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.menuHeader}>
        <MaterialIcons name="restaurant-menu" size={16} color={theme.colors.primary} />
        <Text style={styles.menuTitle}>Kuriftu Dining Menu</Text>
      </View>

      {/* Category bar */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryBar}>
        {categories.map(cat => (
          <Pressable
            key={cat}
            style={[styles.catChip, selectedCategory === cat && styles.catChipActive]}
            onPress={() => setSelectedCategory(cat)}
          >
            <Text style={[styles.catChipText, selectedCategory === cat && styles.catChipTextActive]}>{cat}</Text>
          </Pressable>
        ))}
      </ScrollView>

      {/* Menu items - limited height scroll */}
      <ScrollView 
        style={styles.menuListScroll} 
        nestedScrollEnabled={true}
        showsVerticalScrollIndicator={true}
      >
        <View style={styles.menuList}>
          {filtered.map(item => {
            const cartItem = cart.find(c => c.id === item.id);
            return (
              <View key={item.id} style={styles.menuItem}>
                <View style={styles.itemInfo}>
                  <Text style={styles.itemName}>{item.name}</Text>
                  <Text style={styles.itemDesc} numberOfLines={2}>{item.description}</Text>
                  <Text style={styles.itemPrice}>ETB {item.price}</Text>
                </View>
                {cartItem ? (
                  <View style={styles.qtyControls}>
                    <Pressable style={styles.qtyBtn} onPress={() => removeFromCart(item.id)}>
                      <MaterialIcons name="remove" size={14} color={theme.colors.primary} />
                    </Pressable>
                    <Text style={styles.qtyText}>{cartItem.quantity}</Text>
                    <Pressable style={styles.qtyBtn} onPress={() => addToCart(item)}>
                      <MaterialIcons name="add" size={14} color={theme.colors.primary} />
                    </Pressable>
                  </View>
                ) : (
                  <Pressable style={styles.addBtn} onPress={() => addToCart(item)}>
                    <MaterialIcons name="add" size={16} color="#fff" />
                  </Pressable>
                )}
              </View>
            );
          })}
        </View>
      </ScrollView>

      {cartCount > 0 && (
        <Pressable style={styles.cartBar} onPress={() => setShowCheckout(true)}>
          <View style={styles.cartBadge}>
            <Text style={styles.cartBadgeText}>{cartCount}</Text>
          </View>
          <Text style={styles.cartBarText}>View Order · ETB {cartTotal}</Text>
          <MaterialIcons name="arrow-forward-ios" size={14} color="#fff" />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: theme.colors.surface, borderRadius: theme.borderRadius.md, overflow: 'hidden', borderWidth: 1, borderColor: theme.colors.border, marginTop: theme.spacing.sm },
  loading: { padding: 24, alignItems: 'center', gap: 8 },
  loadingText: { color: theme.colors.textSecondary, fontSize: 13 },
  menuHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, padding: 12, borderBottomWidth: 1, borderBottomColor: theme.colors.border },
  menuTitle: { fontSize: 14, fontWeight: '700', color: theme.colors.text },
  categoryBar: { paddingHorizontal: 12, paddingVertical: 8, gap: 6 },
  catChip: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: theme.borderRadius.full, backgroundColor: theme.colors.surfaceLight, borderWidth: 1, borderColor: theme.colors.border },
  catChipActive: { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
  catChipText: { fontSize: 12, color: theme.colors.text, fontWeight: '500' },
  catChipTextActive: { color: '#fff' },
  menuListScroll: { maxHeight: 320 },
  menuList: { paddingHorizontal: 12, paddingBottom: 4 },
  menuItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: theme.colors.border },
  itemInfo: { flex: 1, marginRight: 8 },
  itemName: { fontSize: 14, fontWeight: '600', color: theme.colors.text },
  itemDesc: { fontSize: 12, color: theme.colors.textSecondary, marginTop: 1 },
  itemPrice: { fontSize: 13, fontWeight: '700', color: theme.colors.primary, marginTop: 3 },
  addBtn: { width: 30, height: 30, borderRadius: 15, backgroundColor: theme.colors.primary, justifyContent: 'center', alignItems: 'center' },
  qtyControls: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  qtyBtn: { width: 26, height: 26, borderRadius: 13, backgroundColor: theme.colors.surfaceLight, borderWidth: 1, borderColor: theme.colors.border, justifyContent: 'center', alignItems: 'center' },
  qtyText: { fontSize: 13, fontWeight: '700', color: theme.colors.text, minWidth: 16, textAlign: 'center' },
  cartBar: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: theme.colors.primaryDark, padding: 12 },
  cartBadge: { width: 22, height: 22, borderRadius: 11, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center' },
  cartBadgeText: { color: theme.colors.primaryDark, fontSize: 11, fontWeight: '700' },
  cartBarText: { flex: 1, color: '#fff', fontSize: 14, fontWeight: '600' },
  checkout: { padding: 16, backgroundColor: theme.colors.surface, borderRadius: theme.borderRadius.md, borderWidth: 1, borderColor: theme.colors.border, marginTop: theme.spacing.sm },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: theme.colors.text, marginBottom: 12 },
  orderRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  orderItemName: { fontSize: 14, color: theme.colors.text, flex: 1 },
  orderItemPrice: { fontSize: 14, color: theme.colors.textSecondary, fontWeight: '600' },
  divider: { height: 1, backgroundColor: theme.colors.border, marginVertical: 10 },
  totalLabel: { fontSize: 15, fontWeight: '700', color: theme.colors.text },
  totalAmount: { fontSize: 15, fontWeight: '700', color: theme.colors.primary },
  input: { backgroundColor: theme.colors.surfaceLight, borderWidth: 1, borderColor: theme.colors.border, borderRadius: theme.borderRadius.md, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: theme.colors.text, marginTop: 10 },
  checkoutActions: { flexDirection: 'row', gap: 10, marginTop: 14 },
  backBtn: { flex: 1, paddingVertical: 12, borderRadius: theme.borderRadius.md, borderWidth: 1, borderColor: theme.colors.border, alignItems: 'center' },
  backBtnText: { fontSize: 14, color: theme.colors.text, fontWeight: '600' },
  confirmBtn: { flex: 2, paddingVertical: 12, borderRadius: theme.borderRadius.md, backgroundColor: theme.colors.primary, alignItems: 'center' },
  confirmBtnDisabled: { opacity: 0.5 },
  confirmBtnText: { fontSize: 14, color: '#fff', fontWeight: '700' },
});
