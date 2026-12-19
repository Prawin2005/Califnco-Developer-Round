import {
  collection,
  doc,
  getDoc,
  getFirestore,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
} from '@react-native-firebase/firestore';
import {
  COLLECTIONS,
  ORDER_STATUSES,
  USER_ROLES,
  canAccessWholesalePricing,
} from '../constants/schema';
import { priceForUser } from './productService';
import { sendExternalNotification } from './notificationService';

export function generateOrderId() {
  const ts = Date.now();
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return `ORD-${ts}-${suffix}`;
}

export async function validateOrderItems(user, cartItems) {
  if (!cartItems || cartItems.length === 0) {
    throw new Error('Cannot create an order with an empty cart.');
  }
  if (user.role === USER_ROLES.DEALER && !canAccessWholesalePricing(user)) {
    throw new Error(
      'Dealer account must be approved before placing dealer orders.',
    );
  }

  const db = getFirestore();
  const validated = [];
  let subtotal = 0;

  for (const cartItem of cartItems) {
    if (cartItem.quantity <= 0) {
      throw new Error(`Invalid quantity for ${cartItem.name}.`);
    }
    const snap = await getDoc(doc(db, COLLECTIONS.PRODUCTS, cartItem.productId));

    if (!snap.exists()) {
      throw new Error(`${cartItem.name} is no longer available.`);
    }

    const product = { id: snap.id, ...snap.data() };
    if (!product.isActive) {
      throw new Error(`${product.name} is currently inactive.`);
    }
    if (Number(product.stock || 0) < cartItem.quantity) {
      throw new Error(
        `Only ${product.stock} unit(s) of ${product.name} remain in stock.`,
      );
    }

    const unitPrice = priceForUser(product, user);
    const lineTotal = unitPrice * cartItem.quantity;
    subtotal += lineTotal;
    validated.push({
      productId: product.id,
      name: product.name,
      quantity: cartItem.quantity,
      unitPrice,
      lineTotal,
    });
  }

  return { items: validated, subtotal };
}

export async function placeOrder({
  user,
  validatedPricing,
  deliveryAddress,
  paymentMethod,
  paymentStatus,
  paymentId = null,
  deliveryLat = null,
  deliveryLng = null,
}) {
  const cleanAddress = String(deliveryAddress || '').trim();
  if (!cleanAddress) {
    throw new Error('Delivery address is required.');
  }

  const orderId = generateOrderId();
  const payload = {
    orderId,
    customerId: user.uid,
    customerName: user.name,
    customerRole: user.role,
    items: validatedPricing.items,
    subtotal: validatedPricing.subtotal,
    deliveryAddress: cleanAddress,
    deliveryLat,
    deliveryLng,
    paymentMethod,
    paymentStatus,
    paymentId,
    orderStatus: ORDER_STATUSES[0],
    createdAt: serverTimestamp(),
  };

  await setDoc(doc(getFirestore(), COLLECTIONS.ORDERS, orderId), payload);

  sendExternalNotification({
    user,
    subject: `Order Confirmed: ${orderId}`,
    message: `Your Califnco order ${orderId} (${validatedPricing.items.length} item(s), Rs.${validatedPricing.subtotal}) has been placed (${paymentMethod}).`,
  });

  return {
    ...payload,
    createdAt: new Date(),
  };
}

export function watchUserOrders(uid, onData, onError) {
  const q = query(
    collection(getFirestore(), COLLECTIONS.ORDERS),
    where('customerId', '==', uid),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const rows = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      rows.sort((a, b) => {
        const at = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
        const bt = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
        return bt - at;
      });
      onData(rows);
    },
    (err) => onError?.(err),
  );
}
