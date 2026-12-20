# QuickRide — Simple Car Rental Booking App

QuickRide is a modern, responsive car rental dashboard and booking web application built with React, TypeScript, Tailwind CSS, and Vite.

## Features

- **Editorial Dashboard Overview**: Full-width showroom hero banner, live KPI cards (total fleet, available vehicles, active bookings, booked revenue), interactive fleet availability breakdown by category, featured vehicles strip, driving collection spotlights, and a tabbed Recent Bookings / Full Fleet table.
- **8-Vehicle Catalog & Studio Imagery**: Browse eight vehicles across Economy, SUV, Luxury, and Van classes (including Hybrid, Electric, Petrol, and Diesel options) with matching studio photography, specs, cabin features, daily rates, and saved favorites.
- **Search, Multi-Filter & Sorting**: Search by model or feature, filter by category, transmission, fuel type, availability, saved favorites, and max daily price slider, plus sort by recommended, price, seats, or model year.
- **Booking Modal & Itemized Price Calculator**: Pick a branch location, select pick-up and drop-off dates, toggle optional daily add-ons (Full Coverage Protection, Child Safety Seat, Additional Driver), enter driver contact details, and review the live itemized total before confirming.
- **My Bookings & Local Persistence**: Confirmed reservations, saved favorite vehicles, and theme preferences persist in `localStorage`. Search bookings, copy booking references, inspect branch/add-on summaries, and cancel reservations with inline two-step confirmation.
- **Light & Dark Mode**: Toggle cleanly between light and dark themes with zero-flash initial load.

## Project Structure

- `src/types.ts` — Shared TypeScript interfaces for cars, bookings, add-ons, filters, sorting, and views.
- `src/data/cars.ts` — Eight-vehicle fleet catalog, editorial image assets, pickup locations, and add-ons.
- `src/App.tsx` — Navigation header, Dashboard view, Browse Cars catalog, Booking Modal, and My Bookings view.
- `src/index.css` — Tailwind CSS v4 configuration with `@custom-variant dark`, font tokens, and custom slider styles.
- `tailwind.config.js` — Theme configuration tokens and class-based dark mode settings.
- `index.html` — Metadata, Google Fonts (`Plus Jakarta Sans` and `DM Sans`), and flash-free theme script.

## Local Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Start the development server:

   ```bash
   npm run dev
   ```

3. Build for production:

   ```bash
   npm run build
   ```

4. Preview the production build locally:

   ```bash
   npm run preview
   ```

## Local Storage Keys

- `quickride_bookings_v1` — Saved confirmed reservations
- `quickride_favorites_v1` — Saved favorite vehicle IDs
- `quickride_theme_v1` — Selected light or dark mode preference
