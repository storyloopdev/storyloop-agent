-- CreateEnum
CREATE TYPE "Field" AS ENUM ('TITLE', 'DESCRIPTION', 'ACCEPTANCE_CRITERIA');

-- CreateEnum
CREATE TYPE "VoteResolution" AS ENUM ('YES', 'NO');

-- CreateEnum
CREATE TYPE "CandidateStatus" AS ENUM ('PENDING', 'ACCEPTED', 'NEEDS_REVISION');

-- CreateTable
CREATE TABLE "Candidate" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "field" "Field" NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "acceptanceCriteria" TEXT NOT NULL,
    "context" JSONB,
    "status" "CandidateStatus" NOT NULL DEFAULT 'PENDING',
    "isSuggestion" BOOLEAN NOT NULL DEFAULT false,
    "clarityScore" DOUBLE PRECISION DEFAULT 0,
    "adoWorkItemId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Candidate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Vote" (
    "id" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,
    "resolution" "VoteResolution" NOT NULL,
    "reviewerId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Vote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ADOConfiguration" (
    "id" TEXT NOT NULL,
    "organization" TEXT NOT NULL,
    "project" TEXT NOT NULL,
    "team" TEXT,
    "lastSyncAt" TIMESTAMP(3),
    "lastSyncItemCount" INTEGER,
    "setupComplete" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ADOConfiguration_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Candidate_slug_key" ON "Candidate"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Candidate_adoWorkItemId_key" ON "Candidate"("adoWorkItemId");

-- CreateIndex
CREATE INDEX "Candidate_adoWorkItemId_idx" ON "Candidate"("adoWorkItemId");

-- CreateIndex
CREATE INDEX "Candidate_status_updatedAt_idx" ON "Candidate"("status", "updatedAt");

-- CreateIndex
CREATE UNIQUE INDEX "ADOConfiguration_organization_project_key" ON "ADOConfiguration"("organization", "project");

-- AddForeignKey
ALTER TABLE "Vote" ADD CONSTRAINT "Vote_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "Candidate"("id") ON DELETE CASCADE ON UPDATE CASCADE;
