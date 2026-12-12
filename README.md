<div align="center">

<img src="https://img.shields.io/badge/.NET-10.0-512BD4?style=for-the-badge&logo=dotnet" alt=".NET 10"/>
<img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react" alt="React 19"/>
<img src="https://img.shields.io/badge/JavaScript-Vite-646CFF?style=for-the-badge&logo=vite" alt="Vite"/>
<img src="https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=for-the-badge&logo=tailwindcss" alt="Tailwind v4"/>
<img src="https://img.shields.io/badge/RabbitMQ-MassTransit_v8-FF6600?style=for-the-badge&logo=rabbitmq" alt="RabbitMQ & MassTransit"/>
<img src="https://img.shields.io/badge/Stripe-Connect-635BFF?style=for-the-badge&logo=stripe" alt="Stripe Connect"/>
<img src="https://img.shields.io/badge/SignalR-Real--Time-512BD4?style=for-the-badge" alt="SignalR"/>
<img src="https://img.shields.io/badge/Docker-Ready-2496ED?style=for-the-badge&logo=docker" alt="Docker"/>

# Flash — Multi-Vendor Food Delivery Platform

**A production-grade, full-stack food ordering and delivery marketplace.**
Customers order from nearby restaurants. Vendors manage their kitchens in real time. Admins oversee the entire platform — payments, KYC, and payouts included.

[Backend Docs](#backend--aspnet-core-10) · [Frontend Docs](#frontend--react-19--vite) · [Getting Started](#getting-started) · [Deployment Guide](#deployment-docker--vercel--monsteraspnet) · [API Reference](#api-endpoints)

</div>

---

## Project Overview

Flash is a **multi-vendor marketplace** built entirely from scratch. It covers the full delivery lifecycle:

- **Customers** browse nearby restaurants, build a cart, pay online or via COD, and track their order live.
- **Vendors** receive real-time kitchen orders, manage their menu, and get paid via Stripe Connect split payments.
- **Admins** review KYC applications, monitor orders and finances, adjust commissions, and trigger payouts.

### Tech Stack at a Glance

| Layer | Technology |
| :--- | :--- |
| **Backend API** | ASP.NET Core (.NET 10), Clean Architecture + CQRS (MediatR) + FluentValidation |
| **Frontend SPA** | React 19, Vite 8, Tailwind CSS v4, React Router v7 |
| **Database** | SQL Server + EF Core 10 (Code First, Modular `IEntityTypeConfiguration`s) |
| **Messaging & Outbox** | MassTransit v8 + RabbitMQ (with automatic In-Memory fallback) + EF Core Transactional Outbox |
| **Caching** | `HybridCache` — In-Memory L1 + Resilient Redis L2 (`ResilientRedisDistributedCache`) |
| **Real-Time** | SignalR WebSockets (`/hubs/orders`) |
| **Payments** | Stripe Connect (destination charges, split commissions, signed webhooks, Express KYC) |
| **Auth & Security** | ASP.NET Identity + JWT + Refresh Token Rotation + Cached Permission Claims + Rate Limiting |
| **Maps** | Leaflet + OpenStreetMap (interactive pin-drop location & delivery route preview) |
| **DevOps & Hosting** | Multi-Stage Non-Root Docker + Docker Compose · Vercel (SPA) · MonsterASP.NET (IIS API) |

---

## Repository Structure

```
Multi Vendor Marketplace/
├── Backend/                                                # ASP.NET Core .NET 10 solution
│   ├── Multi-Vendor Marketplace.Api/                       # REST controllers, SignalR hub, CORS, rate limiters, IIS web.config
│   ├── Multi-Vendor Marketplace.Application/               # CQRS handlers, validators, MassTransit consumers, domain events
│   ├── Multi-Vendor Marketplace.Domain/                    # Core entities, value rules, domain errors, Result<T> pattern
│   ├── Multi-Vendor E-commerce Marketplace.Infrastructures/# EF Core + Outbox, Resilient Redis, MassTransit, Stripe, Seeding
│   ├── Multi-Vendor Marketplace.Contracts/                 # Shared request/response DTOs & integration event contracts
│   ├── Multi-Vendor Marketplace.Application.Tests/         # xUnit + Moq test suite (Stripe webhooks, idempotency, payouts)
│   ├── Dockerfile                                          # Hardened multi-stage .NET 10 non-root container build
│   ├── docker-compose.yml                                  # SQL Server 2022 + Redis 7 + RabbitMQ 3 + API stack
│   ├── .env.example                                        # Docker Compose environment template
│   └── Multi-Vendor Marketplace.slnx
│
└── frontend/                                               # React 19 + Vite 8 SPA
    ├── src/
    │   ├── components/    # Shared UI primitives, BrandLogo, ErrorBoundary, NotFoundPage (404)
    │   ├── context/       # AuthContext (session guard), CartContext (guest-to-user sync), LocationContext
    │   ├── features/      # Vertical slices: customer/, vendor/, admin/, auth/
    │   ├── hooks/         # useOrderHub (SignalR), useAudioUnlock (Web Audio autoplay unlocker)
    │   ├── layouts/       # CustomerLayout, VendorLayout, AdminLayout, AuthLayout
    │   ├── routes/        # AppRoutes (React.lazy code-splitting), ProtectedRoute (RBAC)
    │   ├── services/      # Axios client (concurrent 401 refresh queue + GET deduplication) & SignalR hub
    │   └── utils/         # Currency formatters, synthetic Web Audio chimes, cart storage, image URL resolver
    ├── vercel.json        # Vercel SPA rewrite rules for client-side routing
    ├── .env.example       # Frontend API URL template (Local & Production)
    └── package.json
```

---

## Backend — ASP.NET Core 10

### Architecture

The backend follows **Clean Architecture** with **CQRS** via MediatR, organized into 5 projects:

```
Domain ← Application ← Infrastructures
                  ↑
                 Api
                  ↑
              Contracts
```

- **Domain**: Core business entities (`Customer`, `Merchant`, `Resturant`, `Dish`, `Order`, `OrderItem`, `Payment`, `Review`), domain events, enums, error definitions, and a custom `Result<T>` pattern for functional error handling.
- **Application**: Business use cases as MediatR Commands and Queries, FluentValidation pipeline behaviors, authorization/logging pipeline behaviors, MassTransit event consumers, and Haversine proximity calculations.
- **Infrastructures**: EF Core 10 + SQL Server persistence with dedicated `IEntityTypeConfiguration` classes, EF Core Transactional Outbox (`InboxState`, `OutboxMessage`, `OutboxState`), MassTransit v8 (`RabbitMQ` / `InMemory`), ASP.NET Core Identity with JWT + refresh tokens, cached permission resolution, dual-layer `HybridCache` with `ResilientRedisDistributedCache`, and Stripe Connect integration.
- **Api**: REST controllers, SignalR `OrderHub`, `ForwardedHeaders` proxy support, configurable origin-validated `CORS`, IP/User rate limiters, global exception handling (`ProblemDetails`), Serilog structured logging (Console + rolling File), `/health` endpoint, and Swagger docs.
- **Contracts**: Shared request/response DTOs and integration event records (`OrderCreatedEvent`).

---

### Core Features

#### 1. Authentication, Session Guard & Role-Based Access

- **Dual Registration**: Separate endpoints for customers and restaurant owners. Owner registration automatically provisions an unapproved `Merchant` profile and an initial `Resturant` record.
- **JWT & Refresh Token Rotation**: Short-lived JWT access tokens paired with database-backed refresh tokens that rotate automatically on refresh. Startup guard rejects weak (`< 32` chars) or placeholder JWT secrets.
- **Cached Permission & Role Authorization**: Secured using ASP.NET Identity roles (`Admin`, `ResturantOwner`, `Customer`) and granular permission claims (e.g., `orders.update_status`, `dishes.create`) cached via `HybridCache` for low-latency authorization checks.
- **Proxy-Aware Brute-Force Rate Limiting**: Auth endpoints are rate-limited to 5 requests/min per real client IP (`X-Forwarded-For` aware).

#### 2. Event-Driven Messaging & Transactional Outbox (`MassTransit` + `RabbitMQ`)

- **EF Core Transactional Outbox**: When an order is placed at checkout, `OrderCreatedEvent` is persisted to SQL Server's `OutboxMessage` table inside the **exact same database transaction** as the `Order` and `OrderItems` — guaranteeing zero lost events even if the message broker restarts.
- **Asynchronous Consumers with Retry Policies**:
  - `OrderCreatedNotificationConsumer`: Hydrates order details and broadcasts instant `OrderReceived` SignalR payloads to the vendor's kitchen board.
  - `OrderCreatedEmailConsumer`: Processes asynchronous customer order confirmation workflows with automatic 3x retry intervals.
- **Flexible Transport Modes**: Supports **RabbitMQ** (local container or `amqps://` CloudAMQP URI) and automatically falls back to MassTransit's **In-Memory transport** (`RabbitMq:Host = "InMemory"`) for shared IIS hosting environments such as **MonsterASP.NET** without sacrificing SQL Outbox reliability.

#### 3. Restaurant & Menu Management

- **Catalog Browsing & Global Search**: Active, approved restaurants and dishes with pagination, category tabs, price range, rating, and deliverability filters.
- **Proximity Sorting**: Restaurants sorted nearest-first using the **Haversine formula** when user coordinates are provided, with an optional `onlyDeliverable` filter.
- **Operating Settings**: Vendors toggle open/close status (`IsOpen`), set delivery radius (`DeliveryRadiusKm`), and define minimum order value (`MinOrderValue`).
- **Sanitized Media Uploads**: Multi-part form endpoints for restaurant logos, cover banners, and dish images with extension whitelisting and safe filename sanitization.
- **Menu CRUD**: Full dish management scoped to the authenticated vendor's restaurant.

#### 4. Geolocation & Delivery Calculations

- **Haversine Distance**: Exact spherical distance in kilometers between customer and restaurant coordinates.
- **Dynamic Delivery Fees**: 15 EGP base fee for the first 2 km + 2.5 EGP per additional km (with configurable platform defaults via `PlatformOptions`).
- **Coverage Validation**: Auto-determines deliverability (`DistanceKm <= DeliveryRadiusKm`).
- **Estimated Delivery Time**: 15 min preparation + ~3 min/km travel time.

#### 5. Hybrid Cart Service & Resilient Redis

- **Two-Layer Caching**: .NET `HybridCache` — in-memory L1 (30-min expiration) + Redis L2 (14-day expiration).
- **Fault-Tolerant Redis Wrapper (`ResilientRedisDistributedCache`)**: Gracefully suppresses transient Redis socket timeouts or offline states at runtime, falling back seamlessly to L1 in-memory storage without crashing requests.
- **Single-Vendor Enforcement**: Prevents mixing dishes from multiple restaurants, with an `overrideExisting` flag for explicit cart replacement.

#### 6. Order Lifecycle, Reviews & Real-Time Tracking

- **Server-Side Pricing**: Order totals, delivery fees, and merchant commissions are recalculated on the server at checkout — client prices are never trusted.
- **Order States & Cancellation Reasons**: `Pending` → `Processing` → `Shipped` → `Delivered` / `Cancelled` (with vendor cancellation reason tracking).
- **Live Updates via SignalR** (`/hubs/orders`): Real-time status events pushed to clients grouped by `userId`, `restaurantId`, and `orderId`.
- **Verified Purchase Reviews**: Customers rate and review completed orders (`Create`, `Update`, `Delete`) with automatic restaurant average rating recalculation.

#### 7. Split Payments via Stripe Connect

- **Vendor Onboarding**: Generates Stripe Express onboarding links dynamically using `Stripe:FrontendBaseUrl`.
- **Automated Destination Splits**: Platform commission is automatically deducted (`ApplicationFeeAmount`); remainder transfers directly to the vendor's connected Stripe account.
- **Idempotent Webhook Verification**: Stripe webhooks verified via cryptographic signature (`whsec_...`) with full unit test coverage for replay/idempotency protection, async failures, and refunds.
- **COD Support**: Cash on delivery orders bypass Stripe and are recorded with an explicit COD payment lifecycle.

---

### API Endpoints

#### Auth (`/api/auth`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/auth/register/customer` | Register a new customer |
| `POST` | `/api/auth/register/vendor` | Register vendor + auto-provision merchant profile |
| `POST` | `/api/auth/login` | Login and receive JWT + refresh token |
| `POST` | `/api/auth/refresh` | Rotate refresh token |
| `POST` | `/api/auth/logout` | Revoke refresh token |
| `GET` | `/api/auth/me` | Validate current JWT session and fetch user profile |

#### Restaurants & Menus (`/api/restaurants`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/restaurants` | Paginated list with proximity sorting |
| `GET` | `/api/restaurants/{id}` | Restaurant details with full menu |

#### Vendor Dashboard (`/api/vendor`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/vendor/stats` | Sales, earnings, and order KPIs |
| `GET` | `/api/vendor/orders` | List orders (filterable by status) |
| `PATCH` | `/api/vendor/orders/{id}/status` | Advance order status or cancel with reason |
| `GET` | `/api/vendor/settings` | Get restaurant operating configuration |
| `PUT` | `/api/vendor/settings` | Update hours, radius, address, and coordinates |
| `POST` | `/api/vendor/media` | Upload restaurant logo and cover image |
| `GET` | `/api/vendor/dishes` | List vendor's dishes |
| `POST` | `/api/vendor/dishes` | Create dish with optional image upload |
| `POST` | `/api/vendor/stripe/onboard` | Generate Stripe Express onboarding link |
| `GET` | `/api/vendor/stripe/status` | Check Stripe account verification status |

#### Cart (`/api/cart`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/cart` | Get current user's cart |
| `POST` | `/api/cart/items` | Add item (validates single-vendor rule) |
| `PUT` | `/api/cart/items/{dishId}` | Update item quantity |
| `DELETE` | `/api/cart/items/{dishId}` | Remove item from cart |
| `DELETE` | `/api/cart` | Clear cart |

#### Orders & Payments (`/api/orders`, `/api/payments`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/orders/checkout` | Create order (COD or Card) + enqueue Outbox event |
| `GET` | `/api/orders/my-orders` | Paginated customer order history |
| `POST` | `/api/payments/checkout-session` | Create Stripe Connect checkout session |
| `GET` | `/api/payments/order/{orderId}` | Check/sync payment status |
| `POST` | `/api/payments/webhook` | Stripe webhook handler (signature verified) |

#### Admin (`/api/admin`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/admin/merchants` | Paginated merchants list with status & search filter |
| `PUT` | `/api/admin/merchants/{id}/approve` | Approve a vendor KYC profile |
| `PUT` | `/api/admin/merchants/{id}/reject` | Reject vendor application with reason |
| `PUT` | `/api/admin/merchants/{id}/toggle-status` | Suspend or reactivate merchant |
| `GET` | `/api/admin/finance/overview` | Platform GMV, commissions, and payout KPIs |
| `GET` | `/api/admin/finance/merchants` | Merchant account balances & earnings breakdown |
| `PUT` | `/api/admin/merchants/{id}/commission` | Update merchant commission rate |
| `POST` | `/api/admin/finance/payout` | Record payout and settle merchant balance |

#### Search, Locations, Reviews & Health
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/search` | Global catalog search (restaurants & dishes) with filters |
| `GET` | `/api/search/categories` | Dynamic list of active food categories |
| `POST` | `/api/locations/customer` | Save customer delivery coordinates |
| `POST` | `/api/reviews` | Submit verified order review and star rating |
| `GET` | `/health` | Container & hosting readiness probe |

---

### Rate Limiting

| Policy | Limit | Scope | Protected Endpoints |
| :--- | :--- | :--- | :--- |
| `auth-policy` | 5 req/min | Per IP | Login, Register |
| `checkout-policy` | 3 req/min | Per User/IP | Checkout |
| `search-policy` | 30 req/min | Per User/IP (Sliding) | Search |
| `reviews-policy` | 3 req/min | Per User/IP | Reviews |

---

## Frontend — React 19 + Vite

### Architecture & Portals

The SPA is organized into **three isolated portals**, wrapped in a global `ErrorBoundary` and protected by role-based route guards (`ProtectedRoute`) with a custom `404 NotFoundPage`:

```
                     ┌───────────────────────────────────┐
                     │          ErrorBoundary            │
                     │   AuthContext · Cart · Location   │
                     └─────────────────┬─────────────────┘
                                       │
            ┌──────────────────────────┼──────────────────────────┐
            ▼                          ▼                          ▼
      Customer Portal            Vendor Portal              Admin Portal
      Public / Customer          Requires Vendor Role       Requires Admin Role
      /, /search, /checkout      /vendor/*                  /admin/*
```

### Tech Stack

| Tool | Version | Role |
| :--- | :--- | :--- |
| React | 19 | Client-side SPA, hooks and context |
| Vite | 8 | HMR, production bundler |
| Tailwind CSS | v4 | Utility-first styling via `@tailwindcss/vite` |
| React Router | v7 | Protected role-based routes + `React.lazy` splitting |
| `@microsoft/signalr` | ^11 | WebSocket client for real-time order events |
| Leaflet | ^1.9 | Pin-drop address selector + OpenStreetMap |
| Axios | ^1.21 | HTTP client with JWT refresh queue & GET deduplication |
| Lucide React | ^1.72 | Icon set |
| Web Audio API | native | Zero-asset synthetic audio chimes for notifications |

---

### Key Features

#### 1. Resilient Axios Networking (`api.js`)

- **Concurrent `401` Refresh Queue**: When an access token expires while multiple requests are in flight, a single `/Auth/refresh` call executes while parallel requests wait in an in-memory promise queue and replay automatically with the new token.
- **In-Flight `GET` Deduplication**: Identical concurrent `GET` requests share a single network promise to eliminate redundant API hits during rapid UI transitions.
- **Smart URL Normalization**: Automatically normalizes `VITE_API_URL` across REST requests, SignalR `/hubs/orders` WebSockets, and `/uploads/...` media paths.

#### 2. Customer Experience

- **Guest Cart with Auto-Migration**: Guests add items without an account (`cartStorage.js`, 24-hour TTL). On login/register, cart items sync sequentially to the backend `HybridCache`.
- **Location & Pin-Drop Map**: Interactive Leaflet map (`LocationModal.jsx`) with Nominatim reverse-geocoding to pin exact delivery coordinates.
- **Guided Homepage & Search**: `"How It Works"` onboarding (`HomeHowItWorks.jsx`), debounced header search, cuisine tags, price range, minimum rating, and delivery radius filters.
- **Checkout & Live Order Tracking**: COD and Stripe online payments with real-time SignalR status stepper (`Placed → Processing → Shipped → Delivered`) and post-delivery rating modal.

#### 3. Vendor Portal

- **Live Kitchen Board (`/vendor/orders`)**: Real-time order cards, `CancelOrderModal` with structured cancellation reasons, and `DriverDeliveryMapModal` delivery route visualization.
- **Menu & Store Identity (`/vendor/menu`, `/vendor/settings`)**: Full dish CRUD, live animated cover preview (`VendorVisualIdentity.jsx`), delivery radius slider, map pin placement, and Stripe Express onboarding.

#### 4. Admin Panel

- **Platform Overview (`/admin`)**: Revenue, active vendor count, order volume, commission earnings (`AdminKpiCards.jsx`), and pending KYC review queue (`PendingMerchantsSection.jsx`).
- **Merchant KYC & Order Oversight (`/admin/merchants`, `/admin/orders`)**: Approve, suspend, or reject vendor applications with mandatory rejection reasons, plus full platform order inspection (`AdminOrdersTable.jsx`, `AdminOrderDetailsModal.jsx`).
- **Financial Settlements (`/admin/finance`)**: Pending vs settled balances per merchant (`MerchantFinanceTable.jsx`), payout settlement modal, and one-click UTF-8 CSV export (`exportFinanceCsv.js`).

#### 5. Real-Time Architecture & Audio System

- **SignalR Hub (`orderHubService.js`)**: Singleton WebSocket client with auto-reconnection subscribed at layout level across page navigations.
- **Web Audio API Alerts (`soundEffects.js` + `useAudioUnlock.js`)**: Unlocks browser Web Audio context on first interaction so vendor kitchen chimes (E5 → G#5 → B5) and customer status alerts play with 0ms latency and zero external audio files.

---

## Getting Started

### Prerequisites

| Requirement | Minimum Version |
| :--- | :--- |
| .NET SDK | 10.0 |
| Node.js | 18.0+ |
| SQL Server | LocalDB or SQL Server 2022 |
| Redis / RabbitMQ | Optional locally (falls back to In-Memory L1 & MassTransit In-Memory Bus) |

---

### Backend Setup

1. Copy `appsettings.Example.json` to `appsettings.Development.json` inside `Backend/Multi-Vendor Marketplace.Api/` and set a strong `Jwt:SecretKey` (`>= 32` characters):

```json
{
  "Cors": {
    "AllowedOrigins": [ "http://localhost:5173" ]
  },
  "Database": {
    "AutoMigrate": true,
    "SeedDemoData": true,
    "AdminEmail": "admin@marketplace.com",
    "AdminPassword": ""
  },
  "Jwt": {
    "SecretKey": "YOUR_STRONG_SUPER_SECRET_KEY_FOR_JWT_SIGNING_AT_LEAST_32_CHARS!",
    "Issuer": "MultiVendorMarketplace",
    "Audience": "MultiVendorMarketplaceClients",
    "ExpirationInMinutes": 60
  },
  "ConnectionStrings": {
    "DefaultConnection": "Server=(localdb)\\mssqllocaldb;Database=MarketplaceDb;Trusted_Connection=true;",
    "Redis": "localhost:6379"
  },
  "Stripe": {
    "PublishableKey": "pk_test_...",
    "SecretKey": "sk_test_...",
    "WebhookSecret": "whsec_...",
    "AllowTestCheckoutWithoutSeller": true,
    "FrontendBaseUrl": "http://localhost:5173"
  },
  "RabbitMq": {
    "Host": "InMemory"
  }
}
```

2. Build and run:

```bash
cd Backend
dotnet build -c Release
dotnet test
dotnet run --project "Multi-Vendor Marketplace.Api"
```

| Endpoint | URL |
| :--- | :--- |
| **API Base** | `http://localhost:5107` |
| **Swagger UI** | `http://localhost:5107/swagger` |
| **SignalR Hub** | `http://localhost:5107/hubs/orders` |
| **Health Check** | `http://localhost:5107/health` |

> In `Development` (or when `Database:SeedDemoData` is `true`), `MarketplaceDataSeeder` automatically applies EF Core migrations and seeds roles, permissions, and **40 demo restaurants** with menus and Cairo-based coordinates.

---

### Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
# → http://localhost:5173
```

Build and lint for production:

```bash
npm run lint
npm run build
```

---

## Deployment (Docker · Vercel · MonsterASP.NET)

### Option A: Full Backend Stack via Docker Compose

Run **SQL Server 2022**, **Redis 7 (AOF)**, **RabbitMQ 3 Management**, and the **ASP.NET Core 10 API** together in isolated containers:

```bash
cd Backend
cp .env.example .env
# Edit .env with strong passwords and JWT_SECRET_KEY (>= 32 chars)
docker compose up -d --build
```

- Infrastructure ports (`1433`, `6379`, `5672`, `15672`) bind strictly to `127.0.0.1` for local tools without exposing databases or brokers to the public internet.
- API container runs as non-root `$APP_UID` on port `8080` with `/health` probes and persistent volumes for `Logs` and `wwwroot/uploads`.

---

### Option B: Cloud Deployment (`Vercel` Frontend + `MonsterASP.NET` Backend)

#### 1. Backend API on MonsterASP.NET
1. Create a **.NET 10** website and a **SQL Server** database in the MonsterASP.NET control panel.
2. Deploy `Backend/Multi-Vendor Marketplace.Api` via **Visual Studio Web Deploy**, **GitHub Repository Sync**, or `dotnet publish -c Release` (the included `web.config` automatically removes IIS `WebDAVModule` so `PUT` and `DELETE` endpoints work cleanly).
3. Set these **Environment Variables** in the MonsterASP.NET Control Panel:

| Variable Name | Production Value |
| :--- | :--- |
| `ASPNETCORE_ENVIRONMENT` | `Production` |
| `ConnectionStrings__DefaultConnection` | *(Your MonsterASP SQL Server Connection String)* |
| `ConnectionStrings__Redis` | *(Leave empty for fast L1 In-Memory cache, or set Upstash Redis URL)* |
| `RabbitMq__Host` | `InMemory` *(or `amqps://...` CloudAMQP URI)* |
| `Jwt__SecretKey` | *(Strong random secret, minimum 32 characters)* |
| `Cors__AllowedOrigins` | `https://your-project.vercel.app` *(comma-separated if multiple)* |
| `Stripe__FrontendBaseUrl` | `https://your-project.vercel.app` |
| `Stripe__PublishableKey` | `pk_test_...` *(or `pk_live_...`)* |
| `Stripe__SecretKey` | `sk_test_...` *(or `sk_live_...`)* |
| `Stripe__WebhookSecret` | `whsec_...` |
| `Stripe__AllowTestCheckoutWithoutSeller` | `true` *(for testing without full Stripe Connect KYC, `false` for live)* |
| `Database__AutoMigrate` | `true` *(auto-applies EF Core migrations on startup)* |
| `Database__SeedDemoData` | `true` *(set `true` to populate the 40 demo restaurants on first boot, or `false` for a clean DB)* |
| `Database__AdminEmail` | `admin@marketplace.com` |
| `Database__AdminPassword` | *(Your strong production Admin password)* |

#### 2. Frontend SPA on Vercel
1. Import the GitHub repository into **Vercel**.
2. Set **Root Directory** to `frontend` (Framework Preset: **Vite**, Build Command: `npm run build`, Output Directory: `dist`).
3. Add the **Environment Variable** in Vercel:
   - `VITE_API_URL` = `https://<your-monsterasp-site>.runasp.net/api`
4. Deploy. `frontend/vercel.json` handles SPA route rewrites automatically, and REST calls, SignalR WebSockets, and `/uploads/...` images connect directly to your MonsterASP.NET backend.

---

## Testing

```bash
cd Backend
dotnet test "Multi-Vendor Marketplace.slnx" -c Release
```

---

## Security Notes

- **Never commit** real API keys, database passwords, or `.env` files. Use `appsettings.Development.json` or `.env` (gitignored) locally, and platform Environment Variables in production.
- **CORS Protection**: Only origins explicitly listed in `Cors:AllowedOrigins` (or `Stripe:FrontendBaseUrl`) are permitted to make credentialed cross-origin requests.
- **Stripe Webhooks**: Every incoming webhook event is cryptographically verified against `Stripe:WebhookSecret` before processing.
- **Rate Limiting & Proxy Safety**: `UseForwardedHeaders()` ensures IP-based rate limiters inspect the real client IP behind IIS, Cloudflare, or Nginx reverse proxies.
