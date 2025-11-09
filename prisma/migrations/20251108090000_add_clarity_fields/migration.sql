-- AlterTable
ALTER TABLE "Candidate"
ADD COLUMN     "clarityHash" TEXT,
ADD COLUMN     "clarityReport" JSONB,
ADD COLUMN     "clarityUpdatedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "ADOConfiguration"
ADD COLUMN     "clarityEndpoint" TEXT,
ADD COLUMN     "clarityDeployment" TEXT,
ADD COLUMN     "clarityApiKeyEncrypted" TEXT,
ADD COLUMN     "clarityRules" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "clarityUpdatedAt" TIMESTAMP(3);

