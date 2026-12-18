import { getDb, runTransaction } from '../../db/database';
import { generateRandomHex } from '../../utils/crypto';
import { AuditService } from '../audit/audit.service';

export interface MenuItemDTO {
  id: string;
  itemCode: string | null;
  name: string;
  description: string;
  price: number;
  categoryId: string | null;
  category: string;
  mealTime: string;
  foodType: string;
  image: string;
  imageUrl: string;
  preparationTime: number;
  isAvailable: boolean;
  isActive: boolean;
  isVegetarian: boolean;
  stockQuantity: number;
  reservedQuantity: number;
  availableQuantity: number;
  lowStockThreshold: number;
  unit: string;
  version: number;
  updatedAt: number;
}

function mapFoodRow(row: Record<string, unknown>): MenuItemDTO {
  const stockQuantity = Number(row.stock_quantity ?? 0);
  const reservedQuantity = Number(row.reserved_quantity ?? 0);
  const availableQuantity = Math.max(0, stockQuantity - reservedQuantity);
  const isAvailable = Boolean(row.is_available) && Boolean(row.is_active) && availableQuantity > 0;
  return {
    id: String(row.id),
    itemCode: row.item_code ? String(row.item_code) : null,
    name: String(row.name),
    description: String(row.description || ''),
    price: Number(row.price),
    categoryId: row.category_id ? String(row.category_id) : null,
    category: String(row.category_name),
    mealTime: String(row.meal_time || 'All Day'),
    foodType: String(row.food_type || 'Veg'),
    image: String(row.image_url || ''),
    imageUrl: String(row.image_url || ''),
    preparationTime: Number(row.preparation_time ?? 10),
    isAvailable,
    isActive: Boolean(row.is_active),
    isVegetarian: Boolean(row.is_vegetarian),
    stockQuantity,
    reservedQuantity,
    availableQuantity,
    lowStockThreshold: Number(row.low_stock_threshold ?? 5),
    unit: String(row.unit || 'portions'),
    version: Number(row.inv_version ?? 1),
    updatedAt: Number(row.updated_at),
  };
}

export class MenuService {
  static listMenu(includeInactive = false): MenuItemDTO[] {
    const db = getDb();
    const whereClause = includeInactive ? '' : 'WHERE f.is_active = 1';
    const rows = db.prepare(`
      SELECT f.*, i.stock_quantity, i.reserved_quantity, i.low_stock_threshold, i.unit, i.version as inv_version
      FROM food_items f
      JOIN inventory i ON i.food_item_id = f.id
      ${whereClause}
      ORDER BY f.category_name ASC, f.name ASC
    `).all() as Array<Record<string, unknown>>;

    return rows.map(mapFoodRow);
  }

  static getFoodItem(id: string): MenuItemDTO | null {
    const db = getDb();
    const row = db.prepare(`
      SELECT f.*, i.stock_quantity, i.reserved_quantity, i.low_stock_threshold, i.unit, i.version as inv_version
      FROM food_items f
      JOIN inventory i ON i.food_item_id = f.id
      WHERE f.id = ?
    `).get(id) as Record<string, unknown> | undefined;
    return row ? mapFoodRow(row) : null;
  }

  static createFoodItem(
    input: {
      name: string;
      description?: string;
      price: number;
      category: string;
      mealTime?: string;
      foodType?: string;
      imageUrl?: string;
      preparationTime?: number;
      stockQuantity: number;
      lowStockThreshold?: number;
      unit?: string;
      isVegetarian?: boolean;
    },
    actor: { id: string; role: string },
    ipAddress?: string
  ): MenuItemDTO {
    const name = (input.name || '').trim();
    const price = Number(input.price);
    const stockQuantity = Math.floor(Number(input.stockQuantity ?? 0));
    const category = (input.category || 'Other').trim();

    if (!name || name.length < 2) {
      throw Object.assign(new Error('Food item name is required'), { statusCode: 400 });
    }
    if (!Number.isFinite(price) || price < 0) {
      throw Object.assign(new Error('Price must be a non-negative number'), { statusCode: 400 });
    }
    if (!Number.isFinite(stockQuantity) || stockQuantity < 0) {
      throw Object.assign(new Error('Stock quantity must be a non-negative integer'), { statusCode: 400 });
    }

    const created = runTransaction((db) => {
      const now = Date.now();
      const id = `food_${generateRandomHex(6)}`;
      const catSlug = category.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const catId = `cat_${catSlug}`;

      db.prepare(`
        INSERT OR IGNORE INTO categories (id, name, slug, description, display_order, is_active, created_at, updated_at)
        VALUES (?, ?, ?, ?, 99, 1, ?, ?)
      `).run(catId, category, catSlug, `${category} items`, now, now);

      db.prepare(`
        INSERT INTO food_items (
          id, item_code, name, description, price, category_id, category_name,
          meal_time, food_type, image_url, preparation_time, is_available, is_active,
          is_vegetarian, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)
      `).run(
        id,
        id.toUpperCase(),
        name,
        (input.description || '').trim(),
        price,
        catId,
        category,
        input.mealTime || 'All Day',
        input.foodType || (input.isVegetarian !== false ? 'Veg' : 'Non-Veg'),
        (input.imageUrl || '').trim(),
        Math.max(1, Math.floor(Number(input.preparationTime || 10))),
        stockQuantity > 0 ? 1 : 0,
        input.isVegetarian !== false ? 1 : 0,
        now,
        now
      );

      db.prepare(`
        INSERT INTO inventory (food_item_id, stock_quantity, reserved_quantity, low_stock_threshold, unit, version, updated_at)
        VALUES (?, ?, 0, ?, ?, 1, ?)
      `).run(id, stockQuantity, Math.max(0, Math.floor(Number(input.lowStockThreshold ?? 5))), input.unit || 'portions', now);

      if (stockQuantity > 0) {
        db.prepare(`
          INSERT INTO inventory_movements (id, food_item_id, delta_stock, delta_reserved, reason, reference_id, actor_id, created_at)
          VALUES (?, ?, ?, 0, 'INITIAL_STOCK', ?, ?, ?)
        `).run(`mov_${generateRandomHex(8)}`, id, stockQuantity, id, actor.id, now);
      }

      return this.getFoodItem(id)!;
    });

    AuditService.log({
      actorId: actor.id,
      actorRole: actor.role,
      action: 'MENU_ITEM_CREATED',
      entityType: 'food_items',
      entityId: created.id,
      details: { name: created.name, price: created.price, stockQuantity: created.stockQuantity },
      ipAddress,
    });

    return created;
  }

  static updateFoodItem(
    id: string,
    input: Partial<{
      name: string;
      description: string;
      price: number;
      category: string;
      imageUrl: string;
      preparationTime: number;
      isAvailable: boolean;
      isActive: boolean;
      isVegetarian: boolean;
    }>,
    actor: { id: string; role: string },
    ipAddress?: string
  ): MenuItemDTO {
    const updated = runTransaction((db) => {
      const existing = db.prepare('SELECT * FROM food_items WHERE id = ?').get(id) as Record<string, unknown> | undefined;
      if (!existing) {
        throw Object.assign(new Error('Food item not found'), { statusCode: 404 });
      }

      const now = Date.now();
      const name = input.name !== undefined ? input.name.trim() : String(existing.name);
      const price = input.price !== undefined ? Number(input.price) : Number(existing.price);
      if (!name) throw Object.assign(new Error('Name cannot be empty'), { statusCode: 400 });
      if (!Number.isFinite(price) || price < 0) throw Object.assign(new Error('Invalid price'), { statusCode: 400 });

      let categoryId = existing.category_id ? String(existing.category_id) : null;
      let categoryName = String(existing.category_name);
      if (input.category && input.category.trim()) {
        categoryName = input.category.trim();
        const catSlug = categoryName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
        categoryId = `cat_${catSlug}`;
        db.prepare(`
          INSERT OR IGNORE INTO categories (id, name, slug, description, display_order, is_active, created_at, updated_at)
          VALUES (?, ?, ?, ?, 99, 1, ?, ?)
        `).run(categoryId, categoryName, catSlug, `${categoryName} items`, now, now);
      }

      db.prepare(`
        UPDATE food_items
        SET name = ?, description = ?, price = ?, category_id = ?, category_name = ?,
            image_url = ?, preparation_time = ?, is_available = ?, is_active = ?,
            is_vegetarian = ?, updated_at = ?
        WHERE id = ?
      `).run(
        name,
        input.description !== undefined ? input.description.trim() : String(existing.description || ''),
        price,
        categoryId,
        categoryName,
        input.imageUrl !== undefined ? input.imageUrl.trim() : String(existing.image_url || ''),
        input.preparationTime !== undefined ? Math.max(1, Math.floor(Number(input.preparationTime))) : Number(existing.preparation_time),
        input.isAvailable !== undefined ? (input.isAvailable ? 1 : 0) : Number(existing.is_available),
        input.isActive !== undefined ? (input.isActive ? 1 : 0) : Number(existing.is_active),
        input.isVegetarian !== undefined ? (input.isVegetarian ? 1 : 0) : Number(existing.is_vegetarian),
        now,
        id
      );

      return this.getFoodItem(id)!;
    });

    AuditService.log({
      actorId: actor.id,
      actorRole: actor.role,
      action: 'MENU_ITEM_UPDATED',
      entityType: 'food_items',
      entityId: id,
      details: input as Record<string, unknown>,
      ipAddress,
    });

    return updated;
  }

  static adjustStock(
    foodItemId: string,
    input: { stockQuantity?: number; delta?: number; lowStockThreshold?: number; expectedVersion?: number; reason?: string },
    actor: { id: string; role: string },
    ipAddress?: string
  ): MenuItemDTO {
    const updated = runTransaction((db) => {
      const inv = db.prepare('SELECT * FROM inventory WHERE food_item_id = ?').get(foodItemId) as Record<string, unknown> | undefined;
      if (!inv) {
        throw Object.assign(new Error('Inventory record not found'), { statusCode: 404 });
      }

      const currentVersion = Number(inv.version);
      if (input.expectedVersion !== undefined && Number(input.expectedVersion) !== currentVersion) {
        throw Object.assign(new Error('Inventory version conflict. Please refresh and retry.'), { statusCode: 409 });
      }

      const currentStock = Number(inv.stock_quantity);
      const reserved = Number(inv.reserved_quantity);
      let nextStock = currentStock;

      if (input.stockQuantity !== undefined) {
        nextStock = Math.floor(Number(input.stockQuantity));
      } else if (input.delta !== undefined) {
        nextStock = currentStock + Math.floor(Number(input.delta));
      }

      if (!Number.isFinite(nextStock) || nextStock < 0) {
        throw Object.assign(new Error('Stock quantity cannot be negative'), { statusCode: 400 });
      }
      if (nextStock < reserved) {
        throw Object.assign(
          new Error(`Cannot set stock (${nextStock}) below currently reserved quantity (${reserved})`),
          { statusCode: 409 }
        );
      }

      const now = Date.now();
      const nextThreshold = input.lowStockThreshold !== undefined
        ? Math.max(0, Math.floor(Number(input.lowStockThreshold)))
        : Number(inv.low_stock_threshold);

      const res = db.prepare(`
        UPDATE inventory
        SET stock_quantity = ?, low_stock_threshold = ?, version = version + 1, updated_at = ?
        WHERE food_item_id = ? AND version = ?
      `).run(nextStock, nextThreshold, now, foodItemId, currentVersion);

      if (res.changes === 0) {
        throw Object.assign(new Error('Concurrent inventory update detected'), { statusCode: 409 });
      }

      const deltaStock = nextStock - currentStock;
      if (deltaStock !== 0) {
        db.prepare(`
          INSERT INTO inventory_movements (id, food_item_id, delta_stock, delta_reserved, reason, reference_id, actor_id, created_at)
          VALUES (?, ?, ?, 0, ?, ?, ?, ?)
        `).run(
          `mov_${generateRandomHex(8)}`,
          foodItemId,
          deltaStock,
          (input.reason || 'MANUAL_STOCK_ADJUSTMENT').trim(),
          foodItemId,
          actor.id,
          now
        );
      }

      db.prepare('UPDATE food_items SET is_available = ?, updated_at = ? WHERE id = ?').run(
        nextStock - reserved > 0 ? 1 : 0,
        now,
        foodItemId
      );

      return this.getFoodItem(foodItemId)!;
    });

    AuditService.log({
      actorId: actor.id,
      actorRole: actor.role,
      action: 'INVENTORY_ADJUSTED',
      entityType: 'inventory',
      entityId: foodItemId,
      details: { stockQuantity: updated.stockQuantity, reason: input.reason || 'MANUAL_STOCK_ADJUSTMENT' },
      ipAddress,
    });

    return updated;
  }

  static listCategories(): Array<Record<string, unknown>> {
    const db = getDb();
    return db.prepare('SELECT * FROM categories ORDER BY display_order ASC, name ASC').all() as Array<Record<string, unknown>>;
  }

  static createCategory(input: { name: string; description?: string }, actor: { id: string; role: string }, ipAddress?: string) {
    const name = (input.name || '').trim();
    if (!name) throw Object.assign(new Error('Category name is required'), { statusCode: 400 });
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const id = `cat_${slug}`;
    const now = Date.now();
    const db = getDb();

    const existing = db.prepare('SELECT id FROM categories WHERE id = ? OR name = ?').get(id, name);
    if (existing) throw Object.assign(new Error('Category already exists'), { statusCode: 409 });

    db.prepare(`
      INSERT INTO categories (id, name, slug, description, display_order, is_active, created_at, updated_at)
      VALUES (?, ?, ?, ?, 50, 1, ?, ?)
    `).run(id, name, slug, (input.description || '').trim(), now, now);

    AuditService.log({
      actorId: actor.id,
      actorRole: actor.role,
      action: 'CATEGORY_CREATED',
      entityType: 'categories',
      entityId: id,
      details: { name },
      ipAddress,
    });

    return db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
  }

  static listInventoryMovements(limit = 100): Array<Record<string, unknown>> {
    const db = getDb();
    return db.prepare(`
      SELECT m.*, f.name as food_name
      FROM inventory_movements m
      LEFT JOIN food_items f ON f.id = m.food_item_id
      ORDER BY m.created_at DESC
      LIMIT ?
    `).all(Math.min(Math.max(1, limit), 500)) as Array<Record<string, unknown>>;
  }
}
