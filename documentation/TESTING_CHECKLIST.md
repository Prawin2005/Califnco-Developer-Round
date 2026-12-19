# Califnco Acceptance Testing Checklist

## Customer Flow
- [ ] Customer registers and signs in (`AuthScreen` -> `CustomerTabs`)
- [ ] Customer browses 55 products (`products/` from Firestore) across all 5 categories
- [ ] Product names and images match accurately
- [ ] Customer opens `ProductDetailsScreen`, zooms image, and adjusts quantity
- [ ] Customer adds, updates, and removes cart items (`Cart` persisted via `AsyncStorage`)
- [ ] Customer picks delivery address using free OpenStreetMap (`AddressPickerScreen`)
- [ ] Customer completes Razorpay Test Mode checkout (`rzp_test_...`) and sees payment failure/cancellation handled clearly
- [ ] Order is saved to Firestore `orders/` with server-validated prices & subtotal
- [ ] Customer views `OrdersTab` & `OrderDetailsScreen`
- [ ] Customer submits service request (`ServiceBookingTab`) -> saved to `serviceRequests/`

## Dealer Flow
- [ ] Dealer registers via Dealer role selector -> starts as `dealerStatus: "pending"`
- [ ] Pending dealer sees locked wholesale gate (`Wholesale Pricing Locked`)
- [ ] Admin approves dealer in React Admin Panel -> mobile app unlocks wholesale pricing automatically
- [ ] Approved dealer places multi-unit bulk order -> saved with `customerRole: "dealer"`
- [ ] Dealer views bulk order history & live status updates

## Admin Panel (Vercel + Local)
- [ ] Admin signs in and passes `users/{uid}.role == "admin"` verification
- [ ] Summary KPI cards show real-time counts (orders, customers, dealers, service requests)
- [ ] New mobile order appears in real time via Firestore `onSnapshot` without page refresh
- [ ] Order ID and line items match Firestore Console document
- [ ] Admin updates order status (`placed` -> `confirmed` -> `processing` -> `shipped` -> `delivered`)
- [ ] Admin approves / rejects dealer applications
- [ ] Admin views and updates service requests
- [ ] Admin panel deployed on Vercel and verified on the live deployed URL

## AI Instagram Automation (`automation/`)
- [ ] Google Sheet product queue created from `automation/instagram_queue_template.csv`
- [ ] n8n workflow (`califnco_daily_instagram_workflow.json`) daily Schedule Trigger configured
- [ ] Selects next `pending` product, generates factual caption/hashtags (no invented specs) and product image
- [ ] Uploads image to Cloudinary/ImgBB for public URL
- [ ] Publishes generated image + caption/hashtags to Instagram (via PostWire / Meta Graph API)
- [ ] Records `posted`, timestamp, and `image_url` in Google Sheets — without marking failed runs as `posted`
