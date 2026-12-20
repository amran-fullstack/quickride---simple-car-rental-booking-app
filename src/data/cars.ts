import type {
  Car,
  CarCategory,
  FuelType,
  RentalAddon,
  Transmission,
} from '../types';

export const HERO_SHOWROOM_IMAGE =
  '/src/assets/images/hero_showroom_banner_1797743391994.jpg';
export const KEYS_HANDOVER_IMAGE =
  '/src/assets/images/dashboard_keys_handover_1797743391135.jpg';
export const COASTAL_DRIVE_IMAGE =
  '/src/assets/images/spotlight_coastal_drive_1797743392787.jpg';
export const MOUNTAIN_ESCAPE_IMAGE =
  '/src/assets/images/spotlight_mountain_escape_1797743391871.jpg';

export const CAR_CATEGORIES: Array<CarCategory | 'All'> = [
  'All',
  'Economy',
  'SUV',
  'Luxury',
  'Van',
];

export const TRANSMISSIONS: Array<Transmission | 'All'> = [
  'All',
  'Automatic',
  'Manual',
];

export const FUEL_TYPES: Array<FuelType | 'All'> = [
  'All',
  'Hybrid',
  'Electric',
  'Petrol',
  'Diesel',
];

export const PICKUP_LOCATIONS: string[] = [
  'Downtown Flagship',
  'Airport Terminal 1',
  'Harbor Station',
  'Westside Hub',
];

export const RENTAL_ADDONS: RentalAddon[] = [
  {
    id: 'full-coverage',
    label: 'Full Coverage Protection',
    description: 'Zero-deductible collision and glass waiver.',
    pricePerDay: 14,
  },
  {
    id: 'child-seat',
    label: 'Child Safety Seat',
    description: 'ISOFIX-ready toddler or booster seat.',
    pricePerDay: 8,
  },
  {
    id: 'extra-driver',
    label: 'Additional Driver',
    description: 'Add a second licensed driver to your rental.',
    pricePerDay: 10,
  },
];

export const CARS: Car[] = [
  {
    id: 'toyota-corolla',
    name: 'Toyota Corolla',
    year: 2025,
    category: 'Economy',
    transmission: 'Automatic',
    seats: 5,
    doors: 4,
    luggage: 3,
    fuelType: 'Hybrid',
    efficiency: '52 mpg',
    dailyPrice: 42,
    image: '/src/assets/images/car_toyota_corolla_1797743209761.jpg',
    imageAlt: 'Silver metallic Toyota Corolla sedan parked in a bright concrete studio',
    summary: 'Fuel-efficient city commuter with smooth hybrid handling and generous trunk space.',
    features: ['Apple CarPlay', 'Backup Camera', 'Lane Assist', 'Bluetooth'],
    popular: true,
  },
  {
    id: 'mini-cooper',
    name: 'Mini Cooper Hatch',
    year: 2024,
    category: 'Economy',
    transmission: 'Manual',
    seats: 4,
    doors: 3,
    luggage: 2,
    fuelType: 'Petrol',
    efficiency: '34 mpg',
    dailyPrice: 54,
    image: '/src/assets/images/car_mini_cooper_1797743210358.jpg',
    imageAlt: 'British racing green Mini Cooper hatchback with white roof in a studio',
    summary: 'Agile manual hatchback built for tight city streets and lively weekend escapes.',
    features: ['Sport Mode', 'Parking Sensors', 'Keyless Entry', 'USB-C Ports'],
  },
  {
    id: 'subaru-forester',
    name: 'Subaru Forester',
    year: 2025,
    category: 'SUV',
    transmission: 'Manual',
    seats: 5,
    doors: 5,
    luggage: 4,
    fuelType: 'Petrol',
    efficiency: '29 mpg',
    dailyPrice: 76,
    image: '/src/assets/images/car_subaru_forester_1797743211035.jpg',
    imageAlt: 'Pearl white Subaru Forester crossover SUV parked in a concrete showroom',
    summary: 'All-weather crossover SUV with commanding visibility and room for outdoor gear.',
    features: ['All-Wheel Drive', 'Roof Rails', 'Heated Seats', 'Adaptive Cruise'],
  },
  {
    id: 'tesla-model-3',
    name: 'Tesla Model 3',
    year: 2025,
    category: 'Luxury',
    transmission: 'Automatic',
    seats: 5,
    doors: 4,
    luggage: 3,
    fuelType: 'Electric',
    efficiency: '272 mi range',
    dailyPrice: 79,
    image: '/src/assets/images/car_tesla_model_3_1797743390572.jpg',
    imageAlt: 'Glacier white metallic Tesla Model 3 electric sedan in a concrete studio',
    summary: 'Whisper-quiet electric sedan with instant acceleration, glass roof, and fast charging.',
    features: ['Fast Charging', 'Autopilot Ready', 'Glass Roof', 'Wireless Charger'],
    popular: true,
  },
  {
    id: 'volvo-xc60',
    name: 'Volvo XC60',
    year: 2025,
    category: 'SUV',
    transmission: 'Automatic',
    seats: 5,
    doors: 5,
    luggage: 4,
    fuelType: 'Hybrid',
    efficiency: '31 mpg',
    dailyPrice: 89,
    image: '/src/assets/images/car_volvo_xc60_1797743211739.jpg',
    imageAlt: 'Slate blue-gray Volvo XC60 midsize SUV in a daylight concrete studio',
    summary: 'Quiet Scandinavian midsize SUV pairing advanced safety with long-distance comfort.',
    features: ['360° Camera', 'Panoramic Roof', 'Blind Spot Alert', 'Pilot Assist'],
    popular: true,
  },
  {
    id: 'mercedes-v-class',
    name: 'Mercedes-Benz V-Class',
    year: 2024,
    category: 'Van',
    transmission: 'Automatic',
    seats: 7,
    doors: 5,
    luggage: 6,
    fuelType: 'Diesel',
    efficiency: '30 mpg',
    dailyPrice: 125,
    image: '/src/assets/images/car_mercedes_v_class_1797743212647.jpg',
    imageAlt: 'Champagne silver Mercedes-Benz V-Class passenger van in a concrete studio',
    summary: 'Spacious seven-seat passenger van tailored for family trips and airport transfers.',
    features: ['Captain Chairs', 'Dual Sliding Doors', 'Tri-Zone Climate', 'Power Liftgate'],
  },
  {
    id: 'bmw-5-series',
    name: 'BMW 5 Series',
    year: 2025,
    category: 'Luxury',
    transmission: 'Automatic',
    seats: 5,
    doors: 4,
    luggage: 3,
    fuelType: 'Petrol',
    efficiency: '28 mpg',
    dailyPrice: 145,
    image: '/src/assets/images/car_bmw_5_series_1797743212641.jpg',
    imageAlt: 'Dark charcoal BMW 5 Series luxury sedan in a minimalist concrete studio',
    summary: 'Executive saloon with refined cabin acoustics, leather seating, and crisp acceleration.',
    features: ['Leather Interior', 'Head-Up Display', 'Harman Kardon', 'Ambient Lighting'],
    popular: true,
  },
  {
    id: 'audi-q7',
    name: 'Audi Q7',
    year: 2025,
    category: 'SUV',
    transmission: 'Automatic',
    seats: 7,
    doors: 5,
    luggage: 5,
    fuelType: 'Petrol',
    efficiency: '24 mpg',
    dailyPrice: 158,
    image: '/src/assets/images/car_audi_q7_1797743392494.jpg',
    imageAlt: 'Midnight blue Audi Q7 luxury seven-seat SUV in a concrete studio',
    summary: 'Flagship three-row luxury SUV combining quattro traction, air suspension, and cabin space.',
    features: ['Quattro AWD', 'Air Suspension', 'Third-Row Seating', 'Virtual Cockpit'],
  },
];

export const MIN_DAILY_PRICE = Math.min(...CARS.map((car) => car.dailyPrice));
export const MAX_DAILY_PRICE = Math.max(...CARS.map((car) => car.dailyPrice));
