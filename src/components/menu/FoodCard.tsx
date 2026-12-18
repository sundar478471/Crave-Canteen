import React from 'react';
import { FoodItem } from '../../types';
import { Plus, Minus, Clock, Star, Ban, Heart, Flame, AlertTriangle, CheckCircle } from 'lucide-react';

interface FoodCardProps {
  item: FoodItem;
  onAdd: () => void;
  onUpdateQuantity?: (delta: number) => void;
  quantity?: number;
  isFavorite?: boolean;
  onToggleFavorite?: () => void;
  onItemClick?: () => void;
  isTimeAvailable?: boolean;
}

const FoodCard: React.FC<FoodCardProps> = ({ 
  item, 
  onAdd, 
  onUpdateQuantity, 
  quantity = 0, 
  isFavorite, 
  onToggleFavorite,
  onItemClick,
  isTimeAvailable = true 
}) => {
  // Stock-based availability calculation
  const stockQty = item.stockQuantity ?? item.stock ?? 0;
  const reservedQty = item.reservedQuantity || 0;
  const availQty = item.availableQuantity !== undefined ? item.availableQuantity : Math.max(0, stockQty - reservedQty);
  
  const isOutOfStock = availQty <= 0 || !item.isAvailable;
  const isLowStock = !isOutOfStock && availQty <= (item.minimumStockLevel ?? 5);
  const isDisabled = isOutOfStock || !isTimeAvailable;

  const isVeg = item.foodType === 'Veg' || item.isVegetarian || (
    !item.name.toLowerCase().includes('chicken') && 
    !item.name.toLowerCase().includes('egg') && 
    !item.name.toLowerCase().includes('mutton') &&
    !item.name.toLowerCase().includes('fish')
  );

  return (
    <div
      onClick={onItemClick}
      className={`bg-white dark:bg-[#14161b] rounded-xl overflow-hidden border border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors duration-150 flex flex-col cursor-pointer ${
        isDisabled ? 'opacity-70 cursor-not-allowed' : ''
      }`}
    >
      {/* Food Image Container */}
      <div className="relative h-40 sm:h-44 overflow-hidden bg-zinc-100 dark:bg-zinc-800">
        <img
          src={item.image}
          alt={item.name}
          className="w-full h-full object-cover"
          loading="eager"
          decoding="async"
          onError={(e) => {
            (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600';
          }}
        />

        {/* Category Badge */}
        <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5 z-10 max-w-[70%]">
          <span className="bg-white/95 dark:bg-zinc-900/95 text-xs font-medium px-2 py-0.5 rounded-md text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-700">
            {item.category}
          </span>
        </div>

        {/* Rating & Favorite Heart */}
        <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5 z-10">
          <div className="bg-white/95 dark:bg-zinc-900/95 px-2 py-0.5 rounded-md flex items-center text-xs font-medium tabular-nums text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-700">
            <Star className="w-3 h-3 text-amber-500 fill-amber-500 mr-1" />
            4.5
          </div>
          {onToggleFavorite && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleFavorite();
              }}
              aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
              className={`p-1.5 rounded-md border transition-colors ${
                isFavorite
                  ? 'bg-rose-600 text-white border-rose-600'
                  : 'bg-white/95 dark:bg-zinc-900/95 text-zinc-500 border-zinc-200 dark:border-zinc-700 hover:text-rose-600'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${isFavorite ? 'fill-current' : ''}`} />
            </button>
          )}
        </div>

        {/* Veg / Non-Veg Indicator & Stock Badge */}
        <div className="absolute bottom-2.5 left-2.5 right-2.5 z-10 flex items-center justify-between">
          <span className={`inline-flex items-center gap-1.5 text-xs font-medium px-2 py-0.5 rounded-md border ${
            isVeg
              ? 'bg-emerald-700/95 text-white border-emerald-600'
              : 'bg-rose-700/95 text-white border-rose-600'
          }`}>
            <span className="w-1.5 h-1.5 rounded-full bg-white" />
            {isVeg ? 'Veg' : 'Non-Veg'}
          </span>

          {isOutOfStock ? (
            <span className="bg-rose-700 text-white text-xs font-medium px-2 py-0.5 rounded-md flex items-center gap-1">
              <Ban className="w-3 h-3" />
              Out of stock
            </span>
          ) : isLowStock ? (
            <span className="bg-amber-600 text-white text-xs font-medium tabular-nums px-2 py-0.5 rounded-md flex items-center gap-1">
              <AlertTriangle className="w-3 h-3" />
              {availQty} left
            </span>
          ) : (
            <span className="bg-emerald-600/90 text-white text-[9px] font-extrabold px-2 py-0.5 rounded-full uppercase tracking-wider backdrop-blur-md border border-emerald-400/40 flex items-center gap-1">
              <CheckCircle className="w-3 h-3" />
              {availQty} Available
            </span>
          )}
        </div>
      </div>
      
      {/* Content Details */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col">
        <div className="flex justify-between items-start mb-1">
          <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white leading-snug line-clamp-1 group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors">
            {item.name}
          </h3>
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-400 font-medium line-clamp-2 mb-3 leading-relaxed">
          {item.description}
        </p>
        
        {/* Nutrition Info Bar */}
        {item.nutrition && (
          <div className="flex items-center justify-between gap-2 mb-3 p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            <div className="flex items-center text-rose-500 font-bold">
              <Flame className="w-3.5 h-3.5 mr-1 text-rose-500" />
              <span>{item.nutrition.calories} kcal</span>
            </div>
            <div className="flex items-center gap-2 text-[10px] font-extrabold text-slate-500 dark:text-slate-400 uppercase">
              <span>P: {item.nutrition.protein}g</span>
              <span>C: {item.nutrition.carbs}g</span>
              <span>F: {item.nutrition.fat}g</span>
            </div>
          </div>
        )}

        {/* Prep Time */}
        <div className="flex items-center text-xs font-bold text-slate-500 dark:text-slate-400 mb-4">
          <Clock className="w-3.5 h-3.5 mr-1.5 text-orange-600 dark:text-orange-400" />
          <span>{!isOutOfStock ? `Prep Time: ${item.estimatedTime || 10}–15 mins` : 'Currently Unavailable'}</span>
        </div>

        {/* Price & Add Button Bar */}
        <div className="flex items-center justify-between mt-auto pt-2 border-t border-slate-100 dark:border-slate-800/80">
          <div>
            <span className="text-[10px] font-semibold text-slate-400 block uppercase tracking-wider">Price</span>
            <span className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">₹{item.price}</span>
          </div>

          {quantity > 0 ? (
            <div 
              onClick={(e) => e.stopPropagation()}
              className="flex items-center bg-orange-50 dark:bg-orange-950/60 rounded-xl p-1 border border-orange-200 dark:border-orange-800/60 shadow-xs"
            >
              <button 
                type="button"
                onClick={() => onUpdateQuantity && onUpdateQuantity(-1)} 
                className="p-1.5 hover:bg-white dark:hover:bg-orange-900/60 rounded-lg transition-all text-orange-700 dark:text-orange-300 cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="font-extrabold text-orange-900 dark:text-orange-100 px-3 text-sm">{quantity}</span>
              <button 
                type="button"
                disabled={quantity >= availQty}
                onClick={() => onUpdateQuantity && onUpdateQuantity(1)} 
                className={`p-1.5 rounded-lg transition-all text-orange-700 dark:text-orange-300 ${
                  quantity < availQty ? 'hover:bg-white dark:hover:bg-orange-900/60 cursor-pointer' : 'opacity-40 cursor-not-allowed'
                }`}
                title={quantity >= availQty ? `Maximum available stock (${availQty}) reached` : 'Increase quantity'}
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button 
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (!isDisabled) onAdd();
              }}
              disabled={isDisabled}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 ${
                !isDisabled
                  ? 'bg-orange-700 hover:bg-orange-800 dark:bg-orange-600 dark:hover:bg-orange-700 text-white cursor-pointer' 
                  : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-400 dark:text-zinc-500 cursor-not-allowed border border-zinc-300 dark:border-zinc-700'
              }`}
            >
              {!isDisabled ? (
                <>
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add to Cart</span>
                </>
              ) : (
                <>
                  <Ban className="w-3.5 h-3.5" />
                  <span>Out of stock</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default FoodCard;
