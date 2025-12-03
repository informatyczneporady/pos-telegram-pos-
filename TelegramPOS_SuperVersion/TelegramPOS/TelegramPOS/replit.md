# POS System - Telegram Mini App

## Overview

A comprehensive Point of Sale (POS) system designed as a Telegram Mini App, built with React, Express, and PostgreSQL. The application provides a mobile-first interface for managing sales transactions, inventory, customers, and business analytics. The system follows Material Design 3 principles adapted for Telegram's mobile environment, emphasizing transaction efficiency and information clarity.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework & Tooling**
- **React 18** with TypeScript for type-safe component development
- **Wouter** for client-side routing (lightweight alternative to React Router)
- **Vite** as the build tool and development server with HMR support
- **TanStack Query (React Query)** for server state management and data fetching
- **React Hook Form** with Zod validation for form handling

**UI Component System**
- **shadcn/ui** components built on Radix UI primitives
- **Tailwind CSS** with custom design tokens for consistent styling
- Component library follows "New York" style variant
- Custom CSS variables for theme management (light/dark mode support)

**Design System**
- Mobile-first responsive design optimized for Telegram Mini App viewport (320-428px wide)
- Material Design 3 principles with touch-optimized interactions
- Typography: Inter for UI text, Roboto Mono for numerical data
- Spacing system based on Tailwind units (2, 4, 6, 8, 12, 16)
- Bottom navigation pattern with 5 primary sections (POS, Products, Customers, Reports, Settings)

**State Management Pattern**
- Server state managed via React Query with optimistic updates
- Local UI state managed with React hooks
- Form state isolated to React Hook Form contexts
- No global state management library (Redux/Zustand) - keeping it simple

**Key Pages & Routes**
- `/` - POS interface (cash register)
- `/products` - Product and inventory management
- `/customers` - Customer relationship management
- `/orders` - Order history and management
- `/reports` - Business analytics and reporting
- `/settings` - System configuration

### Backend Architecture

**Server Framework**
- **Express.js** REST API server
- Custom middleware for request logging and error handling
- Static file serving for production builds
- Development mode with Vite middleware integration

**API Design**
- RESTful endpoints organized by resource (`/api/categories`, `/api/products`, `/api/customers`, etc.)
- Standard CRUD operations with JSON request/response
- Input validation using Zod schemas before database operations
- Error responses with appropriate HTTP status codes

**Business Logic Patterns**
- Storage layer abstraction (`IStorage` interface) separates database operations from route handlers
- Order number generation with date-based format (YYMMDD-XXXX)
- Loyalty points calculation (5 points per PLN, 100 points = 2.50 PLN redemption value)

### Data Storage

**Database**
- **PostgreSQL** via Neon serverless driver with WebSocket support
- **Drizzle ORM** for type-safe database queries and schema management
- Connection pooling for efficient resource usage

**Schema Design**
- **Categories** - Product categorization with color coding
- **Products** - Inventory items with SKU, pricing, stock levels, and cost tracking
- **Customers** - Contact information and loyalty points balance
- **Suppliers** - Vendor management
- **Orders** - Sales transactions with customer association and payment method
- **Order Items** - Line items linking products to orders
- **Payment Methods** - Configurable payment options (Cash, Card, BLIK, etc.)
- **Promotions** - Discount rules (percentage or fixed amount)
- **Register Sessions** - Cash register opening/closing tracking
- **Inventory Movements** - Stock adjustment audit trail
- **Settings** - System-wide configuration key-value store
- **Users** - Authentication and authorization (placeholder for future implementation)

**Key Relationships**
- Products belong to Categories (many-to-one)
- Orders contain multiple Order Items (one-to-many)
- Order Items reference Products (many-to-one)
- Orders optionally linked to Customers for loyalty tracking

### External Dependencies

**Database & Infrastructure**
- **@neondatabase/serverless** - PostgreSQL connection with WebSocket support for serverless environments
- **Drizzle ORM** (`drizzle-orm`, `drizzle-kit`) - Type-safe ORM and migration tooling

**UI Component Libraries**
- **@radix-ui/* packages** - Unstyled, accessible component primitives (dialogs, dropdowns, forms, etc.)
- **Recharts** - Data visualization for reports (bar charts, pie charts, line charts)
- **cmdk** - Command palette/search interface components
- **embla-carousel-react** - Touch-enabled carousel for product displays

**Form Management**
- **react-hook-form** - Performant form state management
- **@hookform/resolvers** - Integration with Zod validation
- **zod** - Schema validation for forms and API inputs
- **drizzle-zod** - Generate Zod schemas from Drizzle table definitions

**Styling & Utilities**
- **tailwindcss** - Utility-first CSS framework
- **class-variance-authority** - Type-safe component variant management
- **clsx** + **tailwind-merge** - Conditional className composition

**Telegram Integration**
- **Telegram Web App SDK** (loaded via CDN in HTML) - Access to Telegram Mini App APIs
- Custom React hooks (`use-telegram.ts`) for theme detection, haptic feedback, and main button control

**Build & Development Tools**
- **esbuild** - Server-side bundling with dependency allowlisting
- **tsx** - TypeScript execution for development server and build scripts
- **nanoid** - Unique ID generation for HMR cache busting

**Fonts**
- **Google Fonts** - Inter and Roboto Mono loaded via CDN

**Polish Language**
- All UI text is in Polish (e.g., "Kasa", "Magazyn", "Klienci")
- Date formatting with `date-fns` library