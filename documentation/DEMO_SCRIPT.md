# Califnco Demo Script (Target: 2:40 | Max: 3:00)

Arrange screen: Android Emulator (`mobile_app`) on left, Live Vercel Admin Panel on center-right, Firebase Firestore Console (`round-1-c3bc6`) on far right.

## 0:00 – 0:20 | System Overview
- Show all 3 windows side-by-side connected to Firebase project `round-1-c3bc6`.
- Point out `products` (55 products), `users`, `orders`, and `serviceRequests` collections.

## 0:20 – 0:55 | Customer Browse, Cart & OpenStreetMap Address
- Sign in as Customer -> browse 55 products across categories -> open a purifier detail page -> add to cart -> open Cart.
- Tap **Proceed to Checkout** -> tap **Pick on Map** (OpenStreetMap) -> search/tap pin -> confirm address.

## 0:55 – 1:25 | Razorpay Test Payment & Real-Time Sync (DO NOT CUT)
- Select **Razorpay (Test Mode)** -> complete test payment.
- Hold side-by-side view for ~5 seconds showing:
  1. Order Confirmed screen with `ORD-...` ID and `pay_...` Payment ID.
  2. Same `ORD-...` appearing immediately in the live Admin Panel without refreshing.
  3. Same `ORD-...` document in Firestore Console.

## 1:25 – 2:00 | Dealer Approval, Wholesale Pricing & Bulk Order
- Show pending Dealer account (`Wholesale Pricing Locked`) -> Admin clicks **Approve** in Admin Panel -> mobile app unlocks wholesale pricing automatically.
- Show lower wholesale price vs retail MRP, place a multi-unit bulk order, and view it in Dealer Order History + Admin Orders.

## 2:00 – 2:40 | Service Desk, Notifications & n8n Daily Instagram Automation
- Quick glance at Admin Service Desk updating a service request status + Resend email notification / in-app `NotificationsBell`.
- Switch to n8n workflow (`califnco_daily_instagram_workflow.json`): show daily Schedule Trigger + completed green run (`Pollinations Image` -> `Cloudinary Upload` -> `Groq Text` -> `PostWire` Instagram publish) + updated Google Sheet row (`posted`) + resulting Instagram post.
