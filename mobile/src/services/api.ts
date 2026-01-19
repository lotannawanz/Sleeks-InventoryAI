import axios from 'axios';
import * as SecureStore from 'expo-secure-store';

// API base URL - update this for production
const API_BASE_URL = 'http://localhost:8000/api/v1';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Token storage key
const ACCESS_TOKEN_KEY = 'sleeks_access_token';

// Request interceptor - attach token to all requests
api.interceptors.request.use(
  async (config) => {
    try {
      const token = await SecureStore.getItemAsync(ACCESS_TOKEN_KEY);
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (error) {
      console.error('Failed to get token:', error);
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor - handle 401 errors
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid - let AuthContext handle logout
      console.log('Unauthorized - token may be expired');
    }
    return Promise.reject(error);
  }
);

// User type
export interface User {
  id: string;
  email: string;
  full_name: string;
  role: 'owner' | 'admin' | 'manager' | 'staff';
  is_active: boolean;
  tenant_id: string;
  created_at: string;
}

// Auth types
export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  user: User;
}

export interface RegisterData {
  email: string;
  password: string;
  full_name: string;
  business_name: string;
}

// Types matching backend models
export interface InventoryItem {
  id: string;
  tenant_id: string;
  supplier_id: string | null;
  category: string;
  item_name: string;
  unit: string;
  control_type: string;
  par_level: number | null;
  current_stock: number;
  weekly_usage: number | null;
  reorder_needed: boolean;
  supplier_storage: string | null;
  is_active: boolean;
  last_updated: string;
  alert_status: 'critical' | 'urgent' | 'low' | 'ok' | null;
  weeks_remaining: number | null;
}

export interface AlertsResponse {
  critical: InventoryItem[];
  urgent: InventoryItem[];
  low: InventoryItem[];
  ok_count: number;
  total_items: number;
}

export interface QuickAdjustResponse {
  item_id: string;
  item_name: string;
  previous_stock: number;
  new_stock: number;
  adjustment: number;
}

export interface Supplier {
  id: string;
  tenant_id: string;
  name: string;
  contact_email: string | null;
  contact_phone: string | null;
  notes: string | null;
  is_active: boolean;
}

export interface TodaySummary {
  date: string;
  total_logs: number;
  items_counted: number;
  total_items: number;
  completion_percentage: number;
}

// Auth API (no token required)
export const authApi = {
  // Register new business owner
  async register(data: RegisterData): Promise<TokenResponse> {
    const response = await api.post('/auth/register', data);
    return response.data;
  },

  // Login existing user
  async login(email: string, password: string): Promise<TokenResponse> {
    const response = await api.post('/auth/login', { email, password });
    return response.data;
  },

  // Refresh access token
  async refresh(refreshToken: string): Promise<TokenResponse> {
    const response = await api.post('/auth/refresh', { refresh_token: refreshToken });
    return response.data;
  },

  // Get current user info
  async me(): Promise<User> {
    const response = await api.get('/auth/me');
    return response.data;
  },
};

// Inventory API
export const inventoryApi = {
  // Get all inventory items
  async getAll(category?: string): Promise<InventoryItem[]> {
    const params = category ? { category } : {};
    const response = await api.get('/inventory', { params });
    return response.data;
  },

  // Get inventory alerts grouped by status
  async getAlerts(): Promise<AlertsResponse> {
    const response = await api.get('/inventory/alerts');
    return response.data;
  },

  // Get available categories
  async getCategories(): Promise<{ categories: string[] }> {
    const response = await api.get('/inventory/categories');
    return response.data;
  },

  // Get single item
  async getById(id: string): Promise<InventoryItem> {
    const response = await api.get(`/inventory/${id}`);
    return response.data;
  },

  // Update item (par level, stock, etc.)
  async update(id: string, data: Partial<InventoryItem>): Promise<InventoryItem> {
    const response = await api.patch(`/inventory/${id}`, data);
    return response.data;
  },
};

// Daily Logs API
export const logsApi = {
  // Quick stock adjustment for Speed Count screen
  async quickAdjust(itemId: string, amount: number): Promise<QuickAdjustResponse> {
    const response = await api.post(`/logs/quick-adjust/${itemId}`, null, {
      params: { amount },
    });
    return response.data;
  },

  // Get today's counting summary
  async getTodaySummary(): Promise<TodaySummary> {
    const response = await api.get('/logs/today');
    return response.data;
  },
};

// Suppliers API
export const suppliersApi = {
  // Get all suppliers
  async getAll(): Promise<Supplier[]> {
    const response = await api.get('/suppliers');
    return response.data;
  },

  // Create supplier
  async create(data: Omit<Supplier, 'id' | 'tenant_id' | 'is_active'>): Promise<Supplier> {
    const response = await api.post('/suppliers', data);
    return response.data;
  },

  // Update supplier
  async update(id: string, data: Partial<Supplier>): Promise<Supplier> {
    const response = await api.patch(`/suppliers/${id}`, data);
    return response.data;
  },

  // Delete supplier
  async delete(id: string): Promise<void> {
    await api.delete(`/suppliers/${id}`);
  },
};

// Health check
export const healthApi = {
  async check(): Promise<{ status: string; environment: string; version: string }> {
    const response = await axios.get('http://localhost:8000/health');
    return response.data;
  },
};

export { api };
export default api;
