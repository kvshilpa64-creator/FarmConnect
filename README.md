# RaithaConnect

**From Farm to Home – Freshness Directly from Farmers.**

RaithaConnect is a full-stack farmer-to-consumer vegetable marketplace connecting local farmers directly with households across Karnataka without unnecessary middlemen.

## Key Features
- **Homepage & Marketplace**: Responsive green, white, and cream editorial design with featured harvests, How It Works, Farmer vs. Consumer benefits, testimonials, Farmers directory, About Us, and Contact Helpdesk.
- **Role-Based Authentication**: Consumer Registration, Farmer Registration, Email/Password Login with scrypt hashing, Forgot Password & 6-digit verification code reset, Google Sign-In (Firebase Auth), and Admin Passcode access.
- **Separate Dashboards with Responsive Sidebars**:
  - **Farmer Dashboard**: Sales summary & earnings KPIs, add/edit/delete vegetables, image uploads & presets, stock adjustments, incoming & completed order management (`Pending` → `Accepted` → `Processing` → `Out for Delivery` → `Delivered` / `Cancelled`), farm profile editing, and Gemini AI crop selling insights.
  - **Consumer Dashboard**: Browse/search/filter/sort across 6 vegetable & fruit categories, shopping cart grouped by farmer with automatic delivery fees (`₹25` per farm, free at `₹250+`), checkout with Cash on Delivery, 5-stage live order tracking, cancellation when `Pending`, reordering, buyer reviews, and profile editing.
  - **Admin Dashboard**: Platform KPIs, marketplace activity feed, farmer verification, user activate/suspend controls, product moderation, order monitoring, category management, and contact inquiries.
- **Persistent Database**: Powered by Drizzle ORM with PostgreSQL (Cloud SQL) when `SQL_HOST`, `SQL_USER`, and `SQL_DB_NAME` are set, and automatic persistent JSON file storage (`.data/raithaconnect-db.json`) for zero-setup local and preview persistence.

## Environment Variables
Copy `.env.example` to `.env` for local runs or configure Secrets in AI Studio:

- `GEMINI_API_KEY`: Optional Gemini API key for AI Crop Insights in the Farmer Dashboard.
- `SESSION_SECRET`: Secret used to sign HMAC-SHA256 session tokens (`rc.*`).
- `ADMIN_PASSCODE`: Optional fixed administrator passcode (if omitted, first-run Admin Claim UI configures it in the database).
- `SQL_HOST`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME`, `SQL_PORT`: Optional PostgreSQL / Cloud SQL connection credentials.

### Firebase Google Sign-In Setup
`firebase-applet-config.json` contains Firebase client credentials. To enable popup Google Sign-In on a new deployment URL, add your deployment domain under **Firebase Console → Authentication → Settings → Authorized Domains**.

## Development Test Accounts
- **Test Farmer**: `ramesh.kolar@demo.raithaconnect.in` / `Farmer@123`
- **Test Consumer**: `ananya.bengaluru@demo.raithaconnect.in` / `Consumer@123`

## Local Setup & Deployment
```bash
npm install
npm run dev      # Starts Express + Vite dev server on port 3000
npm run lint     # TypeScript type-check (tsc --noEmit)
npm run build    # Production Vite client bundle -> dist/
npm start        # Starts production server on port 3000
```
