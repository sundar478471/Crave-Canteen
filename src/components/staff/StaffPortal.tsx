import React, { useState, useEffect, useCallback } from 'react';
import { Order, OrderStatus, FoodItem, User, UserRole } from '../../types';
import { serverApi } from '../../services/api/serverApi';
import { ThemeSelector } from '../common/ThemeSelector';
import { OrderDetailsModal } from '../orders/OrderDetailsModal';
import { AdminPosTerminal } from './AdminPosTerminal';
import { QrFulfillmentScanner } from './QrFulfillmentScanner';
import {
  ChefHat, LayoutDashboard, ClipboardList, KeyRound, Flame, PackageCheck,
  History, Utensils, Package, Users, ShieldCheck, LogOut, RefreshCw,
  CheckCircle2, AlertCircle, Loader2, Plus, X, ArrowRight, Eye, Edit3, Trash2, RotateCcw, Monitor, QrCode, Volume2, VolumeX, Hash, Search, Upload, Image as ImageIcon
} from 'lucide-react';

interface StaffPortalProps {
  currentUser?: User | null;
  currentPath?: string;
  onNavigate?: (path: string) => void;
  orders: Order[];
  onUpdateStatus: (orderId: string, status: OrderStatus, extra?: Partial<Order>) => void;
  menuItems: FoodItem[];
  onUpdateMenu: (menu: FoodItem[]) => void;
  onLogout: () => void;
  onUserUpdated?: (user: User) => void;
  onSwitchToOrdering?: () => void;
  onRefreshData?: () => Promise<void> | void;
  userRole?: string;
}

type PortalTab =
  | 'dashboard'
  | 'pos'
  | 'qr-scan'
  | 'incoming'
  | 'arrived'
  | 'preparing'
  | 'ready'
  | 'history'
  | 'menu'
  | 'users'
  | 'audit';

const StaffPortal: React.FC<StaffPortalProps> = ({
  currentUser,
  orders,
  onUpdateStatus,
  menuItems,
  onUpdateMenu,
  onLogout,
  onRefreshData,
}) => {
  const isAdmin = Boolean(
    currentUser &&
      [UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.CANTEEN_MANAGER, UserRole.VENDOR_ADMIN].includes(
        currentUser.role
      )
  );

  const [activeTab, setActiveTab] = useState<PortalTab>('dashboard');
  const [historyFilter, setHistoryFilter] = useState<'ALL' | 'PENDING' | 'ARRIVED' | 'PREPARING' | 'READY' | 'COLLECTED' | 'CANCELLED' | 'EXPIRED'>('ALL');
  const [historySearch, setHistorySearch] = useState('');
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [paymentGatewayStatus, setPaymentGatewayStatus] = useState<'ACTIVE' | 'DISABLED' | 'NOT_INTEGRATED'>('NOT_INTEGRATED');
  const [inspectOrder, setInspectOrder] = useState<Order | null>(null);
  const [viewingFood, setViewingFood] = useState<FoodItem | null>(null);
  const [editingFood, setEditingFood] = useState<{ id: string; name: string; price: string; category: string; description: string; imageUrl: string } | null>(null);
  const [stockEditItem, setStockEditItem] = useState<{ id: string; name: string; stockQuantity: string; reservedQuantity: number; version?: number } | null>(null);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [viewingUser, setViewingUser] = useState<User | null>(null);
  const [editingUser, setEditingUser] = useState<{
    id: string;
    name: string;
    email: string;
    role: string;
    status: 'ACTIVE' | 'SUSPENDED' | 'INACTIVE';
    department: string;
    employeeId: string;
    studentId: string;
    phoneNumber: string;
    password: string;
  } | null>(null);
  const [savingUserEdit, setSavingUserEdit] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Token verification inputs
  const [arrivalTokenInput, setArrivalTokenInput] = useState('');
  const [collectionTokenInput, setCollectionTokenInput] = useState('');
  const [verifyingToken, setVerifyingToken] = useState(false);

  // Admin data states
  const [adminStats, setAdminStats] = useState<any>(null);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [usersList, setUsersList] = useState<User[]>([]);
  const [loadingAdmin, setLoadingAdmin] = useState(false);

  // Create food item modal
  const [showAddFood, setShowAddFood] = useState(false);
  const [newFood, setNewFood] = useState({
    name: '',
    description: '',
    price: '',
    category: 'Snacks',
    stockQuantity: '20',
    isVegetarian: true,
    imageUrl: '',
  });

  const handleFoodImageFile = (file: File | undefined, onLoaded: (url: string) => void) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFeedback({ type: 'error', message: 'Please select a valid image file (PNG, JPG, WebP).' });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const raw = String(reader.result || '');
      const img = new window.Image();
      img.onload = () => {
        const maxDim = 640;
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w >= h) {
            h = Math.round((h * maxDim) / w);
            w = maxDim;
          } else {
            w = Math.round((w * maxDim) / h);
            h = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, w, h);
          onLoaded(canvas.toDataURL('image/jpeg', 0.82));
        } else {
          onLoaded(raw);
        }
      };
      img.onerror = () => onLoaded(raw);
      img.src = raw;
    };
    reader.readAsDataURL(file);
  };

  // Create user modal (Admin)
  const [showAddUser, setShowAddUser] = useState(false);
  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    password: '',
    role: 'STAFF',
    department: '',
    employeeId: '',
  });

  const loadAdminData = useCallback(async () => {
    setLoadingAdmin(true);
    try {
      if (isAdmin) {
        const [dash, logs, usrs] = await Promise.all([
          serverApi.getAdminDashboard(),
          serverApi.getAuditLogs(100),
          serverApi.listUsers(),
        ]);
        setAdminStats(dash);
        setAuditLogs(logs);
        setUsersList(usrs);
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err?.message || 'Failed to load operational data' });
    } finally {
      setLoadingAdmin(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(null), 4500);
    return () => clearTimeout(timer);
  }, [feedback]);

  useEffect(() => {
    serverApi
      .getPaymentStatus()
      .then((res) => setPaymentGatewayStatus(res.status))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (activeTab === 'dashboard' || activeTab === 'users' || activeTab === 'audit' || activeTab === 'menu') {
      loadAdminData();
    }
  }, [activeTab, loadAdminData]);

  // Keep Admin dashboard stats & audit logs in sync automatically when orders change
  const ordersSyncKey = orders.map((o) => `${o.id}:${o.status}:${o.paymentStatus}`).join('|');
  useEffect(() => {
    if (!isAdmin) return;
    if (activeTab !== 'dashboard' && activeTab !== 'audit') return;
    Promise.all([
      serverApi.getAdminDashboard().then(setAdminStats).catch(() => {}),
      activeTab === 'audit' ? serverApi.getAuditLogs(100).then(setAuditLogs).catch(() => {}) : Promise.resolve(),
    ]);
  }, [isAdmin, activeTab, ordersSyncKey]);

  const handleRefresh = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    setFeedback(null);
    try {
      await Promise.all([
        onRefreshData ? Promise.resolve(onRefreshData()) : Promise.resolve(onUpdateStatus('', OrderStatus.BOOKED)),
        loadAdminData(),
        serverApi.getPaymentStatus().then((res) => setPaymentGatewayStatus(res.status)).catch(() => {}),
      ]);
      setFeedback({ type: 'success', message: 'Orders and dashboard data refreshed.' });
    } catch (err: any) {
      setFeedback({ type: 'error', message: err?.message || 'Refresh failed' });
    } finally {
      setIsRefreshing(false);
    }
  };

  const bookedOrders = orders.filter((o) => o.status === OrderStatus.BOOKED);
  const arrivedOrders = orders.filter((o) => o.status === OrderStatus.ARRIVED);
  const preparingOrders = orders.filter((o) => o.status === OrderStatus.PREPARING);
  const readyOrders = orders.filter((o) => o.status === OrderStatus.READY);
  const historyOrders = orders.filter((o) =>
    [OrderStatus.COLLECTED, OrderStatus.COMPLETED, OrderStatus.CANCELLED, OrderStatus.EXPIRED, OrderStatus.REFUNDED].includes(o.status)
  );

  const historyGroups: Array<{
    id: 'ALL' | 'PENDING' | 'ARRIVED' | 'PREPARING' | 'READY' | 'COLLECTED' | 'CANCELLED' | 'EXPIRED';
    label: string;
    match: (o: Order) => boolean;
    badgeClass: string;
  }> = [
    {
      id: 'ALL',
      label: 'All Orders',
      match: () => true,
      badgeClass: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200',
    },
    {
      id: 'PENDING',
      label: 'Pending',
      match: (o) => [OrderStatus.BOOKED, OrderStatus.PENDING_PAYMENT, OrderStatus.PAID, OrderStatus.ACCEPTED].includes(o.status),
      badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
    },
    {
      id: 'ARRIVED',
      label: 'Arrive',
      match: (o) => o.status === OrderStatus.ARRIVED,
      badgeClass: 'bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-300',
    },
    {
      id: 'PREPARING',
      label: 'Prepare',
      match: (o) => o.status === OrderStatus.PREPARING,
      badgeClass: 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-300',
    },
    {
      id: 'READY',
      label: 'Ready',
      match: (o) => o.status === OrderStatus.READY,
      badgeClass: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300',
    },
    {
      id: 'COLLECTED',
      label: 'Collected / Deliver',
      match: (o) => [OrderStatus.COLLECTED, OrderStatus.COMPLETED].includes(o.status),
      badgeClass: 'bg-teal-100 text-teal-800 dark:bg-teal-900/40 dark:text-teal-300',
    },
    {
      id: 'CANCELLED',
      label: 'Cancel',
      match: (o) => [OrderStatus.CANCELLED, OrderStatus.PAYMENT_FAILED, OrderStatus.REFUND_PENDING, OrderStatus.REFUNDED].includes(o.status),
      badgeClass: 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300',
    },
    {
      id: 'EXPIRED',
      label: 'Expired',
      match: (o) => o.status === OrderStatus.EXPIRED,
      badgeClass: 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
    },
  ];

  const activeHistoryGroup = historyGroups.find((g) => g.id === historyFilter) || historyGroups[0];
  const filteredHistoryOrders = orders.filter((o) => {
    if (!activeHistoryGroup.match(o)) return false;
    const q = historySearch.trim().toLowerCase();
    if (!q) return true;
    return (
      o.id.toLowerCase().includes(q) ||
      (o.shortCode || '').toLowerCase().includes(q) ||
      (o.userName || '').toLowerCase().includes(q)
    );
  });

  const handleVerifyArrival = async (e: React.FormEvent, orderId?: string) => {
    e.preventDefault();
    if (!arrivalTokenInput.trim()) return;
    setVerifyingToken(true);
    setFeedback(null);
    try {
      const updated = await serverApi.verifyArrival(arrivalTokenInput.trim(), orderId);
      setArrivalTokenInput('');
      setFeedback({ type: 'success', message: `Arrival Verified Successfully — Order ${updated.shortCode} (${updated.id}) is now Arrived.` });
      await onUpdateStatus(updated.id, OrderStatus.ARRIVED);
    } catch (err: any) {
      setFeedback({ type: 'error', message: err?.message || 'Arrival verification failed' });
    } finally {
      setVerifyingToken(false);
    }
  };

  const handleStartPreparing = async (order: Order) => {
    setBusyOrderId(order.id);
    setFeedback(null);
    try {
      const updated = await serverApi.startPreparing(order.id, order.version);
      setFeedback({ type: 'success', message: `Order ${updated.shortCode} moved to Preparing.` });
      await onUpdateStatus(updated.id, OrderStatus.PREPARING);
    } catch (err: any) {
      setFeedback({ type: 'error', message: err?.message || 'Could not start preparing' });
    } finally {
      setBusyOrderId(null);
    }
  };

  const speakOrderReady = useCallback(
    (order: { shortCode?: string; id: string; items: Array<{ name: string; quantity: number }> }, force = false) => {
      if (!force && !voiceEnabled) return;
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      try {
        window.speechSynthesis.cancel();
        const itemsText = order.items.map((i) => `${i.quantity} ${i.name}`).join(', ');
        const msg = new SpeechSynthesisUtterance(
          `Order ${order.shortCode || order.id} is ready for pickup. Items: ${itemsText}`
        );
        msg.rate = 0.95;
        msg.pitch = 1;
        window.speechSynthesis.speak(msg);
      } catch {
        // ignore speech synthesis errors
      }
    },
    [voiceEnabled]
  );

  const handleMarkReady = async (order: Order) => {
    setBusyOrderId(order.id);
    setFeedback(null);
    try {
      const updated = await serverApi.markReady(order.id, order.version);
      setFeedback({ type: 'success', message: `Order ${updated.shortCode} is Ready! Collection token issued to student.` });
      speakOrderReady(updated as unknown as Order);
      await onUpdateStatus(updated.id, OrderStatus.READY);
    } catch (err: any) {
      setFeedback({ type: 'error', message: err?.message || 'Could not mark ready' });
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleVerifyCollection = async (e: React.FormEvent, orderId?: string) => {
    e.preventDefault();
    if (!collectionTokenInput.trim()) return;
    setVerifyingToken(true);
    setFeedback(null);
    try {
      const updated = await serverApi.verifyCollection(collectionTokenInput.trim(), orderId);
      setCollectionTokenInput('');
      setFeedback({ type: 'success', message: `Collection verified! Order ${updated.shortCode} marked Collected.` });
      await onUpdateStatus(updated.id, OrderStatus.COLLECTED);
    } catch (err: any) {
      setFeedback({ type: 'error', message: err?.message || 'Collection verification failed' });
    } finally {
      setVerifyingToken(false);
    }
  };

  const handleReactivateOrder = async (order: Order) => {
    setBusyOrderId(order.id);
    setFeedback(null);
    try {
      const updated = await serverApi.reactivateOrder(order.id, order.version);
      setFeedback({
        type: 'success',
        message: `Order ${updated.shortCode} reactivated (Booked) with new arrival token ${updated.arrivalToken?.token || ''}.`,
      });
      await onUpdateStatus(updated.id, OrderStatus.BOOKED);
    } catch (err: any) {
      setFeedback({ type: 'error', message: err?.message || 'Failed to reactivate expired order' });
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleStockAdjust = async (item: FoodItem, delta: number) => {
    setFeedback(null);
    try {
      await serverApi.adjustStock(item.id, {
        delta,
        expectedVersion: (item as any).version,
        reason: delta > 0 ? 'KITCHEN_RESTOCK' : 'KITCHEN_DEDUCTION',
      });
      setFeedback({ type: 'success', message: `Updated stock for ${item.name}.` });
      await onUpdateMenu(menuItems);
      await loadAdminData();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err?.message || 'Stock adjustment failed' });
    }
  };

  const handleSetExactStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stockEditItem) return;
    const nextStock = Math.floor(Number(stockEditItem.stockQuantity));
    if (!Number.isFinite(nextStock) || nextStock < 0) {
      setFeedback({ type: 'error', message: 'Enter a valid non-negative stock quantity.' });
      return;
    }
    if (nextStock < stockEditItem.reservedQuantity) {
      setFeedback({
        type: 'error',
        message: `Total stock (${nextStock}) cannot be less than currently reserved portions (${stockEditItem.reservedQuantity}).`,
      });
      return;
    }
    setFeedback(null);
    try {
      await serverApi.adjustStock(stockEditItem.id, {
        stockQuantity: nextStock,
        expectedVersion: stockEditItem.version,
        reason: 'ADMIN_STOCK_SET',
      });
      setFeedback({ type: 'success', message: `Stock for ${stockEditItem.name} set to ${nextStock}.` });
      setStockEditItem(null);
      await onUpdateMenu(menuItems);
      await loadAdminData();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err?.message || 'Stock update failed' });
    }
  };

  const handleToggleAvailability = async (item: FoodItem) => {
    setFeedback(null);
    try {
      await serverApi.updateFoodItem(item.id, { isAvailable: !item.isAvailable });
      setFeedback({ type: 'success', message: `${item.name} marked ${!item.isAvailable ? 'Available' : 'Disabled'}.` });
      await onUpdateMenu(menuItems);
    } catch (err: any) {
      setFeedback({ type: 'error', message: err?.message || 'Update failed' });
    }
  };

  const handleCreateFood = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      await serverApi.createFoodItem({
        name: newFood.name,
        description: newFood.description,
        price: Number(newFood.price),
        category: newFood.category,
        stockQuantity: Number(newFood.stockQuantity),
        isVegetarian: newFood.isVegetarian,
        imageUrl: newFood.imageUrl.trim() || undefined,
      });
      setShowAddFood(false);
      setNewFood({ name: '', description: '', price: '', category: 'Snacks', stockQuantity: '20', isVegetarian: true, imageUrl: '' });
      setFeedback({ type: 'success', message: 'Food item created.' });
      await onUpdateMenu(menuItems);
    } catch (err: any) {
      setFeedback({ type: 'error', message: err?.message || 'Failed to create food item' });
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      await serverApi.createUser(newUser);
      setShowAddUser(false);
      setNewUser({ name: '', email: '', password: '', role: 'STAFF', department: '', employeeId: '' });
      setFeedback({ type: 'success', message: 'User account created.' });
      await loadAdminData();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err?.message || 'Failed to create user' });
    }
  };

  const handleToggleUserStatus = async (u: User) => {
    const nextStatus = u.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    try {
      await serverApi.updateUserStatus(u.id, nextStatus);
      setFeedback({ type: 'success', message: `User ${u.name} set to ${nextStatus}.` });
      await loadAdminData();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err?.message || 'Failed to update user status' });
    }
  };

  const openEditUser = (u: User) => {
    setEditingUser({
      id: u.id,
      name: u.name,
      email: u.email,
      role: String(u.role),
      status: (u.status as 'ACTIVE' | 'SUSPENDED' | 'INACTIVE') || 'ACTIVE',
      department: u.department || '',
      employeeId: u.employeeId || '',
      studentId: u.studentId || '',
      phoneNumber: u.phoneNumber || '',
      password: '',
    });
  };

  const handleSaveUserEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setSavingUserEdit(true);
    setFeedback(null);
    try {
      await serverApi.updateUser(editingUser.id, {
        name: editingUser.name,
        email: editingUser.email,
        role: editingUser.role,
        status: editingUser.status,
        department: editingUser.department,
        employeeId: editingUser.employeeId,
        studentId: editingUser.studentId,
        phoneNumber: editingUser.phoneNumber,
        password: editingUser.password.trim() || undefined,
      });
      setEditingUser(null);
      setFeedback({ type: 'success', message: 'User account updated.' });
      await loadAdminData();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err?.message || 'Failed to update user' });
    } finally {
      setSavingUserEdit(false);
    }
  };

  const handleDeleteUser = async (u: User) => {
    if (typeof window !== 'undefined' && !window.confirm(`Delete user "${u.name}" (${u.email})? This cannot be undone.`)) {
      return;
    }
    setFeedback(null);
    try {
      await serverApi.deleteUser(u.id);
      setFeedback({ type: 'success', message: `User ${u.name} deleted.` });
      await loadAdminData();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err?.message || 'Failed to delete user' });
    }
  };

  const navItems: Array<{ id: PortalTab; label: string; count?: number; icon: any; adminOnly?: boolean }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'pos', label: 'POS Terminal', icon: Monitor, adminOnly: true },
    { id: 'qr-scan', label: 'QR Scan & Fulfill', icon: QrCode },
    { id: 'incoming', label: 'Incoming (Booked)', count: bookedOrders.length, icon: ClipboardList },
    { id: 'arrived', label: 'Arrived', count: arrivedOrders.length, icon: KeyRound },
    { id: 'preparing', label: 'Preparing', count: preparingOrders.length, icon: Flame },
    { id: 'ready', label: 'Ready', count: readyOrders.length, icon: PackageCheck },
    { id: 'history', label: 'Order History', count: historyOrders.length, icon: History },
    { id: 'menu', label: 'Menu & Inventory', icon: Package },
    { id: 'users', label: 'Users & Staff', icon: Users, adminOnly: true },
    { id: 'audit', label: 'Audit Logs', icon: ShieldCheck, adminOnly: true },
  ];

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#fafaf9] dark:bg-[#0c0d10] text-zinc-900 dark:text-zinc-100">
      {/* Sidebar */}
      <aside className="w-full lg:w-64 bg-white dark:bg-[#14161b] border-b lg:border-b-0 lg:border-r border-zinc-200 dark:border-zinc-800 p-4 flex flex-col justify-between shrink-0">
        <div>
          <div className="flex items-center justify-between mb-5 px-2">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-orange-700 dark:bg-orange-600 text-white flex items-center justify-center">
                <ChefHat className="w-4 h-4" />
              </div>
              <div>
                <h1 className="text-sm font-semibold">CraveCanteen</h1>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {isAdmin ? 'Admin & Kitchen' : 'Kitchen Operations'}
                </p>
              </div>
            </div>
            <ThemeSelector />
          </div>

          <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0" aria-label="Kitchen navigation">
            {navItems
              .filter((n) => !n.adminOnly || isAdmin)
              .map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-orange-700 dark:bg-orange-600 text-white'
                        : 'text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </span>
                    {item.count !== undefined && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs tabular-nums font-medium ${
                          active ? 'bg-white/20 text-white' : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300'
                        }`}
                      >
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}
          </nav>
        </div>

        <div className="hidden lg:block pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <div className="px-2">
            <p className="text-xs font-bold truncate">{currentUser?.name}</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {currentUser?.role} • {currentUser?.email}
            </p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold capitalize">
              {navItems.find((n) => n.id === activeTab)?.label}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Server-authoritative workflow: Booked → Arrived → Preparing → Ready → Collected
            </p>
          </div>
          <div className="flex items-center gap-2">
            {(() => {
              const effectivePayStatus = adminStats?.integrations?.payment?.status || paymentGatewayStatus;
              const isActive = effectivePayStatus === 'ACTIVE';
              return (
                <span
                  className={`px-3 py-1 rounded-full border text-[11px] font-bold ${
                    isActive
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                      : 'bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-300'
                  }`}
                >
                  Payment: {effectivePayStatus}
                </span>
              );
            })()}
            <button
              type="button"
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span>{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="lg:hidden px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 text-xs font-semibold"
            >
              Sign Out
            </button>
          </div>
        </header>

        {feedback && (
          <div
            role="alert"
            className={`fixed top-4 right-4 z-50 w-[calc(100vw-2rem)] sm:w-auto max-w-md p-3.5 rounded-2xl border shadow-lg flex items-center justify-between gap-3 text-xs font-semibold animate-fadeIn ${
              feedback.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950/95 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                : 'bg-rose-50 dark:bg-rose-950/95 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
            }`}
          >
            <span className="flex items-center gap-2">
              {feedback.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
              <span>{feedback.message}</span>
            </span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label="Dismiss notification"
              className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* DASHBOARD TAB */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl bg-white dark:bg-[#14161b] border border-zinc-200 dark:border-zinc-800">
                <p className="text-xs text-zinc-500">Incoming (Booked)</p>
                <p className="text-2xl font-semibold tabular-nums mt-1">{bookedOrders.length}</p>
              </div>
              <div className="p-4 rounded-xl bg-white dark:bg-[#14161b] border border-zinc-200 dark:border-zinc-800">
                <p className="text-xs text-zinc-500">Arrived (Awaiting Prep)</p>
                <p className="text-2xl font-semibold tabular-nums mt-1 text-orange-700 dark:text-orange-400">{arrivedOrders.length}</p>
              </div>
              <div className="p-4 rounded-xl bg-white dark:bg-[#14161b] border border-zinc-200 dark:border-zinc-800">
                <p className="text-xs text-zinc-500">Preparing</p>
                <p className="text-2xl font-semibold tabular-nums mt-1 text-amber-700 dark:text-amber-400">{preparingOrders.length}</p>
              </div>
              <div className="p-4 rounded-xl bg-white dark:bg-[#14161b] border border-zinc-200 dark:border-zinc-800">
                <p className="text-xs text-zinc-500">Ready for Pickup</p>
                <p className="text-2xl font-semibold tabular-nums mt-1 text-emerald-700 dark:text-emerald-400">{readyOrders.length}</p>
              </div>
            </div>

            {isAdmin && adminStats && (
              <>
                <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Revenue &amp; Collections by Payment Method</h3>
                    <span className="text-xs text-slate-500">Paid &amp; Collected Orders</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                    <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50">
                      <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">Total Collected</p>
                      <p className="text-lg font-bold tabular-nums text-emerald-900 dark:text-emerald-200 mt-0.5">
                        ₹{Number(adminStats.revenue?.totalPaid ?? 0).toLocaleString('en-IN')}
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
                      <p className="text-[11px] font-medium text-slate-500">Cash / Counter</p>
                      <p className="text-lg font-bold tabular-nums mt-0.5">
                        ₹{Number(adminStats.revenue?.cash ?? 0).toLocaleString('en-IN')}
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
                      <p className="text-[11px] font-medium text-slate-500">UPI / Razorpay</p>
                      <p className="text-lg font-bold tabular-nums text-indigo-700 dark:text-indigo-400 mt-0.5">
                        ₹{Number(adminStats.revenue?.upi ?? 0).toLocaleString('en-IN')}
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
                      <p className="text-[11px] font-medium text-slate-500">Campus Wallet</p>
                      <p className="text-lg font-bold tabular-nums text-orange-700 dark:text-orange-400 mt-0.5">
                        ₹{Number(adminStats.revenue?.wallet ?? 0).toLocaleString('en-IN')}
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
                      <p className="text-[11px] font-medium text-slate-500">Other</p>
                      <p className="text-lg font-bold tabular-nums mt-0.5">
                        ₹{Number(adminStats.revenue?.other ?? 0).toLocaleString('en-IN')}
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50">
                      <p className="text-[11px] font-medium text-amber-700 dark:text-amber-400">Pending Payment</p>
                      <p className="text-lg font-bold tabular-nums text-amber-900 dark:text-amber-200 mt-0.5">
                        ₹{Number(adminStats.revenue?.pending ?? 0).toLocaleString('en-IN')}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Orders (Database)</h3>
                    <p className="text-sm">Total: <strong>{adminStats.orders.total}</strong></p>
                    <p className="text-sm">Active: <strong>{adminStats.orders.active}</strong></p>
                    <p className="text-sm">Collected: <strong>{adminStats.orders.completed}</strong></p>
                    <p className="text-sm">Cancelled / Expired: <strong>{adminStats.orders.cancelled + adminStats.orders.expired}</strong></p>
                  </div>
                  <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Inventory Summary</h3>
                    <p className="text-sm">Total Menu Items: <strong>{adminStats.inventory.totalItems}</strong></p>
                    <p className="text-sm text-emerald-600">Available: <strong>{adminStats.inventory.availableItems}</strong></p>
                    <p className="text-sm text-rose-600">Out of Stock: <strong>{adminStats.inventory.outOfStockItems}</strong></p>
                    <p className="text-sm text-amber-600">Low Stock: <strong>{adminStats.inventory.lowStockItems}</strong></p>
                  </div>
                  <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Users &amp; Integrations</h3>
                    <p className="text-sm">Total Accounts: <strong>{adminStats.users.total}</strong></p>
                    <p className="text-sm">Students / Faculty: <strong>{adminStats.users.customers}</strong></p>
                    <p className="text-sm">Kitchen / Admin: <strong>{adminStats.users.staff}</strong></p>
                    <p className="text-xs text-amber-600 font-semibold pt-1">
                      Payment: {adminStats.integrations.payment.status}
                    </p>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* ADMIN POS TERMINAL */}
        {activeTab === 'pos' && isAdmin && (
          <AdminPosTerminal
            menuItems={menuItems}
            orders={orders}
            cashierName={currentUser?.name || 'Admin'}
            onOrderCreated={async () => {
              await (onRefreshData ? onRefreshData() : onUpdateStatus('', OrderStatus.BOOKED));
              await loadAdminData();
            }}
            onNotify={(type, message) => setFeedback({ type, message })}
          />
        )}

        {/* QR BILL SCANNER & ITEM FULFILLMENT */}
        {activeTab === 'qr-scan' && (
          <QrFulfillmentScanner
            onOrderUpdated={async (orderId, nextStatus) => {
              await onUpdateStatus(orderId, nextStatus);
            }}
            onNotify={(type, message) => setFeedback({ type, message })}
          />
        )}

        {/* INCOMING (BOOKED) + ARRIVAL VERIFICATION */}
        {activeTab === 'incoming' && (
          <div className="space-y-6">
            <QrFulfillmentScanner
              onOrderUpdated={async (orderId, nextStatus) => {
                await onUpdateStatus(orderId, nextStatus);
              }}
              onNotify={(type, message) => setFeedback({ type, message })}
            />
            <form onSubmit={(e) => handleVerifyArrival(e)} className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
              <label htmlFor="arrival-token-input" className="block text-sm font-bold">
                Verify Student Arrival – Token or Order Reference
              </label>
              <p className="text-xs text-slate-500">
                Enter the student&apos;s arrival token or order reference to verify arrival.
              </p>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="arrival-token-input"
                  type="text"
                  value={arrivalTokenInput}
                  onChange={(e) => setArrivalTokenInput(e.target.value)}
                  placeholder="Enter Arrival Token (ARR-...) or Order Reference (CC-...)"
                  className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-sm"
                />
                <button
                  type="submit"
                  disabled={verifyingToken || !arrivalTokenInput.trim()}
                  className="px-5 py-2.5 rounded-lg bg-orange-700 hover:bg-orange-800 dark:bg-orange-600 dark:hover:bg-orange-700 disabled:opacity-50 text-white text-xs font-medium flex items-center justify-center gap-2"
                >
                  {verifyingToken ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
                  <span>Verify Arrival</span>
                </button>
              </div>
            </form>

            {bookedOrders.length === 0 ? (
              <div className="p-8 text-center rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-500">
                No incoming Booked orders awaiting arrival.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {bookedOrders.map((order) => (
                  <div key={order.id} className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="font-black text-sm">{order.shortCode || order.id}</span>
                      <span className="px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-600 text-[11px] font-bold">
                        Booked (Awaiting Arrival)
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">{order.userName} • {new Date(order.createdAt).toLocaleTimeString()}</p>
                    <ul className="text-xs space-y-1 pt-1">
                      {order.items.map((i, idx) => (
                        <li key={idx}>{i.quantity}x {i.name} — ₹{i.price * i.quantity}</li>
                      ))}
                    </ul>
                    <p className="text-xs font-medium pt-1 tabular-nums">Total: ₹{order.totalAmount} (Payment: {order.paymentStatus || 'NOT_INTEGRATED'})</p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => speakOrderReady(order, true)}
                        className="px-3 py-2 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                        title="Announce order number and items"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>Speak</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setInspectOrder(order)}
                        className="flex-1 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium flex items-center justify-center gap-1.5 hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>View Details</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ARRIVED ORDERS -> START PREPARING */}
        {activeTab === 'arrived' && (
          <div className="space-y-4">
            <QrFulfillmentScanner
              onOrderUpdated={async (orderId, nextStatus) => {
                await onUpdateStatus(orderId, nextStatus);
              }}
              onNotify={(type, message) => setFeedback({ type, message })}
            />
            {arrivedOrders.length === 0 ? (
              <div className="p-8 text-center rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-500">
                No arrived orders waiting for preparation.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {arrivedOrders.map((order) => {
                  const isUnpaidOnline =
                    (order.paymentMethod === 'RAZORPAY' || order.paymentStatus === 'FAILED') &&
                    order.paymentStatus !== 'PAID';
                  return (
                    <div key={order.id} className="p-4 rounded-xl bg-white dark:bg-[#14161b] border border-zinc-200 dark:border-zinc-800 space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="font-semibold text-sm tabular-nums">{order.shortCode || order.id}</span>
                        <span className="px-2.5 py-0.5 rounded-full bg-orange-500/10 text-orange-700 dark:text-orange-400 text-xs font-medium">Arrived</span>
                      </div>
                      <p className="text-xs text-zinc-500">{order.userName} • Payment: {order.paymentStatus || 'NOT_INTEGRATED'}</p>
                      <ul className="text-xs space-y-1">
                        {order.items.map((i, idx) => (
                          <li key={idx}>{i.quantity}x {i.name}</li>
                        ))}
                      </ul>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setInspectOrder(order)}
                          className="px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium flex items-center gap-1 hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Details</span>
                        </button>
                        <button
                          type="button"
                          disabled={busyOrderId === order.id || isUnpaidOnline}
                          onClick={() => handleStartPreparing(order)}
                          className="flex-1 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          {busyOrderId === order.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Flame className="w-4 h-4" />}
                          <span>{isUnpaidOnline ? `Unpaid (${order.paymentStatus})` : 'Start Preparing'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* PREPARING -> MARK READY */}
        {activeTab === 'preparing' && (
          <div className="space-y-4">
            <QrFulfillmentScanner
              onOrderUpdated={async (orderId, nextStatus) => {
                await onUpdateStatus(orderId, nextStatus);
              }}
              onNotify={(type, message) => setFeedback({ type, message })}
            />
            {preparingOrders.length === 0 ? (
              <div className="p-8 text-center rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-500">
                No orders currently in preparation.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {preparingOrders.map((order) => (
                  <div key={order.id} className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="font-black text-sm">{order.shortCode || order.id}</span>
                      <span className="px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-600 text-[11px] font-bold">Preparing</span>
                    </div>
                    <p className="text-xs text-slate-500">{order.userName}</p>
                    <ul className="text-xs space-y-1">
                      {order.items.map((i, idx) => (
                        <li key={idx}>{i.quantity}x {i.name}</li>
                      ))}
                    </ul>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setInspectOrder(order)}
                        className="px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium flex items-center gap-1 hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Details</span>
                      </button>
                      <button
                        type="button"
                        disabled={busyOrderId === order.id}
                        onClick={() => handleMarkReady(order)}
                        className="flex-1 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        {busyOrderId === order.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <PackageCheck className="w-4 h-4" />}
                        <span>Mark Ready &amp; Issue Collection Token</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* READY -> COLLECTION VERIFICATION */}
        {activeTab === 'ready' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2 p-4 rounded-2xl bg-white dark:bg-[#14161b] border border-zinc-200 dark:border-zinc-800">
              <div>
                <h3 className="text-sm font-semibold">Ready for Pickup &amp; Delivery</h3>
                <p className="text-xs text-zinc-500">Automatically speaks order number and food items when marked Ready.</p>
              </div>
              <button
                type="button"
                onClick={() => setVoiceEnabled((v) => !v)}
                className={`px-3 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                  voiceEnabled
                    ? 'border-emerald-300 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300'
                    : 'border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400'
                }`}
              >
                {voiceEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                <span>Voice: {voiceEnabled ? 'On' : 'Muted'}</span>
              </button>
            </div>

            <QrFulfillmentScanner
              onOrderUpdated={async (orderId, nextStatus) => {
                await onUpdateStatus(orderId, nextStatus);
              }}
              onNotify={(type, message) => setFeedback({ type, message })}
            />

            <form onSubmit={(e) => handleVerifyCollection(e)} className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
              <label htmlFor="collection-token-input" className="block text-sm font-bold">
                Verify Student Collection Token (Manual Entry)
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="collection-token-input"
                  type="text"
                  value={collectionTokenInput}
                  onChange={(e) => setCollectionTokenInput(e.target.value)}
                  placeholder="Enter Collection Token (e.g. COL-A1B2C3D4E5F6)"
                  className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-sm"
                />
                <button
                  type="submit"
                  disabled={verifyingToken || !collectionTokenInput.trim()}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-2"
                >
                  {verifyingToken ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                  <span>Verify Collection</span>
                </button>
              </div>
            </form>

            {readyOrders.length === 0 ? (
              <div className="p-8 text-center rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-500">
                No orders currently waiting for pickup.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {readyOrders.map((order) => (
                  <div key={order.id} className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="font-black text-sm">{order.shortCode || order.id}</span>
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 text-[11px] font-bold">Ready</span>
                    </div>
                    <p className="text-xs text-slate-500">{order.userName}</p>
                    <ul className="text-xs space-y-1">
                      {order.items.map((i, idx) => (
                        <li key={idx}>{i.quantity}x {i.name}</li>
                      ))}
                    </ul>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => speakOrderReady(order, true)}
                        className="px-3 py-2 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                        title="Announce order number and items"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>Speak</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setInspectOrder(order)}
                        className="flex-1 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium flex items-center justify-center gap-1.5 hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>View Details</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* HISTORY */}
        {activeTab === 'history' && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold">Order History &amp; Stage Breakdown</h3>
                  <p className="text-xs text-slate-500">Filter orders by Pending, Arrive, Prepare, Ready, Collected / Deliver, Cancel, or Expired.</p>
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={historySearch}
                    onChange={(e) => setHistorySearch(e.target.value)}
                    placeholder="Search CC ref, order ID, customer..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent text-xs focus:outline-none focus:ring-2 focus:ring-orange-600/30"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {historyGroups.map((group) => {
                  const count = orders.filter(group.match).length;
                  const active = historyFilter === group.id;
                  return (
                    <button
                      key={group.id}
                      type="button"
                      onClick={() => setHistoryFilter(group.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${
                        active
                          ? 'bg-orange-700 border-orange-700 text-white dark:bg-orange-600 dark:border-orange-600'
                          : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span>{group.label}</span>
                      <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-semibold tabular-nums ${active ? 'bg-white/20 text-white' : group.badgeClass}`}>
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <tr>
                    <th className="p-3">Order</th>
                    <th className="p-3">Customer</th>
                    <th className="p-3">Items</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Payment</th>
                    <th className="p-3">Total</th>
                    <th className="p-3">Created</th>
                    <th className="p-3">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredHistoryOrders.map((o) => {
                    const statusStyle =
                      historyGroups.find((g) => g.id !== 'ALL' && g.match(o))?.badgeClass ||
                      'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
                    return (
                      <tr key={o.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                        <td className="p-3 font-medium tabular-nums">{o.shortCode || o.id}</td>
                        <td className="p-3">{o.userName}</td>
                        <td className="p-3 text-slate-500 max-w-[220px] truncate">
                          {o.items?.map((i) => `${i.name} ×${i.quantity}`).join(', ') || '—'}
                        </td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded-md text-[11px] font-medium ${statusStyle}`}>
                            {o.status}
                          </span>
                        </td>
                        <td className="p-3">
                          <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                            {o.paymentMethod || 'COUNTER'} · {o.paymentStatus || 'PENDING'}
                          </span>
                        </td>
                        <td className="p-3 tabular-nums font-medium">₹{o.totalAmount}</td>
                        <td className="p-3 tabular-nums text-slate-500">{new Date(o.createdAt).toLocaleString()}</td>
                        <td className="p-3">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setInspectOrder(o)}
                              className="px-2.5 py-1 rounded-md border border-zinc-200 dark:border-zinc-700 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                            >
                              View
                            </button>
                            {isAdmin && o.status === OrderStatus.EXPIRED && (
                              <button
                                type="button"
                                disabled={busyOrderId === o.id}
                                onClick={() => handleReactivateOrder(o)}
                                className="px-2.5 py-1 rounded-md bg-orange-700 hover:bg-orange-800 disabled:opacity-50 text-white text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                              >
                                {busyOrderId === o.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <RotateCcw className="w-3 h-3" />}
                                <span>Reactivate</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredHistoryOrders.length === 0 && (
                    <tr>
                      <td colSpan={8} className="p-6 text-center text-slate-500">
                        No orders found in <span className="font-medium">{activeHistoryGroup.label}</span>.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* MENU & INVENTORY */}
        {activeTab === 'menu' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-bold">Menu Items &amp; Atomic Stock</h3>
              <button
                type="button"
                onClick={() => setShowAddFood(true)}
                className="px-4 py-2 rounded-lg bg-orange-700 hover:bg-orange-800 dark:bg-orange-600 dark:hover:bg-orange-700 text-white text-xs font-medium flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Add Food Item</span>
              </button>
            </div>

            {showAddFood && (
              <form onSubmit={handleCreateFood} className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  required
                  placeholder="Item Name"
                  value={newFood.name}
                  onChange={(e) => setNewFood({ ...newFood, name: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs"
                />
                <input
                  required
                  type="number"
                  min="0"
                  step="1"
                  placeholder="Price (₹)"
                  value={newFood.price}
                  onChange={(e) => setNewFood({ ...newFood, price: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs"
                />
                <input
                  required
                  placeholder="Category"
                  value={newFood.category}
                  onChange={(e) => setNewFood({ ...newFood, category: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs"
                />
                <input
                  required
                  type="number"
                  min="0"
                  placeholder="Initial Stock Portions"
                  value={newFood.stockQuantity}
                  onChange={(e) => setNewFood({ ...newFood, stockQuantity: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs"
                />
                <input
                  placeholder="Description"
                  value={newFood.description}
                  onChange={(e) => setNewFood({ ...newFood, description: e.target.value })}
                  className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs"
                />
                <div className="sm:col-span-2 flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
                  <input
                    placeholder="Photo URL (https://... or upload an image)"
                    value={newFood.imageUrl}
                    onChange={(e) => setNewFood({ ...newFood, imageUrl: e.target.value })}
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs"
                  />
                  <label className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Photo</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        handleFoodImageFile(e.target.files?.[0], (url) =>
                          setNewFood((prev) => ({ ...prev, imageUrl: url }))
                        );
                        e.target.value = '';
                      }}
                    />
                  </label>
                  {newFood.imageUrl && (
                    <img
                      src={newFood.imageUrl}
                      alt="Preview"
                      className="w-10 h-10 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                    />
                  )}
                </div>
                <div className="sm:col-span-2 flex justify-end gap-2">
                  <button type="button" onClick={() => setShowAddFood(false)} className="px-4 py-2 rounded-xl border text-xs">Cancel</button>
                  <button type="submit" className="px-4 py-2 rounded-lg bg-orange-700 hover:bg-orange-800 text-white text-xs font-medium">Save Item</button>
                </div>
              </form>
            )}

            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <tr>
                    <th className="p-3">Item</th>
                    <th className="p-3">Category</th>
                    <th className="p-3">Price</th>
                    <th className="p-3">Total Stock</th>
                    <th className="p-3">Reserved</th>
                    <th className="p-3">Available</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {menuItems.map((item) => {
                    const avail = item.availableQuantity ?? Math.max(0, (item.stockQuantity ?? 0) - (item.reservedQuantity ?? 0));
                    return (
                      <tr key={item.id}>
                        <td className="p-3 font-bold">
                          <div className="flex items-center gap-2.5">
                            {(item.image || (item as any).imageUrl) ? (
                              <img
                                src={item.image || (item as any).imageUrl}
                                alt={item.name}
                                className="w-8 h-8 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                              />
                            ) : (
                              <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center shrink-0">
                                <ImageIcon className="w-3.5 h-3.5" />
                              </div>
                            )}
                            <span>{item.name}</span>
                          </div>
                        </td>
                        <td className="p-3">{item.category}</td>
                        <td className="p-3">₹{item.price}</td>
                        <td className="p-3">{item.stockQuantity}</td>
                        <td className="p-3">{item.reservedQuantity ?? 0}</td>
                        <td className="p-3 font-bold">{avail}</td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${item.isAvailable ? 'bg-emerald-500/10 text-emerald-600' : 'bg-rose-500/10 text-rose-600'}`}>
                            {item.isAvailable ? 'Available' : 'Unavailable'}
                          </span>
                        </td>
                        <td className="p-3 flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setViewingFood(item)}
                            title="View food details"
                            aria-label={`View details for ${item.name}`}
                            className="p-1.5 rounded border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setStockEditItem({
                                id: item.id,
                                name: item.name,
                                stockQuantity: String(item.stockQuantity ?? 0),
                                reservedQuantity: Number(item.reservedQuantity ?? 0),
                                version: (item as any).version,
                              })
                            }
                            title="Set exact stock quantity"
                            aria-label={`Set stock quantity for ${item.name}`}
                            className="px-2.5 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 font-medium inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Hash className="w-3 h-3" />
                            <span>Qty</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setEditingFood({
                                id: item.id,
                                name: item.name,
                                price: String(item.price),
                                category: item.category,
                                description: item.description || '',
                                imageUrl: item.image || (item as any).imageUrl || '',
                              })
                            }
                            className="px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 font-medium inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Edit3 className="w-3 h-3" />
                            <span>Edit</span>
                          </button>
                          <button type="button" onClick={() => handleToggleAvailability(item)} className="px-2 py-1 rounded bg-orange-500/10 text-orange-700 dark:text-orange-400 font-medium">
                            {item.isAvailable ? 'Disable' : 'Enable'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* USERS & STAFF (ADMIN) */}
        {activeTab === 'users' && isAdmin && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-bold">User &amp; Staff Accounts</h3>
              <button
                type="button"
                onClick={() => setShowAddUser(true)}
                className="px-4 py-2 rounded-lg bg-orange-700 hover:bg-orange-800 dark:bg-orange-600 dark:hover:bg-orange-700 text-white text-xs font-medium flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Add User / Staff</span>
              </button>
            </div>

            {showAddUser && (
              <form onSubmit={handleCreateUser} className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input required placeholder="Full Name" value={newUser.name} onChange={(e) => setNewUser({ ...newUser, name: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs" />
                <input required type="email" placeholder="Email" value={newUser.email} onChange={(e) => setNewUser({ ...newUser, email: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs" />
                <input required type="password" minLength={8} placeholder="Password (min 8 chars)" value={newUser.password} onChange={(e) => setNewUser({ ...newUser, password: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs" />
                <select value={newUser.role} onChange={(e) => setNewUser({ ...newUser, role: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs">
                  <option value="STAFF">STAFF</option>
                  <option value="KITCHEN_STAFF">KITCHEN_STAFF</option>
                  <option value="CANTEEN_MANAGER">CANTEEN_MANAGER</option>
                  <option value="ADMIN">ADMIN</option>
                  <option value="FACULTY">FACULTY</option>
                  <option value="STUDENT">STUDENT</option>
                </select>
                <div className="sm:col-span-2 flex justify-end gap-2">
                  <button type="button" onClick={() => setShowAddUser(false)} className="px-4 py-2 rounded-xl border text-xs">Cancel</button>
                  <button type="submit" className="px-4 py-2 rounded-lg bg-orange-700 hover:bg-orange-800 text-white text-xs font-medium">Create User</button>
                </div>
              </form>
            )}

            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <tr>
                    <th className="p-3">Name</th>
                    <th className="p-3">Email</th>
                    <th className="p-3">Role</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {usersList.map((u) => (
                    <tr key={u.id}>
                      <td className="p-3 font-bold">{u.name}</td>
                      <td className="p-3">{u.email}</td>
                      <td className="p-3">{u.role}</td>
                      <td className="p-3">{u.status}</td>
                      <td className="p-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setViewingUser(u)}
                            title="View user details"
                            aria-label={`View ${u.name}`}
                            className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditUser(u)}
                            title="Edit user"
                            aria-label={`Edit ${u.name}`}
                            className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          {u.id !== currentUser?.id && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleToggleUserStatus(u)}
                                className="px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800 font-semibold cursor-pointer"
                              >
                                {u.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteUser(u)}
                                title="Delete user"
                                aria-label={`Delete ${u.name}`}
                                className="p-1.5 rounded-lg border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* AUDIT LOGS (ADMIN) */}
        {activeTab === 'audit' && isAdmin && (
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto">
            {loadingAdmin ? (
              <div className="p-8 text-center text-xs text-slate-500">Loading audit logs...</div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <tr>
                    <th className="p-3">Time</th>
                    <th className="p-3">Action</th>
                    <th className="p-3">Actor</th>
                    <th className="p-3">Entity</th>
                    <th className="p-3">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {auditLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="p-3 whitespace-nowrap">{new Date(log.created_at).toLocaleString()}</td>
                      <td className="p-3 font-bold">{log.action}</td>
                      <td className="p-3">{log.actor_id || 'SYSTEM'} ({log.actor_role || '-'})</td>
                      <td className="p-3">{log.entity_type} {log.entity_id || ''}</td>
                      <td className="p-3 font-mono text-[11px]">{log.details ? JSON.stringify(log.details) : '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
        {/* EDIT FOOD ITEM MODAL */}
        {stockEditItem && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <form onSubmit={handleSetExactStock} className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#14161b] border border-zinc-200 dark:border-zinc-800 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">Set Stock Quantity</h3>
                <button type="button" onClick={() => setStockEditItem(null)} aria-label="Close stock modal">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300">{stockEditItem.name}</p>
              <p className="text-[11px] text-zinc-500">
                Currently reserved by active orders: <strong className="tabular-nums">{stockEditItem.reservedQuantity}</strong>. Total stock must be at least {stockEditItem.reservedQuantity}.
              </p>
              <input
                required
                type="number"
                min={stockEditItem.reservedQuantity}
                step="1"
                value={stockEditItem.stockQuantity}
                onChange={(e) => setStockEditItem({ ...stockEditItem, stockQuantity: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent text-sm font-mono font-semibold"
              />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setStockEditItem(null)} className="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-1.5 rounded-lg bg-orange-700 hover:bg-orange-800 text-white text-xs font-medium">
                  Update Stock
                </button>
              </div>
            </form>
          </div>
        )}

        {viewingFood && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/60">
            <div className="w-full max-w-md bg-white dark:bg-[#14161b] border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-xl">
              {(viewingFood.image || (viewingFood as any).imageUrl) ? (
                <img
                  src={viewingFood.image || (viewingFood as any).imageUrl}
                  alt={viewingFood.name}
                  className="w-full h-48 object-cover"
                />
              ) : (
                <div className="w-full h-36 bg-zinc-100 dark:bg-zinc-900 flex flex-col items-center justify-center text-zinc-400 gap-1">
                  <ImageIcon className="w-8 h-8" />
                  <span className="text-xs">No photo uploaded</span>
                </div>
              )}
              <div className="p-5 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold">{viewingFood.name}</h3>
                    <p className="text-xs text-zinc-500">{viewingFood.category} • {viewingFood.foodType || (viewingFood.isVegetarian ? 'Veg' : 'Non-Veg')}</p>
                  </div>
                  <button type="button" onClick={() => setViewingFood(null)} aria-label="Close food details" className="cursor-pointer">
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <p className="text-xs text-zinc-600 dark:text-zinc-300">
                  {viewingFood.description || 'No description provided.'}
                </p>

                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="p-2.5 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
                    <span className="text-zinc-500 block">Price</span>
                    <span className="font-bold text-sm tabular-nums">₹{viewingFood.price}</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
                    <span className="text-zinc-500 block">Status</span>
                    <span className={`font-bold text-sm ${viewingFood.isAvailable ? 'text-emerald-600' : 'text-rose-600'}`}>
                      {viewingFood.isAvailable ? 'Available' : 'Unavailable'}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
                    <span className="text-zinc-500 block">Stock / Reserved</span>
                    <span className="font-bold tabular-nums">{viewingFood.stockQuantity ?? 0} / {viewingFood.reservedQuantity ?? 0}</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
                    <span className="text-zinc-500 block">Available Portions</span>
                    <span className="font-bold tabular-nums">
                      {viewingFood.availableQuantity ?? Math.max(0, (viewingFood.stockQuantity ?? 0) - (viewingFood.reservedQuantity ?? 0))}
                    </span>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      const target = viewingFood;
                      setViewingFood(null);
                      setEditingFood({
                        id: target.id,
                        name: target.name,
                        price: String(target.price),
                        category: target.category,
                        description: target.description || '',
                        imageUrl: target.image || (target as any).imageUrl || '',
                      });
                    }}
                    className="px-3.5 py-1.5 rounded-lg bg-orange-700 hover:bg-orange-800 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit Item / Photo</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewingFood(null)}
                    className="px-3.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {editingFood && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/60">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setFeedback(null);
                try {
                  await serverApi.updateFoodItem(editingFood.id, {
                    name: editingFood.name,
                    price: Number(editingFood.price),
                    category: editingFood.category,
                    description: editingFood.description,
                    imageUrl: editingFood.imageUrl.trim(),
                  });
                  setEditingFood(null);
                  setFeedback({ type: 'success', message: 'Food item updated.' });
                  await onUpdateMenu(menuItems);
                } catch (err: any) {
                  setFeedback({ type: 'error', message: err?.message || 'Failed to update food item' });
                }
              }}
              className="w-full max-w-md bg-white dark:bg-[#14161b] border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">Edit Food Item</h3>
                <button type="button" onClick={() => setEditingFood(null)} aria-label="Close">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <input
                required
                placeholder="Item Name"
                value={editingFood.name}
                onChange={(e) => setEditingFood({ ...editingFood, name: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  type="number"
                  min="0"
                  step="1"
                  placeholder="Price (₹)"
                  value={editingFood.price}
                  onChange={(e) => setEditingFood({ ...editingFood, price: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent text-xs"
                />
                <input
                  required
                  placeholder="Category"
                  value={editingFood.category}
                  onChange={(e) => setEditingFood({ ...editingFood, category: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent text-xs"
                />
              </div>
              <textarea
                rows={2}
                placeholder="Description"
                value={editingFood.description}
                onChange={(e) => setEditingFood({ ...editingFood, description: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent text-xs"
              />
              <div className="space-y-2">
                <label className="text-[11px] font-medium text-zinc-500 block">
                  Food Photo (URL or Upload — shown in Student &amp; Faculty menus)
                </label>
                <div className="flex gap-2 items-center">
                  <input
                    placeholder="Photo URL (https://...)"
                    value={editingFood.imageUrl}
                    onChange={(e) => setEditingFood({ ...editingFood, imageUrl: e.target.value })}
                    className="flex-1 px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent text-xs"
                  />
                  <label className="px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 text-xs font-medium inline-flex items-center gap-1.5 hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        handleFoodImageFile(e.target.files?.[0], (url) =>
                          setEditingFood((prev) => (prev ? { ...prev, imageUrl: url } : null))
                        );
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>
                {editingFood.imageUrl && (
                  <div className="flex items-center gap-2">
                    <img
                      src={editingFood.imageUrl}
                      alt="Food preview"
                      className="w-14 h-14 rounded-lg object-cover border border-zinc-200 dark:border-zinc-700"
                    />
                    <button
                      type="button"
                      onClick={() => setEditingFood({ ...editingFood, imageUrl: '' })}
                      className="text-xs text-rose-600 hover:underline cursor-pointer"
                    >
                      Remove Photo
                    </button>
                  </div>
                )}
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setEditingFood(null)} className="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-1.5 rounded-lg bg-orange-700 hover:bg-orange-800 text-white text-xs font-medium">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        )}

        {viewingUser && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#14161b] border border-zinc-200 dark:border-zinc-800 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">User Details</h3>
                <button type="button" onClick={() => setViewingUser(null)} aria-label="Close user details">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-zinc-500 block">Name</span>
                  <span className="font-semibold">{viewingUser.name}</span>
                </div>
                <div>
                  <span className="text-zinc-500 block">Role</span>
                  <span className="font-semibold">{viewingUser.role}</span>
                </div>
                <div className="col-span-2">
                  <span className="text-zinc-500 block">Email</span>
                  <span className="font-mono break-all">{viewingUser.email}</span>
                </div>
                <div>
                  <span className="text-zinc-500 block">Status</span>
                  <span className="font-semibold">{viewingUser.status || 'ACTIVE'}</span>
                </div>
                <div>
                  <span className="text-zinc-500 block">Department</span>
                  <span>{viewingUser.department || 'Not provided'}</span>
                </div>
                <div>
                  <span className="text-zinc-500 block">Student / Employee ID</span>
                  <span className="font-mono">{viewingUser.studentId || viewingUser.employeeId || 'Not provided'}</span>
                </div>
                <div>
                  <span className="text-zinc-500 block">Phone</span>
                  <span>{viewingUser.phoneNumber || 'Not provided'}</span>
                </div>
                <div className="col-span-2">
                  <span className="text-zinc-500 block">User ID</span>
                  <span className="font-mono text-[11px]">{viewingUser.id}</span>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    const u = viewingUser;
                    setViewingUser(null);
                    openEditUser(u);
                  }}
                  className="px-3.5 py-1.5 rounded-lg bg-orange-700 hover:bg-orange-800 text-white text-xs font-medium inline-flex items-center gap-1.5"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit User</span>
                </button>
                <button type="button" onClick={() => setViewingUser(null)} className="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs">
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {editingUser && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <form onSubmit={handleSaveUserEdit} className="w-full max-w-md rounded-2xl bg-white dark:bg-[#14161b] border border-zinc-200 dark:border-zinc-800 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">Edit User Account</h3>
                <button type="button" onClick={() => setEditingUser(null)} aria-label="Close edit user">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <input
                required
                placeholder="Full Name"
                value={editingUser.name}
                onChange={(e) => setEditingUser({ ...editingUser, name: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent text-xs"
              />
              <input
                required
                type="email"
                placeholder="Email"
                value={editingUser.email}
                onChange={(e) => setEditingUser({ ...editingUser, email: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={editingUser.role}
                  onChange={(e) => setEditingUser({ ...editingUser, role: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs"
                >
                  <option value="STAFF">STAFF</option>
                  <option value="KITCHEN_STAFF">KITCHEN_STAFF</option>
                  <option value="CANTEEN_MANAGER">CANTEEN_MANAGER</option>
                  <option value="ADMIN">ADMIN</option>
                  <option value="FACULTY">FACULTY</option>
                  <option value="STUDENT">STUDENT</option>
                </select>
                <select
                  value={editingUser.status}
                  onChange={(e) => setEditingUser({ ...editingUser, status: e.target.value as 'ACTIVE' | 'SUSPENDED' | 'INACTIVE' })}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs"
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="SUSPENDED">SUSPENDED</option>
                  <option value="INACTIVE">INACTIVE</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  placeholder="Department"
                  value={editingUser.department}
                  onChange={(e) => setEditingUser({ ...editingUser, department: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent text-xs"
                />
                <input
                  placeholder="Phone Number"
                  value={editingUser.phoneNumber}
                  onChange={(e) => setEditingUser({ ...editingUser, phoneNumber: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  placeholder="Student ID"
                  value={editingUser.studentId}
                  onChange={(e) => setEditingUser({ ...editingUser, studentId: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent text-xs"
                />
                <input
                  placeholder="Employee ID"
                  value={editingUser.employeeId}
                  onChange={(e) => setEditingUser({ ...editingUser, employeeId: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent text-xs"
                />
              </div>
              <input
                type="password"
                minLength={8}
                placeholder="New Password (optional, min 8 chars)"
                value={editingUser.password}
                onChange={(e) => setEditingUser({ ...editingUser, password: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent text-xs"
              />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setEditingUser(null)} className="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs">
                  Cancel
                </button>
                <button type="submit" disabled={savingUserEdit} className="px-4 py-1.5 rounded-lg bg-orange-700 hover:bg-orange-800 disabled:opacity-60 text-white text-xs font-medium">
                  {savingUserEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        )}

        <OrderDetailsModal
          order={inspectOrder}
          onClose={() => setInspectOrder(null)}
          canCancelOrder={isAdmin}
          onOrderUpdated={() => onUpdateStatus('', OrderStatus.BOOKED)}
        />
      </main>
    </div>
  );
};

export default StaffPortal;
