import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import {
  DEALER_STATUSES,
  USER_ROLES,
  canAccessWholesalePricing,
} from '../src/constants/schema';
import { computeCartTotals, computeCartUnitPrice } from '../src/services/cartService';
import { priceForUser } from '../src/services/productService';
import { generateOrderId } from '../src/services/orderService';
import { generateRequestId } from '../src/services/serviceRequestService';
import { resolveProductImageSource } from '../src/assets/productImages';

jest.mock('react-native-safe-area-context', () => {
  const ReactLib = require('react');
  return {
    SafeAreaProvider: ({ children }) =>
      ReactLib.createElement('SafeAreaProvider', null, children),
    useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
  };
});

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(() => Promise.resolve(null)),
  setItem: jest.fn(() => Promise.resolve()),
}));

jest.mock('@react-native-firebase/auth', () => ({
  getAuth: jest.fn(() => ({ currentUser: null })),
  onAuthStateChanged: jest.fn((_auth, cb) => {
    cb(null);
    return () => {};
  }),
  signInWithEmailAndPassword: jest.fn(),
  createUserWithEmailAndPassword: jest.fn(),
  updateProfile: jest.fn(),
  deleteUser: jest.fn(),
  signOut: jest.fn(),
}));

jest.mock('@react-native-firebase/firestore', () => ({
  getFirestore: jest.fn(() => ({})),
  collection: jest.fn(() => ({})),
  doc: jest.fn(() => ({})),
  query: jest.fn(() => ({})),
  where: jest.fn(() => ({})),
  getDoc: jest.fn(() => Promise.resolve({ exists: () => false })),
  setDoc: jest.fn(() => Promise.resolve()),
  updateDoc: jest.fn(() => Promise.resolve()),
  onSnapshot: jest.fn(() => () => {}),
  serverTimestamp: jest.fn(() => 'SERVER_TS'),
}));

jest.mock('react-native-razorpay', () => ({
  open: jest.fn(),
}));

jest.mock('react-native-webview', () => ({
  WebView: () => null,
}));

const App = require('../src/App').default;

test('wholesale pricing is strictly restricted to approved dealers', () => {
  const customer = { uid: '1', role: USER_ROLES.CUSTOMER };
  const pendingDealer = {
    uid: '2',
    role: USER_ROLES.DEALER,
    dealerStatus: DEALER_STATUSES.PENDING,
  };
  const rejectedDealer = {
    uid: '3',
    role: USER_ROLES.DEALER,
    dealerStatus: DEALER_STATUSES.REJECTED,
  };
  const approvedDealer = {
    uid: '4',
    role: USER_ROLES.DEALER,
    dealerStatus: DEALER_STATUSES.APPROVED,
  };

  const product = { retailPrice: 13499, wholesalePrice: 9800 };

  expect(canAccessWholesalePricing(customer)).toBe(false);
  expect(canAccessWholesalePricing(pendingDealer)).toBe(false);
  expect(canAccessWholesalePricing(rejectedDealer)).toBe(false);
  expect(canAccessWholesalePricing(approvedDealer)).toBe(true);

  expect(priceForUser(product, customer)).toBe(13499);
  expect(priceForUser(product, pendingDealer)).toBe(13499);
  expect(priceForUser(product, approvedDealer)).toBe(9800);
});

test('cart totals compute retail vs wholesale accurately', () => {
  const items = [
    { productId: 'p1', retailPrice: 13499, wholesalePrice: 9800, quantity: 2 },
    { productId: 'p2', retailPrice: 2150, wholesalePrice: 1480, quantity: 3 },
  ];

  expect(computeCartUnitPrice(items[0], false)).toBe(13499);
  expect(computeCartUnitPrice(items[0], true)).toBe(9800);

  expect(computeCartTotals(items, false)).toEqual({
    totalUnits: 5,
    subtotal: 13499 * 2 + 2150 * 3,
  });
  expect(computeCartTotals(items, true)).toEqual({
    totalUnits: 5,
    subtotal: 9800 * 2 + 1480 * 3,
  });
});

test('order IDs, service IDs, and product images resolve cleanly', () => {
  expect(generateOrderId()).toMatch(/^ORD-\d+-\d{4}$/);
  expect(generateRequestId()).toMatch(/^SRV-\d+-\d{4}$/);
  expect(resolveProductImageSource('products/purifier_wall_ro.jpg')).toBeDefined();
  expect(resolveProductImageSource('https://example.com/a.jpg')).toEqual({
    uri: 'https://example.com/a.jpg',
  });
});

test('App renders AuthScreen cleanly when signed out', async () => {
  let tree;
  await ReactTestRenderer.act(async () => {
    tree = ReactTestRenderer.create(<App />);
  });
  const textContent = JSON.stringify(tree.toJSON());
  expect(textContent).toContain('Califnco Pure Water');
  expect(textContent).toContain('Sign In');
});
