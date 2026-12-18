import React, { useState, useEffect, useCallback } from 'react';
import { User, UserRole, FoodItem, Order, OrderStatus } from '@/types';
import { serverApi, ServerOrder } from '@/services/api/serverApi';
import AuthScreen from '@/components/auth/AuthScreen';
import { StudentPortal } from '@/components/student/StudentPortal';
import { FacultyPortal } from '@/components/faculty/FacultyPortal';
import StaffPortal from '@/components/staff/StaffPortal';
import ChatWidget from '@/components/ai/ChatWidget';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { NavTab } from '@/components/layout/Sidebar';
import { Loader2 } from 'lucide-react';

function mapServerOrderToOrder(o: ServerOrder): Order {
  return {
    id: o.id,
    shortCode: o.shortCode,
    userId: o.userId,
    userName: o.userName,
    userEmail: o.userEmail,
    items: o.items,
    totalAmount: o.totalAmount,
    status: o.status as OrderStatus,
    createdAt: o.createdAt,
    estimatedFinishTime: o.expiresAt || o.createdAt + 15 * 60 * 1000,
    pickupTimeSlot: o.pickupTimeSlot || undefined,
    pickupLocation: o.pickupLocation,
    paymentMethod: (o.paymentMethod as any) || 'NOT_INTEGRATED',
    paymentStatus: (o.paymentStatus as any) || 'NOT_INTEGRATED',
    cancellationReason: o.cancellationReason || undefined,
    version: o.version,
    arrivedAt: o.arrivedAt,
    preparingAt: o.preparingAt,
    readyAt: o.readyAt,
    collectedAt: o.collectedAt,
    cancelledAt: o.cancelledAt,
    expiredAt: o.expiredAt,
    expiresAt: o.expiresAt,
    arrivalToken: o.arrivalToken,
    collectionToken: o.collectionToken,
    events: o.events,
  };
}

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [menuItems, setMenuItems] = useState<FoodItem[]>([]);
  const [cart, setCart] = useState<{ food: FoodItem; quantity: number }[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [currentPath, setCurrentPath] = useState<string>(window.location.pathname);

  useEffect(() => {
    const handlePopState = () => setCurrentPath(window.location.pathname);
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateTo = (path: string) => {
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    setCurrentPath(path);
  };

  const refreshData = useCallback(async (userOverride?: User | null) => {
    const user = userOverride !== undefined ? userOverride : currentUser;
    if (!user?.id) return;
    const isStaff = [
      UserRole.STAFF,
      UserRole.KITCHEN_STAFF,
      UserRole.COUNTER_STAFF,
      UserRole.CANTEEN_MANAGER,
      UserRole.VENDOR_ADMIN,
      UserRole.ADMIN,
      UserRole.SUPER_ADMIN,
    ].includes(user.role);

    try {
      const [menu, serverOrders] = await Promise.all([
        serverApi.getMenu(isStaff),
        serverApi.listOrders(),
      ]);
      setMenuItems(menu);
      setOrders(serverOrders.map(mapServerOrderToOrder));
    } catch (err) {
      console.error('Failed to refresh data from server:', err);
    }
  }, [currentUser]);

  // Restore authenticated session exclusively from HTTP-only cookie via /api/auth/me
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        localStorage.removeItem('cravecanteen_user');
      } catch {
        // ignore
      }
      const sessionData = await serverApi.me();
      if (!mounted) return;
      if (sessionData?.user) {
        setCurrentUser(sessionData.user);
        await refreshData(sessionData.user);
      }
      setIsLoading(false);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const broadcastSync = useCallback(() => {
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        const ch = new BroadcastChannel('cravecanteen-sync');
        ch.postMessage({ type: 'REFRESH', ts: Date.now() });
        ch.close();
      }
      localStorage.setItem('cravecanteen_sync_ping', String(Date.now()));
    } catch {
      // Ignore storage/broadcast errors in restricted contexts
    }
  }, []);

  // Periodic & cross-tab live sync from server (authoritative stock & order state)
  useEffect(() => {
    if (!currentUser?.id) return;

    const interval = setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState !== 'hidden') {
        refreshData();
      }
    }, 3000);

    const onFocusOrVisible = () => {
      if (typeof document === 'undefined' || document.visibilityState !== 'hidden') {
        refreshData();
      }
    };

    let bc: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      bc = new BroadcastChannel('cravecanteen-sync');
      bc.onmessage = () => {
        refreshData();
      };
    }

    const onStorage = (e: StorageEvent) => {
      if (e.key === 'cravecanteen_sync_ping') {
        refreshData();
      }
    };

    window.addEventListener('focus', onFocusOrVisible);
    document.addEventListener('visibilitychange', onFocusOrVisible);
    window.addEventListener('storage', onStorage);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocusOrVisible);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
      window.removeEventListener('storage', onStorage);
      if (bc) bc.close();
    };
  }, [currentUser?.id, refreshData]);

  const handleLogin = async (user: User) => {
    setCurrentUser(user);
    await refreshData(user);

    if (user.role === UserRole.FACULTY) {
      navigateTo('/faculty');
    } else if (
      [
        UserRole.STAFF,
        UserRole.KITCHEN_STAFF,
        UserRole.COUNTER_STAFF,
        UserRole.CANTEEN_MANAGER,
        UserRole.VENDOR_ADMIN,
        UserRole.ADMIN,
        UserRole.SUPER_ADMIN,
      ].includes(user.role)
    ) {
      navigateTo('/kitchen');
    } else {
      navigateTo('/student');
    }
  };

  const handleLogout = async () => {
    await serverApi.logout();
    setCurrentUser(null);
    setCart([]);
    setOrders([]);
    navigateTo('/login');
  };

  const handleAddToCart = (food: FoodItem, quantity: number = 1) => {
    const stockQty = food.stockQuantity ?? food.stock ?? 0;
    const reservedQty = food.reservedQuantity || 0;
    const availQty = food.availableQuantity !== undefined ? food.availableQuantity : Math.max(0, stockQty - reservedQty);

    if (availQty <= 0 || !food.isAvailable) {
      alert(`"${food.name}" is currently OUT OF STOCK.`);
      return;
    }

    setCart((prev) => {
      const existing = prev.find((item) => item.food.id === food.id);
      const currentQty = existing ? existing.quantity : 0;
      if (currentQty + quantity > availQty) {
        alert(`Only ${availQty} ${food.unit || 'portions'} of "${food.name}" available in stock.`);
        return prev;
      }
      if (existing) {
        return prev.map((item) =>
          item.food.id === food.id ? { ...item, quantity: item.quantity + quantity } : item
        );
      }
      return [...prev, { food, quantity }];
    });
  };

  const handleUpdateCartQuantity = (foodId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.food.id === foodId) {
            const stockQty = item.food.stockQuantity ?? item.food.stock ?? 0;
            const reservedQty = item.food.reservedQuantity || 0;
            const availQty = item.food.availableQuantity !== undefined ? item.food.availableQuantity : Math.max(0, stockQty - reservedQty);
            const newQty = item.quantity + delta;
            if (delta > 0 && newQty > availQty) {
              alert(`Only ${availQty} portions of "${item.food.name}" available in stock.`);
              return item;
            }
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean) as { food: FoodItem; quantity: number }[]
    );
  };

  const handleRemoveFromCart = (foodId: string) => {
    setCart((prev) => prev.filter((item) => item.food.id !== foodId));
  };

  const handleClearCart = () => {
    setCart([]);
  };

  const handleUpdateOrderStatus = async () => {
    await refreshData();
    broadcastSync();
  };

  const handleUpdateMenu = async () => {
    await refreshData();
    broadcastSync();
  };

  const getSubTabFromPath = (path: string): NavTab => {
    if (path.includes('/menu')) return 'menu';
    if (path.includes('/cart')) return 'cart';
    if (path.includes('/orders')) return 'orders';
    if (path.includes('/wallet')) return 'wallet';
    if (path.includes('/favorites')) return 'favorites';
    if (path.includes('/notifications')) return 'notifications';
    if (path.includes('/profile')) return 'profile';
    if (path.includes('/support')) return 'support';
    return 'home';
  };

  const activeTab = getSubTabFromPath(currentPath);

  const handleNavigateTab = (tab: NavTab) => {
    const base = currentUser?.role === UserRole.FACULTY ? '/faculty' : '/student';
    const subPath = tab === 'home' ? '' : `/${tab}`;
    navigateTo(`${base}${subPath}`);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#070b14] text-slate-700 dark:text-slate-200">
        <div className="flex items-center gap-3 text-sm font-semibold">
          <Loader2 className="w-5 h-5 animate-spin text-purple-600" />
          Verifying session...
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <ErrorBoundary>
        <AuthScreen onLogin={handleLogin} />
      </ErrorBoundary>
    );
  }

  const isKitchenUser = [
    UserRole.STAFF,
    UserRole.KITCHEN_STAFF,
    UserRole.COUNTER_STAFF,
    UserRole.CANTEEN_MANAGER,
    UserRole.VENDOR_ADMIN,
    UserRole.ADMIN,
    UserRole.SUPER_ADMIN,
  ].includes(currentUser.role);

  const isFacultyUser = currentUser.role === UserRole.FACULTY;
  const isStudentUser = currentUser.role === UserRole.STUDENT || currentUser.role === UserRole.CUSTOMER;

  if (isKitchenUser && (currentPath.startsWith('/student') || currentPath.startsWith('/faculty') || currentPath === '/' || currentPath === '/login')) {
    if (currentPath !== '/kitchen') navigateTo('/kitchen');
  } else if (isFacultyUser && (currentPath.startsWith('/student') || currentPath.startsWith('/kitchen') || currentPath === '/' || currentPath === '/login')) {
    if (!currentPath.startsWith('/faculty')) navigateTo('/faculty');
  } else if (isStudentUser && (currentPath.startsWith('/faculty') || currentPath.startsWith('/kitchen') || currentPath === '/' || currentPath === '/login')) {
    if (!currentPath.startsWith('/student')) navigateTo('/student');
  }

  return (
    <ErrorBoundary>
      <div className="relative min-h-screen bg-slate-50 dark:bg-[#070b14]">
        {isKitchenUser && (
          <StaffPortal
            currentUser={currentUser}
            currentPath={currentPath}
            onNavigate={navigateTo}
            orders={orders}
            onUpdateStatus={handleUpdateOrderStatus}
            menuItems={menuItems}
            onUpdateMenu={handleUpdateMenu}
            onLogout={handleLogout}
            onUserUpdated={(u) => setCurrentUser(u)}
            onRefreshData={async () => {
              await refreshData();
              broadcastSync();
            }}
            userRole={currentUser.role}
          />
        )}

        {isFacultyUser && (
          <FacultyPortal
            currentUser={currentUser}
            menuItems={menuItems}
            orders={orders}
            cart={cart}
            onAddToCart={handleAddToCart}
            onUpdateCartQuantity={handleUpdateCartQuantity}
            onRemoveFromCart={handleRemoveFromCart}
            onClearCart={handleClearCart}
            onLogout={handleLogout}
            onUserUpdated={(u) => setCurrentUser(u)}
            activePathTab={activeTab}
            onNavigateTab={handleNavigateTab}
            onRefreshData={async () => {
              await refreshData();
              broadcastSync();
            }}
          />
        )}

        {isStudentUser && (
          <StudentPortal
            currentUser={currentUser}
            menuItems={menuItems}
            orders={orders}
            cart={cart}
            onAddToCart={handleAddToCart}
            onUpdateCartQuantity={handleUpdateCartQuantity}
            onRemoveFromCart={handleRemoveFromCart}
            onClearCart={handleClearCart}
            onLogout={handleLogout}
            onUserUpdated={(u) => setCurrentUser(u)}
            activePathTab={activeTab}
            onNavigateTab={handleNavigateTab}
            onRefreshData={async () => {
              await refreshData();
              broadcastSync();
            }}
          />
        )}

        {!isKitchenUser && (
          <ChatWidget
            menu={menuItems}
            userName={currentUser?.name || 'Guest'}
            orders={orders}
            onAddToCart={handleAddToCart}
          />
        )}
      </div>
    </ErrorBoundary>
  );
};

export default App;
