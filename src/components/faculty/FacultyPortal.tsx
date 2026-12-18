import React, { useState, useMemo } from 'react';
import { User, FoodItem, Order, OrderStatus, AppNotification } from '../../types';
import Sidebar, { NavTab } from '../layout/Sidebar';
import { Header } from '../layout/Header';
import { BottomNav } from '../layout/BottomNav';
import FoodCard from '../menu/FoodCard';
import { FoodDetailsModal } from '../food/FoodDetailsModal';
import { CartView } from '../cart/CartView';
import { CartDrawer } from '../cart/CartDrawer';
import { serverApi } from '../../services/api/serverApi';
import { OrderSuccessModal } from '../orders/OrderSuccessModal';
import { OrderDetailsModal } from '../orders/OrderDetailsModal';
import { AddMoneyModal } from '../wallet/AddMoneyModal';
import { EditProfileModal } from '../profile/EditProfileModal';
import { ChangePasswordModal } from '../profile/ChangePasswordModal';
import { SupportForms } from '../support/SupportForms';
import { 
  Search, ShieldCheck, Sparkles, Leaf, Utensils, Heart, 
  Wallet, Plus, ClipboardList, CheckCircle2, ArrowRight, RotateCcw, Clock, Bell, User as UserIcon, Eye
} from 'lucide-react';

interface FacultyPortalProps {
  currentUser: User;
  menuItems: FoodItem[];
  orders: Order[];
  cart: { food: FoodItem; quantity: number }[];
  onAddToCart: (food: FoodItem, quantity?: number) => void;
  onUpdateCartQuantity: (foodId: string, delta: number) => void;
  onRemoveFromCart: (foodId: string) => void;
  onClearCart: () => void;
  onLogout: () => void;
  onUserUpdated: (user: User) => void;
  activePathTab?: NavTab;
  onNavigateTab: (tab: NavTab) => void;
  onRefreshData?: () => void;
}

export const FacultyPortal: React.FC<FacultyPortalProps> = ({
  currentUser,
  menuItems,
  orders,
  cart,
  onAddToCart,
  onUpdateCartQuantity,
  onRemoveFromCart,
  onClearCart,
  onLogout,
  onUserUpdated,
  activePathTab = 'home',
  onNavigateTab,
  onRefreshData
}) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMealTime, setSelectedMealTime] = useState<string>('All');
  const [selectedFoodType, setSelectedFoodType] = useState<string>('All');
  const [onlyAvailable, setOnlyAvailable] = useState<boolean>(false);

  // Filter options
  const mealTimeFilters = ['All', 'Breakfast', 'Lunch', 'Evening', 'All Day'];
  const foodTypeFilters = ['All', 'Veg', 'Non-Veg', 'Egg', 'Snacks', 'Juice', 'Beverages', 'Desserts', 'Fast Food', 'Combos'];

  // Modals & Slips State
  const [selectedFoodItem, setSelectedFoodItem] = useState<FoodItem | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [successOrder, setSuccessOrder] = useState<Order | null>(null);
  const [inspectOrder, setInspectOrder] = useState<Order | null>(null);
  const [isAddMoneyOpen, setIsAddMoneyOpen] = useState(false);
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);

  // Orders Tab Filter State
  const [orderFilter, setOrderFilter] = useState<'All' | 'Booked' | 'Arrived' | 'Preparing' | 'Ready' | 'Completed' | 'Cancelled'>('All');

  // Notifications State
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [notificationFilter, setNotificationFilter] = useState<'All' | 'Orders' | 'Menu' | 'Offers' | 'System'>('All');

  const refreshWallet = async () => {
    try {
      const w = await serverApi.getWallet();
      onUserUpdated({
        ...currentUser,
        walletBalance: w.balance,
        transactions: (w.transactions || []).map((t: any) => ({
          id: t.id,
          type: (t.type === 'TOPUP' ? 'TOP_UP' : t.type === 'REFUND' ? 'REFUND' : 'ORDER_PAYMENT') as 'TOP_UP' | 'REFUND' | 'ORDER_PAYMENT',
          amount: Number(t.amount),
          description: t.description || t.type,
          timestamp: Number(t.createdAt),
          date: Number(t.createdAt),
          reference: t.razorpayPaymentId || t.razorpayOrderId || t.id,
          status: t.status === 'COMPLETED' ? 'SUCCESS' : t.status,
        })),
      });
    } catch {
      // ignore if wallet fetch fails
    }
  };

  React.useEffect(() => {
    refreshWallet();
  }, [currentUser.id]);

  // Favorites heart toggle
  const userFavorites = currentUser.favorites || [];
  const handleToggleFavorite = (foodId: string) => {
    const exists = userFavorites.includes(foodId);
    const updatedFavs = exists
      ? userFavorites.filter((id) => id !== foodId)
      : [...userFavorites, foodId];
    onUserUpdated({ ...currentUser, favorites: updatedFavs });
  };

  // Filtered Menu Items
  const filteredMenu = useMemo(() => {
    return menuItems.filter(item => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch = !q || 
        item.name.toLowerCase().includes(q) || 
        (item.itemCode && item.itemCode.toLowerCase().includes(q)) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        (item.mealTime && item.mealTime.toLowerCase().includes(q)) ||
        (item.foodType && item.foodType.toLowerCase().includes(q));
      
      if (!matchesSearch) return false;

      // Meal time filter
      if (selectedMealTime !== 'All') {
        if (selectedMealTime === 'Breakfast' && item.mealTime !== 'Breakfast' && item.mealTime !== 'All Day') return false;
        if (selectedMealTime === 'Lunch' && item.mealTime !== 'Lunch' && item.mealTime !== 'All Day') return false;
        if (selectedMealTime === 'Evening' && item.mealTime !== 'Evening' && item.mealTime !== 'All Day') return false;
        if (selectedMealTime === 'All Day' && item.mealTime !== 'All Day') return false;
      }

      // Food type filter
      if (selectedFoodType !== 'All') {
        if (selectedFoodType === 'Veg' && !(item.foodType === 'Veg' || item.isVegetarian)) return false;
        if (selectedFoodType === 'Non-Veg' && !(item.foodType === 'Non-Veg' || item.isNonVegetarian)) return false;
        if (selectedFoodType === 'Egg' && !(item.foodType === 'Egg' || item.containsEgg)) return false;
        if (selectedFoodType !== 'Veg' && selectedFoodType !== 'Non-Veg' && selectedFoodType !== 'Egg') {
          if (item.foodType !== selectedFoodType && !item.category.toLowerCase().includes(selectedFoodType.toLowerCase())) {
            return false;
          }
        }
      }

      // Hide disabled and out of stock items for Faculty until restocked or enabled by kitchen
      const stockQty = item.stockQuantity ?? item.stock ?? 0;
      const reservedQty = item.reservedQuantity || 0;
      const availQty = item.availableQuantity !== undefined ? item.availableQuantity : Math.max(0, stockQty - reservedQty);
      if (availQty <= 0 || item.isAvailable === false || item.isActive === false) {
        return false;
      }

      return true;
    });
  }, [menuItems, searchQuery, selectedMealTime, selectedFoodType]);

  // Filtered Orders
  const filteredOrders = useMemo(() => {
    return orders.filter(o => {
      if (orderFilter === 'All') return true;
      if (orderFilter === 'Booked') return o.status === OrderStatus.BOOKED;
      if (orderFilter === 'Arrived') return o.status === OrderStatus.ARRIVED;
      if (orderFilter === 'Preparing') return o.status === OrderStatus.PREPARING || o.status === OrderStatus.ACCEPTED;
      if (orderFilter === 'Ready') return o.status === OrderStatus.READY;
      if (orderFilter === 'Completed') return o.status === OrderStatus.COLLECTED || (o.status as string) === 'Completed';
      if (orderFilter === 'Cancelled') return o.status === OrderStatus.CANCELLED || o.status === OrderStatus.EXPIRED;
      return true;
    });
  }, [orders, orderFilter]);

  // Filtered Favorites (strictly hide disabled or out-of-stock items)
  const favoriteItems = useMemo(() => {
    return menuItems.filter(item => {
      if (!userFavorites.includes(item.id)) return false;
      const stockQty = item.stockQuantity ?? item.stock ?? 0;
      const reservedQty = item.reservedQuantity || 0;
      const availQty = item.availableQuantity !== undefined ? item.availableQuantity : Math.max(0, stockQty - reservedQty);
      if (availQty <= 0 || item.isAvailable === false || item.isActive === false) return false;
      return true;
    });
  }, [menuItems, userFavorites]);

  const unreadCount = notifications.filter(n => !n.read).length;

  const markAllNotificationsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  const handleReorder = (ord: Order) => {
    ord.items.forEach(i => {
      const item = menuItems.find(m => m.id === i.foodId || m.name === i.name);
      if (item && item.isAvailable) onAddToCart(item, i.quantity);
    });
    onNavigateTab('cart');
  };

  const cartTotalCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#070b14] text-slate-900 dark:text-slate-100 flex transition-colors duration-300">
      
      {/* Sidebar */}
      <Sidebar
        activeTab={activePathTab}
        onTabChange={onNavigateTab}
        onOpenCart={() => onNavigateTab('cart')}
        cartItemCount={cartTotalCount}
        unreadNotificationCount={unreadCount}
        onLogout={onLogout}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        currentUser={currentUser}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 lg:pb-8">
        
        {/* Header */}
        <Header
          currentUser={currentUser}
          onOpenSidebar={() => setIsSidebarOpen(true)}
          onOpenCart={() => onNavigateTab('cart')}
          cartCount={cartTotalCount}
          unreadNotifications={unreadCount}
          activeTab={activePathTab}
          onNavigateTab={onNavigateTab}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onLogout={onLogout}
        />

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto space-y-6">
          
          {/* ================================================================= */}
          {/* 1. FACULTY DASHBOARD PAGE (/faculty) */}
          {/* ================================================================= */}
          {activePathTab === 'home' && (
            <div className="space-y-6">
              {/* Compact Faculty Ordering Header */}
              <div className="bg-white dark:bg-[#14161b] border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h1 className="text-xl sm:text-2xl font-semibold text-zinc-900 dark:text-zinc-100 tracking-tight">
                      Welcome back, {currentUser.name}
                    </h1>
                    <span className="px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700 text-xs font-medium">
                      Faculty
                    </span>
                  </div>
                  <p className="text-sm text-zinc-600 dark:text-zinc-400">
                    Faculty express counter ordering with live portion availability.
                  </p>
                </div>

                <div className="flex items-center gap-2 w-full md:w-auto md:min-w-[340px]">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 absolute left-3 top-2.5 text-zinc-400" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search menu items..."
                      className="w-full pl-9 pr-3 py-2 text-sm rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:border-orange-600"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('menu')}
                    className="px-4 py-2 rounded-lg bg-orange-700 hover:bg-orange-800 dark:bg-orange-600 dark:hover:bg-orange-700 text-white text-sm font-medium shrink-0 transition-colors cursor-pointer"
                  >
                    Full Menu
                  </button>
                </div>
              </div>

              {/* Filter Pills Section */}
              <div className="space-y-3 bg-white dark:bg-[#131b2e] p-4 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
                {/* Meal Time Filters */}
                <div>
                  <label className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-1.5">
                    Meal Time
                  </label>
                  <div className="flex items-center space-x-2 overflow-x-auto pb-1 scrollbar-none">
                    {mealTimeFilters.map((mt) => (
                      <button
                        key={mt}
                        onClick={() => setSelectedMealTime(mt)}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                          selectedMealTime === mt
                            ? 'bg-orange-600 text-white shadow-md shadow-orange-500/20'
                            : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-orange-500/40'
                        }`}
                      >
                        {mt}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Food Type Filters & Availability Switch */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                      Food Category
                    </label>
                    <span className="text-[11px] font-extrabold px-3 py-1 rounded-full border bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      <span>Live Stock Available</span>
                    </span>
                  </div>

                  <div className="flex items-center space-x-2 overflow-x-auto pb-1 scrollbar-none">
                    {foodTypeFilters.map((ft) => (
                      <button
                        key={ft}
                        onClick={() => setSelectedFoodType(ft)}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                          selectedFoodType === ft
                            ? 'bg-amber-600 text-white shadow-md shadow-amber-500/20'
                            : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-amber-500/40'
                        }`}
                      >
                        {ft}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Today's Menu Section */}
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="text-base font-black text-slate-900 dark:text-white">
                    Today's Menu
                  </h3>
                  <span className="text-xs font-bold text-slate-400">
                    {filteredMenu.length} items available
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
                  {filteredMenu.slice(0, 8).map((item) => {
                    const cartItem = cart.find(c => c.food.id === item.id);
                    return (
                      <FoodCard
                        key={item.id}
                        item={item}
                        onAdd={() => onAddToCart(item)}
                        onUpdateQuantity={(delta) => onUpdateCartQuantity(item.id, delta)}
                        quantity={cartItem ? cartItem.quantity : 0}
                        isFavorite={userFavorites.includes(item.id)}
                        onToggleFavorite={() => handleToggleFavorite(item.id)}
                        onItemClick={() => setSelectedFoodItem(item)}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Promotional Section: Nutritious Meals for a Productive Day */}
              <div className="p-6 sm:p-8 rounded-3xl bg-slate-900 text-white relative overflow-hidden shadow-xl border border-slate-800">
                <div className="relative z-10 max-w-lg space-y-3">
                  <span className="text-xs font-black uppercase tracking-widest text-emerald-400">
                    Faculty Wellbeing
                  </span>
                  <h3 className="text-2xl sm:text-3xl font-black tracking-tight">
                    Nutritious Meals for a Productive Day
                  </h3>
                  <p className="text-xs font-medium text-slate-300 leading-relaxed">
                    Specially balanced food options crafted for optimum energy and quick dining during busy lecture schedules.
                  </p>

                  <div className="flex flex-wrap gap-2 pt-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1.5 rounded-xl bg-white/10 backdrop-blur-md text-emerald-300 border border-white/10">
                      <Leaf className="w-3.5 h-3.5 text-emerald-400" />
                      Fresh Ingredients
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1.5 rounded-xl bg-white/10 backdrop-blur-md text-blue-300 border border-white/10">
                      <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
                      Balanced Nutrition
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1.5 rounded-xl bg-white/10 backdrop-blur-md text-orange-300 border border-white/10">
                      <Utensils className="w-3.5 h-3.5 text-orange-400" />
                      Hygienic Preparation
                    </span>
                  </div>
                </div>
              </div>

            </div>
          )}

          {/* ================================================================= */}
          {/* 2. MENU PAGE (/faculty/menu) */}
          {/* ================================================================= */}
          {activePathTab === 'menu' && (
            <div className="space-y-6 animate-fadeIn">
              <div>
                <h1 className="text-2xl font-black text-slate-900 dark:text-white">
                  Faculty Menu
                </h1>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                  Browse and order from the campus canteen menu
                </p>
              </div>

              {/* Filter Pills Section */}
              <div className="space-y-3 bg-white dark:bg-[#131b2e] p-4 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
                {/* Meal Time Filters */}
                <div>
                  <label className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-1.5">
                    Meal Time
                  </label>
                  <div className="flex items-center space-x-2 overflow-x-auto pb-1 scrollbar-none">
                    {mealTimeFilters.map((mt) => (
                      <button
                        key={mt}
                        onClick={() => setSelectedMealTime(mt)}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                          selectedMealTime === mt
                            ? 'bg-orange-600 text-white shadow-md shadow-orange-500/20'
                            : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-orange-500/40'
                        }`}
                      >
                        {mt}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Food Type Filters & Availability Switch */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                      Food Category
                    </label>
                    <button
                      type="button"
                      onClick={() => setOnlyAvailable(!onlyAvailable)}
                      className={`text-[11px] font-extrabold px-3 py-1 rounded-full border transition-all flex items-center gap-1.5 cursor-pointer ${
                        onlyAvailable
                          ? 'bg-emerald-600 text-white border-emerald-500 shadow-xs'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <span className={`w-2 h-2 rounded-full ${onlyAvailable ? 'bg-white' : 'bg-slate-400'}`} />
                      <span>Available Only</span>
                    </button>
                  </div>

                  <div className="flex items-center space-x-2 overflow-x-auto pb-1 scrollbar-none">
                    {foodTypeFilters.map((ft) => (
                      <button
                        key={ft}
                        onClick={() => setSelectedFoodType(ft)}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                          selectedFoodType === ft
                            ? 'bg-amber-600 text-white shadow-md shadow-amber-500/20'
                            : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-amber-500/40'
                        }`}
                      >
                        {ft}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Food Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
                {filteredMenu.map((item) => {
                  const cartItem = cart.find(c => c.food.id === item.id);
                  return (
                    <FoodCard
                      key={item.id}
                      item={item}
                      onAdd={() => onAddToCart(item)}
                      onUpdateQuantity={(delta) => onUpdateCartQuantity(item.id, delta)}
                      quantity={cartItem ? cartItem.quantity : 0}
                      isFavorite={userFavorites.includes(item.id)}
                      onToggleFavorite={() => handleToggleFavorite(item.id)}
                      onItemClick={() => setSelectedFoodItem(item)}
                    />
                  );
                })}
              </div>
            </div>
          )}

          {/* ================================================================= */}
          {/* CART PAGE (/faculty/cart) */}
          {/* ================================================================= */}
          {activePathTab === 'cart' && (
            <CartView
              cart={cart}
              onUpdateQuantity={onUpdateCartQuantity}
              onRemoveItem={onRemoveFromCart}
              onClearCart={onClearCart}
              currentUser={currentUser}
              onOrderSuccess={(ord) => setSuccessOrder(ord)}
              onWalletUpdated={() => { refreshWallet(); if (onRefreshData) onRefreshData(); }}
              onNavigateToMenu={() => onNavigateTab('menu')}
            />
          )}

          {/* ================================================================= */}
          {/* 3. MY ORDERS PAGE (/faculty/orders) */}
          {/* ================================================================= */}
          {activePathTab === 'orders' && (
            <div className="space-y-6">
              <div>
                <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">
                  Faculty Orders &amp; Quick Reorder
                </h1>
                <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">
                  Track your orders, verification tokens, and reorder past meals
                </p>
              </div>

              {/* Order Tabs */}
              <div className="flex flex-wrap items-center gap-2 border-b border-zinc-200 dark:border-zinc-800 pb-3">
                {(['All', 'Booked', 'Arrived', 'Preparing', 'Ready', 'Completed', 'Cancelled'] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setOrderFilter(tab)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      orderFilter === tab
                        ? 'bg-orange-700 dark:bg-orange-600 text-white'
                        : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              {/* Orders List */}
              {filteredOrders.length === 0 ? (
                <div className="text-center py-14 bg-white dark:bg-[#14161b] rounded-xl border border-zinc-200 dark:border-zinc-800 p-8 space-y-2">
                  <ClipboardList className="w-10 h-10 text-zinc-400 mx-auto" />
                  <h3 className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                    No orders found
                  </h3>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    No order history matching this filter.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredOrders.map((ord) => (
                    <div
                      key={ord.id}
                      className="p-4 sm:p-5 rounded-xl bg-white dark:bg-[#14161b] border border-zinc-200 dark:border-zinc-800 flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold tabular-nums text-orange-700 dark:text-orange-400">
                            {ord.shortCode || ord.id}
                          </span>
                          <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                            ord.status === OrderStatus.COLLECTED ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300' :
                            ord.status === OrderStatus.READY ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300' :
                            ord.status === OrderStatus.PREPARING ? 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300' :
                            ord.status === OrderStatus.CANCELLED || ord.status === OrderStatus.EXPIRED ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300' :
                            'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300'
                          }`}>
                            {ord.status}
                          </span>
                          <span className="text-xs px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400">
                            Payment: {ord.paymentStatus || 'NOT_INTEGRATED'}
                          </span>
                        </div>

                        <div className="text-xs text-zinc-700 dark:text-zinc-300">
                          {ord.items.map(i => `${i.quantity}x ${i.name}`).join(', ')}
                        </div>

                        {ord.status === OrderStatus.BOOKED && ord.arrivalToken?.token && (
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-orange-50 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-900/50 text-xs font-mono font-semibold text-orange-800 dark:text-orange-300">
                            <span>Arrival Token: {ord.arrivalToken.token}</span>
                          </div>
                        )}

                        <div className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                          {new Date(ord.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                        </div>
                      </div>

                      <div className="flex items-center justify-between md:justify-end gap-2.5 pt-3 md:pt-0 border-t md:border-t-0 border-zinc-200 dark:border-zinc-800">
                        <div className="text-right mr-2">
                          <span className="text-xs text-zinc-500 block">Total</span>
                          <span className="text-base font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">₹{ord.totalAmount}</span>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleReorder(ord)}
                          className="px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 font-medium text-xs flex items-center gap-1.5 cursor-pointer"
                          title="Reorder exact items"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Reorder</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setInspectOrder(ord)}
                          className="px-3.5 py-2 rounded-lg bg-orange-700 hover:bg-orange-800 dark:bg-orange-600 dark:hover:bg-orange-700 text-white font-medium text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer"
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

          {/* ================================================================= */}
          {/* 4. WALLET & PAYMENTS PAGE (/faculty/wallet) */}
          {/* ================================================================= */}
          {activePathTab === 'wallet' && (
            <div className="space-y-6 animate-fadeIn">
              <div>
                <h1 className="text-2xl font-black text-slate-900 dark:text-white">
                  Faculty Wallet & Payments
                </h1>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                  Manage your balance and view statement transactions
                </p>
              </div>

              {/* Balance Card */}
              <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-orange-600 via-amber-600 to-emerald-700 text-white shadow-xl shadow-orange-600/20 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                <div className="space-y-1">
                  <span className="text-xs font-extrabold uppercase tracking-widest text-orange-200">
                    Canteen Wallet Balance
                  </span>
                  <div className="text-3xl sm:text-5xl font-black tracking-tight">
                    ₹{(currentUser.walletBalance ?? 0).toFixed(2)}
                  </div>
                  <p className="text-xs font-medium text-orange-100 pt-1">
                    Cashless express dining for faculty staff
                  </p>
                </div>

                <button
                  onClick={() => setIsAddMoneyOpen(true)}
                  className="px-6 py-3.5 rounded-2xl bg-white text-orange-700 hover:bg-orange-50 font-black text-xs shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Money</span>
                </button>
              </div>

              {/* Transaction History */}
              <div className="space-y-4">
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                  Transaction History
                </h3>

                <div className="bg-white dark:bg-[#131b2e] rounded-3xl border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-xs">
                  {(currentUser.transactions || []).map((tx) => (
                    <div 
                      key={tx.id}
                      className="p-4 border-b last:border-b-0 border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center space-x-3">
                        <div className={`w-10 h-10 rounded-2xl flex items-center justify-center font-bold text-xs ${
                          tx.type === 'TOP_UP' 
                            ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400' 
                            : 'bg-orange-100 text-orange-600 dark:bg-orange-950/60 dark:text-orange-400'
                        }`}>
                          {tx.type === 'TOP_UP' ? '+' : '-'}
                        </div>
                        <div>
                          <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                            {tx.type === 'TOP_UP' ? 'Wallet Top-up' : 'Order Payment'}
                          </h4>
                          <p className="text-[11px] font-medium text-slate-400">
                            {tx.reference} • {new Date(tx.date).toLocaleDateString('en-IN')}
                          </p>
                        </div>
                      </div>

                      <div className="text-right">
                        <span className={`text-sm font-black ${tx.type === 'TOP_UP' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-900 dark:text-white'}`}>
                          {tx.type === 'TOP_UP' ? `+₹${tx.amount}` : `-₹${tx.amount}`}
                        </span>
                        <span className="block text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase">
                          {tx.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ================================================================= */}
          {/* 5. FAVORITES PAGE (/faculty/favorites) */}
          {/* ================================================================= */}
          {activePathTab === 'favorites' && (
            <div className="space-y-6 animate-fadeIn">
              <div>
                <h1 className="text-2xl font-black text-slate-900 dark:text-white">
                  Favorite Meals
                </h1>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                  Saved dishes for fast express checkout
                </p>
              </div>

              {favoriteItems.length === 0 ? (
                <div className="text-center py-16 bg-white dark:bg-[#131b2e] rounded-3xl border border-slate-200/80 dark:border-slate-800 p-8 space-y-3">
                  <Heart className="w-12 h-12 text-slate-400 mx-auto" />
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    No favorites saved
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
                    Save favorite meals by tapping the heart icon on any food item.
                  </p>
                  <button
                    onClick={() => onNavigateTab('menu')}
                    className="px-4 py-2 rounded-xl bg-orange-600 text-white text-xs font-bold shadow-md cursor-pointer"
                  >
                    Browse Menu
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
                  {favoriteItems.map((item) => {
                    const cartItem = cart.find(c => c.food.id === item.id);
                    return (
                      <FoodCard
                        key={item.id}
                        item={item}
                        onAdd={() => onAddToCart(item)}
                        onUpdateQuantity={(delta) => onUpdateCartQuantity(item.id, delta)}
                        quantity={cartItem ? cartItem.quantity : 0}
                        isFavorite={true}
                        onToggleFavorite={() => handleToggleFavorite(item.id)}
                        onItemClick={() => setSelectedFoodItem(item)}
                      />
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ================================================================= */}
          {/* 6. NOTIFICATIONS PAGE (/faculty/notifications) */}
          {/* ================================================================= */}
          {activePathTab === 'notifications' && (
            <div className="space-y-6 animate-fadeIn">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-2xl font-black text-slate-900 dark:text-white">
                    Faculty Notifications
                  </h1>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                    Order notifications & canteen updates
                  </p>
                </div>

                {unreadCount > 0 && (
                  <button
                    onClick={markAllNotificationsRead}
                    className="text-xs font-bold text-orange-600 dark:text-orange-400 hover:underline"
                  >
                    Mark all read
                  </button>
                )}
              </div>

              {/* Category Filter Pills */}
              <div className="flex items-center space-x-2 border-b border-slate-200 dark:border-slate-800 pb-3">
                {(['All', 'Orders', 'Menu', 'Offers', 'System'] as const).map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setNotificationFilter(cat)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      notificationFilter === cat
                        ? 'bg-orange-600 text-white shadow-md shadow-orange-500/20'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {/* Notifications List */}
              <div className="bg-white dark:bg-[#131b2e] rounded-3xl border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-xs">
                {notifications
                  .filter(n => notificationFilter === 'All' || n.category === notificationFilter)
                  .map((notif) => (
                    <div 
                      key={notif.id}
                      className={`p-4 border-b last:border-b-0 border-slate-100 dark:border-slate-800 flex items-start justify-between gap-4 ${
                        !notif.read ? 'bg-orange-500/5' : ''
                      }`}
                    >
                      <div className="flex items-start space-x-3">
                        <div className="w-9 h-9 rounded-2xl bg-orange-100 dark:bg-orange-950/60 text-orange-600 dark:text-orange-400 flex items-center justify-center shrink-0 mt-0.5">
                          <Bell className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
                            <span>{notif.title}</span>
                            {!notif.read && (
                              <span className="w-2 h-2 rounded-full bg-orange-600" />
                            )}
                          </h4>
                          <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mt-0.5">
                            {notif.message}
                          </p>
                          <span className="text-[10px] text-slate-400 block mt-1">
                            {new Date(notif.timestamp).toLocaleString('en-IN', { timeStyle: 'short', dateStyle: 'medium' })}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* ================================================================= */}
          {/* 7. FACULTY PROFILE PAGE (/faculty/profile) */}
          {/* ================================================================= */}
          {activePathTab === 'profile' && (
            <div className="space-y-6 animate-fadeIn max-w-3xl">
              <div>
                <h1 className="text-2xl font-black text-slate-900 dark:text-white">
                  Faculty Profile
                </h1>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                  Academic details & contact settings
                </p>
              </div>

              {/* Profile Card */}
              <div className="p-6 rounded-3xl bg-white dark:bg-[#131b2e] border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-6">
                
                <div className="flex flex-col sm:flex-row items-center gap-4 pb-6 border-b border-slate-100 dark:border-slate-800">
                  <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white font-black text-2xl flex items-center justify-center shadow-lg shadow-emerald-600/20 shrink-0">
                    {currentUser.avatar ? (
                      <img src={currentUser.avatar} alt={currentUser.name} className="w-full h-full rounded-3xl object-cover" />
                    ) : (
                      currentUser.name.charAt(0).toUpperCase()
                    )}
                  </div>

                  <div className="text-center sm:text-left flex-1">
                    <h2 className="text-xl font-black text-slate-900 dark:text-white">
                      {currentUser.name}
                    </h2>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {currentUser.email}
                    </p>
                    <span className="inline-block px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-xs font-extrabold uppercase mt-2 border border-emerald-500/30">
                      Faculty Account
                    </span>
                  </div>
                </div>

                {/* Info Fields Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60">
                    <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block mb-0.5">Full Name</span>
                    <span className="font-extrabold text-slate-900 dark:text-white text-sm">{currentUser.name}</span>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60">
                    <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block mb-0.5">User Role</span>
                    <span className="font-extrabold text-emerald-600 dark:text-emerald-400 text-sm">Faculty</span>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60">
                    <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block mb-0.5">Phone Number</span>
                    <span className="font-extrabold text-slate-900 dark:text-white text-sm">{currentUser.phoneNumber || '+91 98123 45678'}</span>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60">
                    <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block mb-0.5">Email ID</span>
                    <span className="font-extrabold text-slate-900 dark:text-white text-sm">{currentUser.email}</span>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60">
                    <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block mb-0.5">Department</span>
                    <span className="font-extrabold text-slate-900 dark:text-white text-sm">{currentUser.department || 'Computer Science & Engineering'}</span>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60">
                    <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block mb-0.5">Faculty ID / Employee ID</span>
                    <span className="font-extrabold text-slate-900 dark:text-white text-sm">{currentUser.employeeId || 'FAC-8842'}</span>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60 sm:col-span-2">
                    <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block mb-0.5">Hostel / Block / Room</span>
                    <span className="font-extrabold text-slate-900 dark:text-white text-sm">{currentUser.hostelBlock || 'Faculty Quarters - Block A - Room 102'}</span>
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* ================================================================= */}
          {/* 8. HELP & SUPPORT PAGE (/faculty/support) */}
          {/* ================================================================= */}
          {activePathTab === 'support' && (
            <div className="space-y-6 animate-fadeIn">
              <div>
                <h1 className="text-2xl font-black text-slate-900 dark:text-white">
                  Faculty Help & Support
                </h1>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                  Priority canteen helpline & feedback
                </p>
              </div>

              <SupportForms />
            </div>
          )}

        </main>
      </div>

      {/* Bottom Navigation Bar for Mobile */}
      <BottomNav activeTab={activePathTab} onTabChange={onNavigateTab} unreadNotifications={unreadCount} />

      {/* Food Details Modal */}
      <FoodDetailsModal
        item={selectedFoodItem}
        onClose={() => setSelectedFoodItem(null)}
        onAddToCart={onAddToCart}
        isFavorite={selectedFoodItem ? userFavorites.includes(selectedFoodItem.id) : false}
        onToggleFavorite={selectedFoodItem ? () => handleToggleFavorite(selectedFoodItem.id) : undefined}
      />

      {/* Cart Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cart={cart}
        onUpdateQuantity={onUpdateCartQuantity}
        onRemoveItem={onRemoveFromCart}
        onClearCart={onClearCart}
        currentUser={currentUser}
        onOrderSuccess={(ord) => setSuccessOrder(ord)}
        onWalletUpdated={() => onUserUpdated({ ...currentUser })}
      />

      {/* Order Success Modal */}
      <OrderSuccessModal
        order={successOrder}
        onClose={() => setSuccessOrder(null)}
        onTrackOrder={() => onNavigateTab('orders')}
        onViewDetails={(ord) => setInspectOrder(ord)}
        onGoHome={() => onNavigateTab('home')}
      />

      {/* Order Details Timeline Modal */}
      <OrderDetailsModal
        order={inspectOrder}
        onClose={() => setInspectOrder(null)}
        onOrderUpdated={() => { if (onRefreshData) onRefreshData(); }}
        onReorder={handleReorder}
      />

      {/* Add Money Modal */}
      <AddMoneyModal
        isOpen={isAddMoneyOpen}
        onClose={() => setIsAddMoneyOpen(false)}
        currentUser={currentUser}
        onSuccess={(newBal) => {
          onUserUpdated({ ...currentUser, walletBalance: newBal });
          refreshWallet();
        }}
      />

      {/* Edit Profile Modal */}
      <EditProfileModal
        isOpen={isEditProfileOpen}
        onClose={() => setIsEditProfileOpen(false)}
        currentUser={currentUser}
        onUpdated={onUserUpdated}
      />

      {/* Change Password Modal */}
      <ChangePasswordModal
        isOpen={isChangePasswordOpen}
        onClose={() => setIsChangePasswordOpen(false)}
      />

    </div>
  );
};
