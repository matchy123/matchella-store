-- CreateEnum
CREATE TYPE "HomeRow" AS ENUM ('NEW_IN', 'BEST_SELLERS');

-- CreateTable
CREATE TABLE "HomePick" (
    "id" TEXT NOT NULL,
    "row" "HomeRow" NOT NULL,
    "position" INTEGER NOT NULL,
    "productId" TEXT NOT NULL,

    CONSTRAINT "HomePick_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CategoryCardPhoto" (
    "card" TEXT NOT NULL,
    "url" TEXT NOT NULL,

    CONSTRAINT "CategoryCardPhoto_pkey" PRIMARY KEY ("card")
);

-- CreateIndex
CREATE UNIQUE INDEX "HomePick_row_productId_key" ON "HomePick"("row", "productId");

-- AddForeignKey
ALTER TABLE "HomePick" ADD CONSTRAINT "HomePick_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

