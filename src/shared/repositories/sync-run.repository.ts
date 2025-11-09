import type { SyncRun, SyncStatus } from '@prisma/client'
import { Prisma } from '@prisma/client'

import { BaseRepository } from './base.repository'

export interface SyncRunRecord {
  id: string
  configurationId: string
  status: SyncStatus
  scope: string
  fetched: number
  imported: number
  updated: number
  skipped: number
  error: string | null
  details: Prisma.JsonValue | null
  startedAt: Date
  finishedAt: Date | null
  durationMs: number | null
}

export class SyncRunRepository extends BaseRepository {
  async startRun(configurationId: string, scope: string): Promise<SyncRunRecord> {
    return this.execute(async () => {
      const run = await this.prisma!.syncRun.create({
        data: {
          configurationId,
          scope,
          status: 'RUNNING',
          startedAt: new Date(),
        },
      })

      return this.toRecord(run)
    })
  }

  async completeRun(runId: string, data: {
    fetched: number
    imported: number
    updated: number
    skipped: number
    details?: Prisma.JsonValue
  }): Promise<SyncRunRecord> {
    return this.execute(async () => {
      const current = await this.prisma!.syncRun.findUnique({ where: { id: runId } })
      if (!current) {
        throw new Error(`Sync run ${runId} not found`)
      }

      const finishedAt = new Date()
      const durationMs = finishedAt.getTime() - current.startedAt.getTime()

      const run = await this.prisma!.syncRun.update({
        where: { id: runId },
        data: {
          status: 'SUCCESS',
          fetched: data.fetched,
          imported: data.imported,
          updated: data.updated,
          skipped: data.skipped,
          details: data.details ?? Prisma.JsonNull,
          finishedAt,
          durationMs,
        },
      })

      return this.toRecord(run)
    })
  }

  async failRun(runId: string, error: string, details?: Prisma.JsonValue): Promise<SyncRunRecord> {
    return this.execute(async () => {
      const current = await this.prisma!.syncRun.findUnique({ where: { id: runId } })
      if (!current) {
        throw new Error(`Sync run ${runId} not found`)
      }

      const finishedAt = new Date()
      const durationMs = finishedAt.getTime() - current.startedAt.getTime()

      const run = await this.prisma!.syncRun.update({
        where: { id: runId },
        data: {
          status: 'FAILED',
          error,
          details: details ?? Prisma.JsonNull,
          finishedAt,
          durationMs,
        },
      })

      return this.toRecord(run)
    })
  }

  async findRecentByConfiguration(configurationId: string, limit = 10): Promise<SyncRunRecord[]> {
    return this.execute(async () => {
      const runs = await this.prisma!.syncRun.findMany({
        where: { configurationId },
        orderBy: { startedAt: 'desc' },
        take: limit,
      })

      return runs.map((run) => this.toRecord(run))
    })
  }

  private toRecord(run: SyncRun): SyncRunRecord {
    return {
      id: run.id,
      configurationId: run.configurationId,
      status: run.status,
      scope: run.scope,
      fetched: run.fetched,
      imported: run.imported,
      updated: run.updated,
      skipped: run.skipped,
      error: run.error ?? null,
      details: run.details ?? null,
      startedAt: run.startedAt,
      finishedAt: run.finishedAt,
      durationMs: run.durationMs,
    }
  }
}

export const syncRunRepository = new SyncRunRepository()
