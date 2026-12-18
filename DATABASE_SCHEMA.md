# Crave Canteen — Database Schema (`node:sqlite`)

**Engine:** SQLite (`node:sqlite` `DatabaseSync`), WAL mode, `PRAGMA foreign_keys = ON`.  
**Default Path:** `database/cravecanteen.db` (override via `DATABASE_PATH`).

## Entities

1. **`roles`**: `id` (PK), `name` (UNIQUE), `description`, `created_at`
2. **`users`**: `id` (PK), `name`, `email` (UNIQUE NOCASE), `password_hash` (`salt:scrypt_hex`), `role_id` (FK → `roles`), `role_name`, `student_id`, `employee_id`, `department`, `phone_number`, `status` (`ACTIVE|SUSPENDED|INACTIVE|PENDING`), `failed_login_attempts`, `locked_until`, `last_login_at`, `created_at`, `updated_at`
3. **`sessions`**: `id` (PK), `token_hash` (UNIQUE SHA-256), `user_id` (FK → `users`), `csrf_token`, `expires_at`, `revoked_at`, `ip_address`, `user_agent`, `created_at`
4. **`categories`**: `id` (PK), `name` (UNIQUE NOCASE), `slug` (UNIQUE), `description`, `display_order`, `is_active`, `created_at`, `updated_at`
5. **`food_items`**: `id` (PK), `item_code` (UNIQUE), `name`, `description`, `price` (`CHECK >= 0`), `category_id` (FK → `categories`), `category_name`, `meal_time`, `food_type`, `image_url`, `preparation_time`, `is_available`, `is_active`, `is_vegetarian`, `created_at`, `updated_at`
6. **`inventory`**: `food_item_id` (PK, FK → `food_items`), `stock_quantity` (`CHECK >= 0`), `reserved_quantity` (`CHECK >= 0`), `low_stock_threshold` (`CHECK >= 0`), `unit`, `version`, `updated_at`, `CHECK (reserved_quantity <= stock_quantity)`
7. **`inventory_movements`**: `id` (PK), `food_item_id` (FK → `food_items`), `delta_stock`, `delta_reserved`, `reason`, `reference_id`, `actor_id`, `created_at`
8. **`orders`**: `id` (PK), `short_code` (UNIQUE), `user_id` (FK → `users`), `user_name`, `user_email`, `status` (`Booked|Arrived|Preparing|Ready|Collected|Cancelled|Expired`), `total_amount` (`CHECK >= 0`), `payment_status`, `payment_method`, `payment_provider_ref`, `pickup_time_slot`, `pickup_location`, `cancellation_reason`, `version`, `created_at`, `arrived_at`, `preparing_at`, `ready_at`, `collected_at`, `cancelled_at`, `expired_at`, `expires_at`, `updated_at`
9. **`order_items`**: `id` (PK), `order_id` (FK → `orders`), `food_item_id` (FK → `food_items`), `item_name`, `unit_price`, `quantity` (`CHECK > 0`), `line_total`
10. **`arrival_tokens`**: `id` (PK), `order_id` (UNIQUE FK → `orders`), `token_hash` (UNIQUE SHA-256), `token_value`, `expires_at`, `used_at`, `used_by` (FK → `users`), `created_at`
11. **`collection_tokens`**: `id` (PK), `order_id` (UNIQUE FK → `orders`), `token_hash` (UNIQUE SHA-256), `token_value`, `expires_at`, `used_at`, `used_by` (FK → `users`), `created_at`
12. **`order_events`**: `id` (PK), `order_id` (FK → `orders`), `from_status`, `to_status`, `actor_id`, `actor_role`, `note`, `created_at`
13. **`idempotency_requests`**: `id` (PK), `idempotency_key`, `user_id`, `endpoint`, `payload_hash`, `status_code`, `response_json`, `created_at`, `UNIQUE(idempotency_key, user_id, endpoint)`
14. **`audit_logs`**: `id` (PK), `actor_id`, `actor_role`, `action`, `entity_type`, `entity_id`, `details_json`, `ip_address`, `created_at`
