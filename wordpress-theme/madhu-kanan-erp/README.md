# Madhu Kanan Store & ERP — WordPress Theme

Complete Bangla Honey Storefront landing page integrated with a native WordPress Admin Order Management & Finance ERP system (no WooCommerce or third-party plugins required).

## Features Included
- **Storefront Landing Page**: Hero, Purity Features, 3 Honey Packages, Health Benefits, Verified Testimonials, 30-Second Order Form (saves directly to MySQL), FAQ Accordion, Lab Report Modal, Policy Modals, Mobile Sticky Bar.
- **Admin-Only ERP Dashboard (`wp-admin → Madhu Kanan ERP`)**:
  - 13 clickable Dashboard Overview KPIs
  - Complete Order Management (CRUD, 9-stage status timeline, invoice printing, CSV export)
  - Multi-Installment Payment Ledger & Refunds
  - Courier Management with clickable Steadfast/Pathao/RedX/Sundarban/eCourier/Paperfly tracking links
  - Product Inventory with automated stock deduction/restoration
  - Customer Directory with live totals
  - Expense Management (6 categories + CSV export)
  - Finance & P&L Accounting (separate accrual sales & cash collections)
  - 12 Business Reports with date filters
  - Business Settings & Customizer integration

## Installation
1. Go to your WordPress Dashboard → **Appearance → Themes → Add New → Upload Theme**.
2. Choose `madhu-kanan-erp-theme.zip` and click **Install Now**.
3. Click **Activate**. All 7 ERP database tables (`wp_mk_*`) and default products are created automatically.
4. Visit your homepage to view the Storefront, and open **Madhu Kanan ERP** in the left WordPress Admin menu to manage orders and finances.
5. Make sure **Settings → Permalinks** is set to **Post name** so the WordPress REST API (`/wp-json/madhu-kanan/v1/...`) is active.
