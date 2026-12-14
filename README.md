# Gloovistra

A fashion and clothing M-Commerce mobile app built with **React Native (Expo)**.
Backend: **Supabase** (PostgreSQL + Auth + Row Level Security). Local storage: **AsyncStorage**.

## Features
- Sign up / sign in (Supabase Auth) with validation alerts, session kept in AsyncStorage
- Product list loaded from Supabase, category filter and search
- Product details with size selection
- Wishlist and Cart (stored per user in AsyncStorage)
- Checkout with a **sandbox payment gateway** (success / failure alerts, no card data is stored)
- Orders saved to Supabase (`orders` + `order_details`)
- Profile: view and update details, change password
- My orders: view order history, cancel an order

## Tech stack
React Native, Expo SDK 58, Expo Router, NativeWind (Tailwind), Zustand, Supabase (`@supabase/supabase-js`), AsyncStorage

## Database (Supabase / PostgreSQL) - 5 tables
| Table | Purpose |
|---|---|
| `users` | Profile of every registered user (linked to Supabase Auth `auth.users`) |
| `categories` | Product categories |
| `products` | Clothing products (price, sizes, image, category) |
| `orders` | One row per placed order (totals, address, payment reference) |
| `order_details` | The items inside each order |

The full SQL (tables, triggers, security policies, `place_order` function and sample data) is in
[`supabase/schema.sql`](supabase/schema.sql).

## CRUD operations (through Supabase)
| Operation | Where in the app | Table |
|---|---|---|
| Create | Register | `users` (trigger on sign up) |
| Create | Checkout -> Pay | `orders`, `order_details` (`place_order` function) |
| Read | Home / Wishlist / Product details | `products`, `categories` |
| Read | Profile -> My orders | `orders`, `order_details` |
| Update | Profile -> Save changes | `users` |
| Delete | My orders -> **long-press** an order -> Cancel order | `orders` (+ `order_details` by cascade) |

All backend calls are in [`src/lib/api.ts`](src/lib/api.ts) and [`src/store/authStore.ts`](src/store/authStore.ts).
Only orders with status *Processing* can be cancelled (enforced by a Row Level Security policy).

## Setup

### 1. Create the Supabase project
1. Create a **new** project at https://supabase.com (a new project avoids clashes with older tables).
2. Open **SQL Editor -> New query**, paste the whole content of `supabase/schema.sql` and click **Run**.
3. Go to **Authentication -> Providers -> Email** and turn **Confirm email OFF** (so sign up logs in immediately).
4. Go to **Project Settings -> API** and copy the **Project URL** and the **anon / publishable key**.

### 2. Configure the app
Open the `.env` file in the project root and fill in the two values:
```
EXPO_PUBLIC_SUPABASE_URL=https://xxxxxxxx.supabase.co
EXPO_PUBLIC_SUPABASE_KEY=your-anon-or-publishable-key
```

### 3. Run
```bash
npm install
npx expo start -c
```
Scan the QR code with **Expo Go** (phone and PC on the same Wi-Fi). If the QR does not connect use
`npx expo start --tunnel`. With a USB cable and USB debugging on, press `a` in the terminal.

## Test payment (sandbox)
- Card `4242 4242 4242 4242`, expiry `12/30`, CVV `123` -> **Payment successful** alert, order saved
- Card `4000 0000 0000 0002` -> **Payment failed** alert, no order is created

Only the masked last 4 digits (e.g. `Card **** 4242`) are saved with the order. The real card number, expiry and
CVV are never stored in the database or in local storage. The gateway is simulated in
`src/utils/paymentGateway.ts` and can be replaced with a real provider's test mode.

## Folder structure
```
src/
  app/          screens (Expo Router): (auth) login/register, (tabs) home/wishlist/cart/profile,
                product/[id], checkout, orders
  components/   reusable UI (Button, Field, ProductCard, SafeImage, ...)
  lib/          supabase.ts (client) and api.ts (all CRUD calls)
  store/        Zustand stores: auth, products, cart, wishlist
  utils/        validation, formatting, payment gateway simulation
supabase/
  schema.sql    database script
```
