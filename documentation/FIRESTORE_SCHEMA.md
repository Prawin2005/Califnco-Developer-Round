# Califnco Firestore Data Model

All collections and field names are shared identically across `mobile_app` (Flutter) and `admin_panel` (React).

## 1. `users/{uid}` (Document ID = Firebase Auth UID)
- `uid` (`string`): Firebase Auth UID
- `name` (`string`): Full name or business contact name
- `email` (`string`): Email address
- `phone` (`string`): Phone number
- `role` (`string`): `"customer"` | `"dealer"` | `"admin"`
- `dealerStatus` (`string | null`): `"pending"` | `"approved"` | `"rejected"` (for dealers; `null` for customers/admins)
- `createdAt` (`timestamp`): Server timestamp

## 2. `products/{productId}`
- `name` (`string`)
- `description` (`string`)
- `category` (`string`): `"purifier"` | `"dispenser"` | `"pump"` | `"filter"` | `"spare"`
- `imageUrl` (`string`)
- `retailPrice` (`number`)
- `wholesalePrice` (`number`)
- `stock` (`number`)
- `isActive` (`boolean`)
- `createdAt` (`timestamp`)

## 3. `orders/{orderId}`
- `orderId` (`string`)
- `customerId` (`string`): Auth UID
- `customerName` (`string`)
- `customerRole` (`string`): `"customer"` | `"dealer"`
- `items` (`array<map>`): `[{ productId, name, quantity, unitPrice, lineTotal }]`
- `subtotal` (`number`)
- `deliveryAddress` (`string`)
- `paymentMethod` (`string`)
- `paymentStatus` (`string`)
- `orderStatus` (`string`): `"placed"` | `"confirmed"` | `"processing"` | `"shipped"` | `"delivered"` | `"cancelled"`
- `createdAt` (`timestamp`)

## 4. `serviceRequests/{requestId}`
- `requestId` (`string`)
- `customerId` (`string`)
- `customerName` (`string`)
- `phone` (`string`)
- `address` (`string`)
- `productId` (`string`)
- `productName` (`string`)
- `issue` (`string`)
- `preferredDate` (`string`)
- `status` (`string`)
- `createdAt` (`timestamp`)

## 5. `notifications/{notificationId}` (Optional)
- `userId` (`string`)
- `title` (`string`)
- `body` (`string`)
- `type` (`string`)
- `isRead` (`boolean`)
- `createdAt` (`timestamp`)

## Admin Provisioning Note
Clients cannot self-assign `role: "admin"` or `dealerStatus: "approved"` (blocked in `firestore.rules`). To provision the admin user:
1. Create the admin account via Firebase Authentication Console (or sign up in the app).
2. In Firestore Console -> `users/{uid}`, set `role` to `"admin"` and `dealerStatus` to `null`.
