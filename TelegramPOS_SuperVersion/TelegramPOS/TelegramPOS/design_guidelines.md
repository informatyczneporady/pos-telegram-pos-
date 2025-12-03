# Design Guidelines: Telegram Mini App POS System

## Design Approach
**System-Based Approach**: Material Design 3 principles adapted for Telegram Mini App environment, prioritizing mobile-first data density, clear hierarchy, and efficient workflows. Emphasizing touch-friendly interfaces optimized for rapid transactions.

## Core Design Principles
1. **Transaction Efficiency**: Every interaction optimized for speed - large touch targets, minimal taps to complete actions
2. **Information Clarity**: Dense data presented with strong visual hierarchy and scannable layouts
3. **Mobile-First**: Designed for Telegram's mobile viewport (typically 320-428px wide)
4. **Context Persistence**: Navigation keeps users oriented within complex workflows

## Typography System

**Font Family**: Roboto (Google Fonts CDN) for optimal Material Design integration
- Display: 24px/32px, Semi-bold - Page headers, totals
- Headline: 20px/28px, Medium - Section headers, product names
- Body Large: 16px/24px, Regular - Primary content, form inputs
- Body: 14px/20px, Regular - Secondary content, descriptions
- Caption: 12px/16px, Regular - Metadata, timestamps, helper text
- Monospace: Roboto Mono 14px - Prices, quantities, calculations

## Spacing System
**Tailwind Units**: 2, 4, 6, 8, 12, 16 as primary spacing primitives
- Component padding: p-4 (mobile), p-6 (larger screens)
- Section spacing: mb-6, mb-8
- Card gaps: gap-4
- Form fields: space-y-4
- Button padding: px-6 py-3
- List item padding: p-4

## Layout Architecture

**Navigation**: Bottom navigation bar (fixed) with 5 primary sections
- POS (kasa)
- Magazyn
- Klienci
- Raporty
- Więcej (settings, suppliers, etc.)

**Page Structure**:
- Fixed header (h-14): Title + contextual actions
- Scrollable content area: calc(100vh - 112px) accounting for Telegram and nav bars
- Bottom nav: h-14

**Grid System**: Single column base, 2-column for data tables on wider viewports (md:grid-cols-2)

## Component Library

### POS Interface (Core Screen)
**Product Search Bar**: Sticky top, large touch target (h-12), with barcode scanner icon
**Product Grid**: 2-column grid (grid-cols-2) with product cards showing image, name, price, stock indicator
**Active Cart Panel**: Bottom sheet or side panel showing:
- Line items list with quantity controls (+/-)
- Subtotal, discounts, loyalty points applied
- Large "Finalizuj" button (h-14, full-width)
**Quick Actions**: Floating action buttons for frequent operations (nowy klient, zastosuj kupon)

### Data Tables
**Product/Inventory Lists**:
- Compact rows (h-16) with left-aligned text
- 3-column structure: Name | Quantity/Stock | Price/Actions
- Swipe gestures for edit/delete actions
- Pull-to-refresh capability

### Forms
**Input Fields**: Full-width with clear labels above
- Single-line inputs: h-12
- Multi-select categories: Chip-based selection
- Number inputs with +/- steppers for quantities
- Search-as-you-type for customer/product selection

### Cards
**Dashboard Stats Cards**: 2-column grid (grid-cols-2)
- Large number display (text-3xl)
- Label below (text-sm)
- Icon in top-right
- Minimal padding (p-4)

**Transaction Cards**:
- Timeline-style list with date separators
- Each card: p-4, showing transaction details, total, payment method
- Tap to expand full details

### Modals & Overlays
**Bottom Sheets**: Primary interaction pattern for forms and confirmations
- Slide up from bottom
- Drag handle at top
- Max-height: 85vh with scroll
**Full-Screen Modals**: For complex workflows (opening/closing register, inventory count)
- Close button top-left
- Action buttons in footer

### Buttons
**Primary Actions**: Full-width at bottom of forms, h-12
**Secondary Actions**: Outlined style, same height
**Icon Buttons**: 44x44px minimum touch target
**Segmented Controls**: For view switching (Dziś/Tydzień/Miesiąc in reports)

### Order Management
**Order Cards**: Status-based visual treatment
- Pending orders: Prominent with countdown/pickup time
- Completed: Collapsed view with expand option
- Quick actions: Call customer, mark complete, cancel

### Loyalty Program Display
**Points Badge**: Inline with customer name in cart
**Conversion Calculator**: Always visible showing current points = złoty value

## Icons
**Heroicons Solid**: Via CDN for consistent, touch-friendly icons
- Navigation: 24px icons
- Inline actions: 20px icons
- Status indicators: 16px icons

## Accessibility
- Minimum tap targets: 44x44px
- High contrast text hierarchy
- Clear focus states for keyboard navigation
- Loading states for all async operations
- Error messages inline with form fields

## Images
**Product Images**: Square thumbnails (80x80px in grid, 120x120px in cart)
**Placeholder**: Simple icon-based placeholder for products without images
**No hero images**: This is a functional app, not marketing

## Mobile Optimizations
- Sticky headers on scroll
- Swipe gestures for list actions
- Large numerical displays for easy scanning
- Bottom-aligned primary actions (thumb-friendly)
- Telegram WebApp API integration for native features (vibration, theme detection)