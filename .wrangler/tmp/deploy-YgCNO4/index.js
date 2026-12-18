var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// worker/src/index.ts
import crypto from "crypto";

// shared/types/auth.ts
var UserRole = {
  STUDENT: "STUDENT",
  FACULTY: "FACULTY",
  KITCHEN: "KITCHEN",
  CUSTOMER: "CUSTOMER",
  STAFF: "STAFF",
  ADMIN: "ADMIN"
};

// src/constants/initialCatalog.ts
var INITIAL_FOOD_ITEMS = [
  // ==========================================
  // 1. 🍳 BREAKFAST (19 Items)
  // ==========================================
  {
    id: "bf-01",
    itemCode: "BF-01",
    name: "Idli",
    category: "Breakfast",
    subcategoryId: "idli-tiffin",
    description: "Soft, fluffy steamed rice cakes made from fermented batter, served with coconut chutney & lentil sambar.",
    shortDescription: "Steamed rice cakes with chutney & sambar",
    price: 30,
    originalPrice: 35,
    sellingPrice: 30,
    discount: 14,
    tax: 5,
    finalPrice: 31.5,
    image: "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=600",
    imageUrl: "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 50,
    availableQuantity: 50,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Rice", "Urad Dal", "Fenugreek", "Salt"],
    allergens: [],
    servingSize: "2 Pcs",
    preparationTime: 5,
    isFeatured: true,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "bf-02",
    itemCode: "BF-02",
    name: "Sambar Idli",
    category: "Breakfast",
    subcategoryId: "idli-tiffin",
    description: "Bite-sized or regular soft idlis deeply submerged in piping hot, aromatic South Indian vegetable sambar topped with ghee.",
    shortDescription: "Steamed idlis submerged in hot sambar",
    price: 45,
    originalPrice: 50,
    sellingPrice: 45,
    discount: 10,
    tax: 5,
    finalPrice: 47.25,
    image: "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=600",
    imageUrl: "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 40,
    availableQuantity: 40,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Rice", "Urad Dal", "Toor Dal", "Sambar Powder", "Vegetables", "Ghee"],
    allergens: ["Dairy"],
    servingSize: "2 Pcs in Sambar Bowl",
    preparationTime: 5,
    isFeatured: true,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "bf-03",
    itemCode: "BF-03",
    name: "Vada",
    category: "Breakfast",
    subcategoryId: "vada-tiffin",
    description: "Crispy fried savory donut-shaped fritters made from spiced black gram batter, served with fresh coconut chutney.",
    shortDescription: "Crispy savory fritter with chutney",
    price: 30,
    originalPrice: 35,
    sellingPrice: 30,
    discount: 14,
    tax: 5,
    finalPrice: 31.5,
    image: "https://images.unsplash.com/photo-1630406184470-7fd4440ef826?w=600",
    imageUrl: "https://images.unsplash.com/photo-1630406184470-7fd4440ef826?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 45,
    availableQuantity: 45,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Urad Dal", "Green Chillies", "Ginger", "Black Pepper", "Curry Leaves"],
    allergens: [],
    servingSize: "2 Pcs",
    preparationTime: 5,
    isFeatured: false,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "bf-04",
    itemCode: "BF-04",
    name: "Medu Vada",
    category: "Breakfast",
    subcategoryId: "vada-tiffin",
    description: "Golden-crusted, fluffy-centered traditional South Indian lentil fritter spiced with peppercorns and ginger.",
    shortDescription: "Golden crispy lentil donut fritter",
    price: 35,
    originalPrice: 40,
    sellingPrice: 35,
    discount: 12,
    tax: 5,
    finalPrice: 36.75,
    image: "https://images.unsplash.com/photo-1630406184470-7fd4440ef826?w=600",
    imageUrl: "https://images.unsplash.com/photo-1630406184470-7fd4440ef826?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 40,
    availableQuantity: 40,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Urad Dal", "Onions", "Peppercorns", "Coriander"],
    allergens: [],
    servingSize: "2 Pcs",
    preparationTime: 5,
    isFeatured: false,
    isRecommended: false,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "bf-05",
    itemCode: "BF-05",
    name: "Pongal",
    category: "Breakfast",
    subcategoryId: "pongal-tiffin",
    description: "Traditional comforting rice & moong dal dish tempered with cumin seeds, crushed black pepper, cashew nuts, and pure ghee.",
    shortDescription: "Ghee-tempered rice & moong dal porridge",
    price: 45,
    originalPrice: 50,
    sellingPrice: 45,
    discount: 10,
    tax: 5,
    finalPrice: 47.25,
    image: "https://images.unsplash.com/photo-1610192244261-3f33de3f55e4?w=600",
    imageUrl: "https://images.unsplash.com/photo-1610192244261-3f33de3f55e4?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 35,
    availableQuantity: 35,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Raw Rice", "Moong Dal", "Ghee", "Cashews", "Black Pepper", "Cumin"],
    allergens: ["Dairy", "Nuts"],
    servingSize: "1 Plate",
    preparationTime: 5,
    isFeatured: true,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "bf-06",
    itemCode: "BF-06",
    name: "Ven Pongal",
    category: "Breakfast",
    subcategoryId: "pongal-tiffin",
    description: "Savory white pongal cooked with clarified butter, whole pepper, ginger, and fried cashews served with coconut chutney.",
    shortDescription: "Classic savory ghee pongal",
    price: 50,
    originalPrice: 55,
    sellingPrice: 50,
    discount: 9,
    tax: 5,
    finalPrice: 52.5,
    image: "https://images.unsplash.com/photo-1610192244261-3f33de3f55e4?w=600",
    imageUrl: "https://images.unsplash.com/photo-1610192244261-3f33de3f55e4?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 30,
    availableQuantity: 30,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Rice", "Moong Dal", "Desi Ghee", "Ginger", "Cashews"],
    allergens: ["Dairy", "Nuts"],
    servingSize: "1 Plate",
    preparationTime: 5,
    isFeatured: false,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "bf-07",
    itemCode: "BF-07",
    name: "Poori",
    category: "Breakfast",
    subcategoryId: "poori-tiffin",
    description: "Puffy deep-fried golden wheat bread served with mild seasoned potato masala gravy.",
    shortDescription: "Puffy fried bread with potato bhaji",
    price: 50,
    originalPrice: 60,
    sellingPrice: 50,
    discount: 16,
    tax: 5,
    finalPrice: 52.5,
    image: "https://images.unsplash.com/photo-1626074353765-517a681e40be?w=600",
    imageUrl: "https://images.unsplash.com/photo-1626074353765-517a681e40be?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 40,
    availableQuantity: 40,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Wheat Flour", "Potatoes", "Onions", "Turmeric", "Green Chillies"],
    allergens: ["Gluten"],
    servingSize: "3 Pcs with Potato Curry",
    preparationTime: 10,
    isFeatured: true,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "bf-08",
    itemCode: "BF-08",
    name: "Masala Poori",
    category: "Breakfast",
    subcategoryId: "poori-tiffin",
    description: "Crispy fried pooris crushed and topped with hot spiced green peas curry, raw onions, and coriander.",
    shortDescription: "Crushed pooris with spicy peas gravy",
    price: 55,
    originalPrice: 65,
    sellingPrice: 55,
    discount: 15,
    tax: 5,
    finalPrice: 57.75,
    image: "https://images.unsplash.com/photo-1626074353765-517a681e40be?w=600",
    imageUrl: "https://images.unsplash.com/photo-1626074353765-517a681e40be?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 30,
    availableQuantity: 30,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Wheat Flour", "Green Peas", "Spices", "Onion", "Coriander"],
    allergens: ["Gluten"],
    servingSize: "1 Plate",
    preparationTime: 10,
    isFeatured: false,
    isRecommended: false,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "bf-09",
    itemCode: "BF-09",
    name: "Dosa",
    category: "Breakfast",
    subcategoryId: "dosa-tiffin",
    description: "Classic thin, crispy fermented rice and black gram crepe served with coconut & tomato chutneys.",
    shortDescription: "Classic crispy rice crepe",
    price: 40,
    originalPrice: 45,
    sellingPrice: 40,
    discount: 11,
    tax: 5,
    finalPrice: 42,
    image: "https://images.unsplash.com/photo-1589302168068-964664d93dc0?w=600",
    imageUrl: "https://images.unsplash.com/photo-1589302168068-964664d93dc0?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 45,
    availableQuantity: 45,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Rice Batter", "Urad Dal", "Fenugreek"],
    allergens: [],
    servingSize: "1 Pc",
    preparationTime: 8,
    isFeatured: true,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "bf-10",
    itemCode: "BF-10",
    name: "Masala Dosa",
    category: "Breakfast",
    subcategoryId: "dosa-tiffin",
    description: "Crispy golden rice crepe filled with spiced mashed potato filling served with coconut chutney & sambar.",
    shortDescription: "Crispy crepe filled with potato masala",
    price: 60,
    originalPrice: 70,
    sellingPrice: 60,
    discount: 14,
    tax: 5,
    finalPrice: 63,
    image: "https://images.unsplash.com/photo-1589302168068-964664d93dc0?w=600",
    imageUrl: "https://images.unsplash.com/photo-1589302168068-964664d93dc0?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 50,
    availableQuantity: 50,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Rice Batter", "Potatoes", "Mustard Seeds", "Onion", "Turmeric"],
    allergens: [],
    servingSize: "1 Pc",
    preparationTime: 10,
    isFeatured: true,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "bf-11",
    itemCode: "BF-11",
    name: "Plain Dosa",
    category: "Breakfast",
    subcategoryId: "dosa-tiffin",
    description: "Lightly roasted crispy plain rice crepe paired with red & white chutneys.",
    shortDescription: "Light golden plain rice crepe",
    price: 45,
    originalPrice: 50,
    sellingPrice: 45,
    discount: 10,
    tax: 5,
    finalPrice: 47.25,
    image: "https://images.unsplash.com/photo-1589302168068-964664d93dc0?w=600",
    imageUrl: "https://images.unsplash.com/photo-1589302168068-964664d93dc0?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 40,
    availableQuantity: 40,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Rice", "Urad Dal", "Oil"],
    allergens: [],
    servingSize: "1 Pc",
    preparationTime: 8,
    isFeatured: false,
    isRecommended: false,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "bf-12",
    itemCode: "BF-12",
    name: "Onion Dosa",
    category: "Breakfast",
    subcategoryId: "dosa-tiffin",
    description: "Crispy thin crepe studded with finely chopped, caramelized red onions and fresh green chillies.",
    shortDescription: "Crispy crepe sprinkled with chopped onions",
    price: 55,
    originalPrice: 65,
    sellingPrice: 55,
    discount: 15,
    tax: 5,
    finalPrice: 57.75,
    image: "https://images.unsplash.com/photo-1589302168068-964664d93dc0?w=600",
    imageUrl: "https://images.unsplash.com/photo-1589302168068-964664d93dc0?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 35,
    availableQuantity: 35,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Rice Batter", "Red Onions", "Green Chillies", "Coriander"],
    allergens: [],
    servingSize: "1 Pc",
    preparationTime: 10,
    isFeatured: false,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "bf-13",
    itemCode: "BF-13",
    name: "Ghee Dosa",
    category: "Breakfast",
    subcategoryId: "dosa-tiffin",
    description: "Rich, fragrant golden crepe generously roasted with aromatic melted desi ghee.",
    shortDescription: "Golden crepe roasted with pure desi ghee",
    price: 70,
    originalPrice: 80,
    sellingPrice: 70,
    discount: 12,
    tax: 5,
    finalPrice: 73.5,
    image: "https://images.unsplash.com/photo-1589302168068-964664d93dc0?w=600",
    imageUrl: "https://images.unsplash.com/photo-1589302168068-964664d93dc0?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 30,
    availableQuantity: 30,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Rice Batter", "Desi Ghee"],
    allergens: ["Dairy"],
    servingSize: "1 Pc",
    preparationTime: 10,
    isFeatured: true,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "bf-14",
    itemCode: "BF-14",
    name: "Chapati",
    category: "Breakfast",
    subcategoryId: "flatbread",
    description: "Soft, unleavened whole wheat flatbread served with seasonal vegetable kurma or dal.",
    shortDescription: "Soft whole wheat flatbread with kurma",
    price: 40,
    originalPrice: 45,
    sellingPrice: 40,
    discount: 11,
    tax: 5,
    finalPrice: 42,
    image: "https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=600",
    imageUrl: "https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 50,
    availableQuantity: 50,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Whole Wheat Flour", "Water", "Oil"],
    allergens: ["Gluten"],
    servingSize: "2 Pcs with Kurma",
    preparationTime: 8,
    isFeatured: false,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "bf-15",
    itemCode: "BF-15",
    name: "Vegetable Upma",
    category: "Breakfast",
    subcategoryId: "upma-tiffin",
    description: "Nutritious roasted semolina savory porridge tossed with green peas, carrots, beans, and tempered mustard seeds.",
    shortDescription: "Roasted semolina cooked with fresh vegetables",
    price: 40,
    originalPrice: 45,
    sellingPrice: 40,
    discount: 11,
    tax: 5,
    finalPrice: 42,
    image: "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=600",
    imageUrl: "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 30,
    availableQuantity: 30,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Rava (Semolina)", "Carrot", "Peas", "Mustard Seeds", "Curry Leaves"],
    allergens: ["Gluten"],
    servingSize: "1 Plate",
    preparationTime: 5,
    isFeatured: false,
    isRecommended: false,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "bf-16",
    itemCode: "BF-16",
    name: "Rava Upma",
    category: "Breakfast",
    subcategoryId: "upma-tiffin",
    description: "Classic South Indian semolina breakfast porridge cooked with ginger, green chillies, and roasted cashews.",
    shortDescription: "Classic savory semolina porridge",
    price: 35,
    originalPrice: 40,
    sellingPrice: 35,
    discount: 12,
    tax: 5,
    finalPrice: 36.75,
    image: "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=600",
    imageUrl: "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 35,
    availableQuantity: 35,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Rava", "Onion", "Ginger", "Green Chillies", "Cashews"],
    allergens: ["Gluten", "Nuts"],
    servingSize: "1 Plate",
    preparationTime: 5,
    isFeatured: false,
    isRecommended: false,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "bf-17",
    itemCode: "BF-17",
    name: "Kichadi",
    category: "Breakfast",
    subcategoryId: "kichadi-tiffin",
    description: "Flavorful semolina & vegetable dish seasoned with turmeric, ghee, and whole Indian spices.",
    shortDescription: "Spiced semolina & vegetable dish",
    price: 45,
    originalPrice: 50,
    sellingPrice: 45,
    discount: 10,
    tax: 5,
    finalPrice: 47.25,
    image: "https://images.unsplash.com/photo-1610192244261-3f33de3f55e4?w=600",
    imageUrl: "https://images.unsplash.com/photo-1610192244261-3f33de3f55e4?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 25,
    availableQuantity: 25,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Semolina", "Vegetables", "Turmeric", "Ghee"],
    allergens: ["Gluten", "Dairy"],
    servingSize: "1 Plate",
    preparationTime: 5,
    isFeatured: false,
    isRecommended: false,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "bf-18",
    itemCode: "BF-18",
    name: "Puttu",
    category: "Breakfast",
    subcategoryId: "steamed-tiffin",
    description: "Traditional steamed cylinders of ground rice layered with fresh coconut shavings, served with black chickpea curry (Kadala).",
    shortDescription: "Steamed rice cylinders with fresh coconut",
    price: 50,
    originalPrice: 55,
    sellingPrice: 50,
    discount: 9,
    tax: 5,
    finalPrice: 52.5,
    image: "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=600",
    imageUrl: "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 25,
    availableQuantity: 25,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Rice Flour", "Grated Coconut", "Salt"],
    allergens: [],
    servingSize: "1 Cylinder with Kadala Curry",
    preparationTime: 10,
    isFeatured: false,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "bf-19",
    itemCode: "BF-19",
    name: "Bread Omelette",
    category: "Breakfast",
    subcategoryId: "egg-tiffin",
    description: "Double egg fluffy omelette spiced with green chillies, onions, and black pepper folded inside toasted butter bread.",
    shortDescription: "Spiced double egg omelette wrapped in toasted bread",
    price: 50,
    originalPrice: 60,
    sellingPrice: 50,
    discount: 16,
    tax: 5,
    finalPrice: 52.5,
    image: "https://images.unsplash.com/photo-1510629954389-c1e0da47d414?w=600",
    imageUrl: "https://images.unsplash.com/photo-1510629954389-c1e0da47d414?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 35,
    availableQuantity: 35,
    lowStockThreshold: 5,
    isVegetarian: false,
    dietaryType: "Egg",
    ingredients: ["Eggs", "Bread", "Onion", "Green Chillies", "Butter"],
    allergens: ["Egg", "Gluten", "Dairy"],
    servingSize: "1 Portion",
    preparationTime: 8,
    isFeatured: true,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  // ==========================================
  // 2. 🍛 LUNCH (18 Items)
  // ==========================================
  {
    id: "ln-01",
    itemCode: "LN-01",
    name: "South Indian Meals",
    category: "Lunch",
    subcategoryId: "meals",
    description: "Grand South Indian meal with steamed Ponni rice, Sambar, Rasam, Vatha Kuzhambu, Poriyal, Kootu, Appalam, Curd & Sweet.",
    shortDescription: "Full authentic South Indian rice meal platter",
    price: 110,
    originalPrice: 130,
    sellingPrice: 110,
    discount: 15,
    tax: 5,
    finalPrice: 115.5,
    image: "https://images.unsplash.com/photo-1546833998-877b37c2e5c6?w=600",
    imageUrl: "https://images.unsplash.com/photo-1546833998-877b37c2e5c6?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 60,
    availableQuantity: 60,
    lowStockThreshold: 10,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Steamed Rice", "Sambar", "Rasam", "Poriyal", "Kootu", "Curd", "Papad"],
    allergens: ["Dairy"],
    servingSize: "1 Full Thali",
    preparationTime: 5,
    isFeatured: true,
    isRecommended: true,
    isTodaysSpecial: true,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "ln-02",
    itemCode: "LN-02",
    name: "Mini Meals",
    category: "Lunch",
    subcategoryId: "meals",
    description: "Compact lunch plate featuring Sambar rice, Curd rice, Poriyal, Appalam, and a sweet dish.",
    shortDescription: "Compact combo meal with Sambar & Curd rice",
    price: 75,
    originalPrice: 90,
    sellingPrice: 75,
    discount: 16,
    tax: 5,
    finalPrice: 78.75,
    image: "https://images.unsplash.com/photo-1546833998-877b37c2e5c6?w=600",
    imageUrl: "https://images.unsplash.com/photo-1546833998-877b37c2e5c6?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 50,
    availableQuantity: 50,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Rice", "Sambar", "Curd", "Poriyal", "Papad"],
    allergens: ["Dairy"],
    servingSize: "1 Mini Thali",
    preparationTime: 5,
    isFeatured: true,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "ln-03",
    itemCode: "LN-03",
    name: "Sambar Rice",
    category: "Lunch",
    subcategoryId: "variety-rice",
    description: "Hot rice slow-cooked directly with spiced lentil vegetable sambar and topped with ghee.",
    shortDescription: "Rice cooked with rich vegetable sambar",
    price: 50,
    originalPrice: 60,
    sellingPrice: 50,
    discount: 16,
    tax: 5,
    finalPrice: 52.5,
    image: "https://images.unsplash.com/photo-1546833998-877b37c2e5c6?w=600",
    imageUrl: "https://images.unsplash.com/photo-1546833998-877b37c2e5c6?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 45,
    availableQuantity: 45,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Rice", "Toor Dal", "Sambar Masala", "Vegetables", "Ghee"],
    allergens: ["Dairy"],
    servingSize: "1 Plate with Potato Fry",
    preparationTime: 5,
    isFeatured: false,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "ln-04",
    itemCode: "LN-04",
    name: "Lemon Rice",
    category: "Lunch",
    subcategoryId: "variety-rice",
    description: "Tangy rice tempered with fresh lemon juice, mustard seeds, curry leaves, roasted peanuts, and turmeric.",
    shortDescription: "Zesty lemon tempered rice with crunchy peanuts",
    price: 45,
    originalPrice: 50,
    sellingPrice: 45,
    discount: 10,
    tax: 5,
    finalPrice: 47.25,
    image: "https://images.unsplash.com/photo-1512058560550-427493597847?w=600",
    imageUrl: "https://images.unsplash.com/photo-1512058560550-427493597847?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 40,
    availableQuantity: 40,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Steamed Rice", "Fresh Lemon", "Peanuts", "Turmeric", "Mustard Seeds"],
    allergens: ["Nuts"],
    servingSize: "1 Plate",
    preparationTime: 5,
    isFeatured: false,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "ln-05",
    itemCode: "LN-05",
    name: "Tomato Rice",
    category: "Lunch",
    subcategoryId: "variety-rice",
    description: "Spiced rice cooked with ripe tomatoes, garlic, onions, and South Indian aromatic spices.",
    shortDescription: "Tangy rice tossed with spiced tomato masala",
    price: 45,
    originalPrice: 50,
    sellingPrice: 45,
    discount: 10,
    tax: 5,
    finalPrice: 47.25,
    image: "https://images.unsplash.com/photo-1512058560550-427493597847?w=600",
    imageUrl: "https://images.unsplash.com/photo-1512058560550-427493597847?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 40,
    availableQuantity: 40,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Rice", "Tomatoes", "Onion", "Garlic", "Chilli Powder"],
    allergens: [],
    servingSize: "1 Plate",
    preparationTime: 5,
    isFeatured: false,
    isRecommended: false,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "ln-06",
    itemCode: "LN-06",
    name: "Curd Rice",
    category: "Lunch",
    subcategoryId: "variety-rice",
    description: "Cooling, soothing mashed rice mixed with creamy fresh curd, milk, green chillies, ginger, mustard seeds, and pomegranate seeds.",
    shortDescription: "Soothing curd rice tempered with spices",
    price: 40,
    originalPrice: 45,
    sellingPrice: 40,
    discount: 11,
    tax: 5,
    finalPrice: 42,
    image: "https://images.unsplash.com/photo-1546173159-315724a31696?w=600",
    imageUrl: "https://images.unsplash.com/photo-1546173159-315724a31696?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 50,
    availableQuantity: 50,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Steamed Rice", "Fresh Curd", "Milk", "Ginger", "Pomegranate", "Pickle"],
    allergens: ["Dairy"],
    servingSize: "1 Bowl with Pickle",
    preparationTime: 3,
    isFeatured: true,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "ln-07",
    itemCode: "LN-07",
    name: "Variety Rice",
    category: "Lunch",
    subcategoryId: "variety-rice",
    description: "Combination plate of 3 popular variety rices (Sambar Rice, Lemon Rice, Coconut Rice) served with papad.",
    shortDescription: "Combo platter of 3 variety rices",
    price: 80,
    originalPrice: 95,
    sellingPrice: 80,
    discount: 15,
    tax: 5,
    finalPrice: 84,
    image: "https://images.unsplash.com/photo-1512058560550-427493597847?w=600",
    imageUrl: "https://images.unsplash.com/photo-1512058560550-427493597847?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 30,
    availableQuantity: 30,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Steamed Rice", "Sambar", "Lemon", "Coconut", "Spices"],
    allergens: ["Nuts"],
    servingSize: "1 Combo Plate",
    preparationTime: 5,
    isFeatured: false,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "ln-08",
    itemCode: "LN-08",
    name: "Veg Biryani",
    category: "Lunch",
    subcategoryId: "biryani",
    description: "Fragrant basmati rice dum cooked with mixed vegetables, saffron, mint, coriander, and whole Indian biryani spices.",
    shortDescription: "Aromatic vegetable dum biryani",
    price: 90,
    originalPrice: 110,
    sellingPrice: 90,
    discount: 18,
    tax: 5,
    finalPrice: 94.5,
    image: "https://images.unsplash.com/photo-1563379091339-03b21bc4a4f8?w=600",
    imageUrl: "https://images.unsplash.com/photo-1563379091339-03b21bc4a4f8?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 40,
    availableQuantity: 40,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Basmati Rice", "Carrots", "Peas", "Paneer", "Biryani Spices", "Ghee"],
    allergens: ["Dairy"],
    servingSize: "1 Plate with Raita & Salna",
    preparationTime: 12,
    isFeatured: true,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "ln-09",
    itemCode: "LN-09",
    name: "Chicken Biryani",
    category: "Lunch",
    subcategoryId: "biryani",
    description: "Tender spice-marinated chicken pieces cooked in layers with aromatic long-grain basmati rice and saffron.",
    shortDescription: "Rich chicken dum biryani with raita",
    price: 150,
    originalPrice: 180,
    sellingPrice: 150,
    discount: 16,
    tax: 5,
    finalPrice: 157.5,
    image: "https://images.unsplash.com/photo-1563379091339-03b21bc4a4f8?w=600",
    imageUrl: "https://images.unsplash.com/photo-1563379091339-03b21bc4a4f8?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 50,
    availableQuantity: 50,
    lowStockThreshold: 10,
    isVegetarian: false,
    dietaryType: "Non-Veg",
    ingredients: ["Basmati Rice", "Chicken", "Yogurt", "Onions", "Biryani Spices", "Ghee"],
    allergens: ["Dairy"],
    servingSize: "1 Full Portion with Egg & Gravy",
    preparationTime: 12,
    isFeatured: true,
    isRecommended: true,
    isTodaysSpecial: true,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "ln-10",
    itemCode: "LN-10",
    name: "Egg Biryani",
    category: "Lunch",
    subcategoryId: "biryani",
    description: "Flavorful spiced basmati biryani topped with hard-boiled roasted eggs and fried onions.",
    shortDescription: "Spiced basmati biryani with roasted eggs",
    price: 110,
    originalPrice: 130,
    sellingPrice: 110,
    discount: 15,
    tax: 5,
    finalPrice: 115.5,
    image: "https://images.unsplash.com/photo-1563379091339-03b21bc4a4f8?w=600",
    imageUrl: "https://images.unsplash.com/photo-1563379091339-03b21bc4a4f8?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 35,
    availableQuantity: 35,
    lowStockThreshold: 5,
    isVegetarian: false,
    dietaryType: "Egg",
    ingredients: ["Basmati Rice", "Boiled Eggs", "Onions", "Ghee", "Biryani Spices"],
    allergens: ["Egg", "Dairy"],
    servingSize: "1 Plate with 2 Eggs & Raita",
    preparationTime: 10,
    isFeatured: false,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "ln-11",
    itemCode: "LN-11",
    name: "Vegetable Fried Rice",
    category: "Lunch",
    subcategoryId: "chinese-lunch",
    description: "Wok-tossed steamed rice with crunchy diced vegetables, soy sauce, garlic, and spring onions.",
    shortDescription: "Wok-tossed rice with fresh garden vegetables",
    price: 80,
    originalPrice: 95,
    sellingPrice: 80,
    discount: 15,
    tax: 5,
    finalPrice: 84,
    image: "https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=600",
    imageUrl: "https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 40,
    availableQuantity: 40,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Rice", "Beans", "Carrots", "Capsicum", "Soy Sauce", "Spring Onion"],
    allergens: ["Soy"],
    servingSize: "1 Portion",
    preparationTime: 10,
    isFeatured: false,
    isRecommended: false,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "ln-12",
    itemCode: "LN-12",
    name: "Egg Fried Rice",
    category: "Lunch",
    subcategoryId: "chinese-lunch",
    description: "Fluffy wok-fried rice tossed with scrambled eggs, shredded veggies, and light soy sauce.",
    shortDescription: "Wok-fried rice with scrambled eggs & veggies",
    price: 95,
    originalPrice: 110,
    sellingPrice: 95,
    discount: 13,
    tax: 5,
    finalPrice: 99.75,
    image: "https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=600",
    imageUrl: "https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 35,
    availableQuantity: 35,
    lowStockThreshold: 5,
    isVegetarian: false,
    dietaryType: "Egg",
    ingredients: ["Rice", "Scrambled Eggs", "Veggies", "Soy Sauce"],
    allergens: ["Egg", "Soy"],
    servingSize: "1 Portion",
    preparationTime: 10,
    isFeatured: false,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "ln-13",
    itemCode: "LN-13",
    name: "Chicken Fried Rice",
    category: "Lunch",
    subcategoryId: "chinese-lunch",
    description: "Savory Chinese style fried rice tossed with juicy seasoned chicken pieces, egg, and vegetables.",
    shortDescription: "Wok-tossed fried rice with juicy chicken chunks",
    price: 120,
    originalPrice: 140,
    sellingPrice: 120,
    discount: 14,
    tax: 5,
    finalPrice: 126,
    image: "https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=600",
    imageUrl: "https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 40,
    availableQuantity: 40,
    lowStockThreshold: 5,
    isVegetarian: false,
    dietaryType: "Non-Veg",
    ingredients: ["Rice", "Chicken", "Eggs", "Vegetables", "Soy Sauce"],
    allergens: ["Egg", "Soy"],
    servingSize: "1 Portion",
    preparationTime: 12,
    isFeatured: true,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "ln-14",
    itemCode: "LN-14",
    name: "Veg Noodles",
    category: "Lunch",
    subcategoryId: "chinese-lunch",
    description: "Stir-fried noodles with crunchy julienned bell peppers, cabbage, carrots, and savory sauces.",
    shortDescription: "Classic stir-fried vegetable Hakka noodles",
    price: 80,
    originalPrice: 95,
    sellingPrice: 80,
    discount: 15,
    tax: 5,
    finalPrice: 84,
    image: "https://images.unsplash.com/photo-1585032226651-759b368d7246?w=600",
    imageUrl: "https://images.unsplash.com/photo-1585032226651-759b368d7246?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 35,
    availableQuantity: 35,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Noodles", "Cabbage", "Carrots", "Capsicum", "Soy Sauce"],
    allergens: ["Gluten", "Soy"],
    servingSize: "1 Portion",
    preparationTime: 10,
    isFeatured: false,
    isRecommended: false,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "ln-15",
    itemCode: "LN-15",
    name: "Egg Noodles",
    category: "Lunch",
    subcategoryId: "chinese-lunch",
    description: "Stir-fried noodles tossed with scrambled egg ribbon, julienned vegetables, and Chinese sauces.",
    shortDescription: "Stir-fried noodles with egg and veggies",
    price: 95,
    originalPrice: 110,
    sellingPrice: 95,
    discount: 13,
    tax: 5,
    finalPrice: 99.75,
    image: "https://images.unsplash.com/photo-1585032226651-759b368d7246?w=600",
    imageUrl: "https://images.unsplash.com/photo-1585032226651-759b368d7246?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 30,
    availableQuantity: 30,
    lowStockThreshold: 5,
    isVegetarian: false,
    dietaryType: "Egg",
    ingredients: ["Noodles", "Eggs", "Vegetables", "Soy Sauce"],
    allergens: ["Egg", "Gluten", "Soy"],
    servingSize: "1 Portion",
    preparationTime: 10,
    isFeatured: false,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "ln-16",
    itemCode: "LN-16",
    name: "Chicken Noodles",
    category: "Lunch",
    subcategoryId: "chinese-lunch",
    description: "Wok-fried Hakka noodles packed with tender marinated chicken strips and crisp stir-fry veggies.",
    shortDescription: "Stir-fried noodles loaded with spiced chicken",
    price: 120,
    originalPrice: 140,
    sellingPrice: 120,
    discount: 14,
    tax: 5,
    finalPrice: 126,
    image: "https://images.unsplash.com/photo-1585032226651-759b368d7246?w=600",
    imageUrl: "https://images.unsplash.com/photo-1585032226651-759b368d7246?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 35,
    availableQuantity: 35,
    lowStockThreshold: 5,
    isVegetarian: false,
    dietaryType: "Non-Veg",
    ingredients: ["Noodles", "Chicken", "Egg", "Vegetables", "Sauces"],
    allergens: ["Gluten", "Egg", "Soy"],
    servingSize: "1 Portion",
    preparationTime: 12,
    isFeatured: true,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "ln-17",
    itemCode: "LN-17",
    name: "Chapati Kurma",
    category: "Lunch",
    subcategoryId: "flatbread-lunch",
    description: "3 soft whole wheat chapatis served with rich vegetable coconut kurma.",
    shortDescription: "3 whole wheat chapatis with vegetable kurma",
    price: 55,
    originalPrice: 65,
    sellingPrice: 55,
    discount: 15,
    tax: 5,
    finalPrice: 57.75,
    image: "https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=600",
    imageUrl: "https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 40,
    availableQuantity: 40,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Wheat Flour", "Mixed Veggies", "Coconut", "Spices"],
    allergens: ["Gluten"],
    servingSize: "3 Chapatis with Kurma",
    preparationTime: 10,
    isFeatured: false,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "ln-18",
    itemCode: "LN-18",
    name: "Parotta Kurma",
    category: "Lunch",
    subcategoryId: "flatbread-lunch",
    description: "Flaky layered South Indian parottas served with rich spicy vegetable or chicken salna gravy.",
    shortDescription: "2 flaky layered parottas with spicy kurma",
    price: 65,
    originalPrice: 75,
    sellingPrice: 65,
    discount: 13,
    tax: 5,
    finalPrice: 68.25,
    image: "https://images.unsplash.com/photo-1601050638917-3d8447bc9d9c?w=600",
    imageUrl: "https://images.unsplash.com/photo-1601050638917-3d8447bc9d9c?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 45,
    availableQuantity: 45,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Refined Wheat Flour", "Ghee", "Spices", "Coconut"],
    allergens: ["Gluten", "Dairy"],
    servingSize: "2 Parottas with Salna",
    preparationTime: 10,
    isFeatured: true,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  // ==========================================
  // 3. 🍟 SNACKS (18 Items)
  // ==========================================
  {
    id: "sn-01",
    itemCode: "SN-01",
    name: "Samosa",
    category: "Snacks",
    subcategoryId: "fried-snacks",
    description: "Crispy pastry triangle stuffed with spiced potato and green peas, served with mint & tamarind chutneys.",
    shortDescription: "Golden pastry stuffed with spiced potato",
    price: 20,
    originalPrice: 25,
    sellingPrice: 20,
    discount: 20,
    tax: 5,
    finalPrice: 21,
    image: "https://images.unsplash.com/photo-1601050690597-df0568f70950?w=600",
    imageUrl: "https://images.unsplash.com/photo-1601050690597-df0568f70950?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 60,
    availableQuantity: 60,
    lowStockThreshold: 10,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Flour", "Potatoes", "Peas", "Cumin", "Garam Masala"],
    allergens: ["Gluten"],
    servingSize: "2 Pcs",
    preparationTime: 5,
    isFeatured: true,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "sn-02",
    itemCode: "SN-02",
    name: "Vegetable Samosa",
    category: "Snacks",
    subcategoryId: "fried-snacks",
    description: "Crispy fried snack stuffed with minced mixed vegetables, potatoes, and aromatic Indian herbs.",
    shortDescription: "Crispy snack filled with seasoned mixed veggies",
    price: 25,
    originalPrice: 30,
    sellingPrice: 25,
    discount: 16,
    tax: 5,
    finalPrice: 26.25,
    image: "https://images.unsplash.com/photo-1601050690597-df0568f70950?w=600",
    imageUrl: "https://images.unsplash.com/photo-1601050690597-df0568f70950?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 40,
    availableQuantity: 40,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Maida", "Carrots", "Peas", "Potatoes", "Spices"],
    allergens: ["Gluten"],
    servingSize: "2 Pcs",
    preparationTime: 5,
    isFeatured: false,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "sn-03",
    itemCode: "SN-03",
    name: "Onion Samosa",
    category: "Snacks",
    subcategoryId: "fried-snacks",
    description: "Bite-sized crispy mini samosas filled with crunchy spiced onions and poha.",
    shortDescription: "Mini crispy samosa filled with spiced onions",
    price: 25,
    originalPrice: 30,
    sellingPrice: 25,
    discount: 16,
    tax: 5,
    finalPrice: 26.25,
    image: "https://images.unsplash.com/photo-1601050690597-df0568f70950?w=600",
    imageUrl: "https://images.unsplash.com/photo-1601050690597-df0568f70950?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 45,
    availableQuantity: 45,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Red Onions", "Flour", "Flattened Rice", "Chilli Powder"],
    allergens: ["Gluten"],
    servingSize: "4 Pcs Mini",
    preparationTime: 5,
    isFeatured: false,
    isRecommended: false,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "sn-04",
    itemCode: "SN-04",
    name: "Bajji",
    category: "Snacks",
    subcategoryId: "bajji-fritters",
    description: "Assorted deep-fried vegetable fritters dipped in seasoned chickpea flour batter.",
    shortDescription: "Deep fried crispy chickpea batter fritters",
    price: 30,
    originalPrice: 35,
    sellingPrice: 30,
    discount: 14,
    tax: 5,
    finalPrice: 31.5,
    image: "https://images.unsplash.com/photo-1601050638917-3d8447bc9d9c?w=600",
    imageUrl: "https://images.unsplash.com/photo-1601050638917-3d8447bc9d9c?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 40,
    availableQuantity: 40,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Gram Flour (Besan)", "Rice Flour", "Chilli Powder", "Asafoetida"],
    allergens: [],
    servingSize: "3 Pcs",
    preparationTime: 5,
    isFeatured: false,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "sn-05",
    itemCode: "SN-05",
    name: "Onion Bajji",
    category: "Snacks",
    subcategoryId: "bajji-fritters",
    description: "Thin onion rings coated in spiced gram flour batter and fried until golden crispy.",
    shortDescription: "Crispy onion ring fritters dipped in besan batter",
    price: 35,
    originalPrice: 40,
    sellingPrice: 35,
    discount: 12,
    tax: 5,
    finalPrice: 36.75,
    image: "https://images.unsplash.com/photo-1601050638917-3d8447bc9d9c?w=600",
    imageUrl: "https://images.unsplash.com/photo-1601050638917-3d8447bc9d9c?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 35,
    availableQuantity: 35,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Sliced Red Onions", "Besan", "Carom Seeds", "Spices"],
    allergens: [],
    servingSize: "4 Pcs",
    preparationTime: 5,
    isFeatured: false,
    isRecommended: false,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "sn-06",
    itemCode: "SN-06",
    name: "Banana Bajji",
    category: "Snacks",
    subcategoryId: "bajji-fritters",
    description: "Sliced raw plantain (nendran) fried in a spiced gram flour batter.",
    shortDescription: "Crispy raw plantain fritters",
    price: 35,
    originalPrice: 40,
    sellingPrice: 35,
    discount: 12,
    tax: 5,
    finalPrice: 36.75,
    image: "https://images.unsplash.com/photo-1601050638917-3d8447bc9d9c?w=600",
    imageUrl: "https://images.unsplash.com/photo-1601050638917-3d8447bc9d9c?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 30,
    availableQuantity: 30,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Raw Plantain", "Besan", "Spices"],
    allergens: [],
    servingSize: "3 Pcs",
    preparationTime: 5,
    isFeatured: false,
    isRecommended: false,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "sn-07",
    itemCode: "SN-07",
    name: "Potato Bajji",
    category: "Snacks",
    subcategoryId: "bajji-fritters",
    description: "Thin potato slices fried in spiced gram flour batter served hot with chutney.",
    shortDescription: "Golden fried potato slice fritters",
    price: 35,
    originalPrice: 40,
    sellingPrice: 35,
    discount: 12,
    tax: 5,
    finalPrice: 36.75,
    image: "https://images.unsplash.com/photo-1601050638917-3d8447bc9d9c?w=600",
    imageUrl: "https://images.unsplash.com/photo-1601050638917-3d8447bc9d9c?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 35,
    availableQuantity: 35,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Potatoes", "Gram Flour", "Chilli Powder"],
    allergens: [],
    servingSize: "3 Pcs",
    preparationTime: 5,
    isFeatured: false,
    isRecommended: false,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "sn-08",
    itemCode: "SN-08",
    name: "Bonda",
    category: "Snacks",
    subcategoryId: "bonda-snacks",
    description: "Spiced potato ball dumpling coated in chickpea batter and deep-fried golden brown.",
    shortDescription: "Golden fried spiced potato dumpling ball",
    price: 30,
    originalPrice: 35,
    sellingPrice: 30,
    discount: 14,
    tax: 5,
    finalPrice: 31.5,
    image: "https://images.unsplash.com/photo-1601050638917-3d8447bc9d9c?w=600",
    imageUrl: "https://images.unsplash.com/photo-1601050638917-3d8447bc9d9c?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 40,
    availableQuantity: 40,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Mashed Potatoes", "Besan", "Mustard Seeds", "Curry Leaves"],
    allergens: [],
    servingSize: "2 Pcs",
    preparationTime: 5,
    isFeatured: true,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "sn-09",
    itemCode: "SN-09",
    name: "Mysore Bonda",
    category: "Snacks",
    subcategoryId: "bonda-snacks",
    description: "Light, airy fried dumplings made from maida, curd, cumin seeds, and chopped coconut.",
    shortDescription: "Fluffy fried flour dumplings served with coconut chutney",
    price: 40,
    originalPrice: 45,
    sellingPrice: 40,
    discount: 11,
    tax: 5,
    finalPrice: 42,
    image: "https://images.unsplash.com/photo-1601050638917-3d8447bc9d9c?w=600",
    imageUrl: "https://images.unsplash.com/photo-1601050638917-3d8447bc9d9c?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 35,
    availableQuantity: 35,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Maida", "Sour Curd", "Cumin", "Coconut Pieces", "Ginger"],
    allergens: ["Gluten", "Dairy"],
    servingSize: "4 Pcs",
    preparationTime: 5,
    isFeatured: false,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "sn-10",
    itemCode: "SN-10",
    name: "Pakoda",
    category: "Snacks",
    subcategoryId: "pakoda-snacks",
    description: "Crispy fried savory clusters of gram flour, curry leaves, and green chillies.",
    shortDescription: "Crunchy savory gram flour fritters",
    price: 35,
    originalPrice: 40,
    sellingPrice: 35,
    discount: 12,
    tax: 5,
    finalPrice: 36.75,
    image: "https://images.unsplash.com/photo-1601050638917-3d8447bc9d9c?w=600",
    imageUrl: "https://images.unsplash.com/photo-1601050638917-3d8447bc9d9c?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 40,
    availableQuantity: 40,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Gram Flour", "Rice Flour", "Green Chillies", "Curry Leaves"],
    allergens: [],
    servingSize: "1 Plate (150g)",
    preparationTime: 5,
    isFeatured: false,
    isRecommended: false,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "sn-11",
    itemCode: "SN-11",
    name: "Onion Pakoda",
    category: "Snacks",
    subcategoryId: "pakoda-snacks",
    description: "Ultra-crispy fried sliced onion clusters spiced with fennel seeds and green chillies.",
    shortDescription: "Ultra-crispy spiced onion fritters",
    price: 40,
    originalPrice: 45,
    sellingPrice: 40,
    discount: 11,
    tax: 5,
    finalPrice: 42,
    image: "https://images.unsplash.com/photo-1601050638917-3d8447bc9d9c?w=600",
    imageUrl: "https://images.unsplash.com/photo-1601050638917-3d8447bc9d9c?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 45,
    availableQuantity: 45,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Thin Onion Slices", "Besan", "Fennel Seeds", "Coriander"],
    allergens: [],
    servingSize: "1 Plate (150g)",
    preparationTime: 5,
    isFeatured: true,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "sn-12",
    itemCode: "SN-12",
    name: "Masala Vada",
    category: "Snacks",
    subcategoryId: "vada-snacks",
    description: "Crunchy fried chana dal patty spiced with onions, fennel seeds, and curry leaves.",
    shortDescription: "Crunchy South Indian chana dal patty",
    price: 30,
    originalPrice: 35,
    sellingPrice: 30,
    discount: 14,
    tax: 5,
    finalPrice: 31.5,
    image: "https://images.unsplash.com/photo-1630406184470-7fd4440ef826?w=600",
    imageUrl: "https://images.unsplash.com/photo-1630406184470-7fd4440ef826?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 40,
    availableQuantity: 40,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Chana Dal", "Onions", "Fennel Seeds", "Red Chillies"],
    allergens: [],
    servingSize: "2 Pcs",
    preparationTime: 5,
    isFeatured: false,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "sn-13",
    itemCode: "SN-13",
    name: "Murukku",
    category: "Snacks",
    subcategoryId: "dry-snacks",
    description: "Crispy spiral savory snack made from rice flour and sesame seeds.",
    shortDescription: "Crunchy spiral rice flour & sesame snack",
    price: 25,
    originalPrice: 30,
    sellingPrice: 25,
    discount: 16,
    tax: 5,
    finalPrice: 26.25,
    image: "https://images.unsplash.com/photo-1601050638917-3d8447bc9d9c?w=600",
    imageUrl: "https://images.unsplash.com/photo-1601050638917-3d8447bc9d9c?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 50,
    availableQuantity: 50,
    lowStockThreshold: 10,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Rice Flour", "Urad Dal Flour", "Sesame Seeds", "Butter"],
    allergens: ["Dairy"],
    servingSize: "Packet (100g)",
    preparationTime: 1,
    isFeatured: false,
    isRecommended: false,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "sn-14",
    itemCode: "SN-14",
    name: "Sandwich",
    category: "Snacks",
    subcategoryId: "sandwich-snacks",
    description: "Toasted bread sandwich stuffed with butter, cucumber, tomato slices, and green chutney.",
    shortDescription: "Classic toasted veggie chutney sandwich",
    price: 45,
    originalPrice: 50,
    sellingPrice: 45,
    discount: 10,
    tax: 5,
    finalPrice: 47.25,
    image: "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=600",
    imageUrl: "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 35,
    availableQuantity: 35,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Bread Slices", "Cucumber", "Tomato", "Green Chutney", "Butter"],
    allergens: ["Gluten", "Dairy"],
    servingSize: "2 Triangles",
    preparationTime: 8,
    isFeatured: false,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "sn-15",
    itemCode: "SN-15",
    name: "Vegetable Sandwich",
    category: "Snacks",
    subcategoryId: "sandwich-snacks",
    description: "Loaded triple-decker grilled sandwich filled with potato masala, onions, capsicum, and melted cheese.",
    shortDescription: "Grilled triple-decker sandwich with cheese & veggies",
    price: 60,
    originalPrice: 70,
    sellingPrice: 60,
    discount: 14,
    tax: 5,
    finalPrice: 63,
    image: "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=600",
    imageUrl: "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 30,
    availableQuantity: 30,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Bread", "Cheese", "Capsicum", "Onions", "Potato Masala"],
    allergens: ["Gluten", "Dairy"],
    servingSize: "1 Full Grilled Sandwich",
    preparationTime: 10,
    isFeatured: true,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "sn-16",
    itemCode: "SN-16",
    name: "Bread Pakoda",
    category: "Snacks",
    subcategoryId: "fried-snacks",
    description: "Bread triangles filled with spiced potato mash, dipped in chickpea batter and deep-fried.",
    shortDescription: "Fried bread stuffed with spiced potato mash",
    price: 35,
    originalPrice: 40,
    sellingPrice: 35,
    discount: 12,
    tax: 5,
    finalPrice: 36.75,
    image: "https://images.unsplash.com/photo-1601050638917-3d8447bc9d9c?w=600",
    imageUrl: "https://images.unsplash.com/photo-1601050638917-3d8447bc9d9c?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 35,
    availableQuantity: 35,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Bread", "Potatoes", "Besan", "Spices"],
    allergens: ["Gluten"],
    servingSize: "2 Pcs",
    preparationTime: 5,
    isFeatured: false,
    isRecommended: false,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "sn-17",
    itemCode: "SN-17",
    name: "Cutlet",
    category: "Snacks",
    subcategoryId: "fried-snacks",
    description: "Crispy breaded vegetable cutlet made from beetroot, carrot, and mashed potatoes.",
    shortDescription: "Golden breaded beetroot & vegetable cutlet",
    price: 35,
    originalPrice: 40,
    sellingPrice: 35,
    discount: 12,
    tax: 5,
    finalPrice: 36.75,
    image: "https://images.unsplash.com/photo-1601050638917-3d8447bc9d9c?w=600",
    imageUrl: "https://images.unsplash.com/photo-1601050638917-3d8447bc9d9c?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 30,
    availableQuantity: 30,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Beetroot", "Carrot", "Potato", "Breadcrumbs"],
    allergens: ["Gluten"],
    servingSize: "2 Pcs with Ketchup",
    preparationTime: 8,
    isFeatured: false,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "sn-18",
    itemCode: "SN-18",
    name: "French Fries",
    category: "Snacks",
    subcategoryId: "western-snacks",
    description: "Crispy salted potato fries served hot with tomato ketchup.",
    shortDescription: "Golden crispy salted potato fries",
    price: 60,
    originalPrice: 75,
    sellingPrice: 60,
    discount: 20,
    tax: 5,
    finalPrice: 63,
    image: "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=600",
    imageUrl: "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 40,
    availableQuantity: 40,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Potatoes", "Vegetable Oil", "Salt"],
    allergens: [],
    servingSize: "1 Basket (150g)",
    preparationTime: 8,
    isFeatured: true,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  // ==========================================
  // 4. 🥤 DRINKS (18 Items)
  // ==========================================
  {
    id: "dr-01",
    itemCode: "DR-01",
    name: "Fresh Lime Juice",
    category: "Drinks",
    subcategoryId: "fresh-juices",
    description: "Freshly squeezed lemon juice served chilled with sweet sugar syrup or rock salt.",
    shortDescription: "Refreshing chilled fresh lime drink",
    price: 30,
    originalPrice: 35,
    sellingPrice: 30,
    discount: 14,
    tax: 5,
    finalPrice: 31.5,
    image: "https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=600",
    imageUrl: "https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 50,
    availableQuantity: 50,
    lowStockThreshold: 10,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Fresh Lime", "Sugar/Salt", "Chilled Water", "Mint"],
    allergens: [],
    servingSize: "300 ml Glass",
    preparationTime: 3,
    isFeatured: true,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "dr-02",
    itemCode: "DR-02",
    name: "Lemon Soda",
    category: "Drinks",
    subcategoryId: "fresh-juices",
    description: "Sparkling fizzy soda mixed with fresh lime juice, black salt, and mint leaves.",
    shortDescription: "Sparkling fizzy lemon soda",
    price: 35,
    originalPrice: 40,
    sellingPrice: 35,
    discount: 12,
    tax: 5,
    finalPrice: 36.75,
    image: "https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=600",
    imageUrl: "https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 45,
    availableQuantity: 45,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Fresh Lime", "Club Soda", "Black Salt", "Mint"],
    allergens: [],
    servingSize: "300 ml Glass",
    preparationTime: 3,
    isFeatured: false,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "dr-03",
    itemCode: "DR-03",
    name: "Sweet Lime Juice",
    category: "Drinks",
    subcategoryId: "fresh-juices",
    description: "Freshly extracted Mosambi (sweet lime) juice served chilled without artificial additives.",
    shortDescription: "Natural sweet lime (Mosambi) juice",
    price: 50,
    originalPrice: 60,
    sellingPrice: 50,
    discount: 16,
    tax: 5,
    finalPrice: 52.5,
    image: "https://images.unsplash.com/photo-1613478223719-2ab80260f423?w=600",
    imageUrl: "https://images.unsplash.com/photo-1613478223719-2ab80260f423?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 30,
    availableQuantity: 30,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Fresh Mosambi Fruit", "Ice Cubes"],
    allergens: [],
    servingSize: "300 ml Glass",
    preparationTime: 4,
    isFeatured: false,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "dr-04",
    itemCode: "DR-04",
    name: "Orange Juice",
    category: "Drinks",
    subcategoryId: "fresh-juices",
    description: "100% natural cold-pressed orange juice packed with vitamin C.",
    shortDescription: "100% natural cold-pressed orange juice",
    price: 50,
    originalPrice: 60,
    sellingPrice: 50,
    discount: 16,
    tax: 5,
    finalPrice: 52.5,
    image: "https://images.unsplash.com/photo-1613478223719-2ab80260f423?w=600",
    imageUrl: "https://images.unsplash.com/photo-1613478223719-2ab80260f423?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 35,
    availableQuantity: 35,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Fresh Oranges", "Ice Cubes"],
    allergens: [],
    servingSize: "300 ml Glass",
    preparationTime: 4,
    isFeatured: true,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "dr-05",
    itemCode: "DR-05",
    name: "Watermelon Juice",
    category: "Drinks",
    subcategoryId: "fresh-juices",
    description: "Hydrating fresh watermelon juice blended with a touch of mint and black salt.",
    shortDescription: "Refreshing chilled fresh watermelon juice",
    price: 45,
    originalPrice: 55,
    sellingPrice: 45,
    discount: 18,
    tax: 5,
    finalPrice: 47.25,
    image: "https://images.unsplash.com/photo-1543339308-43e59d6b73a6?w=600",
    imageUrl: "https://images.unsplash.com/photo-1543339308-43e59d6b73a6?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 40,
    availableQuantity: 40,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Fresh Watermelon", "Mint Leaves", "Black Salt"],
    allergens: [],
    servingSize: "300 ml Glass",
    preparationTime: 4,
    isFeatured: true,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "dr-06",
    itemCode: "DR-06",
    name: "Pineapple Juice",
    category: "Drinks",
    subcategoryId: "fresh-juices",
    description: "Sweet and tangy fresh pineapple juice blended with crushed ice.",
    shortDescription: "Sweet and tangy fresh pineapple juice",
    price: 50,
    originalPrice: 60,
    sellingPrice: 50,
    discount: 16,
    tax: 5,
    finalPrice: 52.5,
    image: "https://images.unsplash.com/photo-1613478223719-2ab80260f423?w=600",
    imageUrl: "https://images.unsplash.com/photo-1613478223719-2ab80260f423?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 30,
    availableQuantity: 30,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Fresh Pineapple", "Sugar", "Ice"],
    allergens: [],
    servingSize: "300 ml Glass",
    preparationTime: 4,
    isFeatured: false,
    isRecommended: false,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "dr-07",
    itemCode: "DR-07",
    name: "Mango Juice",
    category: "Drinks",
    subcategoryId: "fresh-juices",
    description: "Thick, rich Alphonso mango juice served cold.",
    shortDescription: "Thick sweet Alphonso mango pulp juice",
    price: 55,
    originalPrice: 65,
    sellingPrice: 55,
    discount: 15,
    tax: 5,
    finalPrice: 57.75,
    image: "https://images.unsplash.com/photo-1546173159-315724a31696?w=600",
    imageUrl: "https://images.unsplash.com/photo-1546173159-315724a31696?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 35,
    availableQuantity: 35,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Mango Pulp", "Sugar Syrup", "Chilled Water"],
    allergens: [],
    servingSize: "300 ml Glass",
    preparationTime: 3,
    isFeatured: true,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "dr-08",
    itemCode: "DR-08",
    name: "Grape Juice",
    category: "Drinks",
    subcategoryId: "fresh-juices",
    description: "Chilled black grape juice blended with rock salt and lemon juice.",
    shortDescription: "Sweet black grape juice",
    price: 50,
    originalPrice: 60,
    sellingPrice: 50,
    discount: 16,
    tax: 5,
    finalPrice: 52.5,
    image: "https://images.unsplash.com/photo-1613478223719-2ab80260f423?w=600",
    imageUrl: "https://images.unsplash.com/photo-1613478223719-2ab80260f423?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 25,
    availableQuantity: 25,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Black Grapes", "Rock Salt", "Ice"],
    allergens: [],
    servingSize: "300 ml Glass",
    preparationTime: 4,
    isFeatured: false,
    isRecommended: false,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "dr-09",
    itemCode: "DR-09",
    name: "Fruit Juice",
    category: "Drinks",
    subcategoryId: "fresh-juices",
    description: "Mixed seasonal fruit juice blend of orange, apple, pineapple, and pomegranate.",
    shortDescription: "Mixed seasonal multi-fruit juice blend",
    price: 60,
    originalPrice: 70,
    sellingPrice: 60,
    discount: 14,
    tax: 5,
    finalPrice: 63,
    image: "https://images.unsplash.com/photo-1613478223719-2ab80260f423?w=600",
    imageUrl: "https://images.unsplash.com/photo-1613478223719-2ab80260f423?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 30,
    availableQuantity: 30,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Apple", "Orange", "Pineapple", "Pomegranate"],
    allergens: [],
    servingSize: "300 ml Glass",
    preparationTime: 5,
    isFeatured: false,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "dr-10",
    itemCode: "DR-10",
    name: "Fresh Fruit Milkshake",
    category: "Drinks",
    subcategoryId: "milkshakes",
    description: "Thick milkshake blended with fresh seasonal fruits, whole milk, and vanilla ice cream.",
    shortDescription: "Creamy milkshake with real fresh fruits",
    price: 70,
    originalPrice: 85,
    sellingPrice: 70,
    discount: 17,
    tax: 5,
    finalPrice: 73.5,
    image: "https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=600",
    imageUrl: "https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 30,
    availableQuantity: 30,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Fresh Fruits", "Whole Milk", "Vanilla Ice Cream", "Sugar"],
    allergens: ["Dairy"],
    servingSize: "350 ml Glass",
    preparationTime: 5,
    isFeatured: true,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "dr-11",
    itemCode: "DR-11",
    name: "Chocolate Milkshake",
    category: "Drinks",
    subcategoryId: "milkshakes",
    description: "Rich dark cocoa blended with chilled milk and chocolate ice cream, topped with chocolate sauce.",
    shortDescription: "Rich dark chocolate milkshake with ice cream",
    price: 75,
    originalPrice: 90,
    sellingPrice: 75,
    discount: 16,
    tax: 5,
    finalPrice: 78.75,
    image: "https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=600",
    imageUrl: "https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 40,
    availableQuantity: 40,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Cocoa Powder", "Milk", "Chocolate Ice Cream", "Chocolate Syrup"],
    allergens: ["Dairy"],
    servingSize: "350 ml Glass",
    preparationTime: 5,
    isFeatured: true,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "dr-12",
    itemCode: "DR-12",
    name: "Vanilla Milkshake",
    category: "Drinks",
    subcategoryId: "milkshakes",
    description: "Classic Madagascar vanilla bean extract blended with cold milk and creamy vanilla ice cream.",
    shortDescription: "Classic smooth vanilla ice cream milkshake",
    price: 65,
    originalPrice: 75,
    sellingPrice: 65,
    discount: 13,
    tax: 5,
    finalPrice: 68.25,
    image: "https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=600",
    imageUrl: "https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 35,
    availableQuantity: 35,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Vanilla Ice Cream", "Whole Milk", "Sugar"],
    allergens: ["Dairy"],
    servingSize: "350 ml Glass",
    preparationTime: 5,
    isFeatured: false,
    isRecommended: false,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "dr-13",
    itemCode: "DR-13",
    name: "Strawberry Milkshake",
    category: "Drinks",
    subcategoryId: "milkshakes",
    description: "Sweet strawberry pulp blended with chilled milk and strawberry ice cream.",
    shortDescription: "Creamy sweet strawberry milkshake",
    price: 70,
    originalPrice: 80,
    sellingPrice: 70,
    discount: 12,
    tax: 5,
    finalPrice: 73.5,
    image: "https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=600",
    imageUrl: "https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 30,
    availableQuantity: 30,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Strawberry Crush", "Milk", "Strawberry Ice Cream"],
    allergens: ["Dairy"],
    servingSize: "350 ml Glass",
    preparationTime: 5,
    isFeatured: false,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "dr-14",
    itemCode: "DR-14",
    name: "Badam Milk",
    category: "Drinks",
    subcategoryId: "dairy-drinks",
    description: "Rich chilled milk infused with real crushed almonds, saffron strands, and cardamom.",
    shortDescription: "Chilled almond & saffron infused milk",
    price: 50,
    originalPrice: 60,
    sellingPrice: 50,
    discount: 16,
    tax: 5,
    finalPrice: 52.5,
    image: "https://images.unsplash.com/photo-1544787210-2213d2427a7c?w=600",
    imageUrl: "https://images.unsplash.com/photo-1544787210-2213d2427a7c?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 40,
    availableQuantity: 40,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Milk", "Almonds", "Saffron", "Cardamom", "Sugar"],
    allergens: ["Dairy", "Nuts"],
    servingSize: "250 ml Glass",
    preparationTime: 3,
    isFeatured: true,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "dr-15",
    itemCode: "DR-15",
    name: "Rose Milk",
    category: "Drinks",
    subcategoryId: "dairy-drinks",
    description: "Refreshing cold milk flavored with fragrant rose syrup and basil seeds (sabja).",
    shortDescription: "Cold rose-flavored milk with sabja seeds",
    price: 40,
    originalPrice: 50,
    sellingPrice: 40,
    discount: 20,
    tax: 5,
    finalPrice: 42,
    image: "https://images.unsplash.com/photo-1544787210-2213d2427a7c?w=600",
    imageUrl: "https://images.unsplash.com/photo-1544787210-2213d2427a7c?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 45,
    availableQuantity: 45,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Chilled Milk", "Rose Syrup", "Sabja Seeds"],
    allergens: ["Dairy"],
    servingSize: "250 ml Glass",
    preparationTime: 2,
    isFeatured: true,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "dr-16",
    itemCode: "DR-16",
    name: "Cold Coffee",
    category: "Drinks",
    subcategoryId: "coffee-drinks",
    description: "Creamy chilled espresso blended with whole milk and topped with vanilla ice cream and cocoa powder.",
    shortDescription: "Creamy chilled coffee with ice cream",
    price: 60,
    originalPrice: 75,
    sellingPrice: 60,
    discount: 20,
    tax: 5,
    finalPrice: 63,
    image: "https://images.unsplash.com/photo-1517701604599-bb29b565090c?w=600",
    imageUrl: "https://images.unsplash.com/photo-1517701604599-bb29b565090c?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 50,
    availableQuantity: 50,
    lowStockThreshold: 10,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Espresso", "Chilled Milk", "Vanilla Ice Cream", "Sugar"],
    allergens: ["Dairy"],
    servingSize: "300 ml Glass",
    preparationTime: 4,
    isFeatured: true,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "dr-17",
    itemCode: "DR-17",
    name: "Buttermilk",
    category: "Drinks",
    subcategoryId: "dairy-drinks",
    description: "Traditional spiced Moru (buttermilk) tempered with mustard, curry leaves, ginger, and green chillies.",
    shortDescription: "Traditional spiced cooling buttermilk (Moru)",
    price: 25,
    originalPrice: 30,
    sellingPrice: 25,
    discount: 16,
    tax: 5,
    finalPrice: 26.25,
    image: "https://images.unsplash.com/photo-1571091718767-18b5b1457add?w=600",
    imageUrl: "https://images.unsplash.com/photo-1571091718767-18b5b1457add?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 60,
    availableQuantity: 60,
    lowStockThreshold: 10,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Churned Curd", "Water", "Ginger", "Curry Leaves", "Asafoetida"],
    allergens: ["Dairy"],
    servingSize: "250 ml Glass",
    preparationTime: 2,
    isFeatured: true,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "dr-18",
    itemCode: "DR-18",
    name: "Tender Coconut Water",
    category: "Drinks",
    subcategoryId: "fresh-juices",
    description: "Natural, electrolyte-rich pure tender coconut water served fresh in its shell or glass.",
    shortDescription: "100% natural pure tender coconut water",
    price: 50,
    originalPrice: 60,
    sellingPrice: 50,
    discount: 16,
    tax: 5,
    finalPrice: 52.5,
    image: "https://images.unsplash.com/photo-1543339308-43e59d6b73a6?w=600",
    imageUrl: "https://images.unsplash.com/photo-1543339308-43e59d6b73a6?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 25,
    availableQuantity: 25,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Fresh Tender Coconut Water"],
    allergens: [],
    servingSize: "1 Coconut / 300 ml",
    preparationTime: 2,
    isFeatured: true,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  // ==========================================
  // 5. ☕ TEA (7 Items)
  // ==========================================
  {
    id: "te-01",
    itemCode: "TE-01",
    name: "Tea",
    category: "Tea",
    subcategoryId: "tea-beverage",
    description: "Classic hot Indian milk tea brewed with premium tea leaves.",
    shortDescription: "Classic piping hot milk tea",
    price: 15,
    originalPrice: 20,
    sellingPrice: 15,
    discount: 25,
    tax: 5,
    finalPrice: 15.75,
    image: "https://images.unsplash.com/photo-1544787210-2213d2427a7c?w=600",
    imageUrl: "https://images.unsplash.com/photo-1544787210-2213d2427a7c?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 100,
    availableQuantity: 100,
    lowStockThreshold: 15,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Tea Dust", "Milk", "Water", "Sugar"],
    allergens: ["Dairy"],
    servingSize: "150 ml Cup",
    preparationTime: 3,
    isFeatured: true,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "te-02",
    itemCode: "TE-02",
    name: "Milk Tea",
    category: "Tea",
    subcategoryId: "tea-beverage",
    description: "Creamy milk tea decoction prepared with fresh whole cow milk.",
    shortDescription: "Rich & creamy full-cream milk tea",
    price: 20,
    originalPrice: 25,
    sellingPrice: 20,
    discount: 20,
    tax: 5,
    finalPrice: 21,
    image: "https://images.unsplash.com/photo-1544787210-2213d2427a7c?w=600",
    imageUrl: "https://images.unsplash.com/photo-1544787210-2213d2427a7c?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 80,
    availableQuantity: 80,
    lowStockThreshold: 10,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Tea Leaves", "Whole Milk", "Sugar"],
    allergens: ["Dairy"],
    servingSize: "150 ml Cup",
    preparationTime: 3,
    isFeatured: false,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "te-03",
    itemCode: "TE-03",
    name: "Ginger Tea",
    category: "Tea",
    subcategoryId: "tea-beverage",
    description: "Piping hot tea crushed with fresh ginger root for a zesty warming kick.",
    shortDescription: "Hot tea infused with crushed fresh ginger",
    price: 20,
    originalPrice: 25,
    sellingPrice: 20,
    discount: 20,
    tax: 5,
    finalPrice: 21,
    image: "https://images.unsplash.com/photo-1544787210-2213d2427a7c?w=600",
    imageUrl: "https://images.unsplash.com/photo-1544787210-2213d2427a7c?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 75,
    availableQuantity: 75,
    lowStockThreshold: 10,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Tea Leaves", "Fresh Crushed Ginger", "Milk", "Sugar"],
    allergens: ["Dairy"],
    servingSize: "150 ml Cup",
    preparationTime: 4,
    isFeatured: true,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "te-04",
    itemCode: "TE-04",
    name: "Cardamom Tea",
    category: "Tea",
    subcategoryId: "tea-beverage",
    description: "Aromatic milk tea brewed with fragrant freshly crushed green cardamom pods.",
    shortDescription: "Aromatic tea infused with green cardamom pods",
    price: 20,
    originalPrice: 25,
    sellingPrice: 20,
    discount: 20,
    tax: 5,
    finalPrice: 21,
    image: "https://images.unsplash.com/photo-1544787210-2213d2427a7c?w=600",
    imageUrl: "https://images.unsplash.com/photo-1544787210-2213d2427a7c?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 70,
    availableQuantity: 70,
    lowStockThreshold: 10,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Tea Leaves", "Green Cardamom (Elaichi)", "Milk", "Sugar"],
    allergens: ["Dairy"],
    servingSize: "150 ml Cup",
    preparationTime: 4,
    isFeatured: false,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "te-05",
    itemCode: "TE-05",
    name: "Masala Tea",
    category: "Tea",
    subcategoryId: "tea-beverage",
    description: "Spiced Indian Chai infused with ginger, cardamom, cinnamon, cloves, and black pepper.",
    shortDescription: "Aromatic Chai infused with authentic Indian spices",
    price: 25,
    originalPrice: 30,
    sellingPrice: 25,
    discount: 16,
    tax: 5,
    finalPrice: 26.25,
    image: "https://images.unsplash.com/photo-1544787210-2213d2427a7c?w=600",
    imageUrl: "https://images.unsplash.com/photo-1544787210-2213d2427a7c?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 80,
    availableQuantity: 80,
    lowStockThreshold: 10,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Tea Leaves", "Chai Masala Spices", "Ginger", "Milk"],
    allergens: ["Dairy"],
    servingSize: "150 ml Cup",
    preparationTime: 4,
    isFeatured: true,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "te-06",
    itemCode: "TE-06",
    name: "Lemon Tea",
    category: "Tea",
    subcategoryId: "tea-beverage",
    description: "Light black tea infused with fresh lemon juice and honey.",
    shortDescription: "Soothing black tea with fresh lemon juice & honey",
    price: 20,
    originalPrice: 25,
    sellingPrice: 20,
    discount: 20,
    tax: 5,
    finalPrice: 21,
    image: "https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=600",
    imageUrl: "https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 60,
    availableQuantity: 60,
    lowStockThreshold: 10,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Black Tea", "Fresh Lemon Juice", "Honey", "Water"],
    allergens: [],
    servingSize: "150 ml Cup",
    preparationTime: 3,
    isFeatured: false,
    isRecommended: false,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "te-07",
    itemCode: "TE-07",
    name: "Green Tea",
    category: "Tea",
    subcategoryId: "tea-beverage",
    description: "Healthy, antioxidant-rich steamed green tea leaves served hot.",
    shortDescription: "Healthy antioxidant-rich hot green tea",
    price: 25,
    originalPrice: 30,
    sellingPrice: 25,
    discount: 16,
    tax: 5,
    finalPrice: 26.25,
    image: "https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=600",
    imageUrl: "https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 50,
    availableQuantity: 50,
    lowStockThreshold: 10,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Green Tea Leaves", "Hot Water", "Honey (optional)"],
    allergens: [],
    servingSize: "150 ml Cup",
    preparationTime: 3,
    isFeatured: false,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  // ==========================================
  // 6. ☕ COFFEE (7 Items)
  // ==========================================
  {
    id: "cf-01",
    itemCode: "CF-01",
    name: "Filter Coffee",
    category: "Coffee",
    subcategoryId: "coffee-beverage",
    description: "Authentic South Indian brass-filter coffee decoction frothed high with hot fresh milk.",
    shortDescription: "Authentic South Indian frothy filter coffee",
    price: 25,
    originalPrice: 30,
    sellingPrice: 25,
    discount: 16,
    tax: 5,
    finalPrice: 26.25,
    image: "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=600",
    imageUrl: "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 90,
    availableQuantity: 90,
    lowStockThreshold: 15,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Coffee Powder (80% Coffee 20% Chicory)", "Whole Milk", "Sugar"],
    allergens: ["Dairy"],
    servingSize: "150 ml Dabara Set",
    preparationTime: 3,
    isFeatured: true,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "cf-02",
    itemCode: "CF-02",
    name: "South Indian Coffee",
    category: "Coffee",
    subcategoryId: "coffee-beverage",
    description: "Traditional strong dark-roast filter coffee served in classic stainless steel Dabara & Tumbler.",
    shortDescription: "Strong dark-roast coffee served in Dabara",
    price: 30,
    originalPrice: 35,
    sellingPrice: 30,
    discount: 14,
    tax: 5,
    finalPrice: 31.5,
    image: "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=600",
    imageUrl: "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 70,
    availableQuantity: 70,
    lowStockThreshold: 10,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Filter Coffee Powder", "Hot Milk", "Sugar"],
    allergens: ["Dairy"],
    servingSize: "150 ml Dabara",
    preparationTime: 3,
    isFeatured: true,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "cf-03",
    itemCode: "CF-03",
    name: "Milk Coffee",
    category: "Coffee",
    subcategoryId: "coffee-beverage",
    description: "Smooth and balanced instant milk coffee brewed with hot whole milk.",
    shortDescription: "Smooth hot milk coffee",
    price: 25,
    originalPrice: 30,
    sellingPrice: 25,
    discount: 16,
    tax: 5,
    finalPrice: 26.25,
    image: "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=600",
    imageUrl: "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 80,
    availableQuantity: 80,
    lowStockThreshold: 10,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Instant Coffee", "Milk", "Sugar"],
    allergens: ["Dairy"],
    servingSize: "150 ml Cup",
    preparationTime: 3,
    isFeatured: false,
    isRecommended: false,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "cf-04",
    itemCode: "CF-04",
    name: "Black Coffee",
    category: "Coffee",
    subcategoryId: "coffee-beverage",
    description: "Strong, intense dark roast espresso diluted with hot water without milk.",
    shortDescription: "Strong dark roast black coffee",
    price: 20,
    originalPrice: 25,
    sellingPrice: 20,
    discount: 20,
    tax: 5,
    finalPrice: 21,
    image: "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=600",
    imageUrl: "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 60,
    availableQuantity: 60,
    lowStockThreshold: 10,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Espresso Coffee Roast", "Hot Water"],
    allergens: [],
    servingSize: "150 ml Cup",
    preparationTime: 2,
    isFeatured: false,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "cf-05",
    itemCode: "CF-05",
    name: "Instant Coffee",
    category: "Coffee",
    subcategoryId: "coffee-beverage",
    description: "Quick aromatic hot coffee made from premium Nescafe instant blend.",
    shortDescription: "Quick hot aromatic Nescafe blend coffee",
    price: 20,
    originalPrice: 25,
    sellingPrice: 20,
    discount: 20,
    tax: 5,
    finalPrice: 21,
    image: "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=600",
    imageUrl: "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 80,
    availableQuantity: 80,
    lowStockThreshold: 10,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Instant Coffee Powder", "Milk", "Sugar"],
    allergens: ["Dairy"],
    servingSize: "150 ml Cup",
    preparationTime: 2,
    isFeatured: false,
    isRecommended: false,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "cf-06",
    itemCode: "CF-06",
    name: "Cappuccino",
    category: "Coffee",
    subcategoryId: "coffee-beverage",
    description: "Espresso shot topped with dense foamed steamed milk and cocoa dusting.",
    shortDescription: "Espresso topped with creamy steamed milk foam",
    price: 50,
    originalPrice: 60,
    sellingPrice: 50,
    discount: 16,
    tax: 5,
    finalPrice: 52.5,
    image: "https://images.unsplash.com/photo-1534778101976-62847782c213?w=600",
    imageUrl: "https://images.unsplash.com/photo-1534778101976-62847782c213?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 40,
    availableQuantity: 40,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Espresso Shot", "Steamed Milk Foam", "Cocoa Powder"],
    allergens: ["Dairy"],
    servingSize: "200 ml Cup",
    preparationTime: 5,
    isFeatured: true,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "cf-07",
    itemCode: "CF-07",
    name: "Cold Coffee",
    category: "Coffee",
    subcategoryId: "coffee-beverage",
    description: "Thick chilled coffee shake blended with vanilla ice cream and chocolate sauce.",
    shortDescription: "Thick chilled coffee shake with vanilla ice cream",
    price: 60,
    originalPrice: 75,
    sellingPrice: 60,
    discount: 20,
    tax: 5,
    finalPrice: 63,
    image: "https://images.unsplash.com/photo-1517701604599-bb29b565090c?w=600",
    imageUrl: "https://images.unsplash.com/photo-1517701604599-bb29b565090c?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 50,
    availableQuantity: 50,
    lowStockThreshold: 10,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Coffee Decoction", "Chilled Milk", "Ice Cream", "Chocolate Drizzle"],
    allergens: ["Dairy"],
    servingSize: "300 ml Glass",
    preparationTime: 4,
    isFeatured: true,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  // ==========================================
  // 7. 🍰 DESSERTS (13 Items)
  // ==========================================
  {
    id: "ds-01",
    itemCode: "DS-01",
    name: "Gulab Jamun",
    category: "Desserts",
    subcategoryId: "indian-sweets",
    description: "Soft fried milk-solid dumplings soaked in rose and cardamom flavored sugar syrup.",
    shortDescription: "Soft milk-solid dumplings soaked in sugar syrup",
    price: 35,
    originalPrice: 40,
    sellingPrice: 35,
    discount: 12,
    tax: 5,
    finalPrice: 36.75,
    image: "https://images.unsplash.com/photo-1548839140-29a749e1cf4d?w=600",
    imageUrl: "https://images.unsplash.com/photo-1548839140-29a749e1cf4d?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 40,
    availableQuantity: 40,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Khoya / Mawa", "Paneer", "Sugar Syrup", "Cardamom", "Rose Essence"],
    allergens: ["Dairy"],
    servingSize: "2 Pcs",
    preparationTime: 2,
    isFeatured: true,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "ds-02",
    itemCode: "DS-02",
    name: "Rasgulla",
    category: "Desserts",
    subcategoryId: "indian-sweets",
    description: "Spongy chhena cheese balls soaked in light clear sugar syrup.",
    shortDescription: "Spongy chhena cheese balls in sugar syrup",
    price: 35,
    originalPrice: 40,
    sellingPrice: 35,
    discount: 12,
    tax: 5,
    finalPrice: 36.75,
    image: "https://images.unsplash.com/photo-1548839140-29a749e1cf4d?w=600",
    imageUrl: "https://images.unsplash.com/photo-1548839140-29a749e1cf4d?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 35,
    availableQuantity: 35,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Chhena (Curdled Milk)", "Sugar Syrup"],
    allergens: ["Dairy"],
    servingSize: "2 Pcs",
    preparationTime: 2,
    isFeatured: false,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "ds-03",
    itemCode: "DS-03",
    name: "Payasam",
    category: "Desserts",
    subcategoryId: "indian-sweets",
    description: "Traditional South Indian sweet kheer made with vermicelli, milk, sugar, ghee, fried cashews, and raisins.",
    shortDescription: "Traditional South Indian sweet vermicelli milk kheer",
    price: 40,
    originalPrice: 45,
    sellingPrice: 40,
    discount: 11,
    tax: 5,
    finalPrice: 42,
    image: "https://images.unsplash.com/photo-1548839140-29a749e1cf4d?w=600",
    imageUrl: "https://images.unsplash.com/photo-1548839140-29a749e1cf4d?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 30,
    availableQuantity: 30,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Vermicelli", "Milk", "Sugar", "Ghee", "Cashews", "Raisins"],
    allergens: ["Dairy", "Nuts", "Gluten"],
    servingSize: "1 Bowl",
    preparationTime: 2,
    isFeatured: true,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "ds-04",
    itemCode: "DS-04",
    name: "Kesari",
    category: "Desserts",
    subcategoryId: "indian-sweets",
    description: "Melt-in-mouth semolina sweet halwa cooked in ghee with saffron, cashews, and cardamom.",
    shortDescription: "Golden semolina halwa cooked in ghee with cashews",
    price: 35,
    originalPrice: 40,
    sellingPrice: 35,
    discount: 12,
    tax: 5,
    finalPrice: 36.75,
    image: "https://images.unsplash.com/photo-1548839140-29a749e1cf4d?w=600",
    imageUrl: "https://images.unsplash.com/photo-1548839140-29a749e1cf4d?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 35,
    availableQuantity: 35,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Semolina (Rava)", "Desi Ghee", "Sugar", "Cashews", "Saffron"],
    allergens: ["Dairy", "Gluten", "Nuts"],
    servingSize: "1 Scoop",
    preparationTime: 2,
    isFeatured: false,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "ds-05",
    itemCode: "DS-05",
    name: "Carrot Halwa",
    category: "Desserts",
    subcategoryId: "indian-sweets",
    description: "Rich pudding made from fresh grated carrots simmered in full-cream milk, ghee, khoya, and dry fruits.",
    shortDescription: "Rich grated carrot sweet pudding simmered in milk & ghee",
    price: 50,
    originalPrice: 60,
    sellingPrice: 50,
    discount: 16,
    tax: 5,
    finalPrice: 52.5,
    image: "https://images.unsplash.com/photo-1548839140-29a749e1cf4d?w=600",
    imageUrl: "https://images.unsplash.com/photo-1548839140-29a749e1cf4d?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 25,
    availableQuantity: 25,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Grated Red Carrots", "Full Cream Milk", "Ghee", "Sugar", "Almonds"],
    allergens: ["Dairy", "Nuts"],
    servingSize: "1 Bowl (120g)",
    preparationTime: 3,
    isFeatured: true,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "ds-06",
    itemCode: "DS-06",
    name: "Ice Cream",
    category: "Desserts",
    subcategoryId: "ice-cream",
    description: "Single scoop of rich creamy ice cream served in a cup.",
    shortDescription: "Single scoop of rich creamy ice cream",
    price: 35,
    originalPrice: 40,
    sellingPrice: 35,
    discount: 12,
    tax: 5,
    finalPrice: 36.75,
    image: "https://images.unsplash.com/photo-1570197788417-0e93323c98bd?w=600",
    imageUrl: "https://images.unsplash.com/photo-1570197788417-0e93323c98bd?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 50,
    availableQuantity: 50,
    lowStockThreshold: 10,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Milk", "Cream", "Sugar"],
    allergens: ["Dairy"],
    servingSize: "1 Scoop Cup",
    preparationTime: 1,
    isFeatured: false,
    isRecommended: false,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "ds-07",
    itemCode: "DS-07",
    name: "Vanilla Ice Cream",
    category: "Desserts",
    subcategoryId: "ice-cream",
    description: "Classic Madagascar vanilla bean ice cream scoop drizzled with honey or caramel.",
    shortDescription: "Classic vanilla bean ice cream scoop",
    price: 40,
    originalPrice: 45,
    sellingPrice: 40,
    discount: 11,
    tax: 5,
    finalPrice: 42,
    image: "https://images.unsplash.com/photo-1570197788417-0e93323c98bd?w=600",
    imageUrl: "https://images.unsplash.com/photo-1570197788417-0e93323c98bd?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 40,
    availableQuantity: 40,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Milk Solid", "Vanilla Flavor", "Cream"],
    allergens: ["Dairy"],
    servingSize: "1 Scoop",
    preparationTime: 1,
    isFeatured: false,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "ds-08",
    itemCode: "DS-08",
    name: "Chocolate Ice Cream",
    category: "Desserts",
    subcategoryId: "ice-cream",
    description: "Rich dark Dutch cocoa ice cream topped with chocolate chips.",
    shortDescription: "Rich dark chocolate ice cream with chocochips",
    price: 45,
    originalPrice: 50,
    sellingPrice: 45,
    discount: 10,
    tax: 5,
    finalPrice: 47.25,
    image: "https://images.unsplash.com/photo-1570197788417-0e93323c98bd?w=600",
    imageUrl: "https://images.unsplash.com/photo-1570197788417-0e93323c98bd?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 40,
    availableQuantity: 40,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Cocoa Solids", "Milk", "Cream", "Chocolate Chips"],
    allergens: ["Dairy"],
    servingSize: "1 Scoop",
    preparationTime: 1,
    isFeatured: true,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "ds-09",
    itemCode: "DS-09",
    name: "Strawberry Ice Cream",
    category: "Desserts",
    subcategoryId: "ice-cream",
    description: "Creamy strawberry ice cream scoop with real fruit chunks.",
    shortDescription: "Creamy strawberry fruit ice cream",
    price: 40,
    originalPrice: 45,
    sellingPrice: 40,
    discount: 11,
    tax: 5,
    finalPrice: 42,
    image: "https://images.unsplash.com/photo-1570197788417-0e93323c98bd?w=600",
    imageUrl: "https://images.unsplash.com/photo-1570197788417-0e93323c98bd?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 30,
    availableQuantity: 30,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Strawberry Pulp", "Milk", "Cream"],
    allergens: ["Dairy"],
    servingSize: "1 Scoop",
    preparationTime: 1,
    isFeatured: false,
    isRecommended: false,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "ds-10",
    itemCode: "DS-10",
    name: "Fruit Salad",
    category: "Desserts",
    subcategoryId: "fruit-dessert",
    description: "Fresh bowl of chopped seasonal fruits (apple, banana, papaya, grapes, pomegranate) served with vanilla ice cream.",
    shortDescription: "Fresh seasonal fruits bowl topped with vanilla ice cream",
    price: 60,
    originalPrice: 70,
    sellingPrice: 60,
    discount: 14,
    tax: 5,
    finalPrice: 63,
    image: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=600",
    imageUrl: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 30,
    availableQuantity: 30,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Apple", "Banana", "Pomegranate", "Grapes", "Vanilla Scoop"],
    allergens: ["Dairy"],
    servingSize: "1 Bowl",
    preparationTime: 4,
    isFeatured: true,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "ds-11",
    itemCode: "DS-11",
    name: "Brownie",
    category: "Desserts",
    subcategoryId: "bakery-dessert",
    description: "Rich dark fudgy chocolate walnut brownie slice.",
    shortDescription: "Rich dark fudgy chocolate walnut brownie",
    price: 65,
    originalPrice: 80,
    sellingPrice: 65,
    discount: 18,
    tax: 5,
    finalPrice: 68.25,
    image: "https://images.unsplash.com/photo-1606312619070-d48b4c652a52?w=600",
    imageUrl: "https://images.unsplash.com/photo-1606312619070-d48b4c652a52?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 25,
    availableQuantity: 25,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Dark Chocolate", "Flour", "Butter", "Walnuts", "Sugar"],
    allergens: ["Gluten", "Dairy", "Nuts"],
    servingSize: "1 Square Piece",
    preparationTime: 2,
    isFeatured: true,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "ds-12",
    itemCode: "DS-12",
    name: "Cake",
    category: "Desserts",
    subcategoryId: "bakery-dessert",
    description: "Fresh moist black forest or chocolate sponge cake slice.",
    shortDescription: "Fresh moist chocolate sponge cake slice",
    price: 50,
    originalPrice: 60,
    sellingPrice: 50,
    discount: 16,
    tax: 5,
    finalPrice: 52.5,
    image: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=600",
    imageUrl: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 30,
    availableQuantity: 30,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Flour", "Cocoa", "Cream", "Sugar"],
    allergens: ["Gluten", "Dairy"],
    servingSize: "1 Slice",
    preparationTime: 2,
    isFeatured: false,
    isRecommended: false,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "ds-13",
    itemCode: "DS-13",
    name: "Sweet Pongal",
    category: "Desserts",
    subcategoryId: "indian-sweets",
    description: "Sakkarai Pongal cooked with raw rice, yellow moong dal, jaggery syrup, ghee, and cashew nuts.",
    shortDescription: "Authentic South Indian jaggery & ghee rice pongal",
    price: 45,
    originalPrice: 50,
    sellingPrice: 45,
    discount: 10,
    tax: 5,
    finalPrice: 47.25,
    image: "https://images.unsplash.com/photo-1548839140-29a749e1cf4d?w=600",
    imageUrl: "https://images.unsplash.com/photo-1548839140-29a749e1cf4d?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 30,
    availableQuantity: 30,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Raw Rice", "Moong Dal", "Pure Jaggery", "Ghee", "Cashews"],
    allergens: ["Dairy", "Nuts"],
    servingSize: "1 Cup",
    preparationTime: 2,
    isFeatured: true,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  // ==========================================
  // 8. 🍱 COMBOS (10 Items)
  // ==========================================
  {
    id: "cb-01",
    itemCode: "CB-01",
    name: "Idli + Vada + Sambar",
    category: "Combos",
    subcategoryId: "breakfast-combos",
    description: "Classic breakfast combo containing 2 soft idlis, 1 Medu Vada, served with piping hot sambar and fresh chutney.",
    shortDescription: "2 Idlis + 1 Medu Vada + Sambar & Chutney",
    price: 60,
    originalPrice: 75,
    sellingPrice: 60,
    discount: 20,
    tax: 5,
    finalPrice: 63,
    image: "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=600",
    imageUrl: "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 40,
    availableQuantity: 40,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Rice", "Urad Dal", "Sambar", "Chutney"],
    allergens: [],
    servingSize: "Combo Plate",
    preparationTime: 5,
    isFeatured: true,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "cb-02",
    itemCode: "CB-02",
    name: "Dosa + Vada + Sambar",
    category: "Combos",
    subcategoryId: "breakfast-combos",
    description: "1 Plain Dosa + 1 Medu Vada combo served with lentil sambar and 2 types of chutney.",
    shortDescription: "1 Crispy Dosa + 1 Medu Vada + Sambar",
    price: 65,
    originalPrice: 80,
    sellingPrice: 65,
    discount: 18,
    tax: 5,
    finalPrice: 68.25,
    image: "https://images.unsplash.com/photo-1589302168068-964664d93dc0?w=600",
    imageUrl: "https://images.unsplash.com/photo-1589302168068-964664d93dc0?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 35,
    availableQuantity: 35,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Rice Batter", "Urad Dal", "Sambar"],
    allergens: [],
    servingSize: "Combo Plate",
    preparationTime: 8,
    isFeatured: true,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "cb-03",
    itemCode: "CB-03",
    name: "Poori + Masala",
    category: "Combos",
    subcategoryId: "breakfast-combos",
    description: "3 golden puffed pooris served with seasoned potato masala and sweet kesari dessert.",
    shortDescription: "3 Pooris + Potato Masala + Kesari sweet",
    price: 65,
    originalPrice: 80,
    sellingPrice: 65,
    discount: 18,
    tax: 5,
    finalPrice: 68.25,
    image: "https://images.unsplash.com/photo-1626074353765-517a681e40be?w=600",
    imageUrl: "https://images.unsplash.com/photo-1626074353765-517a681e40be?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 35,
    availableQuantity: 35,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Wheat Flour", "Potato Curry", "Semolina Sweet"],
    allergens: ["Gluten", "Dairy"],
    servingSize: "Combo Plate",
    preparationTime: 8,
    isFeatured: false,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "cb-04",
    itemCode: "CB-04",
    name: "Meals + Juice",
    category: "Combos",
    subcategoryId: "lunch-combos",
    description: "Full South Indian Meals thali served with your choice of Fresh Lime or Watermelon juice.",
    shortDescription: "Full South Indian Meals Thali + Fresh Fruit Juice",
    price: 135,
    originalPrice: 160,
    sellingPrice: 135,
    discount: 15,
    tax: 5,
    finalPrice: 141.75,
    image: "https://images.unsplash.com/photo-1546833998-877b37c2e5c6?w=600",
    imageUrl: "https://images.unsplash.com/photo-1546833998-877b37c2e5c6?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 30,
    availableQuantity: 30,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Steamed Rice", "Sambar", "Curd", "Fresh Juice"],
    allergens: ["Dairy"],
    servingSize: "Meal Combo Platter",
    preparationTime: 5,
    isFeatured: true,
    isRecommended: true,
    isTodaysSpecial: true,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "cb-05",
    itemCode: "CB-05",
    name: "Biryani + Raita",
    category: "Combos",
    subcategoryId: "lunch-combos",
    description: "Chicken Dum Biryani served with onion raita, spicy salna gravy, hard-boiled egg, and sweet gulab jamun.",
    shortDescription: "Chicken Biryani + Raita + Gravy + Egg + Gulab Jamun",
    price: 175,
    originalPrice: 210,
    sellingPrice: 175,
    discount: 16,
    tax: 5,
    finalPrice: 183.75,
    image: "https://images.unsplash.com/photo-1563379091339-03b21bc4a4f8?w=600",
    imageUrl: "https://images.unsplash.com/photo-1563379091339-03b21bc4a4f8?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 40,
    availableQuantity: 40,
    lowStockThreshold: 5,
    isVegetarian: false,
    dietaryType: "Non-Veg",
    ingredients: ["Chicken Biryani", "Curd Raita", "Boiled Egg", "Gulab Jamun"],
    allergens: ["Dairy", "Egg"],
    servingSize: "Deluxe Biryani Box",
    preparationTime: 10,
    isFeatured: true,
    isRecommended: true,
    isTodaysSpecial: true,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "cb-06",
    itemCode: "CB-06",
    name: "Fried Rice + Manchurian",
    category: "Combos",
    subcategoryId: "lunch-combos",
    description: "Wok-fried vegetable rice paired with spicy Veg Manchurian balls gravy and fried noodles.",
    shortDescription: "Veg Fried Rice + Veg Manchurian Gravy Combo",
    price: 130,
    originalPrice: 155,
    sellingPrice: 130,
    discount: 16,
    tax: 5,
    finalPrice: 136.5,
    image: "https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=600",
    imageUrl: "https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 30,
    availableQuantity: 30,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Rice", "Manchurian Balls", "Soy Sauce", "Spring Onions"],
    allergens: ["Soy", "Gluten"],
    servingSize: "Chinese Bowl Combo",
    preparationTime: 10,
    isFeatured: false,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "cb-07",
    itemCode: "CB-07",
    name: "Sandwich + Tea",
    category: "Combos",
    subcategoryId: "snack-combos",
    description: "1 Toasted Vegetable Sandwich served with hot Masala Tea or Ginger Tea.",
    shortDescription: "Toasted Veg Sandwich + Hot Masala Chai",
    price: 60,
    originalPrice: 70,
    sellingPrice: 60,
    discount: 14,
    tax: 5,
    finalPrice: 63,
    image: "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=600",
    imageUrl: "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 35,
    availableQuantity: 35,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Bread", "Vegetables", "Tea", "Milk"],
    allergens: ["Gluten", "Dairy"],
    servingSize: "Snack Combo",
    preparationTime: 8,
    isFeatured: false,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "cb-08",
    itemCode: "CB-08",
    name: "Samosa + Tea",
    category: "Combos",
    subcategoryId: "snack-combos",
    description: "2 Crispy Potato Samosas served hot with 1 cup of hot Masala Chai.",
    shortDescription: "2 Samosas + 1 Hot Masala Tea",
    price: 35,
    originalPrice: 40,
    sellingPrice: 35,
    discount: 12,
    tax: 5,
    finalPrice: 36.75,
    image: "https://images.unsplash.com/photo-1601050690597-df0568f70950?w=600",
    imageUrl: "https://images.unsplash.com/photo-1601050690597-df0568f70950?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 50,
    availableQuantity: 50,
    lowStockThreshold: 10,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Samosa", "Chai Masala", "Milk", "Chutney"],
    allergens: ["Gluten", "Dairy"],
    servingSize: "Snack Combo",
    preparationTime: 4,
    isFeatured: true,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "cb-09",
    itemCode: "CB-09",
    name: "Snack + Coffee",
    category: "Combos",
    subcategoryId: "snack-combos",
    description: "Your choice of Onion Pakoda or Mysore Bonda served with 1 cup of South Indian Filter Coffee.",
    shortDescription: "Onion Pakoda / Bonda + South Indian Filter Coffee",
    price: 55,
    originalPrice: 65,
    sellingPrice: 55,
    discount: 15,
    tax: 5,
    finalPrice: 57.75,
    image: "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=600",
    imageUrl: "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 40,
    availableQuantity: 40,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Pakoda", "Filter Coffee Powder", "Milk"],
    allergens: ["Dairy"],
    servingSize: "Snack Combo",
    preparationTime: 5,
    isFeatured: false,
    isRecommended: true,
    isTodaysSpecial: false,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "cb-10",
    itemCode: "CB-10",
    name: "Breakfast Combo",
    category: "Combos",
    subcategoryId: "breakfast-combos",
    description: "Ultimate morning platter: 1 Mini Masala Dosa + 1 Idli + 1 Vada + Ven Pongal + Filter Coffee.",
    shortDescription: "Mini Dosa + Idli + Vada + Pongal + Filter Coffee",
    price: 95,
    originalPrice: 120,
    sellingPrice: 95,
    discount: 20,
    tax: 5,
    finalPrice: 99.75,
    image: "https://images.unsplash.com/photo-1589302168068-964664d93dc0?w=600",
    imageUrl: "https://images.unsplash.com/photo-1589302168068-964664d93dc0?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 30,
    availableQuantity: 30,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Dosa Batter", "Idli", "Vada", "Pongal", "Coffee"],
    allergens: ["Dairy", "Nuts"],
    servingSize: "Grand Feast Platter",
    preparationTime: 10,
    isFeatured: true,
    isRecommended: true,
    isTodaysSpecial: true,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  // ==========================================
  // 9. ⭐ SPECIAL ITEMS (5 Items)
  // ==========================================
  {
    id: "sp-01",
    itemCode: "SP-01",
    name: "Chef's Special Malai Paneer",
    category: "Special Items",
    subcategoryId: "todays-specials",
    description: "Cottage cheese cubes simmered in a velvet cashew saffron gravy, served with 2 Butter Naan breads.",
    shortDescription: "Creamy paneer in saffron gravy with 2 Butter Naan",
    price: 160,
    originalPrice: 190,
    sellingPrice: 160,
    discount: 15,
    tax: 5,
    finalPrice: 168,
    image: "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=600",
    imageUrl: "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 25,
    availableQuantity: 25,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Fresh Paneer", "Cashews", "Saffron", "Butter Naan", "Heavy Cream"],
    allergens: ["Dairy", "Nuts", "Gluten"],
    servingSize: "1 Special Platter",
    preparationTime: 15,
    isFeatured: true,
    isRecommended: true,
    isTodaysSpecial: true,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "sp-02",
    itemCode: "SP-02",
    name: "Special Hyderabadi Dum Biryani",
    category: "Special Items",
    subcategoryId: "todays-specials",
    description: "Traditional slow clay-pot dum biryani packed with succulent mutton pieces, fried onions, and mint.",
    shortDescription: "Traditional clay-pot slow dum mutton biryani",
    price: 220,
    originalPrice: 260,
    sellingPrice: 220,
    discount: 15,
    tax: 5,
    finalPrice: 231,
    image: "https://images.unsplash.com/photo-1563379091339-03b21bc4a4f8?w=600",
    imageUrl: "https://images.unsplash.com/photo-1563379091339-03b21bc4a4f8?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 30,
    availableQuantity: 30,
    lowStockThreshold: 5,
    isVegetarian: false,
    dietaryType: "Non-Veg",
    ingredients: ["Basmati Rice", "Mutton Chunks", "Ghee", "Saffron", "Spices"],
    allergens: ["Dairy"],
    servingSize: "1 Special Claypot",
    preparationTime: 15,
    isFeatured: true,
    isRecommended: true,
    isTodaysSpecial: true,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "sp-03",
    itemCode: "SP-03",
    name: "Special Royal Falooda",
    category: "Special Items",
    subcategoryId: "todays-specials",
    description: "Layered dessert glass with rose syrup, falooda sev, sabja seeds, cold milk, dry fruits, and double scoops of ice cream.",
    shortDescription: "Royal layered ice cream falooda glass with nuts & sabja",
    price: 110,
    originalPrice: 130,
    sellingPrice: 110,
    discount: 15,
    tax: 5,
    finalPrice: 115.5,
    image: "https://images.unsplash.com/photo-1570197788417-0e93323c98bd?w=600",
    imageUrl: "https://images.unsplash.com/photo-1570197788417-0e93323c98bd?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 25,
    availableQuantity: 25,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Rose Syrup", "Milk", "Ice Cream", "Falooda Noodles", "Almonds", "Pistachios"],
    allergens: ["Dairy", "Nuts"],
    servingSize: "1 Tall Glass (400ml)",
    preparationTime: 5,
    isFeatured: true,
    isRecommended: true,
    isTodaysSpecial: true,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "sp-04",
    itemCode: "SP-04",
    name: "Special South Indian Feast",
    category: "Special Items",
    subcategoryId: "todays-specials",
    description: "Elaborate banana leaf style meal featuring 12 traditional curries, payasam, appalam, vadai, and ghee rice.",
    shortDescription: "12-dish traditional banana leaf feast platter",
    price: 180,
    originalPrice: 220,
    sellingPrice: 180,
    discount: 18,
    tax: 5,
    finalPrice: 189,
    image: "https://images.unsplash.com/photo-1546833998-877b37c2e5c6?w=600",
    imageUrl: "https://images.unsplash.com/photo-1546833998-877b37c2e5c6?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 20,
    availableQuantity: 20,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Rice", "Sambar", "Rasam", "Avial", "Poriyal", "Vadai", "Payasam"],
    allergens: ["Dairy"],
    servingSize: "1 Royal Banana Leaf Feast",
    preparationTime: 10,
    isFeatured: true,
    isRecommended: true,
    isTodaysSpecial: true,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "sp-05",
    itemCode: "SP-05",
    name: "Festival Sweet Box",
    category: "Special Items",
    subcategoryId: "todays-specials",
    description: "Assorted festive Indian sweet box featuring Mysore Pak, Gulab Jamun, Carrot Halwa, and Kaju Katli.",
    shortDescription: "Assorted 4-piece festive Indian sweet box",
    price: 120,
    originalPrice: 150,
    sellingPrice: 120,
    discount: 20,
    tax: 5,
    finalPrice: 126,
    image: "https://images.unsplash.com/photo-1548839140-29a749e1cf4d?w=600",
    imageUrl: "https://images.unsplash.com/photo-1548839140-29a749e1cf4d?w=600",
    isAvailable: true,
    isActive: true,
    stockQuantity: 30,
    availableQuantity: 30,
    lowStockThreshold: 5,
    isVegetarian: true,
    dietaryType: "Veg",
    ingredients: ["Mysore Pak", "Gulab Jamun", "Halwa", "Cashews", "Pure Ghee"],
    allergens: ["Dairy", "Nuts"],
    servingSize: "1 Box (4 Sweets)",
    preparationTime: 2,
    isFeatured: true,
    isRecommended: true,
    isTodaysSpecial: true,
    createdBy: "system",
    createdByName: "System Admin",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  }
];

// shared/constants/index.ts
var CATEGORIES = [
  "ALL",
  "Breakfast",
  "Lunch",
  "Snacks",
  "Drinks",
  "Tea",
  "Coffee",
  "Desserts",
  "Combos",
  "Special Items",
  "Other"
];
var DEFAULT_USERS = [
  {
    id: "staff-admin",
    name: "Kitchen Admin",
    email: "abc@gmail.com",
    phoneNumber: "",
    role: UserRole.STAFF,
    password: "123456",
    rewardPoints: 500,
    favorites: []
  },
  {
    id: "staff-sundar",
    name: "Sundar",
    email: "sundar48807@gmail.com",
    phoneNumber: "",
    role: UserRole.STAFF,
    password: "123456",
    rewardPoints: 500,
    favorites: []
  },
  {
    id: "student-demo",
    name: "Alex Chen",
    email: "alex.chen@campus.edu",
    phoneNumber: "+919876543210",
    role: UserRole.STUDENT,
    password: "123456",
    rewardPoints: 120,
    favorites: []
  }
];
var MENU_ITEMS = INITIAL_FOOD_ITEMS;

// worker/src/index.ts
var SESSION_COOKIE = "cc_session";
var CSRF_COOKIE = "cc_csrf";
var STAFF_ROLES = /* @__PURE__ */ new Set(["STAFF", "KITCHEN_STAFF", "COUNTER_STAFF", "CANTEEN_MANAGER", "ADMIN", "SUPER_ADMIN"]);
var ADMIN_ROLES = /* @__PURE__ */ new Set(["ADMIN", "SUPER_ADMIN", "CANTEEN_MANAGER"]);
var seededOnce = false;
function randomHex(bytes = 16) {
  return crypto.randomBytes(bytes).toString("hex");
}
__name(randomHex, "randomHex");
function sha256(val) {
  return crypto.createHash("sha256").update(val).digest("hex");
}
__name(sha256, "sha256");
function hashPassword(password) {
  const salt = randomHex(16);
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}
__name(hashPassword, "hashPassword");
function verifyPassword(password, stored) {
  if (!stored || !stored.includes(":")) return false;
  const [salt, origHex] = stored.split(":");
  if (!salt || !origHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const orig = Buffer.from(origHex, "hex");
    if (derived.length !== orig.length) return false;
    return crypto.timingSafeEqual(derived, orig);
  } catch {
    return false;
  }
}
__name(verifyPassword, "verifyPassword");
function safeEqual(a, b) {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}
__name(safeEqual, "safeEqual");
function canonicalHash(payload) {
  const sortVal = /* @__PURE__ */ __name((v) => {
    if (Array.isArray(v)) return v.map(sortVal);
    if (v && typeof v === "object") {
      const out = {};
      for (const k of Object.keys(v).sort()) {
        out[k] = sortVal(v[k]);
      }
      return out;
    }
    return v;
  }, "sortVal");
  return sha256(JSON.stringify(sortVal(payload)));
}
__name(canonicalHash, "canonicalHash");
function parseCookies(header) {
  const out = {};
  if (!header) return out;
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      if (k) {
        try {
          out[k] = decodeURIComponent(v);
        } catch {
          out[k] = v;
        }
      }
    }
  }
  return out;
}
__name(parseCookies, "parseCookies");
function getAllowedOrigins(env) {
  const allowed = /* @__PURE__ */ new Set([
    "https://crave-canteen.vercel.app",
    "https://cravecanteen.sundar48807.workers.dev",
    ...(env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean)
  ]);
  if (env.NODE_ENV !== "production") {
    allowed.add("http://localhost:3000");
    allowed.add("http://localhost:5173");
    allowed.add("http://127.0.0.1:3000");
    allowed.add("http://127.0.0.1:5173");
  }
  return allowed;
}
__name(getAllowedOrigins, "getAllowedOrigins");
function getCorsHeaders(request, env) {
  const origin = request.headers.get("origin") || "";
  if (origin && getAllowedOrigins(env).has(origin)) {
    return {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Credentials": "true",
      "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, X-CSRF-Token, Idempotency-Key",
      Vary: "Origin"
    };
  }
  return {};
}
__name(getCorsHeaders, "getCorsHeaders");
function jsonResponse(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      ...headers
    }
  });
}
__name(jsonResponse, "jsonResponse");
function authCookiesHeaders(rawToken, csrfToken, maxAgeSec, isHttps) {
  const h = new Headers();
  const sec = isHttps ? "; Secure" : "";
  h.append("Set-Cookie", `${SESSION_COOKIE}=${rawToken}; Path=/; Max-Age=${maxAgeSec}; HttpOnly; SameSite=Lax${sec}`);
  h.append("Set-Cookie", `${CSRF_COOKIE}=${csrfToken}; Path=/; Max-Age=${maxAgeSec}; SameSite=Lax${sec}`);
  return h;
}
__name(authCookiesHeaders, "authCookiesHeaders");
function clearCookiesHeaders() {
  const h = new Headers();
  h.append("Set-Cookie", `${SESSION_COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax`);
  h.append("Set-Cookie", `${CSRF_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`);
  return h;
}
__name(clearCookiesHeaders, "clearCookiesHeaders");
function paymentStatus(env) {
  const keyId = (env.RAZORPAY_KEY_ID || "").trim();
  const keySecret = (env.RAZORPAY_KEY_SECRET || "").trim();
  const currency = (env.RAZORPAY_CURRENCY || "INR").trim().toUpperCase();
  if (!keyId || !keySecret) {
    return {
      status: "DISABLED",
      provider: "RAZORPAY",
      keyId: null,
      currency,
      message: "Razorpay is DISABLED because RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET are not configured."
    };
  }
  return {
    status: "ACTIVE",
    provider: "RAZORPAY",
    keyId,
    currency,
    message: "Razorpay checkout is ACTIVE."
  };
}
__name(paymentStatus, "paymentStatus");
function mapUser(row) {
  return {
    id: String(row.id),
    name: String(row.name),
    email: String(row.email),
    role: String(row.role_name),
    studentId: row.student_id ? String(row.student_id) : null,
    employeeId: row.employee_id ? String(row.employee_id) : null,
    department: row.department ? String(row.department) : null,
    phoneNumber: row.phone_number ? String(row.phone_number) : null,
    status: String(row.status),
    createdAt: Number(row.created_at),
    updatedAt: Number(row.updated_at),
    lastLoginAt: row.last_login_at ? Number(row.last_login_at) : null
  };
}
__name(mapUser, "mapUser");
function mapFood(row) {
  const stockQuantity = Number(row.stock_quantity ?? 0);
  const reservedQuantity = Number(row.reserved_quantity ?? 0);
  const availableQuantity = Math.max(0, stockQuantity - reservedQuantity);
  const isAvailable = Boolean(row.is_available) && Boolean(row.is_active) && availableQuantity > 0;
  return {
    id: String(row.id),
    itemCode: row.item_code ? String(row.item_code) : null,
    name: String(row.name),
    description: String(row.description || ""),
    price: Number(row.price),
    categoryId: row.category_id ? String(row.category_id) : null,
    category: String(row.category_name),
    mealTime: String(row.meal_time || "All Day"),
    foodType: String(row.food_type || "Veg"),
    image: String(row.image_url || ""),
    imageUrl: String(row.image_url || ""),
    preparationTime: Number(row.preparation_time ?? 10),
    isAvailable,
    isActive: Boolean(row.is_active),
    isVegetarian: Boolean(row.is_vegetarian),
    stockQuantity,
    reservedQuantity,
    availableQuantity,
    lowStockThreshold: Number(row.low_stock_threshold ?? 5),
    unit: String(row.unit || "portions"),
    version: Number(row.inv_version ?? 1),
    updatedAt: Number(row.updated_at)
  };
}
__name(mapFood, "mapFood");
async function ensureSeeded(db, env) {
  if (seededOnce) return;
  const now = Date.now();
  const foodCount = await db.prepare("SELECT COUNT(*) as cnt FROM food_items").first();
  if ((foodCount?.cnt || 0) === 0) {
    const stmts = [];
    const seedCats = CATEGORIES.filter((c) => c !== "ALL");
    seedCats.forEach((name, idx) => {
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      stmts.push(
        db.prepare("INSERT OR IGNORE INTO categories (id, name, slug, description, display_order, is_active, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 1, ?, ?)").bind(`cat_${slug}`, name, slug, `${name} items`, idx + 1, now, now)
      );
    });
    for (const item of MENU_ITEMS) {
      const catName = item.category || "Other";
      const catSlug = catName.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      const catId = `cat_${catSlug}`;
      const stockQty = Math.max(0, Number(item.stockQuantity ?? item.stock ?? 20));
      stmts.push(
        db.prepare("INSERT OR IGNORE INTO categories (id, name, slug, description, display_order, is_active, created_at, updated_at) VALUES (?, ?, ?, ?, 99, 1, ?, ?)").bind(catId, catName, catSlug, `${catName} items`, now, now)
      );
      stmts.push(
        db.prepare(
          `INSERT OR IGNORE INTO food_items (id, item_code, name, description, price, category_id, category_name, meal_time, food_type, image_url, preparation_time, is_available, is_active, is_vegetarian, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).bind(
          item.id,
          item.itemCode || item.id.toUpperCase(),
          item.name,
          item.description || "",
          Number(item.price),
          catId,
          catName,
          item.mealTime || "All Day",
          item.foodType || (item.isVegetarian ? "Veg" : "Non-Veg"),
          item.image || item.imageUrl || "",
          Number(item.preparationTime || item.estimatedTime || 10),
          item.isAvailable !== false && stockQty > 0 ? 1 : 0,
          item.isActive !== false ? 1 : 0,
          item.isVegetarian !== false ? 1 : 0,
          now,
          now
        )
      );
      stmts.push(
        db.prepare("INSERT OR IGNORE INTO inventory (food_item_id, stock_quantity, reserved_quantity, low_stock_threshold, unit, version, updated_at) VALUES (?, ?, 0, ?, ?, 1, ?)").bind(item.id, stockQty, Number(item.lowStockThreshold || item.minimumStockLevel || 5), item.unit || "portions", now)
      );
    }
    if (stmts.length > 0) await db.batch(stmts);
  }
  const userCount = await db.prepare("SELECT COUNT(*) as cnt FROM users").first();
  if ((userCount?.cnt || 0) === 0) {
    const pass = env.SEED_DEFAULT_PASSWORD || "Crave@2026!";
    const defaultHash = hashPassword(pass);
    const seedUsers = [
      ["usr_admin_1", "Canteen Admin", "admin@cravecanteen.edu", defaultHash, "role_admin", "ADMIN", null, "EMP-ADMIN-01", "Administration", "+919000000001"],
      ["usr_staff_1", "Kitchen Staff", "kitchen@cravecanteen.edu", defaultHash, "role_staff", "STAFF", null, "EMP-KITCHEN-01", "Kitchen Operations", "+919000000002"],
      ["usr_faculty_1", "Dr. Priya Nair", "faculty@cravecanteen.edu", defaultHash, "role_faculty", "FACULTY", null, "FAC-204", "Computer Science", "+919000000003"],
      ["usr_student_1", "Alex Chen", "student@cravecanteen.edu", defaultHash, "role_student", "STUDENT", "STU-2024-101", null, "Computer Science", "+919000000004"]
    ];
    await db.batch(
      seedUsers.map(
        (u) => db.prepare(
          `INSERT OR IGNORE INTO users (id, name, email, password_hash, role_id, role_name, student_id, employee_id, department, phone_number, status, failed_login_attempts, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE', 0, ?, ?)`
        ).bind(...u, now, now)
      )
    );
  }
  seededOnce = true;
}
__name(ensureSeeded, "ensureSeeded");
async function logAudit(db, entry) {
  try {
    await db.prepare("INSERT INTO audit_logs (id, actor_id, actor_role, action, entity_type, entity_id, details_json, ip_address, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)").bind(`aud_${randomHex(8)}`, entry.actorId || null, entry.actorRole || null, entry.action, entry.entityType, entry.entityId || null, entry.details ? JSON.stringify(entry.details) : null, entry.ip || null, Date.now()).run();
  } catch {
  }
}
__name(logAudit, "logAudit");
async function logWebhook(level, event, details) {
  const entry = JSON.stringify({
    level,
    component: "razorpay-webhook",
    event,
    timestamp: Date.now(),
    ...details
  });
  if (level === "error") console.error(entry);
  else if (level === "warn") console.warn(entry);
  else console.log(entry);
}
__name(logWebhook, "logWebhook");
async function syncFirestoreOrderPayment(env, orderId, fields) {
  const rawSa = (env.FIREBASE_SERVICE_ACCOUNT_JSON || "").trim();
  if (!rawSa) {
    await logWebhook("info", "firebase_sync_skipped", { orderId, reason: "FIREBASE_SERVICE_ACCOUNT_JSON not configured" });
    return;
  }
  try {
    const sa = JSON.parse(rawSa);
    if (!sa.project_id || !sa.client_email || !sa.private_key) return;
    const nowSec = Math.floor(Date.now() / 1e3);
    const b64url = /* @__PURE__ */ __name((obj) => Buffer.from(JSON.stringify(obj)).toString("base64").replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_"), "b64url");
    const header = b64url({ alg: "RS256", typ: "JWT" });
    const claim = b64url({
      iss: sa.client_email,
      scope: "https://www.googleapis.com/auth/datastore",
      aud: "https://oauth2.googleapis.com/token",
      iat: nowSec,
      exp: nowSec + 3600
    });
    const signingInput = `${header}.${claim}`;
    const signer = crypto.createSign("RSA-SHA256");
    signer.update(signingInput);
    const jwtSig = signer.sign(sa.private_key, "base64").replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: `grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=${signingInput}.${jwtSig}`
    });
    const tokenData = await tokenRes.json().catch(() => ({}));
    if (!tokenRes.ok || !tokenData.access_token) {
      await logWebhook("warn", "firebase_auth_failed", { orderId, status: tokenRes.status });
      return;
    }
    const fsFields = {
      paymentStatus: { stringValue: fields.paymentStatus },
      updatedAt: { integerValue: String(fields.updatedAt) }
    };
    if (fields.paymentMethod) fsFields.paymentMethod = { stringValue: fields.paymentMethod };
    if (fields.razorpayOrderId) fsFields.razorpayOrderId = { stringValue: fields.razorpayOrderId };
    if (fields.razorpayPaymentId) fsFields.razorpayPaymentId = { stringValue: fields.razorpayPaymentId };
    if (fields.refundStatus) fsFields.refundStatus = { stringValue: fields.refundStatus };
    if (fields.refundId) fsFields.refundId = { stringValue: fields.refundId };
    const updateMask = Object.keys(fsFields).map((k) => `updateMask.fieldPaths=${encodeURIComponent(k)}`).join("&");
    const docUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(sa.project_id)}/databases/(default)/documents/orders/${encodeURIComponent(orderId)}?${updateMask}`;
    const patchRes = await fetch(docUrl, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ fields: fsFields })
    });
    if (!patchRes.ok) {
      await logWebhook("warn", "firebase_sync_patch_failed", { orderId, status: patchRes.status });
    } else {
      await logWebhook("info", "firebase_sync_succeeded", { orderId, paymentStatus: fields.paymentStatus });
    }
  } catch (err) {
    await logWebhook("error", "firebase_sync_error", { orderId, message: err?.message || "Unknown error" });
  }
}
__name(syncFirestoreOrderPayment, "syncFirestoreOrderPayment");
async function hydrateOrder(db, row, includeTokens) {
  const orderId = String(row.id);
  const itemsRes = await db.prepare("SELECT * FROM order_items WHERE order_id = ?").bind(orderId).all();
  const eventsRes = await db.prepare("SELECT * FROM order_events WHERE order_id = ? ORDER BY created_at ASC").bind(orderId).all();
  let arrivalToken = null;
  let collectionToken = null;
  if (includeTokens) {
    const arr = await db.prepare("SELECT token_value, expires_at, used_at FROM arrival_tokens WHERE order_id = ?").bind(orderId).first();
    if (arr) arrivalToken = { token: String(arr.token_value), expiresAt: Number(arr.expires_at), usedAt: arr.used_at ? Number(arr.used_at) : null };
    const col = await db.prepare("SELECT token_value, expires_at, used_at FROM collection_tokens WHERE order_id = ?").bind(orderId).first();
    if (col) collectionToken = { token: String(col.token_value), expiresAt: Number(col.expires_at), usedAt: col.used_at ? Number(col.used_at) : null };
  }
  let parsedItemStatuses = {};
  for (const e of eventsRes.results || []) {
    const noteStr = e.note ? String(e.note) : "";
    if (noteStr.startsWith("{")) {
      try {
        const parsed = JSON.parse(noteStr);
        if (parsed?.type === "ITEM_FULFILLMENT" && parsed.itemStatuses && typeof parsed.itemStatuses === "object") {
          parsedItemStatuses = parsed.itemStatuses;
        }
      } catch {
      }
    }
  }
  return {
    id: orderId,
    shortCode: String(row.short_code),
    userId: String(row.user_id),
    userName: String(row.user_name),
    userEmail: String(row.user_email),
    status: String(row.status),
    totalAmount: Number(row.total_amount),
    paymentStatus: String(row.payment_status),
    paymentMethod: String(row.payment_method),
    paymentProviderRef: row.payment_provider_ref ? String(row.payment_provider_ref) : null,
    razorpayOrderId: row.razorpay_order_id ? String(row.razorpay_order_id) : null,
    razorpayPaymentId: row.razorpay_payment_id ? String(row.razorpay_payment_id) : null,
    refundStatus: String(row.refund_status || "NONE"),
    refundId: row.refund_id ? String(row.refund_id) : null,
    pickupTimeSlot: row.pickup_time_slot ? String(row.pickup_time_slot) : null,
    pickupLocation: String(row.pickup_location || "Main Canteen Counter"),
    cancellationReason: row.cancellation_reason ? String(row.cancellation_reason) : null,
    version: Number(row.version),
    createdAt: Number(row.created_at),
    arrivedAt: row.arrived_at ? Number(row.arrived_at) : null,
    preparingAt: row.preparing_at ? Number(row.preparing_at) : null,
    readyAt: row.ready_at ? Number(row.ready_at) : null,
    collectedAt: row.collected_at ? Number(row.collected_at) : null,
    cancelledAt: row.cancelled_at ? Number(row.cancelled_at) : null,
    expiredAt: row.expired_at ? Number(row.expired_at) : null,
    expiresAt: Number(row.expires_at),
    updatedAt: Number(row.updated_at),
    items: (itemsRes.results || []).map((i) => {
      const fid = String(i.food_item_id);
      return {
        id: String(i.id),
        foodId: fid,
        name: String(i.item_name),
        price: Number(i.unit_price),
        quantity: Number(i.quantity),
        lineTotal: Number(i.line_total),
        itemStatus: parsedItemStatuses[fid] || String(row.status)
      };
    }),
    itemStatuses: parsedItemStatuses,
    arrivalToken,
    collectionToken,
    events: (eventsRes.results || []).map((e) => ({
      id: String(e.id),
      fromStatus: e.from_status ? String(e.from_status) : null,
      toStatus: String(e.to_status),
      actorId: e.actor_id ? String(e.actor_id) : null,
      actorRole: e.actor_role ? String(e.actor_role) : null,
      note: e.note ? String(e.note) : null,
      createdAt: Number(e.created_at)
    }))
  };
}
__name(hydrateOrder, "hydrateOrder");
async function expireStaleOrders(db, now = Date.now()) {
  const stale = await db.prepare("SELECT id, version FROM orders WHERE status = 'Booked' AND expires_at < ?").bind(now).all();
  for (const ord of stale.results || []) {
    const items = await db.prepare("SELECT food_item_id, quantity FROM order_items WHERE order_id = ?").bind(ord.id).all();
    const stmts = [];
    for (const item of items.results || []) {
      stmts.push(db.prepare("UPDATE inventory SET reserved_quantity = MAX(0, reserved_quantity - ?), version = version + 1, updated_at = ? WHERE food_item_id = ?").bind(item.quantity, now, item.food_item_id));
      stmts.push(db.prepare("INSERT INTO inventory_movements (id, food_item_id, delta_stock, delta_reserved, reason, reference_id, actor_id, created_at) VALUES (?, ?, 0, ?, 'ORDER_EXPIRED_RELEASE', ?, 'SYSTEM', ?)").bind(`mov_${randomHex(8)}`, item.food_item_id, -item.quantity, ord.id, now));
    }
    stmts.push(db.prepare("UPDATE orders SET status = 'Expired', expired_at = ?, version = version + 1, updated_at = ? WHERE id = ? AND status = 'Booked' AND version = ?").bind(now, now, ord.id, ord.version));
    stmts.push(db.prepare("INSERT INTO order_events (id, order_id, from_status, to_status, actor_id, actor_role, note, created_at) VALUES (?, ?, 'Booked', 'Expired', 'SYSTEM', 'SYSTEM', 'Arrival token expired; reserved stock released', ?)").bind(`evt_${randomHex(8)}`, ord.id, now));
    await db.batch(stmts);
  }
}
__name(expireStaleOrders, "expireStaleOrders");
async function verifyAuth(req, db) {
  const cookies = parseCookies(req.headers.get("cookie"));
  const token = cookies[SESSION_COOKIE];
  if (!token) return null;
  const row = await db.prepare("SELECT s.id as session_id, s.csrf_token, s.expires_at, s.revoked_at, u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?").bind(sha256(token)).first();
  if (!row) return null;
  if (row.revoked_at !== null && row.revoked_at !== void 0) return null;
  if (Number(row.expires_at) <= Date.now()) return null;
  if (row.status !== "ACTIVE") return null;
  return {
    user: mapUser(row),
    rawToken: token,
    csrfToken: String(row.csrf_token),
    sessionId: String(row.session_id)
  };
}
__name(verifyAuth, "verifyAuth");
function checkCsrf(req, expectedCsrf) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method.toUpperCase())) return true;
  const hdr = req.headers.get("x-csrf-token") || "";
  return Boolean(hdr) && safeEqual(hdr, expectedCsrf);
}
__name(checkCsrf, "checkCsrf");
var index_default = {
  async fetch(request, env) {
    const url = new URL(request.url);
    const pathname = url.pathname;
    if (!pathname.startsWith("/api")) {
      return env.ASSETS.fetch(request);
    }
    const corsHeaders = getCorsHeaders(request, env);
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }
    const reqOrigin = request.headers.get("origin");
    const isWebhook = pathname === "/api/webhooks/razorpay" || pathname === "/api/payments/razorpay/webhook";
    if (!isWebhook && !["GET", "HEAD", "OPTIONS"].includes(request.method.toUpperCase()) && reqOrigin) {
      if (!getAllowedOrigins(env).has(reqOrigin)) {
        return jsonResponse({ error: "Origin not allowed" }, 403);
      }
    }
    const db = env.DB;
    await ensureSeeded(db, env);
    const isHttps = url.protocol === "https:";
    const ip = request.headers.get("cf-connecting-ip") || null;
    const tokenTtlMs = parseInt(env.TOKEN_TTL_MINUTES || "15", 10) * 60 * 1e3;
    const sessionTtlMs = parseInt(env.SESSION_TTL_HOURS || "24", 10) * 60 * 60 * 1e3;
    try {
      if (pathname === "/api/health" && request.method === "GET") {
        return jsonResponse({
          status: "ok",
          environment: env.NODE_ENV || "production",
          database: "cloudflare-d1",
          paymentIntegration: paymentStatus(env).status,
          timestamp: Date.now()
        });
      }
      if (pathname === "/api/payments/status" && request.method === "GET") {
        return jsonResponse(paymentStatus(env));
      }
      if ((pathname === "/api/webhooks/razorpay" || pathname === "/api/payments/razorpay/webhook") && request.method === "POST") {
        const rawBody = await request.text();
        const sig = (request.headers.get("x-razorpay-signature") || "").trim();
        const webhookSecret = (env.RAZORPAY_WEBHOOK_SECRET || "").trim();
        if (!webhookSecret) {
          await logWebhook("error", "webhook_secret_missing", { pathname });
          return jsonResponse({ error: "Razorpay webhook secret is not configured" }, 503);
        }
        if (!sig) {
          await logWebhook("warn", "webhook_signature_missing", { pathname });
          return jsonResponse({ error: "Missing X-Razorpay-Signature header" }, 401);
        }
        const expected = crypto.createHmac("sha256", webhookSecret).update(rawBody).digest("hex");
        if (!safeEqual(expected, sig)) {
          await logWebhook("warn", "webhook_signature_invalid", { pathname });
          return jsonResponse({ error: "Invalid webhook signature" }, 401);
        }
        let payload;
        try {
          payload = JSON.parse(rawBody);
        } catch {
          await logWebhook("warn", "webhook_invalid_json", { pathname });
          return jsonResponse({ error: "Invalid JSON payload" }, 400);
        }
        const event = String(payload?.event || "");
        const payEntity = payload?.payload?.payment?.entity;
        const ordEntity = payload?.payload?.order?.entity;
        const refEntity = payload?.payload?.refund?.entity;
        const rzpOrderId = String(payEntity?.order_id || ordEntity?.id || "");
        const rzpPaymentId = String(payEntity?.id || refEntity?.payment_id || "");
        const payloadHash = sha256(rawBody);
        const headerEventId = (request.headers.get("x-razorpay-event-id") || "").trim();
        const eventKey = headerEventId || sha256(`${event}:${rzpOrderId}:${rzpPaymentId}:${payloadHash}`);
        const existingEvent = await db.prepare("SELECT id FROM webhook_events WHERE event_key = ?").bind(eventKey).first();
        if (existingEvent) {
          await logWebhook("info", "webhook_duplicate_ignored", { event, eventKey, rzpOrderId });
          return jsonResponse({ received: true, duplicate: true, event }, 200);
        }
        const now = Date.now();
        let targetOrderId = null;
        if (event === "payment.captured" && payEntity) {
          const payRow = await db.prepare("SELECT order_id, status FROM payments WHERE razorpay_order_id = ?").bind(rzpOrderId).first();
          targetOrderId = payRow ? String(payRow.order_id) : null;
          await db.batch([
            db.prepare("UPDATE payments SET status = 'CAPTURED', razorpay_payment_id = ?, verified_at = COALESCE(verified_at, ?), updated_at = ? WHERE razorpay_order_id = ? AND status != 'REFUNDED'").bind(rzpPaymentId, now, now, rzpOrderId),
            db.prepare("UPDATE orders SET payment_status = 'PAID', payment_method = 'RAZORPAY', payment_provider_ref = ?, razorpay_payment_id = ?, version = version + 1, updated_at = ? WHERE razorpay_order_id = ? AND payment_status != 'REFUNDED'").bind(rzpPaymentId, rzpPaymentId, now, rzpOrderId)
          ]);
          if (targetOrderId) {
            await syncFirestoreOrderPayment(env, targetOrderId, { paymentStatus: "PAID", paymentMethod: "RAZORPAY", razorpayOrderId: rzpOrderId, razorpayPaymentId: rzpPaymentId, updatedAt: now });
          }
          await logWebhook("info", "webhook_payment_captured", { orderId: targetOrderId, rzpOrderId, rzpPaymentId });
        } else if (event === "order.paid" && (ordEntity || payEntity)) {
          const payRow = await db.prepare("SELECT order_id, status FROM payments WHERE razorpay_order_id = ?").bind(rzpOrderId).first();
          targetOrderId = payRow ? String(payRow.order_id) : null;
          await db.batch([
            db.prepare("UPDATE payments SET status = 'CAPTURED', razorpay_payment_id = COALESCE(NULLIF(?, ''), razorpay_payment_id), verified_at = COALESCE(verified_at, ?), updated_at = ? WHERE razorpay_order_id = ? AND status != 'REFUNDED'").bind(rzpPaymentId, now, now, rzpOrderId),
            db.prepare("UPDATE orders SET payment_status = 'PAID', payment_method = 'RAZORPAY', payment_provider_ref = COALESCE(NULLIF(?, ''), payment_provider_ref), razorpay_payment_id = COALESCE(NULLIF(?, ''), razorpay_payment_id), version = version + 1, updated_at = ? WHERE razorpay_order_id = ? AND payment_status != 'REFUNDED'").bind(rzpPaymentId, rzpPaymentId, now, rzpOrderId)
          ]);
          if (targetOrderId) {
            await syncFirestoreOrderPayment(env, targetOrderId, { paymentStatus: "PAID", paymentMethod: "RAZORPAY", razorpayOrderId: rzpOrderId, razorpayPaymentId: rzpPaymentId || void 0, updatedAt: now });
          }
          await logWebhook("info", "webhook_order_paid", { orderId: targetOrderId, rzpOrderId, rzpPaymentId });
        } else if (event === "payment.failed" && payEntity) {
          const reason = String(payEntity.error_description || payEntity.error_reason || "Payment failed");
          const orderRow = await db.prepare("SELECT id, payment_status FROM orders WHERE razorpay_order_id = ?").bind(rzpOrderId).first();
          const payRow = await db.prepare("SELECT id, status FROM payments WHERE razorpay_order_id = ?").bind(rzpOrderId).first();
          targetOrderId = orderRow ? String(orderRow.id) : null;
          if (orderRow && (orderRow.payment_status === "PAID" || orderRow.payment_status === "REFUNDED" || payRow?.status === "CAPTURED" || payRow?.status === "REFUNDED")) {
            await logWebhook("warn", "webhook_conflict_ignored", { event, orderId: targetOrderId, rzpOrderId, existingPaymentStatus: orderRow.payment_status });
          } else {
            await db.batch([
              db.prepare("UPDATE payments SET status = 'FAILED', failure_reason = ?, updated_at = ? WHERE razorpay_order_id = ? AND status NOT IN ('CAPTURED', 'REFUNDED')").bind(reason, now, rzpOrderId),
              db.prepare("UPDATE orders SET payment_status = 'FAILED', updated_at = ? WHERE razorpay_order_id = ? AND payment_status NOT IN ('PAID', 'REFUNDED')").bind(now, rzpOrderId)
            ]);
            if (targetOrderId) {
              await syncFirestoreOrderPayment(env, targetOrderId, { paymentStatus: "FAILED", razorpayOrderId: rzpOrderId, updatedAt: now });
            }
            await logWebhook("info", "webhook_payment_failed", { orderId: targetOrderId, rzpOrderId, reason });
          }
        } else if (event === "refund.processed" && refEntity) {
          const refundId = String(refEntity.id || "");
          const orderRow = await db.prepare("SELECT id FROM orders WHERE razorpay_payment_id = ?").bind(rzpPaymentId).first();
          targetOrderId = orderRow ? String(orderRow.id) : null;
          await db.batch([
            db.prepare("UPDATE payments SET status = 'REFUNDED', refund_id = ?, updated_at = ? WHERE razorpay_payment_id = ?").bind(refundId, now, rzpPaymentId),
            db.prepare("UPDATE orders SET payment_status = 'REFUNDED', refund_status = 'PROCESSED', refund_id = ?, updated_at = ? WHERE razorpay_payment_id = ?").bind(refundId, now, rzpPaymentId)
          ]);
          if (targetOrderId) {
            await syncFirestoreOrderPayment(env, targetOrderId, { paymentStatus: "REFUNDED", refundStatus: "PROCESSED", refundId, updatedAt: now });
          }
          await logWebhook("info", "webhook_refund_processed", { orderId: targetOrderId, rzpPaymentId, refundId });
        }
        await db.prepare("INSERT INTO webhook_events (id, event_key, event_type, razorpay_order_id, razorpay_payment_id, payload_hash, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").bind(`wh_${randomHex(8)}`, eventKey, event, rzpOrderId || null, rzpPaymentId || null, payloadHash, "PROCESSED", now).run();
        await logAudit(db, {
          actorId: "RAZORPAY_WEBHOOK",
          actorRole: "SYSTEM",
          action: `RAZORPAY_WEBHOOK_${event.toUpperCase()}`,
          entityType: "payments",
          entityId: targetOrderId || rzpOrderId || null,
          details: { event, eventKey, rzpOrderId, rzpPaymentId },
          ip
        });
        return jsonResponse({ received: true, duplicate: false, event }, 200);
      }
      if (pathname === "/api/auth/register" && request.method === "POST") {
        const body = await request.json().catch(() => ({}));
        const name = String(body.name || "").trim();
        const email = String(body.email || "").trim().toLowerCase();
        const password = String(body.password || "");
        if (name.length < 2 || name.length > 80) return jsonResponse({ error: "Name must be between 2 and 80 characters" }, 400);
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return jsonResponse({ error: "Valid email address is required" }, 400);
        if (password.length < 8) return jsonResponse({ error: "Password must be at least 8 characters long" }, 400);
        const existing = await db.prepare("SELECT id FROM users WHERE email = ?").bind(email).first();
        if (existing) return jsonResponse({ error: "An account with this email already exists" }, 409);
        const now = Date.now();
        const userId = `usr_${randomHex(8)}`;
        const rawToken = randomHex(32);
        const csrfToken = randomHex(24);
        const expiresAt = now + sessionTtlMs;
        await db.batch([
          db.prepare("INSERT INTO users (id, name, email, password_hash, role_id, role_name, student_id, employee_id, department, phone_number, status, failed_login_attempts, last_login_at, created_at, updated_at) VALUES (?, ?, ?, ?, 'role_student', 'STUDENT', ?, NULL, ?, ?, 'ACTIVE', 0, ?, ?, ?)").bind(userId, name, email, hashPassword(password), body.studentId?.trim() || null, body.department?.trim() || null, body.phoneNumber?.trim() || null, now, now, now),
          db.prepare("INSERT INTO sessions (id, token_hash, user_id, csrf_token, expires_at, ip_address, user_agent, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").bind(`ses_${randomHex(8)}`, sha256(rawToken), userId, csrfToken, expiresAt, ip, request.headers.get("user-agent") || null, now)
        ]);
        const created = await db.prepare("SELECT * FROM users WHERE id = ?").bind(userId).first();
        await logAudit(db, { actorId: userId, actorRole: "STUDENT", action: "AUTH_REGISTER_STUDENT", entityType: "users", entityId: userId, ip });
        const headers = authCookiesHeaders(rawToken, csrfToken, Math.floor(sessionTtlMs / 1e3), isHttps);
        headers.set("Content-Type", "application/json");
        return new Response(JSON.stringify({ user: mapUser(created), csrfToken, paymentIntegration: paymentStatus(env) }), { status: 201, headers });
      }
      if (pathname === "/api/auth/login" && request.method === "POST") {
        const body = await request.json().catch(() => ({}));
        const email = String(body.email || "").trim().toLowerCase();
        const password = String(body.password || "");
        if (!email || !password) return jsonResponse({ error: "Email and password are required" }, 400);
        const userRow = await db.prepare("SELECT * FROM users WHERE email = ?").bind(email).first();
        if (!userRow) return jsonResponse({ error: "Invalid email or password" }, 401);
        if (userRow.status !== "ACTIVE") return jsonResponse({ error: "Account is not active" }, 403);
        const now = Date.now();
        if (userRow.locked_until && Number(userRow.locked_until) > now) {
          return jsonResponse({ error: "Account temporarily locked due to multiple failed attempts" }, 423);
        }
        if (!verifyPassword(password, String(userRow.password_hash))) {
          const attempts = Number(userRow.failed_login_attempts || 0) + 1;
          const lockedUntil = attempts >= 5 ? now + 15 * 60 * 1e3 : null;
          await db.prepare("UPDATE users SET failed_login_attempts = ?, locked_until = ?, updated_at = ? WHERE id = ?").bind(attempts, lockedUntil, now, String(userRow.id)).run();
          return jsonResponse({ error: "Invalid email or password" }, 401);
        }
        const rawToken = randomHex(32);
        const csrfToken = randomHex(24);
        const expiresAt = now + sessionTtlMs;
        await db.batch([
          db.prepare("UPDATE users SET failed_login_attempts = 0, locked_until = NULL, last_login_at = ?, updated_at = ? WHERE id = ?").bind(now, now, String(userRow.id)),
          db.prepare("INSERT INTO sessions (id, token_hash, user_id, csrf_token, expires_at, ip_address, user_agent, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").bind(`ses_${randomHex(8)}`, sha256(rawToken), String(userRow.id), csrfToken, expiresAt, ip, request.headers.get("user-agent") || null, now)
        ]);
        await logAudit(db, { actorId: String(userRow.id), actorRole: String(userRow.role_name), action: "AUTH_LOGIN_SUCCESS", entityType: "users", entityId: String(userRow.id), ip });
        const headers = authCookiesHeaders(rawToken, csrfToken, Math.floor(sessionTtlMs / 1e3), isHttps);
        headers.set("Content-Type", "application/json");
        return new Response(JSON.stringify({ user: mapUser(userRow), csrfToken, paymentIntegration: paymentStatus(env) }), { status: 200, headers });
      }
      if (pathname === "/api/menu" && request.method === "GET") {
        const auth2 = await verifyAuth(request, db);
        const includeInactive = url.searchParams.get("includeInactive") === "true" && Boolean(auth2 && STAFF_ROLES.has(auth2.user.role));
        const whereClause = includeInactive ? "" : "WHERE f.is_active = 1";
        const res = await db.prepare(`SELECT f.*, i.stock_quantity, i.reserved_quantity, i.low_stock_threshold, i.unit, i.version as inv_version FROM food_items f JOIN inventory i ON i.food_item_id = f.id ${whereClause} ORDER BY f.category_name ASC, f.name ASC`).all();
        return jsonResponse({ items: (res.results || []).map(mapFood) });
      }
      if (pathname === "/api/menu/categories" && request.method === "GET") {
        const res = await db.prepare("SELECT * FROM categories ORDER BY display_order ASC, name ASC").all();
        return jsonResponse({ categories: res.results || [] });
      }
      const auth = await verifyAuth(request, db);
      if (!auth) return jsonResponse({ error: "Authentication required" }, 401);
      if (!checkCsrf(request, auth.csrfToken)) return jsonResponse({ error: "Invalid or missing CSRF token" }, 403);
      if (pathname === "/api/auth/me" && request.method === "GET") {
        return jsonResponse({ user: auth.user, csrfToken: auth.csrfToken, paymentIntegration: paymentStatus(env) });
      }
      if (pathname === "/api/auth/logout" && request.method === "POST") {
        await db.prepare("UPDATE sessions SET revoked_at = ? WHERE token_hash = ? AND revoked_at IS NULL").bind(Date.now(), sha256(auth.rawToken)).run();
        const headers = clearCookiesHeaders();
        headers.set("Content-Type", "application/json");
        return new Response(JSON.stringify({ success: true }), { status: 200, headers });
      }
      if (pathname === "/api/auth/profile" && request.method === "PATCH") {
        const body = await request.json().catch(() => ({}));
        const name = body.name !== void 0 ? String(body.name).trim() : auth.user.name;
        if (name.length < 2 || name.length > 80) return jsonResponse({ error: "Name must be between 2 and 80 characters" }, 400);
        await db.prepare("UPDATE users SET name = ?, phone_number = ?, department = ?, student_id = ?, employee_id = ?, updated_at = ? WHERE id = ?").bind(name, body.phoneNumber ?? auth.user.phoneNumber ?? null, body.department ?? auth.user.department ?? null, body.studentId ?? auth.user.studentId ?? null, body.employeeId ?? auth.user.employeeId ?? null, Date.now(), auth.user.id).run();
        const updated = await db.prepare("SELECT * FROM users WHERE id = ?").bind(auth.user.id).first();
        return jsonResponse({ user: mapUser(updated) });
      }
      if (pathname === "/api/auth/change-password" && request.method === "POST") {
        const body = await request.json().catch(() => ({}));
        if (!body.newPassword || String(body.newPassword).length < 8) return jsonResponse({ error: "New password must be at least 8 characters" }, 400);
        const row = await db.prepare("SELECT password_hash FROM users WHERE id = ?").bind(auth.user.id).first();
        if (!row || !verifyPassword(String(body.currentPassword || ""), row.password_hash)) return jsonResponse({ error: "Current password is incorrect" }, 401);
        await db.prepare("UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?").bind(hashPassword(String(body.newPassword)), Date.now(), auth.user.id).run();
        return jsonResponse({ success: true });
      }
      if (pathname === "/api/orders" && request.method === "GET") {
        await expireStaleOrders(db);
        const isStaff = STAFF_ROLES.has(auth.user.role.toUpperCase());
        const isAdmin = ADMIN_ROLES.has(auth.user.role.toUpperCase());
        const res = isStaff ? await db.prepare("SELECT * FROM orders ORDER BY created_at DESC LIMIT 200").all() : await db.prepare("SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC LIMIT 100").bind(auth.user.id).all();
        const orders = await Promise.all((res.results || []).map((r) => hydrateOrder(db, r, isAdmin || String(r.user_id) === auth.user.id)));
        return jsonResponse({ orders });
      }
      if (pathname === "/api/orders" && request.method === "POST") {
        const body = await request.json().catch(() => ({}));
        if (!Array.isArray(body.items) || body.items.length === 0) return jsonResponse({ error: "Order must contain at least one item" }, 400);
        const qtyMap = /* @__PURE__ */ new Map();
        for (const item of body.items) {
          const fid = String(item?.foodId || "").trim();
          const q = Number(item?.quantity);
          if (!fid || !Number.isInteger(q) || q <= 0 || q > 50) return jsonResponse({ error: "Invalid order item quantity" }, 400);
          qtyMap.set(fid, (qtyMap.get(fid) || 0) + q);
        }
        const normItems = Array.from(qtyMap.entries()).sort(([a], [b]) => a.localeCompare(b)).map(([foodId, quantity]) => ({ foodId, quantity }));
        const payloadHash = canonicalHash({ items: normItems, pickupTimeSlot: body.pickupTimeSlot || null });
        const idemKey = (request.headers.get("idempotency-key") || body.clientRequestId || `auto_${randomHex(12)}`).trim();
        const existingIdem = await db.prepare("SELECT payload_hash, response_json FROM idempotency_requests WHERE idempotency_key = ? AND user_id = ? AND endpoint = 'POST /api/orders'").bind(idemKey, auth.user.id).first();
        if (existingIdem) {
          if (existingIdem.payload_hash !== payloadHash) return jsonResponse({ error: "Idempotency key reused with different payload" }, 409);
          return jsonResponse({ ...JSON.parse(existingIdem.response_json), replayed: true }, 200);
        }
        const now = Date.now();
        const expiresAt = now + tokenTtlMs;
        const orderId = `ORD-${now}-${randomHex(3).toUpperCase()}`;
        const shortCode = `CC-${randomHex(3).toUpperCase()}`;
        const reservedSoFar = [];
        let totalAmount = 0;
        for (const it of normItems) {
          const fRow = await db.prepare("SELECT f.id, f.name, f.price, f.is_available, f.is_active, i.stock_quantity, i.reserved_quantity FROM food_items f JOIN inventory i ON i.food_item_id = f.id WHERE f.id = ?").bind(it.foodId).first();
          if (!fRow) {
            for (const r of reservedSoFar) await db.prepare("UPDATE inventory SET reserved_quantity = MAX(0, reserved_quantity - ?) WHERE food_item_id = ?").bind(r.quantity, r.foodId).run();
            return jsonResponse({ error: `Food item '${it.foodId}' not found` }, 404);
          }
          if (!fRow.is_active || !fRow.is_available) {
            for (const r of reservedSoFar) await db.prepare("UPDATE inventory SET reserved_quantity = MAX(0, reserved_quantity - ?) WHERE food_item_id = ?").bind(r.quantity, r.foodId).run();
            return jsonResponse({ error: `Food item '${String(fRow.name)}' is unavailable` }, 409);
          }
          const upd = await db.prepare("UPDATE inventory SET reserved_quantity = reserved_quantity + ?, version = version + 1, updated_at = ? WHERE food_item_id = ? AND (stock_quantity - reserved_quantity) >= ?").bind(it.quantity, now, it.foodId, it.quantity).run();
          if (!upd.meta?.changes) {
            for (const r of reservedSoFar) await db.prepare("UPDATE inventory SET reserved_quantity = MAX(0, reserved_quantity - ?) WHERE food_item_id = ?").bind(r.quantity, r.foodId).run();
            return jsonResponse({ error: `Insufficient stock for '${String(fRow.name)}'` }, 409);
          }
          const price = Number(fRow.price);
          const lineTotal = Math.round(price * it.quantity * 100) / 100;
          totalAmount = Math.round((totalAmount + lineTotal) * 100) / 100;
          reservedSoFar.push({ foodId: it.foodId, quantity: it.quantity, name: String(fRow.name), price, lineTotal });
        }
        const payStat = paymentStatus(env);
        const requestedCounter = body.paymentMethod === "COUNTER";
        const initPayStatus = requestedCounter ? payStat.status === "ACTIVE" ? "COUNTER" : "NOT_INTEGRATED" : payStat.status === "ACTIVE" ? "PENDING" : "NOT_INTEGRATED";
        const initPayMethod = requestedCounter ? "COUNTER" : payStat.status === "ACTIVE" ? "RAZORPAY" : "DISABLED";
        const arrToken = `ARR-${randomHex(6).toUpperCase()}`;
        const stmts = [
          db.prepare("INSERT INTO orders (id, short_code, user_id, user_name, user_email, status, total_amount, payment_status, payment_method, pickup_time_slot, pickup_location, version, created_at, expires_at, updated_at) VALUES (?, ?, ?, ?, ?, 'Booked', ?, ?, ?, ?, 'Main Canteen Counter', 1, ?, ?, ?)").bind(orderId, shortCode, auth.user.id, auth.user.name, auth.user.email, totalAmount, initPayStatus, initPayMethod, body.pickupTimeSlot || null, now, expiresAt, now),
          db.prepare("INSERT INTO arrival_tokens (id, order_id, token_hash, token_value, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?)").bind(`arr_${randomHex(8)}`, orderId, sha256(arrToken), arrToken, expiresAt, now),
          db.prepare("INSERT INTO order_events (id, order_id, from_status, to_status, actor_id, actor_role, note, created_at) VALUES (?, ?, NULL, 'Booked', ?, ?, 'Order created and stock reserved', ?)").bind(`evt_${randomHex(8)}`, orderId, auth.user.id, auth.user.role, now)
        ];
        for (const r of reservedSoFar) {
          stmts.push(db.prepare("INSERT INTO order_items (id, order_id, food_item_id, item_name, unit_price, quantity, line_total) VALUES (?, ?, ?, ?, ?, ?, ?)").bind(`oi_${randomHex(8)}`, orderId, r.foodId, r.name, r.price, r.quantity, r.lineTotal));
          stmts.push(db.prepare("INSERT INTO inventory_movements (id, food_item_id, delta_stock, delta_reserved, reason, reference_id, actor_id, created_at) VALUES (?, ?, 0, ?, 'ORDER_RESERVATION', ?, ?, ?)").bind(`mov_${randomHex(8)}`, r.foodId, r.quantity, orderId, auth.user.id, now));
        }
        await db.batch(stmts);
        const orderRow = await db.prepare("SELECT * FROM orders WHERE id = ?").bind(orderId).first();
        const hydrated = await hydrateOrder(db, orderRow, true);
        const respBody = { order: hydrated, replayed: false, payment: payStat };
        await db.prepare("INSERT INTO idempotency_requests (id, idempotency_key, user_id, endpoint, payload_hash, status_code, response_json, created_at) VALUES (?, ?, ?, 'POST /api/orders', ?, 201, ?, ?)").bind(`idem_${randomHex(8)}`, idemKey, auth.user.id, payloadHash, JSON.stringify(respBody), now).run();
        await logAudit(db, { actorId: auth.user.id, actorRole: auth.user.role, action: "ORDER_CREATED", entityType: "orders", entityId: orderId, details: { totalAmount }, ip });
        return jsonResponse(respBody, 201);
      }
      if (pathname === "/api/payments/razorpay/create-order" && request.method === "POST") {
        const payStat = paymentStatus(env);
        if (payStat.status !== "ACTIVE") return jsonResponse({ error: payStat.message }, 503);
        const body = await request.json().catch(() => ({}));
        const orderRow = await db.prepare("SELECT * FROM orders WHERE id = ?").bind(String(body.orderId || "")).first();
        if (!orderRow) return jsonResponse({ error: "Order not found" }, 404);
        if (String(orderRow.user_id) !== auth.user.id) return jsonResponse({ error: "Forbidden" }, 403);
        if (orderRow.status !== "Booked" || orderRow.payment_status === "PAID") return jsonResponse({ error: "Order is not eligible for payment" }, 409);
        const amountPaise = Math.round(Number(orderRow.total_amount) * 100);
        const existingPay = await db.prepare("SELECT razorpay_order_id, currency FROM payments WHERE order_id = ? AND status = 'CREATED' AND amount_paise = ? ORDER BY created_at DESC LIMIT 1").bind(String(orderRow.id), amountPaise).first();
        if (existingPay?.razorpay_order_id) {
          return jsonResponse({
            keyId: payStat.keyId,
            razorpayOrderId: existingPay.razorpay_order_id,
            amountPaise,
            currency: existingPay.currency || payStat.currency,
            orderId: String(orderRow.id),
            shortCode: String(orderRow.short_code),
            prefill: { name: auth.user.name, email: auth.user.email, contact: auth.user.phoneNumber || "" }
          });
        }
        const authHeader = Buffer.from(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`).toString("base64");
        const rzpRes = await fetch("https://api.razorpay.com/v1/orders", {
          method: "POST",
          headers: { Authorization: `Basic ${authHeader}`, "Content-Type": "application/json" },
          body: JSON.stringify({ amount: amountPaise, currency: payStat.currency, receipt: String(orderRow.short_code).slice(0, 40) })
        });
        const rzpData = await rzpRes.json().catch(() => ({}));
        if (!rzpRes.ok || !rzpData?.id) return jsonResponse({ error: rzpData?.error?.description || "Failed to create Razorpay order" }, 502);
        const now = Date.now();
        await db.batch([
          db.prepare("INSERT INTO payments (id, order_id, user_id, provider, razorpay_order_id, amount_paise, currency, status, created_at, updated_at) VALUES (?, ?, ?, 'RAZORPAY', ?, ?, ?, 'CREATED', ?, ?)").bind(`pay_${randomHex(8)}`, String(orderRow.id), auth.user.id, rzpData.id, amountPaise, payStat.currency, now, now),
          db.prepare("UPDATE orders SET payment_method = 'RAZORPAY', payment_status = 'PENDING', razorpay_order_id = ?, updated_at = ? WHERE id = ?").bind(rzpData.id, now, String(orderRow.id))
        ]);
        return jsonResponse({ keyId: payStat.keyId, razorpayOrderId: rzpData.id, amountPaise, currency: payStat.currency, orderId: String(orderRow.id), shortCode: String(orderRow.short_code), prefill: { name: auth.user.name, email: auth.user.email, contact: auth.user.phoneNumber || "" } });
      }
      if (pathname === "/api/payments/razorpay/verify" && request.method === "POST") {
        const body = await request.json().catch(() => ({}));
        const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = body;
        const keyId = (env.RAZORPAY_KEY_ID || "").trim();
        const keySecret = (env.RAZORPAY_KEY_SECRET || "").trim();
        if (!keyId || !keySecret || !orderId || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
          return jsonResponse({ error: "Missing payment verification fields" }, 400);
        }
        const expected = crypto.createHmac("sha256", keySecret).update(`${razorpayOrderId}|${razorpayPaymentId}`).digest("hex");
        if (!safeEqual(expected, String(razorpaySignature))) return jsonResponse({ error: "Invalid Razorpay signature" }, 400);
        const orderRow = await db.prepare("SELECT payment_status, total_amount FROM orders WHERE id = ? AND user_id = ?").bind(orderId, auth.user.id).first();
        if (!orderRow) return jsonResponse({ error: "Order not found" }, 404);
        const expectedAmountPaise = Math.round(Number(orderRow.total_amount) * 100);
        let serverCaptured = orderRow.payment_status === "PAID";
        if (!serverCaptured) {
          const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
          const rzpPayRes = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(String(razorpayPaymentId))}`, {
            headers: { Authorization: `Basic ${authHeader}` }
          }).catch(() => null);
          if (rzpPayRes && rzpPayRes.ok) {
            const rzpPay = await rzpPayRes.json().catch(() => ({}));
            if (rzpPay?.id === razorpayPaymentId && rzpPay?.order_id === razorpayOrderId && Number(rzpPay?.amount) === expectedAmountPaise && rzpPay?.status === "captured") {
              serverCaptured = true;
            }
          }
        }
        const now = Date.now();
        const nextOrderStatus = serverCaptured ? "PAID" : "PENDING";
        const nextPayStatus = serverCaptured ? "CAPTURED" : "CREATED";
        await db.batch([
          db.prepare("UPDATE payments SET razorpay_payment_id = ?, razorpay_signature = ?, status = CASE WHEN status = 'REFUNDED' THEN 'REFUNDED' ELSE ? END, verified_at = ?, updated_at = ? WHERE order_id = ? AND razorpay_order_id = ?").bind(razorpayPaymentId, razorpaySignature, nextPayStatus, now, now, orderId, razorpayOrderId),
          db.prepare("UPDATE orders SET payment_method = 'RAZORPAY', payment_provider_ref = ?, razorpay_payment_id = ?, payment_status = CASE WHEN payment_status = 'REFUNDED' THEN 'REFUNDED' WHEN payment_status = 'PAID' THEN 'PAID' ELSE ? END, updated_at = ? WHERE id = ? AND user_id = ?").bind(razorpayPaymentId, razorpayPaymentId, nextOrderStatus, now, orderId, auth.user.id)
        ]);
        if (serverCaptured) {
          await syncFirestoreOrderPayment(env, String(orderId), {
            paymentStatus: "PAID",
            paymentMethod: "RAZORPAY",
            razorpayOrderId: String(razorpayOrderId),
            razorpayPaymentId: String(razorpayPaymentId),
            updatedAt: now
          });
        }
        return jsonResponse({ success: true, orderId, paymentStatus: nextOrderStatus, razorpayPaymentId });
      }
      if (pathname === "/api/orders/pos" && request.method === "POST") {
        if (!ADMIN_ROLES.has(auth.user.role.toUpperCase())) return jsonResponse({ error: "Forbidden" }, 403);
        const body = await request.json().catch(() => ({}));
        if (!Array.isArray(body.items) || body.items.length === 0) return jsonResponse({ error: "POS bill must contain at least one item" }, 400);
        const qtyMap = /* @__PURE__ */ new Map();
        for (const item of body.items) {
          const fid = String(item?.foodId || "").trim();
          const q = Number(item?.quantity);
          if (!fid || !Number.isInteger(q) || q <= 0 || q > 50) return jsonResponse({ error: "Invalid POS item quantity" }, 400);
          qtyMap.set(fid, (qtyMap.get(fid) || 0) + q);
        }
        const paymentMethod = body.paymentMethod === "COUNTER_UPI" ? "COUNTER_UPI" : "COUNTER_CASH";
        const fulfillmentMode = body.fulfillmentMode === "INSTANT_HANDOVER" ? "INSTANT_HANDOVER" : "KITCHEN_QUEUE";
        const customerName = String(body.customerName || "").trim() || "Walk-in Counter Customer";
        const notes = String(body.notes || "").trim();
        const now = Date.now();
        const ttlMin = Math.max(1, Number(env.TOKEN_TTL_MINUTES || 15));
        const expiresAt = now + ttlMin * 60 * 1e3;
        const orderId = `ORD-${now}-${randomHex(3).toUpperCase()}`;
        const shortCode = `CC-${randomHex(3).toUpperCase()}`;
        let totalAmount = 0;
        const resolvedItems = [];
        for (const [foodId, quantity] of qtyMap.entries()) {
          const row = await db.prepare("SELECT f.id, f.name, f.price, f.is_available, f.is_active, i.stock_quantity, i.reserved_quantity FROM food_items f JOIN inventory i ON i.food_item_id = f.id WHERE f.id = ?").bind(foodId).first();
          if (!row) return jsonResponse({ error: `Food item '${foodId}' not found` }, 404);
          if (!row.is_active || !row.is_available) return jsonResponse({ error: `Food item '${String(row.name)}' is currently unavailable` }, 409);
          const avail = Number(row.stock_quantity) - Number(row.reserved_quantity);
          if (avail < quantity) return jsonResponse({ error: `Insufficient stock for '${String(row.name)}' (available: ${Math.max(0, avail)}).` }, 409);
          const price = Number(row.price);
          const lineTotal = Math.round(price * quantity * 100) / 100;
          totalAmount = Math.round((totalAmount + lineTotal) * 100) / 100;
          resolvedItems.push({ foodId, name: String(row.name), price, quantity, lineTotal });
        }
        const targetStatus = fulfillmentMode === "INSTANT_HANDOVER" ? "Collected" : "Arrived";
        const collectedAt = fulfillmentMode === "INSTANT_HANDOVER" ? now : null;
        const stmts = [
          db.prepare(
            `INSERT INTO orders (id, short_code, user_id, user_name, user_email, status, total_amount, payment_status, payment_method, payment_provider_ref, pickup_time_slot, pickup_location, cancellation_reason, version, created_at, arrived_at, collected_at, expires_at, updated_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, 'PAID', ?, ?, 'Counter Walk-in', 'POS Counter', ?, 1, ?, ?, ?, ?, ?)`
          ).bind(orderId, shortCode, auth.user.id, customerName, auth.user.email, targetStatus, totalAmount, paymentMethod, `POS-${shortCode}`, notes || null, now, now, collectedAt, expiresAt, now),
          db.prepare("INSERT INTO order_events (id, order_id, from_status, to_status, actor_id, actor_role, note, created_at) VALUES (?, ?, NULL, ?, ?, ?, ?, ?)").bind(`evt_${randomHex(8)}`, orderId, targetStatus, auth.user.id, auth.user.role, `POS counter sale (${paymentMethod}, ${fulfillmentMode})`, now)
        ];
        for (const it of resolvedItems) {
          if (fulfillmentMode === "INSTANT_HANDOVER") {
            stmts.push(
              db.prepare("UPDATE inventory SET stock_quantity = stock_quantity - ?, version = version + 1, updated_at = ? WHERE food_item_id = ? AND (stock_quantity - reserved_quantity) >= ?").bind(it.quantity, now, it.foodId, it.quantity),
              db.prepare("INSERT INTO inventory_movements (id, food_item_id, delta_stock, delta_reserved, reason, reference_id, actor_id, created_at) VALUES (?, ?, ?, 0, 'POS_SALE_COMPLETED', ?, ?, ?)").bind(`mov_${randomHex(8)}`, it.foodId, -it.quantity, orderId, auth.user.id, now)
            );
          } else {
            stmts.push(
              db.prepare("UPDATE inventory SET reserved_quantity = reserved_quantity + ?, version = version + 1, updated_at = ? WHERE food_item_id = ? AND (stock_quantity - reserved_quantity) >= ?").bind(it.quantity, now, it.foodId, it.quantity),
              db.prepare("INSERT INTO inventory_movements (id, food_item_id, delta_stock, delta_reserved, reason, reference_id, actor_id, created_at) VALUES (?, ?, 0, ?, 'POS_ORDER_RESERVE', ?, ?, ?)").bind(`mov_${randomHex(8)}`, it.foodId, it.quantity, orderId, auth.user.id, now)
            );
          }
          stmts.push(
            db.prepare("INSERT INTO order_items (id, order_id, food_item_id, item_name, unit_price, quantity, line_total) VALUES (?, ?, ?, ?, ?, ?, ?)").bind(`oi_${randomHex(8)}`, orderId, it.foodId, it.name, it.price, it.quantity, it.lineTotal)
          );
        }
        await db.batch(stmts);
        await logAudit(db, {
          actorId: auth.user.id,
          actorRole: auth.user.role,
          action: "POS_ORDER_CREATED",
          entityType: "orders",
          entityId: orderId,
          details: { totalAmount, paymentMethod, fulfillmentMode },
          ip
        });
        const orderRow = await db.prepare("SELECT * FROM orders WHERE id = ?").bind(orderId).first();
        return jsonResponse({ success: true, order: await hydrateOrder(db, orderRow, true) }, 201);
      }
      if (pathname === "/api/orders/lookup" && request.method === "GET") {
        if (!STAFF_ROLES.has(auth.user.role)) return jsonResponse({ error: "Forbidden" }, 403);
        const rawRef = String(url.searchParams.get("ref") || "").trim();
        if (!rawRef) return jsonResponse({ error: "Scan reference is required" }, 400);
        let candidate = rawRef;
        if (rawRef.toUpperCase().startsWith("CRAVE:BILL:")) {
          const parts = rawRef.split(":");
          candidate = (parts[2] || parts[3] || "").trim();
        }
        const upper = candidate.toUpperCase();
        let orderRow = await db.prepare("SELECT * FROM orders WHERE id = ?").bind(candidate).first();
        if (!orderRow && /^CC-[A-Z0-9]{4,12}$/.test(upper)) {
          orderRow = await db.prepare("SELECT * FROM orders WHERE UPPER(short_code) = ?").bind(upper).first();
        }
        if (!orderRow && upper.startsWith("ARR-")) {
          const arr = await db.prepare("SELECT order_id FROM arrival_tokens WHERE token_hash = ?").bind(sha256(upper)).first();
          if (arr) orderRow = await db.prepare("SELECT * FROM orders WHERE id = ?").bind(arr.order_id).first();
        }
        if (!orderRow) return jsonResponse({ error: "Order not found for scanned QR or reference." }, 404);
        const isAdmin = ADMIN_ROLES.has(auth.user.role.toUpperCase());
        return jsonResponse({ order: await hydrateOrder(db, orderRow, isAdmin || String(orderRow.user_id) === auth.user.id) });
      }
      if (pathname === "/api/orders/verify-arrival" && request.method === "POST") {
        if (!STAFF_ROLES.has(auth.user.role)) return jsonResponse({ error: "Forbidden" }, 403);
        const body = await request.json().catch(() => ({}));
        const rawTok = String(body.token || "").trim().toUpperCase();
        if (!rawTok) return jsonResponse({ error: "Arrival token or order reference is required" }, 400);
        const now = Date.now();
        const isOrderRef = /^CC-[A-Z0-9]{4,12}$/.test(rawTok);
        let orderRow = null;
        let arrId = null;
        let verificationMode = "ARRIVAL_TOKEN";
        if (isOrderRef) {
          verificationMode = "ORDER_REFERENCE";
          const matched = await db.prepare("SELECT * FROM orders WHERE UPPER(short_code) = ?").bind(rawTok).all();
          const rows = matched.results || [];
          if (rows.length === 0) return jsonResponse({ error: "Order not found or reference is invalid." }, 404);
          if (rows.length > 1) return jsonResponse({ error: "Ambiguous order reference; please use the full ARR-... token." }, 409);
          orderRow = rows[0];
          const arr = await db.prepare("SELECT id FROM arrival_tokens WHERE order_id = ? AND used_at IS NULL").bind(String(orderRow.id)).first();
          arrId = arr ? String(arr.id) : null;
        } else {
          const arr = await db.prepare("SELECT * FROM arrival_tokens WHERE token_hash = ?").bind(sha256(rawTok)).first();
          if (!arr) return jsonResponse({ error: "Invalid arrival token" }, 400);
          if (arr.used_at) return jsonResponse({ error: "Arrival token already used" }, 409);
          if (Number(arr.expires_at) < now) return jsonResponse({ error: "Arrival token expired" }, 410);
          arrId = String(arr.id);
          orderRow = await db.prepare("SELECT * FROM orders WHERE id = ?").bind(String(arr.order_id)).first();
          if (!orderRow) return jsonResponse({ error: "Order not found or reference is invalid." }, 404);
        }
        const orderId = String(orderRow.id);
        if (orderRow.status !== "Booked") {
          return jsonResponse({ error: `Cannot verify arrival for order in status '${String(orderRow.status)}'` }, 409);
        }
        if ((orderRow.payment_method === "RAZORPAY" || orderRow.payment_status === "FAILED") && orderRow.payment_status !== "PAID") {
          return jsonResponse({ error: `Cannot verify arrival: online payment is not confirmed (${String(orderRow.payment_status)}).` }, 409);
        }
        const note = verificationMode === "ORDER_REFERENCE" ? `Arrival verified via order reference ${rawTok}` : "Arrival token verified";
        const stmts = [];
        if (arrId) {
          stmts.push(db.prepare("UPDATE arrival_tokens SET used_at = ?, used_by = ? WHERE id = ? AND used_at IS NULL").bind(now, auth.user.id, arrId));
        }
        stmts.push(
          db.prepare("UPDATE orders SET status = 'Arrived', arrived_at = ?, version = version + 1, updated_at = ? WHERE id = ? AND status = 'Booked'").bind(now, now, orderId),
          db.prepare("INSERT INTO order_events (id, order_id, from_status, to_status, actor_id, actor_role, note, created_at) VALUES (?, ?, 'Booked', 'Arrived', ?, ?, ?, ?)").bind(`evt_${randomHex(8)}`, orderId, auth.user.id, auth.user.role, note, now)
        );
        await db.batch(stmts);
        await logAudit(db, {
          actorId: auth.user.id,
          actorRole: auth.user.role,
          action: "ORDER_ARRIVAL_VERIFIED",
          entityType: "orders",
          entityId: orderId,
          details: { verificationMode, reference: rawTok },
          ip
        });
        const updated = await db.prepare("SELECT * FROM orders WHERE id = ?").bind(orderId).first();
        return jsonResponse({ success: true, order: await hydrateOrder(db, updated, false) });
      }
      if (pathname === "/api/orders/verify-collection" && request.method === "POST") {
        if (!STAFF_ROLES.has(auth.user.role)) return jsonResponse({ error: "Forbidden" }, 403);
        const body = await request.json().catch(() => ({}));
        const rawTok = String(body.token || "").trim().toUpperCase();
        if (!rawTok) return jsonResponse({ error: "Collection token is required" }, 400);
        const col = await db.prepare("SELECT * FROM collection_tokens WHERE token_hash = ?").bind(sha256(rawTok)).first();
        if (!col) return jsonResponse({ error: "Invalid collection token" }, 400);
        if (col.used_at) return jsonResponse({ error: "Collection token already used" }, 409);
        const now = Date.now();
        if (Number(col.expires_at) < now) return jsonResponse({ error: "Collection token expired" }, 410);
        const orderId = String(col.order_id);
        const items = await db.prepare("SELECT food_item_id, quantity FROM order_items WHERE order_id = ?").bind(orderId).all();
        const stmts = [
          db.prepare("UPDATE collection_tokens SET used_at = ?, used_by = ? WHERE id = ? AND used_at IS NULL").bind(now, auth.user.id, String(col.id)),
          db.prepare("UPDATE orders SET status = 'Collected', collected_at = ?, version = version + 1, updated_at = ? WHERE id = ? AND status = 'Ready'").bind(now, now, orderId),
          db.prepare("INSERT INTO order_events (id, order_id, from_status, to_status, actor_id, actor_role, note, created_at) VALUES (?, ?, 'Ready', 'Collected', ?, ?, 'Collection verified', ?)").bind(`evt_${randomHex(8)}`, orderId, auth.user.id, auth.user.role, now)
        ];
        for (const it of items.results || []) {
          stmts.push(db.prepare("UPDATE inventory SET stock_quantity = MAX(0, stock_quantity - ?), reserved_quantity = MAX(0, reserved_quantity - ?), version = version + 1, updated_at = ? WHERE food_item_id = ?").bind(it.quantity, it.quantity, now, it.food_item_id));
        }
        await db.batch(stmts);
        const updated = await db.prepare("SELECT * FROM orders WHERE id = ?").bind(orderId).first();
        return jsonResponse({ success: true, order: await hydrateOrder(db, updated, false) });
      }
      const ordMatch = pathname.match(/^\/api\/orders\/([^/]+)(?:\/(prepare|ready|cancel|reactivate|fulfill-items))?$/);
      if (ordMatch) {
        const orderId = decodeURIComponent(ordMatch[1]);
        const action = ordMatch[2];
        const orderRow = await db.prepare("SELECT * FROM orders WHERE id = ?").bind(orderId).first();
        if (!orderRow) return jsonResponse({ error: "Order not found" }, 404);
        const isStaff = STAFF_ROLES.has(auth.user.role);
        if (!action && request.method === "GET") {
          const isAdmin = ADMIN_ROLES.has(auth.user.role.toUpperCase());
          if (!isStaff && String(orderRow.user_id) !== auth.user.id) return jsonResponse({ error: "Forbidden" }, 403);
          if (orderRow.status === "Booked") {
            const existingArr = await db.prepare("SELECT id FROM arrival_tokens WHERE order_id = ?").bind(orderId).first();
            if (!existingArr) {
              const now = Date.now();
              const ttlMin = Math.max(1, Number(env.TOKEN_TTL_MINUTES || 15));
              const expiresAt = Number(orderRow.expires_at) || now + ttlMin * 60 * 1e3;
              const rawArr = `ARR-${randomHex(6).toUpperCase()}`;
              await db.prepare("INSERT INTO arrival_tokens (id, order_id, token_hash, token_value, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?)").bind(`arr_${randomHex(8)}`, orderId, sha256(rawArr), rawArr, expiresAt, now).run();
            }
          }
          return jsonResponse({ order: await hydrateOrder(db, orderRow, isAdmin || String(orderRow.user_id) === auth.user.id) });
        }
        if (action === "prepare" && request.method === "POST") {
          if (!isStaff) return jsonResponse({ error: "Forbidden" }, 403);
          if (orderRow.status !== "Arrived") return jsonResponse({ error: "Arrival must be verified first" }, 409);
          if ((orderRow.payment_method === "RAZORPAY" || orderRow.payment_status === "FAILED") && orderRow.payment_status !== "PAID") {
            return jsonResponse(
              { error: `Cannot start food preparation: online payment is not confirmed (${String(orderRow.payment_status)})` },
              409
            );
          }
          const now = Date.now();
          await db.batch([
            db.prepare("UPDATE orders SET status = 'Preparing', preparing_at = ?, version = version + 1, updated_at = ? WHERE id = ? AND status = 'Arrived'").bind(now, now, orderId),
            db.prepare("INSERT INTO order_events (id, order_id, from_status, to_status, actor_id, actor_role, note, created_at) VALUES (?, ?, 'Arrived', 'Preparing', ?, ?, 'Kitchen started preparation', ?)").bind(`evt_${randomHex(8)}`, orderId, auth.user.id, auth.user.role, now)
          ]);
          const updated = await db.prepare("SELECT * FROM orders WHERE id = ?").bind(orderId).first();
          return jsonResponse({ success: true, order: await hydrateOrder(db, updated, false) });
        }
        if (action === "ready" && request.method === "POST") {
          if (!isStaff) return jsonResponse({ error: "Forbidden" }, 403);
          if (orderRow.status !== "Preparing") return jsonResponse({ error: "Order must be Preparing" }, 409);
          const now = Date.now();
          const colToken = `COL-${randomHex(6).toUpperCase()}`;
          await db.batch([
            db.prepare("UPDATE orders SET status = 'Ready', ready_at = ?, version = version + 1, updated_at = ? WHERE id = ? AND status = 'Preparing'").bind(now, now, orderId),
            db.prepare("INSERT INTO collection_tokens (id, order_id, token_hash, token_value, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?)").bind(`col_${randomHex(8)}`, orderId, sha256(colToken), colToken, now + tokenTtlMs, now),
            db.prepare("INSERT INTO order_events (id, order_id, from_status, to_status, actor_id, actor_role, note, created_at) VALUES (?, ?, 'Preparing', 'Ready', ?, ?, 'Order ready and collection token issued', ?)").bind(`evt_${randomHex(8)}`, orderId, auth.user.id, auth.user.role, now)
          ]);
          const updated = await db.prepare("SELECT * FROM orders WHERE id = ?").bind(orderId).first();
          return jsonResponse({ success: true, order: await hydrateOrder(db, updated, false) });
        }
        if (action === "cancel" && request.method === "POST") {
          if (!isStaff && String(orderRow.user_id) !== auth.user.id) return jsonResponse({ error: "Forbidden" }, 403);
          if (orderRow.status !== "Booked") return jsonResponse({ error: "Cancellation only permitted before arrival" }, 409);
          const body = await request.json().catch(() => ({}));
          const now = Date.now();
          const items = await db.prepare("SELECT food_item_id, quantity FROM order_items WHERE order_id = ?").bind(orderId).all();
          const stmts = [
            db.prepare("UPDATE orders SET status = 'Cancelled', cancelled_at = ?, cancellation_reason = ?, version = version + 1, updated_at = ? WHERE id = ? AND status = 'Booked'").bind(now, String(body.reason || "Cancelled by user"), now, orderId),
            db.prepare("INSERT INTO order_events (id, order_id, from_status, to_status, actor_id, actor_role, note, created_at) VALUES (?, ?, 'Booked', 'Cancelled', ?, ?, 'Order cancelled', ?)").bind(`evt_${randomHex(8)}`, orderId, auth.user.id, auth.user.role, now)
          ];
          for (const it of items.results || []) {
            stmts.push(db.prepare("UPDATE inventory SET reserved_quantity = MAX(0, reserved_quantity - ?), version = version + 1, updated_at = ? WHERE food_item_id = ?").bind(it.quantity, now, it.food_item_id));
          }
          await db.batch(stmts);
          const updated = await db.prepare("SELECT * FROM orders WHERE id = ?").bind(orderId).first();
          return jsonResponse({ success: true, order: await hydrateOrder(db, updated, String(orderRow.user_id) === auth.user.id || ADMIN_ROLES.has(auth.user.role.toUpperCase())) });
        }
        if (action === "reactivate" && request.method === "POST") {
          if (!ADMIN_ROLES.has(auth.user.role.toUpperCase())) return jsonResponse({ error: "Forbidden" }, 403);
          if (orderRow.status !== "Expired") {
            return jsonResponse({ error: `Only Expired orders can be reactivated (current status: '${String(orderRow.status)}')` }, 409);
          }
          const now = Date.now();
          const ttlMin = Math.max(1, Number(env.TOKEN_TTL_MINUTES || 15));
          const expiresAt = now + ttlMin * 60 * 1e3;
          const itemsRes = await db.prepare("SELECT food_item_id, item_name, quantity FROM order_items WHERE order_id = ?").bind(orderId).all();
          const items = itemsRes.results || [];
          for (const it of items) {
            const inv = await db.prepare("SELECT stock_quantity, reserved_quantity FROM inventory WHERE food_item_id = ?").bind(it.food_item_id).first();
            const avail = inv ? Number(inv.stock_quantity) - Number(inv.reserved_quantity) : 0;
            if (avail < Number(it.quantity)) {
              return jsonResponse({ error: `Insufficient stock to reactivate order for '${it.item_name}'.` }, 409);
            }
          }
          const rawArr = `ARR-${randomHex(6).toUpperCase()}`;
          const stmts = items.flatMap((it) => [
            db.prepare("UPDATE inventory SET reserved_quantity = reserved_quantity + ?, version = version + 1, updated_at = ? WHERE food_item_id = ? AND (stock_quantity - reserved_quantity) >= ?").bind(it.quantity, now, it.food_item_id, it.quantity),
            db.prepare("INSERT INTO inventory_movements (id, food_item_id, delta_stock, delta_reserved, reason, reference_id, actor_id, created_at) VALUES (?, ?, 0, ?, 'ORDER_REACTIVATED_RESERVE', ?, ?, ?)").bind(`mov_${randomHex(8)}`, it.food_item_id, it.quantity, orderId, auth.user.id, now)
          ]);
          stmts.push(
            db.prepare("UPDATE orders SET status = 'Booked', expired_at = NULL, expires_at = ?, version = version + 1, updated_at = ? WHERE id = ? AND status = 'Expired'").bind(expiresAt, now, orderId),
            db.prepare("DELETE FROM arrival_tokens WHERE order_id = ? AND used_at IS NULL").bind(orderId),
            db.prepare("INSERT INTO arrival_tokens (id, order_id, token_hash, token_value, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?)").bind(`arr_${randomHex(8)}`, orderId, sha256(rawArr), rawArr, expiresAt, now),
            db.prepare("INSERT INTO order_events (id, order_id, from_status, to_status, actor_id, actor_role, note, created_at) VALUES (?, ?, 'Expired', 'Booked', ?, ?, 'Expired order reactivated by admin; stock re-reserved and new arrival token issued', ?)").bind(`evt_${randomHex(8)}`, orderId, auth.user.id, auth.user.role, now)
          );
          await db.batch(stmts);
          await logAudit(db, {
            actorId: auth.user.id,
            actorRole: auth.user.role,
            action: "ORDER_REACTIVATED",
            entityType: "orders",
            entityId: orderId,
            ip
          });
          const updated = await db.prepare("SELECT * FROM orders WHERE id = ?").bind(orderId).first();
          return jsonResponse({ success: true, order: await hydrateOrder(db, updated, true) });
        }
        if (action === "fulfill-items" && request.method === "POST") {
          if (!isStaff) return jsonResponse({ error: "Forbidden" }, 403);
          const body = await request.json().catch(() => ({}));
          const stages = ["Booked", "Arrived", "Preparing", "Ready", "Collected"];
          const target = String(body.targetStatus || "");
          const targetIdx = stages.indexOf(target);
          const itemIds = Array.isArray(body.itemIds) ? body.itemIds.map(String) : [];
          if (targetIdx <= 0) return jsonResponse({ error: "Invalid target fulfillment status" }, 400);
          if (itemIds.length === 0) return jsonResponse({ error: "Select at least one item to update" }, 400);
          const currentOrderStatus = String(orderRow.status);
          if (["Cancelled", "Expired"].includes(currentOrderStatus)) {
            return jsonResponse({ error: `Cannot fulfill items on a ${currentOrderStatus} order` }, 409);
          }
          if ((orderRow.payment_method === "RAZORPAY" || orderRow.payment_status === "FAILED") && orderRow.payment_status !== "PAID") {
            return jsonResponse({ error: `Cannot advance order: online payment is not confirmed (${String(orderRow.payment_status)}).` }, 409);
          }
          const hydratedBefore = await hydrateOrder(db, orderRow, false);
          const itemMap = { ...hydratedBefore.itemStatuses || {} };
          for (const it of hydratedBefore.items) {
            if (!itemMap[it.foodId]) itemMap[it.foodId] = currentOrderStatus;
          }
          const validFoodIds = new Set(hydratedBefore.items.map((i) => i.foodId));
          for (const fid of itemIds) {
            if (!validFoodIds.has(fid)) return jsonResponse({ error: `Item '${fid}' does not belong to this order` }, 400);
            const curIdx = stages.indexOf(itemMap[fid] || currentOrderStatus);
            if (curIdx > targetIdx) continue;
            if (targetIdx - curIdx > 1 && currentOrderStatus === "Booked" && target !== "Arrived") {
              return jsonResponse({ error: "Arrival must be verified before starting preparation" }, 409);
            }
            itemMap[fid] = target;
          }
          const now = Date.now();
          const stmts = [
            db.prepare("INSERT INTO order_events (id, order_id, from_status, to_status, actor_id, actor_role, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").bind(`evt_${randomHex(8)}`, orderId, currentOrderStatus, currentOrderStatus, auth.user.id, auth.user.role, JSON.stringify({ type: "ITEM_FULFILLMENT", targetStatus: target, itemIds, itemStatuses: itemMap }), now)
          ];
          const minStageIdx = Math.min(...hydratedBefore.items.map((it) => Math.max(0, stages.indexOf(itemMap[it.foodId] || currentOrderStatus))));
          const currentOrderIdx = stages.indexOf(currentOrderStatus);
          if (minStageIdx > currentOrderIdx) {
            const nextOrderStatus = stages[minStageIdx];
            if (nextOrderStatus === "Arrived") {
              stmts.push(
                db.prepare("UPDATE arrival_tokens SET used_at = COALESCE(used_at, ?), used_by = COALESCE(used_by, ?) WHERE order_id = ?").bind(now, auth.user.id, orderId),
                db.prepare("UPDATE orders SET status = 'Arrived', arrived_at = COALESCE(arrived_at, ?), version = version + 1, updated_at = ? WHERE id = ?").bind(now, now, orderId)
              );
            } else if (nextOrderStatus === "Preparing") {
              stmts.push(db.prepare("UPDATE orders SET status = 'Preparing', arrived_at = COALESCE(arrived_at, ?), preparing_at = COALESCE(preparing_at, ?), version = version + 1, updated_at = ? WHERE id = ?").bind(now, now, now, orderId));
            } else if (nextOrderStatus === "Ready") {
              stmts.push(db.prepare("UPDATE orders SET status = 'Ready', arrived_at = COALESCE(arrived_at, ?), preparing_at = COALESCE(preparing_at, ?), ready_at = COALESCE(ready_at, ?), version = version + 1, updated_at = ? WHERE id = ?").bind(now, now, now, now, orderId));
              const existingCol = await db.prepare("SELECT id FROM collection_tokens WHERE order_id = ?").bind(orderId).first();
              if (!existingCol) {
                const rawCol = `COL-${randomHex(6).toUpperCase()}`;
                const ttlMin = Math.max(1, Number(env.TOKEN_TTL_MINUTES || 15));
                stmts.push(db.prepare("INSERT INTO collection_tokens (id, order_id, token_hash, token_value, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?)").bind(`col_${randomHex(8)}`, orderId, sha256(rawCol), rawCol, now + ttlMin * 60 * 1e3, now));
              }
            } else if (nextOrderStatus === "Collected") {
              stmts.push(db.prepare("UPDATE collection_tokens SET used_at = COALESCE(used_at, ?), used_by = COALESCE(used_by, ?) WHERE order_id = ?").bind(now, auth.user.id, orderId));
              for (const it of hydratedBefore.items) {
                stmts.push(
                  db.prepare("UPDATE inventory SET stock_quantity = MAX(0, stock_quantity - ?), reserved_quantity = MAX(0, reserved_quantity - ?), version = version + 1, updated_at = ? WHERE food_item_id = ?").bind(it.quantity, it.quantity, now, it.foodId)
                );
              }
              stmts.push(db.prepare("UPDATE orders SET status = 'Collected', arrived_at = COALESCE(arrived_at, ?), preparing_at = COALESCE(preparing_at, ?), ready_at = COALESCE(ready_at, ?), collected_at = COALESCE(collected_at, ?), version = version + 1, updated_at = ? WHERE id = ?").bind(now, now, now, now, now, orderId));
            }
            stmts.push(
              db.prepare("INSERT INTO order_events (id, order_id, from_status, to_status, actor_id, actor_role, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").bind(`evt_${randomHex(8)}`, orderId, currentOrderStatus, nextOrderStatus, auth.user.id, auth.user.role, `All items marked ${nextOrderStatus} via QR scanner`, now)
            );
          }
          await db.batch(stmts);
          await logAudit(db, { actorId: auth.user.id, actorRole: auth.user.role, action: "ORDER_ITEMS_FULFILLED", entityType: "orders", entityId: orderId, details: { targetStatus: target, itemIds }, ip });
          const updated = await db.prepare("SELECT * FROM orders WHERE id = ?").bind(orderId).first();
          return jsonResponse({ success: true, order: await hydrateOrder(db, updated, ADMIN_ROLES.has(auth.user.role.toUpperCase()) || String(orderRow.user_id) === auth.user.id) });
        }
      }
      if (pathname === "/api/menu" && request.method === "POST") {
        if (!STAFF_ROLES.has(auth.user.role)) return jsonResponse({ error: "Forbidden" }, 403);
        const body = await request.json().catch(() => ({}));
        const name = String(body.name || "").trim();
        const price = Number(body.price);
        const stockQuantity = Math.max(0, Math.floor(Number(body.stockQuantity ?? 0)));
        const category = String(body.category || "Other").trim();
        if (!name || !Number.isFinite(price) || price < 0) return jsonResponse({ error: "Valid name and price required" }, 400);
        const now = Date.now();
        const id = `food_${randomHex(6)}`;
        const catSlug = category.toLowerCase().replace(/[^a-z0-9]+/g, "-");
        const catId = `cat_${catSlug}`;
        await db.batch([
          db.prepare("INSERT OR IGNORE INTO categories (id, name, slug, description, display_order, is_active, created_at, updated_at) VALUES (?, ?, ?, ?, 99, 1, ?, ?)").bind(catId, category, catSlug, `${category} items`, now, now),
          db.prepare("INSERT INTO food_items (id, item_code, name, description, price, category_id, category_name, meal_time, food_type, image_url, preparation_time, is_available, is_active, is_vegetarian, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, 'All Day', ?, ?, 10, ?, 1, ?, ?, ?)").bind(id, id.toUpperCase(), name, String(body.description || ""), price, catId, category, body.isVegetarian !== false ? "Veg" : "Non-Veg", String(body.imageUrl || ""), stockQuantity > 0 ? 1 : 0, body.isVegetarian !== false ? 1 : 0, now, now),
          db.prepare("INSERT INTO inventory (food_item_id, stock_quantity, reserved_quantity, low_stock_threshold, unit, version, updated_at) VALUES (?, ?, 0, 5, 'portions', 1, ?)").bind(id, stockQuantity, now)
        ]);
        const created = await db.prepare("SELECT f.*, i.stock_quantity, i.reserved_quantity, i.low_stock_threshold, i.unit, i.version as inv_version FROM food_items f JOIN inventory i ON i.food_item_id = f.id WHERE f.id = ?").bind(id).first();
        return jsonResponse({ item: mapFood(created) }, 201);
      }
      const stockMatch = pathname.match(/^\/api\/menu\/([^/]+)\/stock$/);
      if (stockMatch && request.method === "POST") {
        if (!STAFF_ROLES.has(auth.user.role)) return jsonResponse({ error: "Forbidden" }, 403);
        const fid = decodeURIComponent(stockMatch[1]);
        const body = await request.json().catch(() => ({}));
        const inv = await db.prepare("SELECT * FROM inventory WHERE food_item_id = ?").bind(fid).first();
        if (!inv) return jsonResponse({ error: "Inventory not found" }, 404);
        const nextStock = body.stockQuantity !== void 0 ? Math.floor(Number(body.stockQuantity)) : Number(inv.stock_quantity) + Math.floor(Number(body.delta || 0));
        if (nextStock < 0 || nextStock < Number(inv.reserved_quantity)) return jsonResponse({ error: "Invalid stock quantity" }, 409);
        const now = Date.now();
        await db.batch([
          db.prepare("UPDATE inventory SET stock_quantity = ?, version = version + 1, updated_at = ? WHERE food_item_id = ?").bind(nextStock, now, fid),
          db.prepare("UPDATE food_items SET is_available = ?, updated_at = ? WHERE id = ?").bind(nextStock - Number(inv.reserved_quantity) > 0 ? 1 : 0, now, fid)
        ]);
        const updated = await db.prepare("SELECT f.*, i.stock_quantity, i.reserved_quantity, i.low_stock_threshold, i.unit, i.version as inv_version FROM food_items f JOIN inventory i ON i.food_item_id = f.id WHERE f.id = ?").bind(fid).first();
        return jsonResponse({ item: mapFood(updated) });
      }
      if (pathname === "/api/menu/inventory/movements" && request.method === "GET") {
        if (!STAFF_ROLES.has(auth.user.role)) return jsonResponse({ error: "Forbidden" }, 403);
        const res = await db.prepare("SELECT m.*, f.name as food_name FROM inventory_movements m LEFT JOIN food_items f ON f.id = m.food_item_id ORDER BY m.created_at DESC LIMIT 100").all();
        return jsonResponse({ movements: res.results || [] });
      }
      if (pathname === "/api/admin/dashboard" && request.method === "GET") {
        if (!ADMIN_ROLES.has(auth.user.role)) return jsonResponse({ error: "Forbidden" }, 403);
        const o = await db.prepare("SELECT COUNT(*) as total, SUM(CASE WHEN status IN ('Booked','Arrived','Preparing','Ready') THEN 1 ELSE 0 END) as active, SUM(CASE WHEN status = 'Collected' THEN 1 ELSE 0 END) as completed, SUM(CASE WHEN status = 'Cancelled' THEN 1 ELSE 0 END) as cancelled, SUM(CASE WHEN status = 'Expired' THEN 1 ELSE 0 END) as expired FROM orders").first();
        const i = await db.prepare("SELECT COUNT(*) as totalItems, SUM(CASE WHEN f.is_active = 1 AND (i.stock_quantity - i.reserved_quantity) > 0 THEN 1 ELSE 0 END) as availableItems, SUM(CASE WHEN (i.stock_quantity - i.reserved_quantity) <= 0 THEN 1 ELSE 0 END) as outOfStockItems, SUM(CASE WHEN (i.stock_quantity - i.reserved_quantity) > 0 AND (i.stock_quantity - i.reserved_quantity) <= i.low_stock_threshold THEN 1 ELSE 0 END) as lowStockItems FROM food_items f JOIN inventory i ON i.food_item_id = f.id").first();
        const u = await db.prepare("SELECT COUNT(*) as total, SUM(CASE WHEN role_name IN ('STUDENT','FACULTY') THEN 1 ELSE 0 END) as customers, SUM(CASE WHEN role_name IN ('STAFF','KITCHEN_STAFF','COUNTER_STAFF','CANTEEN_MANAGER','ADMIN') THEN 1 ELSE 0 END) as staff FROM users").first();
        return jsonResponse({
          orders: { total: Number(o?.total || 0), active: Number(o?.active || 0), completed: Number(o?.completed || 0), cancelled: Number(o?.cancelled || 0), expired: Number(o?.expired || 0) },
          inventory: { totalItems: Number(i?.totalItems || 0), availableItems: Number(i?.availableItems || 0), outOfStockItems: Number(i?.outOfStockItems || 0), lowStockItems: Number(i?.lowStockItems || 0) },
          users: { total: Number(u?.total || 0), customers: Number(u?.customers || 0), staff: Number(u?.staff || 0) },
          integrations: { payment: paymentStatus(env) }
        });
      }
      if (pathname === "/api/admin/audit-logs" && request.method === "GET") {
        if (!ADMIN_ROLES.has(auth.user.role)) return jsonResponse({ error: "Forbidden" }, 403);
        const res = await db.prepare("SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 100").all();
        return jsonResponse({ logs: (res.results || []).map((r) => ({ ...r, details: r.details_json ? JSON.parse(String(r.details_json)) : null })) });
      }
      if (pathname === "/api/users" && request.method === "GET") {
        if (!ADMIN_ROLES.has(auth.user.role)) return jsonResponse({ error: "Forbidden" }, 403);
        const res = await db.prepare("SELECT id, name, email, role_name as role, student_id as studentId, employee_id as employeeId, department, phone_number as phoneNumber, status, last_login_at as lastLoginAt, created_at as createdAt, updated_at as updatedAt FROM users ORDER BY created_at DESC").all();
        return jsonResponse({ users: res.results || [] });
      }
      if (pathname === "/api/users" && request.method === "POST") {
        if (!ADMIN_ROLES.has(auth.user.role)) return jsonResponse({ error: "Forbidden" }, 403);
        const body = await request.json().catch(() => ({}));
        const cleanName = String(body.name || "").trim();
        const cleanEmail = String(body.email || "").trim().toLowerCase();
        const password = String(body.password || "");
        const targetRole = String(body.role || "STAFF").toUpperCase();
        const allowedRoles = /* @__PURE__ */ new Set(["STUDENT", "FACULTY", "STAFF", "KITCHEN_STAFF", "CANTEEN_MANAGER", "ADMIN"]);
        if (!cleanName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
          return jsonResponse({ error: "Valid name and email are required" }, 400);
        }
        if (password.length < 8) {
          return jsonResponse({ error: "Password must be at least 8 characters" }, 400);
        }
        if (!allowedRoles.has(targetRole)) {
          return jsonResponse({ error: "Invalid role specified" }, 400);
        }
        const existing = await db.prepare("SELECT id FROM users WHERE email = ?").bind(cleanEmail).first();
        if (existing) {
          return jsonResponse({ error: "A user with this email already exists" }, 409);
        }
        const roleRow = await db.prepare("SELECT id FROM roles WHERE name = ?").bind(targetRole).first();
        if (!roleRow) {
          return jsonResponse({ error: "Role does not exist" }, 400);
        }
        const now = Date.now();
        const id = `usr_${randomHex(8)}`;
        await db.prepare(
          `INSERT INTO users (id, name, email, password_hash, role_id, role_name, student_id, employee_id, department, phone_number, status, failed_login_attempts, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE', 0, ?, ?)`
        ).bind(
          id,
          cleanName,
          cleanEmail,
          hashPassword(password),
          roleRow.id,
          targetRole,
          body.studentId || null,
          body.employeeId || null,
          body.department || null,
          body.phoneNumber || null,
          now,
          now
        ).run();
        await logAudit(db, {
          actorId: auth.user.id,
          actorRole: auth.user.role,
          action: "ADMIN_USER_CREATED",
          entityType: "users",
          entityId: id,
          details: { email: cleanEmail, role: targetRole },
          ip
        });
        const created = await db.prepare("SELECT id, name, email, role_name as role, student_id as studentId, employee_id as employeeId, department, phone_number as phoneNumber, status, created_at as createdAt, updated_at as updatedAt FROM users WHERE id = ?").bind(id).first();
        return jsonResponse({ user: created }, 201);
      }
      const userStatusMatch = pathname.match(/^\/api\/users\/([^/]+)\/status$/);
      if (userStatusMatch && request.method === "PATCH") {
        if (!ADMIN_ROLES.has(auth.user.role)) return jsonResponse({ error: "Forbidden" }, 403);
        const targetId = decodeURIComponent(userStatusMatch[1]);
        const body = await request.json().catch(() => ({}));
        const nextStatus = String(body.status || "").toUpperCase();
        if (!["ACTIVE", "SUSPENDED", "INACTIVE"].includes(nextStatus)) {
          return jsonResponse({ error: "Invalid status" }, 400);
        }
        const now = Date.now();
        const upd = await db.prepare("UPDATE users SET status = ?, updated_at = ? WHERE id = ?").bind(nextStatus, now, targetId).run();
        if ((upd.meta?.changes || 0) === 0) return jsonResponse({ error: "User not found" }, 404);
        await logAudit(db, {
          actorId: auth.user.id,
          actorRole: auth.user.role,
          action: "ADMIN_USER_STATUS_UPDATED",
          entityType: "users",
          entityId: targetId,
          details: { status: nextStatus },
          ip
        });
        return jsonResponse({ success: true });
      }
      const userItemMatch = pathname.match(/^\/api\/users\/([^/]+)$/);
      if (userItemMatch && request.method === "PATCH") {
        if (!ADMIN_ROLES.has(auth.user.role)) return jsonResponse({ error: "Forbidden" }, 403);
        const targetId = decodeURIComponent(userItemMatch[1]);
        const body = await request.json().catch(() => ({}));
        const cleanName = body.name !== void 0 ? String(body.name).trim() : void 0;
        const cleanEmail = body.email !== void 0 ? String(body.email).trim().toLowerCase() : void 0;
        const targetRole = body.role !== void 0 ? String(body.role).toUpperCase() : void 0;
        const targetStatus = body.status !== void 0 ? String(body.status).toUpperCase() : void 0;
        const allowedRoles = /* @__PURE__ */ new Set(["STUDENT", "FACULTY", "STAFF", "KITCHEN_STAFF", "CANTEEN_MANAGER", "ADMIN"]);
        if (cleanName !== void 0 && cleanName.length < 2) return jsonResponse({ error: "Name must be at least 2 characters" }, 400);
        if (cleanEmail !== void 0 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) return jsonResponse({ error: "Valid email is required" }, 400);
        if (targetRole !== void 0 && !allowedRoles.has(targetRole)) return jsonResponse({ error: "Invalid role specified" }, 400);
        if (targetStatus !== void 0 && !["ACTIVE", "SUSPENDED", "INACTIVE"].includes(targetStatus)) return jsonResponse({ error: "Invalid status" }, 400);
        if (body.password && String(body.password).length < 8) return jsonResponse({ error: "Password must be at least 8 characters" }, 400);
        if (targetId === auth.user.id && targetStatus && targetStatus !== "ACTIVE") {
          return jsonResponse({ error: "You cannot suspend your own active admin account" }, 400);
        }
        const existing = await db.prepare("SELECT * FROM users WHERE id = ?").bind(targetId).first();
        if (!existing) return jsonResponse({ error: "User not found" }, 404);
        if (cleanEmail && cleanEmail !== String(existing.email).toLowerCase()) {
          const dup = await db.prepare("SELECT id FROM users WHERE email = ? AND id != ?").bind(cleanEmail, targetId).first();
          if (dup) return jsonResponse({ error: "Another user with this email already exists" }, 409);
        }
        let roleId = String(existing.role_id);
        const nextRole = targetRole || String(existing.role_name);
        if (targetRole && targetRole !== String(existing.role_name)) {
          const roleRow = await db.prepare("SELECT id FROM roles WHERE name = ?").bind(targetRole).first();
          if (!roleRow) return jsonResponse({ error: "Role does not exist" }, 400);
          roleId = roleRow.id;
        }
        const now = Date.now();
        const nextStatus = targetStatus || String(existing.status);
        const stmts = [
          db.prepare(
            `UPDATE users SET name = ?, email = ?, role_id = ?, role_name = ?, student_id = ?, employee_id = ?, department = ?, phone_number = ?, status = ?, updated_at = ? WHERE id = ?`
          ).bind(
            cleanName ?? String(existing.name),
            cleanEmail ?? String(existing.email),
            roleId,
            nextRole,
            body.studentId !== void 0 ? body.studentId || null : existing.student_id,
            body.employeeId !== void 0 ? body.employeeId || null : existing.employee_id,
            body.department !== void 0 ? body.department || null : existing.department,
            body.phoneNumber !== void 0 ? body.phoneNumber || null : existing.phone_number,
            nextStatus,
            now,
            targetId
          )
        ];
        if (body.password && String(body.password).length >= 8) {
          stmts.push(db.prepare("UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?").bind(hashPassword(String(body.password)), now, targetId));
        }
        if (nextStatus !== "ACTIVE") {
          stmts.push(db.prepare("UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL").bind(now, targetId));
        }
        await db.batch(stmts);
        await logAudit(db, {
          actorId: auth.user.id,
          actorRole: auth.user.role,
          action: "ADMIN_USER_UPDATED",
          entityType: "users",
          entityId: targetId,
          details: { role: nextRole, status: nextStatus },
          ip
        });
        const updated = await db.prepare("SELECT id, name, email, role_name as role, student_id as studentId, employee_id as employeeId, department, phone_number as phoneNumber, status, last_login_at as lastLoginAt, created_at as createdAt, updated_at as updatedAt FROM users WHERE id = ?").bind(targetId).first();
        return jsonResponse({ user: updated });
      }
      if (userItemMatch && request.method === "DELETE") {
        if (!ADMIN_ROLES.has(auth.user.role)) return jsonResponse({ error: "Forbidden" }, 403);
        const targetId = decodeURIComponent(userItemMatch[1]);
        if (targetId === auth.user.id) return jsonResponse({ error: "You cannot delete your own active admin account" }, 400);
        const orderCount = await db.prepare("SELECT COUNT(*) as cnt FROM orders WHERE user_id = ?").bind(targetId).first();
        if ((orderCount?.cnt || 0) > 0) {
          return jsonResponse({ error: "Cannot delete user with existing orders; suspend account instead." }, 409);
        }
        const del = await db.prepare("DELETE FROM users WHERE id = ?").bind(targetId).run();
        if ((del.meta?.changes || 0) === 0) return jsonResponse({ error: "User not found" }, 404);
        await logAudit(db, {
          actorId: auth.user.id,
          actorRole: auth.user.role,
          action: "ADMIN_USER_DELETED",
          entityType: "users",
          entityId: targetId,
          ip
        });
        return jsonResponse({ success: true });
      }
      return jsonResponse({ error: "API endpoint not found" }, 404);
    } catch (err) {
      return jsonResponse({ error: err?.message || "Internal Server Error" }, 500);
    }
  }
};
export {
  index_default as default
};
//# sourceMappingURL=index.js.map
