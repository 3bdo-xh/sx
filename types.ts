export enum AppView {
  LOGIN = 'LOGIN',
  DASHBOARD = 'DASHBOARD',
  ORDERS = 'ORDERS',
  SETTINGS = 'SETTINGS'
}

export interface SmmService {
  service: string | number; // Updated: Service ID can be number or string from API
  name: string;
  type: string;
  category: string;
  rate: string; // Rate per 1000 in USD
  min: string;
  max: string;
  dripfeed?: boolean;
}

export interface OrderRecord {
  id: string; // Order ID from API
  serviceName: string;
  link: string;
  quantity: number;
  charge: number; // In LyD
  date: string;
  status?: string; // pending, processing, completed, etc.
}

export interface UserSettings {
  exchangeRate: number; // USD to LYD
  visibleCategories: string[]; // Categories enabled in the UI
}

export interface ApiBalanceResponse {
  balance: string;
  currency: string;
}

export interface ApiAddOrderResponse {
  order: number;
  error?: string;
}

export interface ApiStatusResponse {
  charge: string;
  start_count: string;
  status: string;
  remains: string;
  currency: string;
  error?: string;
}