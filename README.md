# SHAMMII'S ARCHIVE — Bangladeshi Heritage E-Commerce

**Architecture:** **Oracle 12c** (Database) · **Spring Boot 3.3 REST API** (Middleware) · **React JS + Vite** (Frontend)

**Core Policy:**
- **Email & Phone OTP Start Gate:** Visitors start by verifying both their email address and phone number via 6-digit OTPs (`OTP_VERIFICATIONS` table) before entering the storefront.
- **Worldwide Showcase:** Anyone anywhere in the world can browse categories, inspect artisan stories, view BDT + USD/GBP/EUR reference pricing, and search the heritage archive.
- **Bangladesh-Only (`BD`) Cart & Purchase:** Adding to cart, saving delivery addresses, checking out, and processing payments (`bKash`, `Nagad`, `Rocket`, `BD Card`, `COD` in `BDT`) are strictly enforced for `COUNTRY_CODE = 'BD'` in both Oracle 12c `CHECK` constraints and Spring Boot REST services (`403 BD_ONLY_RESTRICTION`).

## ERD & 11 Oracle 12c Tables
```text
[APP_USERS] ──┬──< [USER_SESSIONS] ──< [OTP_VERIFICATIONS] (Email + Phone OTP)
              ├──< [USER_ADDRESSES] (COUNTRY_CODE = 'BD')
              ├──< [SHOPPING_CARTS] ──< [CART_ITEMS] >── [PRODUCTS] <── [PRODUCT_CATEGORIES]
              └──< [ORDERS] ──────────< [ORDER_ITEMS] >─ [PRODUCTS]
                      │
                      └──< [PAYMENT_TRANSACTIONS] (BDT Gateways)
```

## Quick Start Anywhere with Docker (Zero Local Dependencies)
Clone the repository on any machine with Docker installed and run:
```bash
git clone https://github.com/ShammiAkter28/heritage-ecommerce.git
cd heritage-ecommerce
docker compose up --build
```
This starts 3 isolated containers with zero local Node, Java, or database setup:
- **Frontend (`frontend/`):** React JS + Vite production bundle served by Nginx on `http://localhost:5173` (proxying `/api/*` to `backend:4000`)
- **Backend (`backend-prisma/`):** Node.js + Express + **Prisma ORM** REST API on `http://localhost:4000` (auto-pushes schema & seeds categories/products on boot)
- **Database (`db`):** PostgreSQL 16 (`heritage_pg_data` persistent volume)

---

## Alternative Local / Enterprise Stacks
### 1. Oracle 12c Setup
Run the DDL and seed scripts against your Oracle 12c PDB/schema (e.g. `ORCLPDB1`):
- `database/oracle12c/01_schema_oracle12c.sql`
- `database/oracle12c/02_seed_oracle12c.sql`

## 2. Spring Boot REST API (`backend/`)
Requires **Java 17+** and **Maven 3.9+**.
```bash
cd backend
export ORACLE_HOST=localhost
export ORACLE_PORT=1521
export ORACLE_SERVICE=ORCLPDB1
export ORACLE_USER=HERITAGE_ECOM
export ORACLE_PASSWORD=your_password
mvn spring-boot:run
```
Run integration tests (uses H2 in `MODE=Oracle`):
```bash
mvn test
```

## 3. React JS Frontend (`frontend/`)
```bash
cd frontend
npm install
npm run dev
```
The Vite dev server runs on `http://localhost:5173` and proxies `/api/*` to Spring Boot on `http://localhost:8080`.
(To preview React JS against the bundled local SQLite mock server on port `3099`, set `VITE_API_TARGET=http://localhost:3099` before `npm run dev`.)
