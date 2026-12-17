BEGIN;

ALTER TABLE "categories" ADD COLUMN "color" TEXT NOT NULL DEFAULT '#3B82F6';

-- Preserve the palette previously associated with each category icon.
WITH palette(icon, color) AS (
    VALUES ('CreditCard', '#6366F1'), ('Heart', '#EC4899'),
           ('DollarSign', '#14B8A6'), ('Apple', '#8B5CF6'),
           ('ShoppingCart', '#06B6D4'), ('Zap', '#F59E0B'),
           ('Bike', '#F59E0B'), ('Car', '#6366F1')
)
UPDATE "categories" AS category
SET "color" = palette.color
FROM palette
WHERE category."icon" = palette.icon;

COMMIT;
