-- Bonnets: a different price for each size
ALTER TABLE "Product" ADD COLUMN "sizePrices" JSONB;
