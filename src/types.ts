export type CarCategory = 'Economy' | 'SUV' | 'Luxury' | 'Van';

export type Transmission = 'Automatic' | 'Manual';

export type FuelType = 'Hybrid' | 'Electric' | 'Petrol' | 'Diesel';

export type AppTab = 'dashboard' | 'catalog' | 'bookings';

export type ThemeMode = 'light' | 'dark';

export type SortOption =
  | 'recommended'
  | 'price-asc'
  | 'price-desc'
  | 'seats-desc'
  | 'year-desc';

export type AvailabilityFilter = 'all' | 'available';

export interface RentalAddon {
  id: string;
  label: string;
  description: string;
  pricePerDay: number;
}

export interface Car {
  id: string;
  name: string;
  year: number;
  category: CarCategory;
  transmission: Transmission;
  seats: number;
  doors: number;
  luggage: number;
  fuelType: FuelType;
  efficiency: string;
  dailyPrice: number;
  image: string;
  imageAlt: string;
  summary: string;
  features: string[];
  popular?: boolean;
}

export interface Booking {
  id: string;
  reference: string;
  carId: string;
  carName: string;
  carCategory: CarCategory;
  carImage: string;
  transmission: Transmission;
  seats: number;
  fuelType: FuelType;
  dailyPrice: number;
  pickupLocation: string;
  pickupDate: string;
  dropoffDate: string;
  totalDays: number;
  addonIds: string[];
  addonLabels: string[];
  addonsTotal: number;
  baseTotal: number;
  totalPrice: number;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  createdAt: string;
}

export interface FilterState {
  searchQuery: string;
  category: CarCategory | 'All';
  transmission: Transmission | 'All';
  fuelType: FuelType | 'All';
  availability: AvailabilityFilter;
  favoritesOnly: boolean;
  sortBy: SortOption;
  maxPrice: number;
}
