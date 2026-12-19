export const COLLECTIONS = {
  USERS: 'users',
  PRODUCTS: 'products',
  ORDERS: 'orders',
  SERVICE_REQUESTS: 'serviceRequests',
  NOTIFICATIONS: 'notifications',
  SYSTEM_HEALTH: 'system_health',
};

export const USER_ROLES = {
  CUSTOMER: 'customer',
  DEALER: 'dealer',
  ADMIN: 'admin',
};

export const DEALER_STATUSES = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
};

export const PRODUCT_CATEGORIES = [
  'purifier',
  'dispenser',
  'pump',
  'filter',
  'spare',
];

export const ORDER_STATUSES = [
  'placed',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
];

export function canAccessWholesalePricing(user) {
  return (
    Boolean(user) &&
    user.role === USER_ROLES.DEALER &&
    user.dealerStatus === DEALER_STATUSES.APPROVED
  );
}
