import { User, UserRole, FoodItem, Order, OrderStatus } from '../../types';

let cachedCsrfToken: string | null = null;

function readCsrfCookie(): string | null {
  if (typeof document === 'undefined') return cachedCsrfToken;
  const match = document.cookie.match(/(?:^|;\s*)cc_csrf=([^;]+)/);
  if (match && match[1]) {
    try {
      return decodeURIComponent(match[1]);
    } catch {
      return match[1];
    }
  }
  return cachedCsrfToken;
}

export function setCsrfToken(token: string | null): void {
  cachedCsrfToken = token;
}

async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body && typeof options.body === 'string') {
    headers.set('Content-Type', 'application/json');
  }
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    const csrf = readCsrfCookie();
    if (csrf) {
      headers.set('X-CSRF-Token', csrf);
    }
  }

  const res = await fetch(path, {
    ...options,
    headers,
    credentials: 'include',
  });

  const text = await res.text();
  let data: any = {};
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { error: text };
    }
  }

  if (!res.ok) {
    const err = new Error(data?.error || `Request failed (${res.status})`);
    (err as any).status = res.status;
    throw err;
  }

  return data as T;
}

export interface ServerOrder extends Omit<Order, 'status'> {
  shortCode: string;
  status: string;
  version: number;
  itemStatuses?: Record<string, string>;
  arrivedAt?: number | null;
  preparingAt?: number | null;
  readyAt?: number | null;
  collectedAt?: number | null;
  cancelledAt?: number | null;
  expiredAt?: number | null;
  expiresAt?: number;
  arrivalToken?: { token: string; expiresAt: number; usedAt: number | null } | null;
  collectionToken?: { token: string; expiresAt: number; usedAt: number | null } | null;
  events?: Array<{
    id: string;
    fromStatus: string | null;
    toStatus: string;
    actorId: string | null;
    actorRole: string | null;
    note: string | null;
    createdAt: number;
  }>;
}

export function mapServerUser(u: any): User {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: (u.role || 'STUDENT') as UserRole,
    studentId: u.studentId || undefined,
    employeeId: u.employeeId || undefined,
    department: u.department || undefined,
    phoneNumber: u.phoneNumber || undefined,
    status: u.status || 'ACTIVE',
    createdAt: u.createdAt,
    updatedAt: u.updatedAt,
    lastLoginAt: u.lastLoginAt,
  };
}

export const serverApi = {
  async me(): Promise<{ user: User; csrfToken?: string; paymentIntegration?: any } | null> {
    try {
      const data = await apiRequest<{ user: any; csrfToken?: string; paymentIntegration?: any }>('/api/auth/me');
      if (data.csrfToken) setCsrfToken(data.csrfToken);
      return {
        user: mapServerUser(data.user),
        csrfToken: data.csrfToken,
        paymentIntegration: data.paymentIntegration,
      };
    } catch {
      return null;
    }
  },

  async login(email: string, password: string): Promise<{ user: User; paymentIntegration?: any }> {
    const data = await apiRequest<{ user: any; csrfToken?: string; paymentIntegration?: any }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (data.csrfToken) setCsrfToken(data.csrfToken);
    return { user: mapServerUser(data.user), paymentIntegration: data.paymentIntegration };
  },

  async registerStudent(payload: {
    name: string;
    email: string;
    password: string;
    studentId?: string;
    department?: string;
    phoneNumber?: string;
  }): Promise<{ user: User; paymentIntegration?: any }> {
    const data = await apiRequest<{ user: any; csrfToken?: string; paymentIntegration?: any }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (data.csrfToken) setCsrfToken(data.csrfToken);
    return { user: mapServerUser(data.user), paymentIntegration: data.paymentIntegration };
  },

  async logout(): Promise<void> {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } finally {
      setCsrfToken(null);
    }
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await apiRequest('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  },

  async updateProfile(payload: {
    name?: string;
    phoneNumber?: string;
    department?: string;
    studentId?: string;
    employeeId?: string;
  }): Promise<User> {
    const data = await apiRequest<{ user: any }>('/api/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return mapServerUser(data.user);
  },

  async getMenu(includeInactive = false): Promise<FoodItem[]> {
    const data = await apiRequest<{ items: FoodItem[] }>(`/api/menu${includeInactive ? '?includeInactive=true' : ''}`);
    return data.items || [];
  },

  async getCategories(): Promise<Array<{ id: string; name: string; slug: string; description: string }>> {
    const data = await apiRequest<{ categories: any[] }>('/api/menu/categories');
    return data.categories || [];
  },

  async createCategory(name: string, description = ''): Promise<any> {
    return apiRequest('/api/menu/categories', {
      method: 'POST',
      body: JSON.stringify({ name, description }),
    });
  },

  async createFoodItem(payload: {
    name: string;
    description?: string;
    price: number;
    category: string;
    imageUrl?: string;
    preparationTime?: number;
    stockQuantity: number;
    lowStockThreshold?: number;
    isVegetarian?: boolean;
  }): Promise<FoodItem> {
    const data = await apiRequest<{ item: FoodItem }>('/api/menu', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return data.item;
  },

  async updateFoodItem(id: string, payload: Partial<FoodItem> & { imageUrl?: string }): Promise<FoodItem> {
    const data = await apiRequest<{ item: FoodItem }>(`/api/menu/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return data.item;
  },

  async adjustStock(
    id: string,
    payload: { stockQuantity?: number; delta?: number; lowStockThreshold?: number; expectedVersion?: number; reason?: string }
  ): Promise<FoodItem> {
    const data = await apiRequest<{ item: FoodItem }>(`/api/menu/${encodeURIComponent(id)}/stock`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return data.item;
  },

  async getInventoryMovements(limit = 100): Promise<any[]> {
    const data = await apiRequest<{ movements: any[] }>(`/api/menu/inventory/movements?limit=${limit}`);
    return data.movements || [];
  },

  async listOrders(): Promise<ServerOrder[]> {
    const data = await apiRequest<{ orders: ServerOrder[] }>('/api/orders');
    return data.orders || [];
  },

  async getOrder(orderId: string): Promise<ServerOrder> {
    const data = await apiRequest<{ order: ServerOrder }>(`/api/orders/${encodeURIComponent(orderId)}`);
    return data.order;
  },

  async lookupOrderByRef(ref: string): Promise<ServerOrder> {
    const data = await apiRequest<{ order: ServerOrder }>(`/api/orders/lookup?ref=${encodeURIComponent(ref)}`);
    return data.order;
  },

  async fulfillOrderItems(
    orderId: string,
    itemIds: string[],
    targetStatus: 'Arrived' | 'Preparing' | 'Ready' | 'Collected'
  ): Promise<ServerOrder> {
    const data = await apiRequest<{ order: ServerOrder }>(`/api/orders/${encodeURIComponent(orderId)}/fulfill-items`, {
      method: 'POST',
      body: JSON.stringify({ itemIds, targetStatus }),
    });
    return data.order;
  },

  async createPosOrder(payload: {
    items: Array<{ foodId: string; quantity: number }>;
    customerName?: string;
    paymentMethod?: 'COUNTER_CASH' | 'COUNTER_UPI';
    fulfillmentMode?: 'KITCHEN_QUEUE' | 'INSTANT_HANDOVER';
    notes?: string;
  }): Promise<ServerOrder> {
    const data = await apiRequest<{ order: ServerOrder }>('/api/orders/pos', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return data.order;
  },

  async acceptCashOrder(orderId: string, expectedVersion?: number): Promise<ServerOrder> {
    const data = await apiRequest<{ order: ServerOrder }>(`/api/orders/${encodeURIComponent(orderId)}/accept-cash`, {
      method: 'POST',
      body: JSON.stringify({ expectedVersion }),
    });
    return data.order;
  },

  async createOrder(
    items: Array<{ foodId: string; quantity: number }>,
    idempotencyKey: string,
    pickupTimeSlot?: string,
    paymentMethod?: 'RAZORPAY' | 'COUNTER' | 'WALLET'
  ): Promise<{ order: ServerOrder; replayed: boolean; payment: any }> {
    return apiRequest('/api/orders', {
      method: 'POST',
      headers: { 'Idempotency-Key': idempotencyKey },
      body: JSON.stringify({ items, pickupTimeSlot, paymentMethod }),
    });
  },

  async cancelOrder(orderId: string, reason?: string, expectedVersion?: number): Promise<ServerOrder> {
    const data = await apiRequest<{ order: ServerOrder }>(`/api/orders/${encodeURIComponent(orderId)}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason, expectedVersion }),
    });
    return data.order;
  },

  async reactivateOrder(orderId: string, expectedVersion?: number): Promise<ServerOrder> {
    const data = await apiRequest<{ order: ServerOrder }>(`/api/orders/${encodeURIComponent(orderId)}/reactivate`, {
      method: 'POST',
      body: JSON.stringify({ expectedVersion }),
    });
    return data.order;
  },

  async verifyArrival(token: string, orderId?: string, expectedVersion?: number): Promise<ServerOrder> {
    const data = await apiRequest<{ order: ServerOrder }>('/api/orders/verify-arrival', {
      method: 'POST',
      body: JSON.stringify({ token, orderId, expectedVersion }),
    });
    return data.order;
  },

  async startPreparing(orderId: string, expectedVersion?: number): Promise<ServerOrder> {
    const data = await apiRequest<{ order: ServerOrder }>(`/api/orders/${encodeURIComponent(orderId)}/prepare`, {
      method: 'POST',
      body: JSON.stringify({ expectedVersion }),
    });
    return data.order;
  },

  async markReady(orderId: string, expectedVersion?: number): Promise<ServerOrder> {
    const data = await apiRequest<{ order: ServerOrder }>(`/api/orders/${encodeURIComponent(orderId)}/ready`, {
      method: 'POST',
      body: JSON.stringify({ expectedVersion }),
    });
    return data.order;
  },

  async verifyCollection(token: string, orderId?: string, expectedVersion?: number): Promise<ServerOrder> {
    const data = await apiRequest<{ order: ServerOrder }>('/api/orders/verify-collection', {
      method: 'POST',
      body: JSON.stringify({ token, orderId, expectedVersion }),
    });
    return data.order;
  },

  async listUsers(): Promise<User[]> {
    const data = await apiRequest<{ users: any[] }>('/api/users');
    return (data.users || []).map(mapServerUser);
  },

  async createUser(payload: {
    name: string;
    email: string;
    password: string;
    role: string;
    department?: string;
    employeeId?: string;
    studentId?: string;
    phoneNumber?: string;
  }): Promise<User> {
    const data = await apiRequest<{ user: any }>('/api/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return mapServerUser(data.user);
  },

  async updateUserStatus(userId: string, status: 'ACTIVE' | 'SUSPENDED' | 'INACTIVE'): Promise<void> {
    await apiRequest(`/api/users/${encodeURIComponent(userId)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  async updateUser(
    userId: string,
    payload: {
      name?: string;
      email?: string;
      role?: string;
      department?: string;
      employeeId?: string;
      studentId?: string;
      phoneNumber?: string;
      status?: 'ACTIVE' | 'SUSPENDED' | 'INACTIVE';
      password?: string;
    }
  ): Promise<User> {
    const data = await apiRequest<{ user: any }>(`/api/users/${encodeURIComponent(userId)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return mapServerUser(data.user);
  },

  async deleteUser(userId: string): Promise<void> {
    await apiRequest(`/api/users/${encodeURIComponent(userId)}`, {
      method: 'DELETE',
    });
  },

  async getAdminDashboard(): Promise<any> {
    return apiRequest('/api/admin/dashboard');
  },

  async getAuditLogs(limit = 100): Promise<any[]> {
    const data = await apiRequest<{ logs: any[] }>(`/api/admin/audit-logs?limit=${limit}`);
    return data.logs || [];
  },

  async getPaymentStatus(): Promise<{
    status: 'ACTIVE' | 'DISABLED' | 'NOT_INTEGRATED';
    provider: string | null;
    keyId: string | null;
    currency: string;
    message: string;
  }> {
    return apiRequest('/api/payments/status');
  },

  async createRazorpayOrder(orderId: string): Promise<{
    keyId: string;
    razorpayOrderId: string;
    amountPaise: number;
    currency: string;
    orderId: string;
    shortCode: string;
    prefill: { name: string; email: string; contact?: string };
  }> {
    return apiRequest('/api/payments/razorpay/create-order', {
      method: 'POST',
      body: JSON.stringify({ orderId }),
    });
  },

  async verifyRazorpayPayment(payload: {
    orderId: string;
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
  }): Promise<{ success: boolean; orderId: string; paymentStatus: string; razorpayPaymentId: string }> {
    return apiRequest('/api/payments/razorpay/verify', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async getWallet(): Promise<{ balance: number; transactions: any[]; gatewayStatus: any }> {
    return apiRequest('/api/wallet');
  },

  async createWalletTopupOrder(amount: number): Promise<{
    keyId: string;
    razorpayOrderId: string;
    amountPaise: number;
    currency: string;
    transactionId: string;
    prefill: { name: string; email: string; contact?: string };
  }> {
    return apiRequest('/api/wallet/topup/create-order', {
      method: 'POST',
      body: JSON.stringify({ amount }),
    });
  },

  async verifyWalletTopup(payload: {
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
  }): Promise<{ success: boolean; status: string; balance?: number; message?: string }> {
    return apiRequest('/api/wallet/topup/verify', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
