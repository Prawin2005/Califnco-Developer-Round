import {
  collection,
  getFirestore,
  onSnapshot,
  query,
  where,
} from '@react-native-firebase/firestore';
import { COLLECTIONS, canAccessWholesalePricing } from '../constants/schema';

export function priceForUser(product, user) {
  return canAccessWholesalePricing(user)
    ? Number(product.wholesalePrice || 0)
    : Number(product.retailPrice || 0);
}

export function categoryLabel(category) {
  switch (category) {
    case 'purifier':
      return 'Purifier';
    case 'dispenser':
      return 'Dispenser';
    case 'pump':
      return 'Pump';
    case 'filter':
      return 'Filter';
    case 'spare':
      return 'Spare';
    default:
      return String(category || '');
  }
}

export function watchActiveProducts(onData, onError) {
  const q = query(
    collection(getFirestore(), COLLECTIONS.PRODUCTS),
    where('isActive', '==', true),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      items.sort((a, b) => {
        const catCmp = String(a.category || '').localeCompare(
          String(b.category || ''),
        );
        if (catCmp !== 0) return catCmp;
        return String(a.name || '').localeCompare(String(b.name || ''));
      });
      onData(items);
    },
    (err) => onError?.(err),
  );
}
