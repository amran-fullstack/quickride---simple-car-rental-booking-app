import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Briefcase,
  Calendar,
  Car as CarIcon,
  Check,
  CheckCircle2,
  ChevronRight,
  Copy,
  Fuel,
  Heart,
  Mail,
  MapPin,
  Moon,
  Phone,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  Trash2,
  User,
  Users,
  X,
} from 'lucide-react';
import {
  CAR_CATEGORIES,
  CARS,
  COASTAL_DRIVE_IMAGE,
  FUEL_TYPES,
  HERO_SHOWROOM_IMAGE,
  KEYS_HANDOVER_IMAGE,
  MAX_DAILY_PRICE,
  MIN_DAILY_PRICE,
  MOUNTAIN_ESCAPE_IMAGE,
  PICKUP_LOCATIONS,
  RENTAL_ADDONS,
  TRANSMISSIONS,
} from './data/cars';
import type {
  AppTab,
  Booking,
  Car,
  CarCategory,
  FilterState,
  FuelType,
  SortOption,
  ThemeMode,
} from './types';

const BOOKINGS_STORAGE_KEY = 'quickride_bookings_v1';
const FAVORITES_STORAGE_KEY = 'quickride_favorites_v1';
const THEME_STORAGE_KEY = 'quickride_theme_v1';
const SLIDER_MAX_PRICE = Math.ceil(MAX_DAILY_PRICE / 10) * 10; // $160
const SLIDER_MIN_PRICE = Math.floor(MIN_DAILY_PRICE / 10) * 10; // $40

function formatLocalDateInput(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addDays(dateString: string, days: number): string {
  const [year, month, day] = dateString.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() + days);
  return formatLocalDateInput(date);
}

function calculateRentalDays(pickupDate: string, dropoffDate: string): number {
  if (!pickupDate || !dropoffDate) return 0;
  const [py, pm, pd] = pickupDate.split('-').map(Number);
  const [dy, dm, dd] = dropoffDate.split('-').map(Number);
  const start = Date.UTC(py, pm - 1, pd);
  const end = Date.UTC(dy, dm - 1, dd);
  return Math.round((end - start) / (1000 * 60 * 60 * 24));
}

function formatDisplayDate(dateString: string): string {
  if (!dateString) return '';
  const [year, month, day] = dateString.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatCurrency(amount: number): string {
  return `$${amount.toLocaleString('en-US')}`;
}

function normalizeStoredBooking(raw: Record<string, unknown>): Booking | null {
  if (!raw || typeof raw.id !== 'string' || typeof raw.carId !== 'string') {
    return null;
  }
  const matchedCar = CARS.find((item) => item.id === raw.carId);
  const dailyPrice = typeof raw.dailyPrice === 'number' ? raw.dailyPrice : matchedCar?.dailyPrice ?? 0;
  const totalDays = typeof raw.totalDays === 'number' ? raw.totalDays : 1;
  const baseTotal = typeof raw.baseTotal === 'number' ? raw.baseTotal : dailyPrice * totalDays;
  const addonsTotal = typeof raw.addonsTotal === 'number' ? raw.addonsTotal : 0;
  const totalPrice = typeof raw.totalPrice === 'number' ? raw.totalPrice : baseTotal + addonsTotal;

  return {
    id: raw.id,
    reference: typeof raw.reference === 'string' ? raw.reference : 'QR-0000',
    carId: raw.carId,
    carName: typeof raw.carName === 'string' ? raw.carName : matchedCar?.name ?? 'Vehicle',
    carCategory:
      typeof raw.carCategory === 'string'
        ? (raw.carCategory as CarCategory)
        : matchedCar?.category ?? 'Economy',
    carImage: typeof raw.carImage === 'string' ? raw.carImage : matchedCar?.image ?? '',
    transmission:
      raw.transmission === 'Manual' || raw.transmission === 'Automatic'
        ? raw.transmission
        : matchedCar?.transmission ?? 'Automatic',
    seats: typeof raw.seats === 'number' ? raw.seats : matchedCar?.seats ?? 5,
    fuelType:
      typeof raw.fuelType === 'string'
        ? (raw.fuelType as FuelType)
        : matchedCar?.fuelType ?? 'Petrol',
    dailyPrice,
    pickupLocation:
      typeof raw.pickupLocation === 'string' ? raw.pickupLocation : PICKUP_LOCATIONS[0],
    pickupDate: typeof raw.pickupDate === 'string' ? raw.pickupDate : '',
    dropoffDate: typeof raw.dropoffDate === 'string' ? raw.dropoffDate : '',
    totalDays,
    addonIds: Array.isArray(raw.addonIds) ? (raw.addonIds as string[]) : [],
    addonLabels: Array.isArray(raw.addonLabels) ? (raw.addonLabels as string[]) : [],
    addonsTotal,
    baseTotal,
    totalPrice,
    customerName: typeof raw.customerName === 'string' ? raw.customerName : '',
    customerPhone: typeof raw.customerPhone === 'string' ? raw.customerPhone : '',
    customerEmail: typeof raw.customerEmail === 'string' ? raw.customerEmail : undefined,
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
  };
}

function loadStoredBookings(): Booking[] {
  try {
    const raw = localStorage.getItem(BOOKINGS_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item) => normalizeStoredBooking(item as Record<string, unknown>))
      .filter((item): item is Booking => item !== null);
  } catch {
    return [];
  }
}

function loadStoredFavorites(): string[] {
  try {
    const raw = localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is string => typeof id === 'string');
  } catch {
    return [];
  }
}

function loadInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Ignore storage read issues
  }
  if (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  ) {
    return 'dark';
  }
  return 'light';
}

function generateBookingReference(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `QR-${num}`;
}

interface MediaImageProps {
  src: string;
  alt: string;
  fallbackLabel: string;
  className?: string;
}

function MediaImage({ src, alt, fallbackLabel, className = '' }: MediaImageProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-slate-200 to-slate-300 text-slate-600 dark:from-slate-800 dark:to-slate-900 dark:text-slate-400 ${className}`}
        role="img"
        aria-label={alt}
      >
        <CarIcon className="h-8 w-8 opacity-70" strokeWidth={1.5} />
        <span className="mt-2 px-3 text-center text-xs font-medium">{fallbackLabel}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}

interface BookingModalProps {
  car: Car;
  onClose: () => void;
  onConfirm: (booking: Booking) => void;
  onGoToBookings: () => void;
  onCopyText: (value: string, label: string) => void;
}

function BookingModal({
  car,
  onClose,
  onConfirm,
  onGoToBookings,
  onCopyText,
}: BookingModalProps) {
  const today = useMemo(() => formatLocalDateInput(new Date()), []);
  const defaultPickup = useMemo(() => addDays(today, 1), [today]);
  const defaultDropoff = useMemo(() => addDays(today, 4), [today]);

  const [pickupLocation, setPickupLocation] = useState(PICKUP_LOCATIONS[0]);
  const [pickupDate, setPickupDate] = useState(defaultPickup);
  const [dropoffDate, setDropoffDate] = useState(defaultDropoff);
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [errors, setErrors] = useState<{
    dates?: string;
    name?: string;
    phone?: string;
    email?: string;
  }>({});
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);

  const nameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  const totalDays = calculateRentalDays(pickupDate, dropoffDate);
  const validDayCount = totalDays > 0 ? totalDays : 0;
  const selectedAddons = useMemo(
    () => RENTAL_ADDONS.filter((addon) => selectedAddonIds.includes(addon.id)),
    [selectedAddonIds],
  );
  const addonsPerDay = selectedAddons.reduce((sum, addon) => sum + addon.pricePerDay, 0);
  const baseTotal = validDayCount * car.dailyPrice;
  const addonsTotal = validDayCount * addonsPerDay;
  const totalPrice = baseTotal + addonsTotal;

  const toggleAddon = (id: string) => {
    setSelectedAddonIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handlePickupChange = (nextPickup: string) => {
    setPickupDate(nextPickup);
    if (nextPickup && dropoffDate && calculateRentalDays(nextPickup, dropoffDate) < 1) {
      setDropoffDate(addDays(nextPickup, 1));
    }
    setErrors((prev) => ({ ...prev, dates: undefined }));
  };

  const handleDropoffChange = (nextDropoff: string) => {
    setDropoffDate(nextDropoff);
    setErrors((prev) => ({ ...prev, dates: undefined }));
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    const nextErrors: {
      dates?: string;
      name?: string;
      phone?: string;
      email?: string;
    } = {};

    if (!pickupDate || !dropoffDate || pickupDate < today) {
      nextErrors.dates = 'Select valid upcoming pick-up and drop-off dates.';
    } else if (totalDays < 1) {
      nextErrors.dates = 'Drop-off date must be at least 1 day after pick-up.';
    }

    const trimmedName = customerName.trim();
    if (trimmedName.length < 2) {
      nextErrors.name = 'Enter your full name to continue.';
    }

    const digitsOnly = customerPhone.replace(/\D/g, '');
    if (digitsOnly.length < 7) {
      nextErrors.phone = 'Enter a valid phone number (at least 7 digits).';
    }

    const trimmedEmail = customerEmail.trim();
    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextErrors.email = 'Enter a valid email address or leave this field blank.';
    }

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      if (nextErrors.name && !nextErrors.dates) {
        nameInputRef.current?.focus();
      }
      return;
    }

    const booking: Booking = {
      id: `${car.id}-${Date.now()}`,
      reference: generateBookingReference(),
      carId: car.id,
      carName: car.name,
      carCategory: car.category,
      carImage: car.image,
      transmission: car.transmission,
      seats: car.seats,
      fuelType: car.fuelType,
      dailyPrice: car.dailyPrice,
      pickupLocation,
      pickupDate,
      dropoffDate,
      totalDays,
      addonIds: selectedAddons.map((addon) => addon.id),
      addonLabels: selectedAddons.map((addon) => addon.label),
      addonsTotal,
      baseTotal,
      totalPrice,
      customerName: trimmedName,
      customerPhone: customerPhone.trim(),
      customerEmail: trimmedEmail || undefined,
      createdAt: new Date().toISOString(),
    };

    onConfirm(booking);
    setConfirmedBooking(booking);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="relative max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-t-2xl border border-slate-200 bg-white text-slate-900 shadow-[0_24px_64px_-16px_rgba(15,23,42,0.35)] sm:rounded-2xl dark:border-slate-800 dark:bg-[#161922] dark:text-slate-100">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white/95 px-6 py-4 backdrop-blur-sm dark:border-slate-800 dark:bg-[#161922]/95">
          <div>
            <h2
              id="booking-modal-title"
              className="font-display text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100"
            >
              {confirmedBooking ? 'Reservation confirmed' : `Book ${car.name}`}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {confirmedBooking
                ? `Reference ${confirmedBooking.reference} · Saved locally`
                : `${car.category} · ${car.year} · ${car.transmission} · ${car.seats} seats · ${formatCurrency(car.dailyPrice)}/day`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking dialog"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {confirmedBooking ? (
          <div className="p-6 sm:p-8">
            <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div className="flex-1">
                <h3 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
                  Your {confirmedBooking.carName} is reserved
                </h3>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Your trip is saved in this browser and the vehicle is now marked as booked across the dashboard and catalog.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onCopyText(confirmedBooking.reference, 'Booking reference copied')
                }
                className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Copy className="h-3.5 w-3.5" />
                Copy {confirmedBooking.reference}
              </button>
            </div>

            <div className="mt-6 grid gap-5 rounded-xl bg-slate-50 p-5 text-sm sm:grid-cols-2 dark:bg-[#0E1015]">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Pick-up branch</p>
                <p className="mt-1 font-medium text-slate-900 dark:text-slate-100">
                  {confirmedBooking.pickupLocation}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Trip dates</p>
                <p className="mt-1 font-medium text-slate-900 tabular-nums dark:text-slate-100">
                  {formatDisplayDate(confirmedBooking.pickupDate)} — {formatDisplayDate(confirmedBooking.dropoffDate)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Driver</p>
                <p className="mt-1 font-medium text-slate-900 dark:text-slate-100">
                  {confirmedBooking.customerName} · {confirmedBooking.customerPhone}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Total rental</p>
                <p className="mt-1 font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                  {confirmedBooking.totalDays} {confirmedBooking.totalDays === 1 ? 'day' : 'days'} · {formatCurrency(confirmedBooking.totalPrice)}
                </p>
              </div>
              {confirmedBooking.addonLabels.length > 0 && (
                <div className="sm:col-span-2">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Included add-ons</p>
                  <p className="mt-1 font-medium text-slate-900 dark:text-slate-100">
                    {confirmedBooking.addonLabels.join(' · ')}
                  </p>
                </div>
              )}
            </div>

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] whitespace-nowrap rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Continue browsing
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onGoToBookings();
                }}
                className="min-h-[44px] whitespace-nowrap rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
              >
                View My Bookings
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="grid gap-6 p-6 md:grid-cols-12 md:gap-8">
            {/* Left Vehicle Summary & Price Calculator */}
            <div className="md:col-span-5">
              <div className="aspect-[4/3] w-full overflow-hidden rounded-xl bg-slate-100 dark:bg-slate-800">
                <MediaImage
                  src={car.image}
                  alt={car.imageAlt}
                  fallbackLabel={car.name}
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 tabular-nums dark:text-slate-400">
                <span>{car.transmission}</span>
                <span aria-hidden="true">·</span>
                <span>{car.seats} seats</span>
                <span aria-hidden="true">·</span>
                <span>{car.luggage} bags</span>
                <span aria-hidden="true">·</span>
                <span>{car.efficiency}</span>
              </div>

              <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {car.summary}
              </p>

              <div className="mt-3.5 text-xs text-slate-500 dark:text-slate-400">
                {car.features.join(' · ')}
              </div>

              {/* Itemized Price Calculator */}
              <div className="mt-5 rounded-xl bg-slate-50 p-4 dark:bg-[#0E1015]">
                <div className="flex items-center justify-between text-sm text-slate-600 dark:text-slate-400">
                  <span>Base rate</span>
                  <span className="font-medium text-slate-900 tabular-nums dark:text-slate-100">
                    {validDayCount > 0
                      ? `${formatCurrency(car.dailyPrice)} × ${validDayCount}d = ${formatCurrency(baseTotal)}`
                      : `${formatCurrency(car.dailyPrice)} / day`}
                  </span>
                </div>
                {addonsTotal > 0 && (
                  <div className="mt-2.5 flex items-center justify-between text-sm text-slate-600 dark:text-slate-400">
                    <span>Add-ons ({selectedAddons.length})</span>
                    <span className="font-medium text-slate-900 tabular-nums dark:text-slate-100">
                      +{formatCurrency(addonsTotal)}
                    </span>
                  </div>
                )}
                <div className="mt-2.5 flex items-center justify-between text-sm text-slate-600 dark:text-slate-400">
                  <span>Unlimited mileage</span>
                  <span className="font-medium text-emerald-700 dark:text-emerald-400">
                    Included
                  </span>
                </div>
                <div className="mt-3.5 border-t border-slate-200 pt-3.5 dark:border-slate-800">
                  <div className="flex items-baseline justify-between">
                    <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      Total price
                    </span>
                    <span className="font-display text-2xl font-bold text-slate-900 tabular-nums dark:text-slate-100">
                      {validDayCount > 0 ? formatCurrency(totalPrice) : '—'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Booking Form */}
            <div className="flex flex-col justify-between md:col-span-7">
              <div className="space-y-5">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Trip schedule & pickup
                  </h3>
                  <div className="mt-3 space-y-4">
                    <div>
                      <label
                        htmlFor="pickup-location"
                        className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400"
                      >
                        Pick-up branch
                      </label>
                      <div className="relative">
                        <MapPin className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <select
                          id="pickup-location"
                          value={pickupLocation}
                          onChange={(event) => setPickupLocation(event.target.value)}
                          className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white py-2 pr-3.5 pl-10 text-sm text-slate-900 transition-colors focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-[#0E1015] dark:text-slate-100 dark:focus:border-blue-500"
                        >
                          {PICKUP_LOCATIONS.map((location) => (
                            <option key={location} value={location}>
                              {location}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="pickup-date"
                          className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400"
                        >
                          Pick-up date
                        </label>
                        <input
                          id="pickup-date"
                          type="date"
                          min={today}
                          value={pickupDate}
                          onChange={(event) => handlePickupChange(event.target.value)}
                          className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 tabular-nums transition-colors focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-[#0E1015] dark:text-slate-100 dark:focus:border-blue-500"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="dropoff-date"
                          className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400"
                        >
                          Drop-off date
                        </label>
                        <input
                          id="dropoff-date"
                          type="date"
                          min={pickupDate ? addDays(pickupDate, 1) : addDays(today, 1)}
                          value={dropoffDate}
                          onChange={(event) => handleDropoffChange(event.target.value)}
                          className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 tabular-nums transition-colors focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-[#0E1015] dark:text-slate-100 dark:focus:border-blue-500"
                        />
                      </div>
                    </div>
                  </div>
                  {errors.dates && (
                    <p className="mt-2 text-xs font-medium text-red-600 dark:text-red-400">
                      {errors.dates}
                    </p>
                  )}
                </div>

                {/* Optional Daily Add-ons */}
                <div className="border-t border-slate-200 pt-5 dark:border-slate-800">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Optional extras
                  </h3>
                  <div className="mt-3 space-y-2">
                    {RENTAL_ADDONS.map((addon) => {
                      const checked = selectedAddonIds.includes(addon.id);
                      return (
                        <label
                          key={addon.id}
                          className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 transition-colors ${
                            checked
                              ? 'border-blue-600 bg-blue-50/70 dark:border-blue-500 dark:bg-blue-950/35'
                              : 'border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-[#0E1015]'
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleAddon(addon.id)}
                              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                            />
                            <div>
                              <span className="block text-sm font-medium text-slate-900 dark:text-slate-100">
                                {addon.label}
                              </span>
                              <span className="block text-xs text-slate-500 dark:text-slate-400">
                                {addon.description}
                              </span>
                            </div>
                          </div>
                          <span className="shrink-0 text-xs font-semibold text-slate-700 tabular-nums dark:text-slate-300">
                            +{formatCurrency(addon.pricePerDay)}/day
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* Driver Contact */}
                <div className="border-t border-slate-200 pt-5 dark:border-slate-800">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Driver contact details
                  </h3>
                  <div className="mt-3 grid gap-4 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label
                        htmlFor="customer-name"
                        className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400"
                      >
                        Full name
                      </label>
                      <div className="relative">
                        <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          ref={nameInputRef}
                          id="customer-name"
                          type="text"
                          placeholder="e.g. Jordan Ellis"
                          value={customerName}
                          onChange={(event) => {
                            setCustomerName(event.target.value);
                            setErrors((prev) => ({ ...prev, name: undefined }));
                          }}
                          className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white py-2 pr-3.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-[#0E1015] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-500"
                        />
                      </div>
                      {errors.name && (
                        <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
                          {errors.name}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="customer-phone"
                        className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400"
                      >
                        Phone number
                      </label>
                      <div className="relative">
                        <Phone className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          id="customer-phone"
                          type="tel"
                          placeholder="+1 (555) 234-8901"
                          value={customerPhone}
                          onChange={(event) => {
                            setCustomerPhone(event.target.value);
                            setErrors((prev) => ({ ...prev, phone: undefined }));
                          }}
                          className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white py-2 pr-3.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 tabular-nums transition-colors focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-[#0E1015] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-500"
                        />
                      </div>
                      {errors.phone && (
                        <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
                          {errors.phone}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="customer-email"
                        className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400"
                      >
                        Email (optional)
                      </label>
                      <div className="relative">
                        <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          id="customer-email"
                          type="email"
                          placeholder="name@example.com"
                          value={customerEmail}
                          onChange={(event) => {
                            setCustomerEmail(event.target.value);
                            setErrors((prev) => ({ ...prev, email: undefined }));
                          }}
                          className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white py-2 pr-3.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-[#0E1015] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-500"
                        />
                      </div>
                      {errors.email && (
                        <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
                          {errors.email}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex flex-col-reverse gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:justify-end dark:border-slate-800">
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[44px] whitespace-nowrap rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] whitespace-nowrap rounded-lg bg-blue-700 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
                >
                  {validDayCount > 0
                    ? `Confirm booking · ${formatCurrency(totalPrice)}`
                    : 'Confirm booking'}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

const DEFAULT_FILTERS: FilterState = {
  searchQuery: '',
  category: 'All',
  transmission: 'All',
  fuelType: 'All',
  availability: 'all',
  favoritesOnly: false,
  sortBy: 'recommended',
  maxPrice: SLIDER_MAX_PRICE,
};

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [theme, setTheme] = useState<ThemeMode>(loadInitialTheme);
  const [bookings, setBookings] = useState<Booking[]>(loadStoredBookings);
  const [favoriteIds, setFavoriteIds] = useState<string[]>(loadStoredFavorites);
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [bookingSearch, setBookingSearch] = useState('');
  const [dashboardTableTab, setDashboardTableTab] = useState<'bookings' | 'fleet'>('fleet');
  const [selectedCar, setSelectedCar] = useState<Car | null>(null);
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [highlightedBookingId, setHighlightedBookingId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(BOOKINGS_STORAGE_KEY, JSON.stringify(bookings));
    } catch {
      // Ignore storage errors
    }
  }, [bookings]);

  useEffect(() => {
    try {
      localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favoriteIds));
    } catch {
      // Ignore storage errors
    }
  }, [favoriteIds]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3600);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    if (!highlightedBookingId) return;
    const timer = window.setTimeout(() => setHighlightedBookingId(null), 2400);
    return () => window.clearTimeout(timer);
  }, [highlightedBookingId]);

  const bookingsByCarId = useMemo(() => {
    const map = new Map<string, Booking>();
    for (const booking of bookings) {
      map.set(booking.carId, booking);
    }
    return map;
  }, [bookings]);

  const filteredCars = useMemo(() => {
    const query = filters.searchQuery.trim().toLowerCase();
    const matches = CARS.filter((car) => {
      if (query) {
        const haystack = `${car.name} ${car.category} ${car.transmission} ${car.fuelType} ${car.features.join(' ')}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      if (filters.category !== 'All' && car.category !== filters.category) {
        return false;
      }
      if (
        filters.transmission !== 'All' &&
        car.transmission !== filters.transmission
      ) {
        return false;
      }
      if (filters.fuelType !== 'All' && car.fuelType !== filters.fuelType) {
        return false;
      }
      if (filters.availability === 'available' && bookingsByCarId.has(car.id)) {
        return false;
      }
      if (filters.favoritesOnly && !favoriteIds.includes(car.id)) {
        return false;
      }
      if (car.dailyPrice > filters.maxPrice) {
        return false;
      }
      return true;
    });

    return [...matches].sort((a, b) => {
      switch (filters.sortBy) {
        case 'price-asc':
          return a.dailyPrice - b.dailyPrice;
        case 'price-desc':
          return b.dailyPrice - a.dailyPrice;
        case 'seats-desc':
          return b.seats - a.seats || a.dailyPrice - b.dailyPrice;
        case 'year-desc':
          return b.year - a.year || a.dailyPrice - b.dailyPrice;
        default:
          return Number(Boolean(b.popular)) - Number(Boolean(a.popular)) || a.dailyPrice - b.dailyPrice;
      }
    });
  }, [filters, bookingsByCarId, favoriteIds]);

  const filteredBookings = useMemo(() => {
    const query = bookingSearch.trim().toLowerCase();
    if (!query) return bookings;
    return bookings.filter((booking) => {
      const haystack = `${booking.reference} ${booking.carName} ${booking.customerName} ${booking.pickupLocation} ${booking.carCategory}`.toLowerCase();
      return haystack.includes(query);
    });
  }, [bookings, bookingSearch]);

  const hasActiveFilters =
    filters.searchQuery.trim() !== '' ||
    filters.category !== 'All' ||
    filters.transmission !== 'All' ||
    filters.fuelType !== 'All' ||
    filters.availability !== 'all' ||
    filters.favoritesOnly ||
    filters.maxPrice < SLIDER_MAX_PRICE;

  const availableCount = CARS.length - bookingsByCarId.size;
  const availablePct = Math.round((availableCount / CARS.length) * 100);
  const averageDailyRate = Math.round(
    CARS.reduce((sum, car) => sum + car.dailyPrice, 0) / CARS.length,
  );
  const totalBookingsValue = useMemo(
    () => bookings.reduce((sum, booking) => sum + booking.totalPrice, 0),
    [bookings],
  );
  const totalBookedDays = useMemo(
    () => bookings.reduce((sum, booking) => sum + booking.totalDays, 0),
    [bookings],
  );

  const categoryBreakdown = useMemo(() => {
    const categories: CarCategory[] = ['Economy', 'SUV', 'Luxury', 'Van'];
    return categories.map((category) => {
      const carsInCategory = CARS.filter((car) => car.category === category);
      const bookedInCategory = carsInCategory.filter((car) => bookingsByCarId.has(car.id)).length;
      const availableInCategory = carsInCategory.length - bookedInCategory;
      const avgPrice = Math.round(
        carsInCategory.reduce((sum, car) => sum + car.dailyPrice, 0) / carsInCategory.length,
      );
      return {
        category,
        total: carsInCategory.length,
        available: availableInCategory,
        booked: bookedInCategory,
        avgPrice,
        readyPct: Math.round((availableInCategory / carsInCategory.length) * 100),
      };
    });
  }, [bookingsByCarId]);

  const featuredCars = useMemo(() => {
    const popular = CARS.filter((car) => car.popular);
    return popular.slice(0, 4);
  }, []);

  const firstAvailableCar = useMemo(
    () => CARS.find((car) => !bookingsByCarId.has(car.id)) ?? null,
    [bookingsByCarId],
  );

  const navigateCatalogWithFilter = (partial: Partial<FilterState>) => {
    setFilters({ ...DEFAULT_FILTERS, ...partial });
    setActiveTab('catalog');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleFavorite = (carId: string, carName: string) => {
    setFavoriteIds((prev) => {
      const exists = prev.includes(carId);
      setToastMessage(
        exists ? `Removed ${carName} from saved` : `Saved ${carName} to favorites`,
      );
      return exists ? prev.filter((id) => id !== carId) : [...prev, carId];
    });
  };

  const handleConfirmBooking = (booking: Booking) => {
    setBookings((prev) => [booking, ...prev.filter((item) => item.carId !== booking.carId)]);
    setDashboardTableTab('bookings');
    setToastMessage(`Booked ${booking.carName} (${booking.reference})`);
  };

  const handleCancelBooking = (booking: Booking) => {
    setBookings((prev) => prev.filter((item) => item.id !== booking.id));
    setConfirmCancelId(null);
    setToastMessage(`Cancelled reservation for ${booking.carName}`);
  };

  const handleOpenBookedCar = (booking: Booking) => {
    setActiveTab('bookings');
    setHighlightedBookingId(booking.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCopyText = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setToastMessage(label);
    } catch {
      setToastMessage(`Reference: ${value}`);
    }
  };

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F6F7F9] text-slate-900 dark:bg-[#0E1015] dark:text-slate-100">
      {/* Top Bar — clean 3-zone contract */}
      <header className="sticky top-0 z-30 border-b border-slate-200/85 bg-[#F6F7F9]/90 backdrop-blur-md dark:border-slate-800/85 dark:bg-[#0E1015]/90">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:gap-8 sm:px-6 lg:px-8">
          {/* Zone 1: Single-line wordmark */}
          <button
            type="button"
            onClick={() => {
              setActiveTab('dashboard');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="font-display shrink-0 whitespace-nowrap text-xl font-bold tracking-tight text-slate-900 transition-opacity hover:opacity-80 dark:text-slate-100"
          >
            QuickRide
          </button>

          {/* Zone 2: Clean single-line navigation links */}
          <nav
            aria-label="Primary"
            className="flex h-full items-center gap-4 sm:gap-8"
          >
            <button
              type="button"
              onClick={() => {
                setActiveTab('dashboard');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`relative flex h-full shrink-0 items-center whitespace-nowrap text-sm font-medium transition-colors ${
                activeTab === 'dashboard'
                  ? 'text-slate-900 dark:text-slate-100'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              Dashboard
              {activeTab === 'dashboard' && (
                <span className="absolute right-0 bottom-0 left-0 h-0.5 bg-blue-700 dark:bg-blue-500" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('catalog');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`relative flex h-full shrink-0 items-center whitespace-nowrap text-sm font-medium transition-colors ${
                activeTab === 'catalog'
                  ? 'text-slate-900 dark:text-slate-100'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              Browse Cars
              {activeTab === 'catalog' && (
                <span className="absolute right-0 bottom-0 left-0 h-0.5 bg-blue-700 dark:bg-blue-500" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('bookings');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`relative flex h-full shrink-0 items-center whitespace-nowrap text-sm font-medium transition-colors ${
                activeTab === 'bookings'
                  ? 'text-slate-900 dark:text-slate-100'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              <span>My Bookings</span>
              {bookings.length > 0 && (
                <span className="ml-1.5 text-xs font-semibold text-blue-700 tabular-nums dark:text-blue-400">
                  ({bookings.length})
                </span>
              )}
              {activeTab === 'bookings' && (
                <span className="absolute right-0 bottom-0 left-0 h-0.5 bg-blue-700 dark:bg-blue-500" />
              )}
            </button>
          </nav>

          {/* Zone 3: Theme toggle */}
          <div className="flex shrink-0 items-center">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:border-slate-800 dark:bg-[#161922] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            >
              {theme === 'dark' ? (
                <Sun className="h-[18px] w-[18px]" />
              ) : (
                <Moon className="h-[18px] w-[18px]" />
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-7 sm:px-6 sm:py-9 lg:px-8">
        {activeTab === 'dashboard' && (
          <div className="space-y-8">
            {/* Showroom Hero Banner */}
            <section className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 dark:border-slate-800">
              <div className="relative min-h-[280px] sm:min-h-[340px]">
                <MediaImage
                  src={HERO_SHOWROOM_IMAGE}
                  alt="QuickRide flagship sunlit concrete car rental showroom"
                  fallbackLabel="QuickRide Showroom"
                  className="absolute inset-0 h-full w-full object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/60 to-slate-950/20" />
                <div className="relative z-10 flex min-h-[280px] flex-col justify-end p-6 sm:min-h-[340px] sm:p-10">
                  <div className="max-w-xl">
                    <p className="text-xs font-medium text-slate-200">
                      QuickRide Fleet Overview · {PICKUP_LOCATIONS.length} pickup branches
                    </p>
                    <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-[2.75rem] lg:leading-[1.12]">
                      Modern rentals, ready when you are.
                    </h1>
                    <p className="mt-3 max-w-lg text-sm leading-relaxed text-slate-200 sm:text-base">
                      Track live fleet availability, compare daily rates across eight maintained vehicles, and manage your reservations in one place.
                    </p>
                    <div className="mt-6 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => navigateCatalogWithFilter({})}
                        className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500"
                      >
                        Browse all {CARS.length} cars
                        <ArrowRight className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (bookings.length > 0) {
                            setActiveTab('bookings');
                          } else if (firstAvailableCar) {
                            setSelectedCar(firstAvailableCar);
                          }
                        }}
                        className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-lg border border-white/30 bg-white/10 px-5 py-2.5 text-sm font-medium text-white backdrop-blur-sm transition-colors hover:bg-white/20"
                      >
                        {bookings.length > 0
                          ? `Manage bookings (${bookings.length})`
                          : 'Quick book a car'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Full-Width 4-Column KPI Strip */}
            <section
              aria-label="Fleet summary metrics"
              className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
            >
              <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#161922]">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Total fleet
                </p>
                <p className="mt-2 font-display text-3xl font-bold text-slate-900 tabular-nums dark:text-slate-100">
                  {CARS.length}
                </p>
                <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                  4 categories · Hybrid, Electric, Petrol, Diesel
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#161922]">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Available now
                </p>
                <p className="mt-2 font-display text-3xl font-bold text-slate-900 tabular-nums dark:text-slate-100">
                  {availableCount}
                </p>
                <p className="mt-1.5 text-xs text-emerald-700 tabular-nums dark:text-emerald-400">
                  {availablePct}% of fleet ready to book
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#161922]">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Active bookings
                </p>
                <p className="mt-2 font-display text-3xl font-bold text-slate-900 tabular-nums dark:text-slate-100">
                  {bookings.length}
                </p>
                <p className="mt-1.5 text-xs text-slate-500 tabular-nums dark:text-slate-400">
                  {totalBookedDays} {totalBookedDays === 1 ? 'rental day' : 'rental days'} reserved
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#161922]">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Booked revenue
                </p>
                <p className="mt-2 font-display text-3xl font-bold text-slate-900 tabular-nums dark:text-slate-100">
                  {formatCurrency(totalBookingsValue)}
                </p>
                <p className="mt-1.5 text-xs text-slate-500 tabular-nums dark:text-slate-400">
                  Fleet average {formatCurrency(averageDailyRate)}/day
                </p>
              </div>
            </section>

            {/* Balanced 2-Column Middle Section */}
            <section className="grid items-stretch gap-6 lg:grid-cols-12">
              {/* Fleet Availability by Category */}
              <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7 dark:border-slate-800 dark:bg-[#161922]">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                      Availability by category
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      Select any vehicle class to filter the catalog directly.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigateCatalogWithFilter({ availability: 'available' })}
                    className="shrink-0 whitespace-nowrap text-xs font-medium text-blue-700 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                  >
                    Available only
                  </button>
                </div>

                <div className="mt-6 flex-1 space-y-5">
                  {categoryBreakdown.map((item) => (
                    <button
                      key={item.category}
                      type="button"
                      onClick={() => navigateCatalogWithFilter({ category: item.category })}
                      className="group block w-full text-left"
                    >
                      <div className="flex items-baseline justify-between gap-3 text-sm">
                        <span className="font-medium text-slate-900 transition-colors group-hover:text-blue-700 dark:text-slate-100 dark:group-hover:text-blue-400">
                          {item.category}
                        </span>
                        <span className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                          <strong className="font-semibold text-slate-900 dark:text-slate-100">
                            {item.available}/{item.total}
                          </strong>{' '}
                          available · Avg {formatCurrency(item.avgPrice)}/day
                        </span>
                      </div>
                      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className="h-full rounded-full bg-blue-700 transition-all duration-300 group-hover:bg-blue-600 dark:bg-blue-500"
                          style={{ width: `${item.readyPct}%` }}
                        />
                      </div>
                    </button>
                  ))}
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <span>All vehicles include unlimited mileage and standard coverage.</span>
                  <span className="tabular-nums">
                    From {formatCurrency(MIN_DAILY_PRICE)} to {formatCurrency(MAX_DAILY_PRICE)}/day
                  </span>
                </div>
              </div>

              {/* Express Handover Photo Card */}
              <div className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white lg:col-span-5 dark:border-slate-800 dark:bg-[#161922]">
                <div className="aspect-[16/9] w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
                  <MediaImage
                    src={KEYS_HANDOVER_IMAGE}
                    alt="Car key fob on a sunlit concrete pickup counter"
                    fallbackLabel="Express Pickup"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                    Fast branch pickup
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    Reserve online, choose from four convenient city and airport branches, and add child seats, extra drivers, or full coverage when you book.
                  </p>

                  <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-xs text-slate-600 dark:text-slate-400">
                    {PICKUP_LOCATIONS.map((branch) => (
                      <div key={branch} className="flex items-center gap-1.5 truncate">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-blue-700 dark:text-blue-400" />
                        <span className="truncate">{branch}</span>
                      </div>
                    ))}
                  </div>

                  <div className="mt-auto pt-5">
                    <button
                      type="button"
                      onClick={() => {
                        if (firstAvailableCar) {
                          setSelectedCar(firstAvailableCar);
                        } else {
                          setActiveTab('bookings');
                        }
                      }}
                      className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500"
                    >
                      {firstAvailableCar
                        ? `Book ${firstAvailableCar.name}`
                        : 'All cars booked — view trips'}
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* Featured Vehicles Visual Strip */}
            <section>
              <div className="flex items-end justify-between gap-4">
                <div>
                  <h2 className="font-display text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                    Popular picks
                  </h2>
                  <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                    Top-requested hybrid, electric, SUV, and executive vehicles.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigateCatalogWithFilter({})}
                  className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-sm font-medium text-blue-700 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                >
                  View all {CARS.length}
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {featuredCars.map((car) => {
                  const existingBooking = bookingsByCarId.get(car.id);
                  const isBooked = Boolean(existingBooking);

                  return (
                    <article
                      key={car.id}
                      onClick={() => {
                        if (existingBooking) {
                          handleOpenBookedCar(existingBooking);
                        } else {
                          setSelectedCar(car);
                        }
                      }}
                      className="group flex h-full cursor-pointer flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-transform duration-200 hover:-translate-y-0.5 hover:border-slate-300 dark:border-slate-800 dark:bg-[#161922] dark:hover:border-slate-700"
                    >
                      <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
                        <MediaImage
                          src={car.image}
                          alt={car.imageAlt}
                          fallbackLabel={car.name}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      </div>
                      <div className="flex flex-1 flex-col p-4">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="text-slate-500 dark:text-slate-400">
                            {car.category} · {car.fuelType}
                          </span>
                          <span
                            className={`font-medium ${
                              isBooked
                                ? 'text-amber-700 dark:text-amber-400'
                                : 'text-emerald-700 dark:text-emerald-400'
                            }`}
                          >
                            {isBooked ? 'Booked' : 'Available'}
                          </span>
                        </div>
                        <h3 className="mt-1.5 font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                          {car.name}
                        </h3>
                        <p className="mt-1 text-xs text-slate-500 tabular-nums dark:text-slate-400">
                          {car.transmission} · {car.seats} seats · {car.efficiency}
                        </p>
                        <div className="mt-auto pt-4">
                          <div className="flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
                            <span className="text-sm font-bold text-slate-900 tabular-nums dark:text-slate-100">
                              {formatCurrency(car.dailyPrice)}
                              <span className="ml-0.5 text-xs font-normal text-slate-500 dark:text-slate-400">
                                /day
                              </span>
                            </span>
                            <span className="inline-flex items-center gap-0.5 text-xs font-medium text-blue-700 dark:text-blue-400">
                              {isBooked ? 'View' : 'Book'}
                              <ArrowUpRight className="h-3.5 w-3.5" />
                            </span>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>

            {/* Editorial Driving Collections */}
            <section className="grid gap-6 md:grid-cols-2">
              <button
                type="button"
                onClick={() => navigateCatalogWithFilter({ category: 'Luxury' })}
                className="group relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 text-left dark:border-slate-800"
              >
                <MediaImage
                  src={COASTAL_DRIVE_IMAGE}
                  alt="Silver touring sedan driving along a sunlit coastal highway"
                  fallbackLabel="Coastal Touring"
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/30 to-transparent" />
                <div className="relative z-10 flex h-full flex-col justify-end p-6 sm:p-7">
                  <p className="text-xs font-medium text-slate-200">
                    Coastal Touring Collection
                  </p>
                  <h3 className="mt-1 font-display text-2xl font-bold text-white">
                    Quiet sedans & electric range
                  </h3>
                  <p className="mt-1.5 inline-flex items-center gap-1.5 text-sm font-medium text-white">
                    Explore Luxury cars
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => navigateCatalogWithFilter({ category: 'SUV' })}
                className="group relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 text-left dark:border-slate-800"
              >
                <MediaImage
                  src={MOUNTAIN_ESCAPE_IMAGE}
                  alt="Modern dark SUV parked on a scenic alpine mountain pass"
                  fallbackLabel="Mountain Escape"
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/30 to-transparent" />
                <div className="relative z-10 flex h-full flex-col justify-end p-6 sm:p-7">
                  <p className="text-xs font-medium text-slate-200">
                    Weekend Escape Collection
                  </p>
                  <h3 className="mt-1 font-display text-2xl font-bold text-white">
                    All-weather SUVs & extra cargo
                  </h3>
                  <p className="mt-1.5 inline-flex items-center gap-1.5 text-sm font-medium text-white">
                    Explore SUV fleet
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </p>
                </div>
              </button>
            </section>

            {/* Tabbed Fleet Status & Recent Bookings Table */}
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#161922]">
              <div className="flex flex-col gap-3 border-b border-slate-200 px-6 py-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
                <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-[#0E1015]">
                  <button
                    type="button"
                    onClick={() => setDashboardTableTab('fleet')}
                    className={`min-h-[34px] whitespace-nowrap rounded-md px-3.5 text-xs font-medium transition-colors ${
                      dashboardTableTab === 'fleet'
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-[#1E2330] dark:text-slate-100'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                    }`}
                  >
                    Fleet status ({CARS.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setDashboardTableTab('bookings')}
                    className={`min-h-[34px] whitespace-nowrap rounded-md px-3.5 text-xs font-medium transition-colors ${
                      dashboardTableTab === 'bookings'
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-[#1E2330] dark:text-slate-100'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                    }`}
                  >
                    Recent bookings ({bookings.length})
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setActiveTab(dashboardTableTab === 'fleet' ? 'catalog' : 'bookings')
                  }
                  className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs font-medium text-blue-700 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                >
                  Open full view
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>

              {dashboardTableTab === 'fleet' ? (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 text-xs font-medium text-slate-500 dark:border-slate-800 dark:text-slate-400">
                        <th className="px-6 py-3 font-medium">Vehicle</th>
                        <th className="px-4 py-3 font-medium">Class</th>
                        <th className="px-4 py-3 font-medium">Specs</th>
                        <th className="px-4 py-3 font-medium">Status</th>
                        <th className="px-4 py-3 text-right font-medium">Daily rate</th>
                        <th className="px-6 py-3 text-right font-medium">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {CARS.map((car) => {
                        const existingBooking = bookingsByCarId.get(car.id);
                        const isBooked = Boolean(existingBooking);

                        return (
                          <tr
                            key={car.id}
                            className="transition-colors hover:bg-slate-50 dark:hover:bg-[#1B1F2A]"
                          >
                            <td className="px-6 py-3">
                              <div className="flex items-center gap-3">
                                <div className="h-10 w-14 shrink-0 overflow-hidden rounded-md bg-slate-100 dark:bg-slate-800">
                                  <MediaImage
                                    src={car.image}
                                    alt={car.imageAlt}
                                    fallbackLabel={car.name}
                                    className="h-full w-full object-cover"
                                  />
                                </div>
                                <div>
                                  <p className="font-medium text-slate-900 dark:text-slate-100">
                                    {car.name}
                                  </p>
                                  <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                                    {car.year} · {car.efficiency}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-400">
                              {car.category}
                            </td>
                            <td className="px-4 py-3 text-xs text-slate-600 tabular-nums dark:text-slate-400">
                              {car.transmission} · {car.seats} seats · {car.fuelType}
                            </td>
                            <td className="px-4 py-3">
                              {isBooked ? (
                                <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                                  <Calendar className="h-3 w-3" />
                                  Booked
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                                  <Check className="h-3 w-3" />
                                  Available
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-right font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                              {formatCurrency(car.dailyPrice)}
                            </td>
                            <td className="px-6 py-3 text-right">
                              <button
                                type="button"
                                onClick={() => {
                                  if (existingBooking) {
                                    handleOpenBookedCar(existingBooking);
                                  } else {
                                    setSelectedCar(car);
                                  }
                                }}
                                className="whitespace-nowrap text-xs font-semibold text-blue-700 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                              >
                                {isBooked ? 'View booking' : 'Book now'}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : bookings.length === 0 ? (
                <div className="px-6 py-12 text-center">
                  <p className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                    No reservations saved yet
                  </p>
                  <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">
                    Once you book a vehicle, your confirmed trips and totals will appear here automatically.
                  </p>
                  <button
                    type="button"
                    onClick={() => navigateCatalogWithFilter({})}
                    className="mt-4 inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
                  >
                    Browse cars
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 text-xs font-medium text-slate-500 dark:border-slate-800 dark:text-slate-400">
                        <th className="px-6 py-3 font-medium">Vehicle</th>
                        <th className="px-4 py-3 font-medium">Driver</th>
                        <th className="px-4 py-3 font-medium">Branch</th>
                        <th className="px-4 py-3 font-medium">Dates</th>
                        <th className="px-4 py-3 text-right font-medium">Total</th>
                        <th className="px-6 py-3 text-right font-medium">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {bookings.map((booking) => (
                        <tr
                          key={booking.id}
                          className="transition-colors hover:bg-slate-50 dark:hover:bg-[#1B1F2A]"
                        >
                          <td className="px-6 py-3">
                            <div className="flex items-center gap-3">
                              <div className="h-10 w-14 shrink-0 overflow-hidden rounded-md bg-slate-100 dark:bg-slate-800">
                                <MediaImage
                                  src={booking.carImage}
                                  alt={`${booking.carName} thumbnail`}
                                  fallbackLabel={booking.carName}
                                  className="h-full w-full object-cover"
                                />
                              </div>
                              <div>
                                <p className="font-medium text-slate-900 dark:text-slate-100">
                                  {booking.carName}
                                </p>
                                <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                                  {booking.reference}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-700 dark:text-slate-300">
                            {booking.customerName}
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-400">
                            {booking.pickupLocation}
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-600 tabular-nums dark:text-slate-400">
                            {formatDisplayDate(booking.pickupDate)} — {formatDisplayDate(booking.dropoffDate)}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                            {formatCurrency(booking.totalPrice)}
                          </td>
                          <td className="px-6 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => handleOpenBookedCar(booking)}
                              className="whitespace-nowrap text-xs font-semibold text-blue-700 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                            >
                              Manage
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        )}

        {activeTab === 'catalog' && (
          <div>
            {/* Compact Showroom Header */}
            <section className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 dark:border-slate-800">
              <div className="relative flex min-h-[168px] flex-col justify-end p-6 sm:flex-row sm:items-end sm:justify-between sm:p-8">
                <MediaImage
                  src={HERO_SHOWROOM_IMAGE}
                  alt="QuickRide showroom vehicle lineup"
                  fallbackLabel="QuickRide Fleet"
                  className="absolute inset-0 h-full w-full object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/70 to-slate-950/40" />
                <div className="relative z-10 max-w-xl">
                  <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                    Browse our fleet
                  </h1>
                  <p className="mt-1.5 text-sm text-slate-200 sm:text-base">
                    Filter by class, transmission, fuel type, or daily budget across eight ready-to-drive vehicles.
                  </p>
                </div>
                <div className="relative z-10 mt-4 flex shrink-0 items-center gap-3 text-sm text-slate-200 tabular-nums sm:mt-0">
                  <span>
                    <strong className="font-semibold text-white">{availableCount}</strong> of {CARS.length} available
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>From {formatCurrency(MIN_DAILY_PRICE)}/day</span>
                </div>
              </div>
            </section>

            {/* Search & Multi-Criteria Filter Toolbar */}
            <section
              aria-label="Filter vehicles"
              className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-5 dark:border-slate-800 dark:bg-[#161922]"
            >
              <div className="grid gap-4 lg:grid-cols-12 lg:items-end">
                <div className="lg:col-span-4">
                  <label
                    htmlFor="car-search"
                    className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400"
                  >
                    Search model or feature
                  </label>
                  <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="car-search"
                      type="text"
                      value={filters.searchQuery}
                      onChange={(event) =>
                        setFilters((prev) => ({
                          ...prev,
                          searchQuery: event.target.value,
                        }))
                      }
                      placeholder="Tesla, SUV, AWD, CarPlay..."
                      className="min-h-[42px] w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pr-9 pl-10 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-[#0E1015] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-500 dark:focus:bg-[#0E1015]"
                    />
                    {filters.searchQuery && (
                      <button
                        type="button"
                        onClick={() =>
                          setFilters((prev) => ({ ...prev, searchQuery: '' }))
                        }
                        aria-label="Clear search"
                        className="absolute top-1/2 right-2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="lg:col-span-3">
                  <span className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">
                    Transmission
                  </span>
                  <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1 dark:bg-[#0E1015]">
                    {TRANSMISSIONS.map((option) => {
                      const active = filters.transmission === option;
                      return (
                        <button
                          key={option}
                          type="button"
                          onClick={() =>
                            setFilters((prev) => ({
                              ...prev,
                              transmission: option,
                            }))
                          }
                          className={`min-h-[34px] whitespace-nowrap rounded-md px-2 text-xs font-medium transition-colors ${
                            active
                              ? 'bg-white text-slate-900 shadow-xs dark:bg-[#1E2330] dark:text-slate-100'
                              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                          }`}
                        >
                          {option}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 lg:col-span-3">
                  <div>
                    <label
                      htmlFor="fuel-filter"
                      className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400"
                    >
                      Fuel type
                    </label>
                    <select
                      id="fuel-filter"
                      value={filters.fuelType}
                      onChange={(event) =>
                        setFilters((prev) => ({
                          ...prev,
                          fuelType: event.target.value as FuelType | 'All',
                        }))
                      }
                      className="min-h-[42px] w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-[#0E1015] dark:text-slate-100 dark:focus:border-blue-500"
                    >
                      {FUEL_TYPES.map((fuel) => (
                        <option key={fuel} value={fuel}>
                          {fuel === 'All' ? 'All fuels' : fuel}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="sort-cars"
                      className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400"
                    >
                      Sort by
                    </label>
                    <select
                      id="sort-cars"
                      value={filters.sortBy}
                      onChange={(event) =>
                        setFilters((prev) => ({
                          ...prev,
                          sortBy: event.target.value as SortOption,
                        }))
                      }
                      className="min-h-[42px] w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-[#0E1015] dark:text-slate-100 dark:focus:border-blue-500"
                    >
                      <option value="recommended">Recommended</option>
                      <option value="price-asc">Price: Low to high</option>
                      <option value="price-desc">Price: High to low</option>
                      <option value="seats-desc">Most seats</option>
                      <option value="year-desc">Newest year</option>
                    </select>
                  </div>
                </div>

                <div className="lg:col-span-2">
                  <div className="mb-2 flex items-center justify-between text-xs">
                    <label
                      htmlFor="max-price-slider"
                      className="font-medium text-slate-600 dark:text-slate-400"
                    >
                      Max price
                    </label>
                    <span className="font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                      {formatCurrency(filters.maxPrice)}/d
                    </span>
                  </div>
                  <div className="flex min-h-[42px] items-center">
                    <input
                      id="max-price-slider"
                      type="range"
                      min={SLIDER_MIN_PRICE}
                      max={SLIDER_MAX_PRICE}
                      step={5}
                      value={filters.maxPrice}
                      onChange={(event) =>
                        setFilters((prev) => ({
                          ...prev,
                          maxPrice: Number(event.target.value),
                        }))
                      }
                      className="price-slider"
                    />
                  </div>
                </div>
              </div>

              {/* Category chips + Available/Saved toggles */}
              <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-4 md:flex-row md:items-center md:justify-between dark:border-slate-800/80">
                <div className="flex flex-wrap items-center gap-1.5">
                  {CAR_CATEGORIES.map((category) => {
                    const active = filters.category === category;
                    return (
                      <button
                        key={category}
                        type="button"
                        onClick={() =>
                          setFilters((prev) => ({ ...prev, category }))
                        }
                        className={`min-h-[36px] shrink-0 whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors ${
                          active
                            ? 'bg-slate-900 text-white dark:bg-blue-600 dark:text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200/80 dark:bg-[#0E1015] dark:text-slate-300 dark:hover:bg-slate-800'
                        }`}
                      >
                        {category}
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() =>
                      setFilters((prev) => ({
                        ...prev,
                        availability:
                          prev.availability === 'available' ? 'all' : 'available',
                      }))
                    }
                    className={`min-h-[36px] shrink-0 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                      filters.availability === 'available'
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-800 dark:border-emerald-500 dark:bg-emerald-950/50 dark:text-emerald-300'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    Available only
                  </button>

                  {favoriteIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setFilters((prev) => ({
                          ...prev,
                          favoritesOnly: !prev.favoritesOnly,
                        }))
                      }
                      className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                        filters.favoritesOnly
                          ? 'border-rose-600 bg-rose-50 text-rose-700 dark:border-rose-500 dark:bg-rose-950/50 dark:text-rose-300'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Heart className="h-3.5 w-3.5" />
                      Saved ({favoriteIds.length})
                    </button>
                  )}
                </div>

                <div className="flex items-center justify-between gap-4 md:justify-end">
                  <span className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                    Showing {filteredCars.length} of {CARS.length} cars
                  </span>
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={() => setFilters(DEFAULT_FILTERS)}
                      className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-xs font-medium text-blue-700 transition-colors hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reset
                    </button>
                  )}
                </div>
              </div>
            </section>

            {/* Fleet Grid */}
            {filteredCars.length === 0 ? (
              <section className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center dark:border-slate-700 dark:bg-[#161922]">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                  <SlidersHorizontal className="h-5 w-5" />
                </div>
                <h2 className="mt-4 font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                  No cars match your filters
                </h2>
                <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600 dark:text-slate-400">
                  Try clearing your search term, raising the maximum daily price, or choosing another category or fuel type.
                </p>
                <button
                  type="button"
                  onClick={() => setFilters(DEFAULT_FILTERS)}
                  className="mt-6 inline-flex min-h-[42px] items-center gap-2 whitespace-nowrap rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
                >
                  <RotateCcw className="h-4 w-4" />
                  Reset all filters
                </button>
              </section>
            ) : (
              <section
                aria-label="Rental vehicles"
                className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
              >
                {filteredCars.map((car) => {
                  const existingBooking = bookingsByCarId.get(car.id);
                  const isBooked = Boolean(existingBooking);
                  const isFavorite = favoriteIds.includes(car.id);

                  return (
                    <article
                      key={car.id}
                      onClick={() => {
                        if (existingBooking) {
                          handleOpenBookedCar(existingBooking);
                        } else {
                          setSelectedCar(car);
                        }
                      }}
                      className="group flex h-full cursor-pointer flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-transform duration-200 ease-out hover:-translate-y-0.5 hover:border-slate-300 dark:border-slate-800 dark:bg-[#161922] dark:hover:border-slate-700"
                    >
                      <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
                        <MediaImage
                          src={car.image}
                          alt={car.imageAlt}
                          fallbackLabel={car.name}
                          className={`h-full w-full object-cover transition-transform duration-300 ease-out ${
                            isBooked
                              ? 'opacity-80 group-hover:scale-[1.01]'
                              : 'group-hover:scale-[1.025]'
                          }`}
                        />
                        <button
                          type="button"
                          aria-label={
                            isFavorite
                              ? `Remove ${car.name} from favorites`
                              : `Save ${car.name} to favorites`
                          }
                          onClick={(event) => {
                            event.stopPropagation();
                            handleToggleFavorite(car.id, car.name);
                          }}
                          className="absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-slate-700 shadow-sm backdrop-blur-sm transition-colors hover:bg-white dark:bg-slate-950/80 dark:text-slate-200 dark:hover:bg-slate-950"
                        >
                          <Heart
                            className={`h-4 w-4 ${
                              isFavorite ? 'fill-rose-500 text-rose-500' : ''
                            }`}
                          />
                        </button>
                      </div>

                      <div className="flex flex-1 flex-col p-5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                            {car.category} · {car.year}
                          </span>
                          {isBooked ? (
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                              <Calendar className="h-3 w-3" />
                              Booked
                            </span>
                          ) : (
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                              <Check className="h-3 w-3" />
                              Available
                            </span>
                          )}
                        </div>

                        <h2 className="mt-2 font-display text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                          {car.name}
                        </h2>

                        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 tabular-nums dark:text-slate-400">
                          <span className="inline-flex items-center gap-1">
                            <Users className="h-3.5 w-3.5" />
                            {car.seats}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Briefcase className="h-3.5 w-3.5" />
                            {car.luggage}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Fuel className="h-3.5 w-3.5" />
                            {car.fuelType}
                          </span>
                          <span>{car.transmission}</span>
                        </div>

                        <p className="mt-2.5 line-clamp-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                          {car.summary}
                        </p>

                        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                          {car.efficiency} · {car.features.slice(0, 2).join(' · ')}
                        </p>

                        {existingBooking && (
                          <p className="mt-2.5 text-xs font-medium text-amber-800 tabular-nums dark:text-amber-300">
                            Reserved {formatDisplayDate(existingBooking.pickupDate)} — {formatDisplayDate(existingBooking.dropoffDate)}
                          </p>
                        )}

                        <div className="mt-auto pt-5">
                          <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                            <div className="tabular-nums">
                              <span className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
                                {formatCurrency(car.dailyPrice)}
                              </span>
                              <span className="ml-1 text-xs text-slate-500 dark:text-slate-400">
                                / day
                              </span>
                            </div>

                            <button
                              type="button"
                              onClick={(event) => {
                                event.stopPropagation();
                                if (existingBooking) {
                                  handleOpenBookedCar(existingBooking);
                                } else {
                                  setSelectedCar(car);
                                }
                              }}
                              className={`inline-flex min-h-[40px] shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                                isBooked
                                  ? 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#0E1015] dark:text-slate-200 dark:hover:bg-slate-800'
                                  : 'bg-blue-700 text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500'
                              }`}
                            >
                              {isBooked ? (
                                <>
                                  View booking
                                  <ChevronRight className="h-3.5 w-3.5" />
                                </>
                              ) : (
                                'Book car'
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </section>
            )}
          </div>
        )}

        {activeTab === 'bookings' && (
          <div className="space-y-6">
            <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-slate-100">
                  My Bookings
                </h1>
                <p className="mt-1.5 text-base text-slate-600 dark:text-slate-400">
                  Inspect pickup details, copy reservation codes, or cancel trips anytime.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigateCatalogWithFilter({ availability: 'available' })}
                className="inline-flex min-h-[42px] shrink-0 items-center gap-2 self-start whitespace-nowrap rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-800 sm:self-auto dark:bg-blue-600 dark:hover:bg-blue-500"
              >
                New booking
                <ArrowRight className="h-4 w-4" />
              </button>
            </section>

            {bookings.length > 0 && (
              <>
                <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#161922]">
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Confirmed trips
                    </p>
                    <p className="mt-1.5 font-display text-2xl font-bold text-slate-900 tabular-nums dark:text-slate-100">
                      {bookings.length}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#161922]">
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Total rental days
                    </p>
                    <p className="mt-1.5 font-display text-2xl font-bold text-slate-900 tabular-nums dark:text-slate-100">
                      {totalBookedDays}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#161922]">
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Total booked value
                    </p>
                    <p className="mt-1.5 font-display text-2xl font-bold text-slate-900 tabular-nums dark:text-slate-100">
                      {formatCurrency(totalBookingsValue)}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#161922]">
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Average per trip
                    </p>
                    <p className="mt-1.5 font-display text-2xl font-bold text-slate-900 tabular-nums dark:text-slate-100">
                      {formatCurrency(Math.round(totalBookingsValue / bookings.length))}
                    </p>
                  </div>
                </section>

                <div className="relative max-w-sm">
                  <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={bookingSearch}
                    onChange={(event) => setBookingSearch(event.target.value)}
                    placeholder="Search reference, car, driver, branch..."
                    className="min-h-[42px] w-full rounded-lg border border-slate-200 bg-white py-2 pr-9 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-[#161922] dark:text-slate-100 dark:placeholder:text-slate-500"
                  />
                  {bookingSearch && (
                    <button
                      type="button"
                      onClick={() => setBookingSearch('')}
                      aria-label="Clear booking search"
                      className="absolute top-1/2 right-2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </>
            )}

            {bookings.length === 0 ? (
              <section className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center dark:border-slate-700 dark:bg-[#161922]">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                  <Calendar className="h-5 w-5" />
                </div>
                <h2 className="mt-4 font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                  No bookings yet
                </h2>
                <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600 dark:text-slate-400">
                  When you reserve a car from the dashboard or catalog, your confirmation details will be saved here automatically.
                </p>
                <button
                  type="button"
                  onClick={() => navigateCatalogWithFilter({})}
                  className="mt-6 inline-flex min-h-[42px] items-center whitespace-nowrap rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
                >
                  Browse available cars
                </button>
              </section>
            ) : filteredBookings.length === 0 ? (
              <section className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center dark:border-slate-700 dark:bg-[#161922]">
                <p className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  No bookings match “{bookingSearch}”
                </p>
                <button
                  type="button"
                  onClick={() => setBookingSearch('')}
                  className="mt-4 text-sm font-medium text-blue-700 hover:text-blue-800 dark:text-blue-400"
                >
                  Clear search
                </button>
              </section>
            ) : (
              <section aria-label="Saved reservations" className="space-y-4">
                {filteredBookings.map((booking) => {
                  const isConfirming = confirmCancelId === booking.id;
                  const isHighlighted = highlightedBookingId === booking.id;

                  return (
                    <article
                      key={booking.id}
                      className={`overflow-hidden rounded-2xl border bg-white transition-colors dark:bg-[#161922] ${
                        isHighlighted
                          ? 'border-blue-600 ring-2 ring-blue-600/20 dark:border-blue-500'
                          : 'border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row">
                        <div className="aspect-[4/3] w-full shrink-0 overflow-hidden bg-slate-100 sm:aspect-auto sm:w-56 md:w-64 dark:bg-slate-800">
                          <MediaImage
                            src={booking.carImage}
                            alt={`${booking.carName} reserved vehicle`}
                            fallbackLabel={booking.carName}
                            className="h-full w-full object-cover"
                          />
                        </div>

                        <div className="flex flex-1 flex-col justify-between gap-5 p-5 sm:p-6 md:flex-row md:items-center">
                          <div className="space-y-2">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 font-medium text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                                <Check className="h-3 w-3" />
                                Confirmed
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  handleCopyText(booking.reference, 'Booking reference copied')
                                }
                                className="inline-flex items-center gap-1 font-medium text-slate-500 tabular-nums transition-colors hover:text-blue-700 dark:text-slate-400 dark:hover:text-blue-400"
                              >
                                {booking.reference}
                                <Copy className="h-3 w-3" />
                              </button>
                              <span className="text-slate-400">·</span>
                              <span className="text-slate-500 dark:text-slate-400">
                                {booking.carCategory}
                              </span>
                            </div>

                            <h2 className="font-display text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                              {booking.carName}
                            </h2>

                            <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                              {booking.transmission} · {booking.seats} seats · {booking.fuelType} · {formatCurrency(booking.dailyPrice)}/day
                            </p>

                            <div className="grid gap-x-8 gap-y-2.5 pt-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
                              <div>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                  Dates
                                </p>
                                <p className="font-medium text-slate-900 tabular-nums dark:text-slate-100">
                                  {formatDisplayDate(booking.pickupDate)} — {formatDisplayDate(booking.dropoffDate)}
                                </p>
                                <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                                  {booking.totalDays} {booking.totalDays === 1 ? 'day' : 'days'}
                                </p>
                              </div>
                              <div>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                  Pick-up branch
                                </p>
                                <p className="font-medium text-slate-900 dark:text-slate-100">
                                  {booking.pickupLocation}
                                </p>
                              </div>
                              <div>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                  Driver
                                </p>
                                <p className="font-medium text-slate-900 dark:text-slate-100">
                                  {booking.customerName}
                                </p>
                                <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                                  {booking.customerPhone}
                                </p>
                              </div>
                            </div>

                            {booking.addonLabels.length > 0 && (
                              <p className="inline-flex items-center gap-1.5 pt-1 text-xs text-slate-600 dark:text-slate-400">
                                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-blue-700 dark:text-blue-400" />
                                Extras: {booking.addonLabels.join(' · ')}
                              </p>
                            )}
                          </div>

                          <div className="flex flex-row items-center justify-between gap-4 border-t border-slate-100 pt-4 md:min-w-[170px] md:flex-col md:items-end md:border-t-0 md:border-l md:pt-0 md:pl-6 dark:border-slate-800">
                            <div className="md:text-right">
                              <p className="text-xs text-slate-500 dark:text-slate-400">
                                Total rental
                              </p>
                              <p className="font-display text-2xl font-bold text-slate-900 tabular-nums dark:text-slate-100">
                                {formatCurrency(booking.totalPrice)}
                              </p>
                              {booking.addonsTotal > 0 && (
                                <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                                  Includes {formatCurrency(booking.addonsTotal)} extras
                                </p>
                              )}
                            </div>

                            {isConfirming ? (
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => setConfirmCancelId(null)}
                                  className="min-h-[38px] whitespace-nowrap rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                                >
                                  Keep
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleCancelBooking(booking)}
                                  className="min-h-[38px] whitespace-nowrap rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-red-700 dark:bg-red-600 dark:hover:bg-red-500"
                                >
                                  Confirm cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmCancelId(booking.id)}
                                className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 dark:border-slate-700 dark:text-slate-300 dark:hover:border-red-900/60 dark:hover:bg-red-950/40 dark:hover:text-red-300"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                Cancel booking
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </section>
            )}
          </div>
        )}
      </main>

      <footer className="mt-12 border-t border-slate-200 dark:border-slate-800">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-2 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:px-6 lg:px-8 dark:text-slate-400">
          <span>© {new Date().getFullYear()} QuickRide</span>
          <span>Bookings, favorites, and theme preferences are saved locally in your browser.</span>
        </div>
      </footer>

      {selectedCar && (
        <BookingModal
          car={selectedCar}
          onClose={() => setSelectedCar(null)}
          onConfirm={handleConfirmBooking}
          onCopyText={handleCopyText}
          onGoToBookings={() => {
            setActiveTab('bookings');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      )}

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-4 bottom-4 z-40 flex items-center gap-2.5 rounded-xl border border-slate-800 bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-lg dark:border-slate-700 dark:bg-slate-100 dark:text-slate-900"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400 dark:text-emerald-600" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
