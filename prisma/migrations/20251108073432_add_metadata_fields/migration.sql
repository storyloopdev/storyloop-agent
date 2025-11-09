-- AlterTable
ALTER TABLE "ADOConfiguration" ADD COLUMN     "metadataFields" TEXT[] DEFAULT ARRAY[]::TEXT[];
