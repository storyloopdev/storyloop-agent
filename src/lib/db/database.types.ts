/**
 * Supabase Database Types
 * Generated from Supabase schema
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string
          email: string
          created_at: string
          updated_at: string
          raw_user_meta_data: Json
        }
        Insert: {
          id?: string
          email: string
          created_at?: string
          updated_at?: string
          raw_user_meta_data?: Json
        }
        Update: {
          id?: string
          email?: string
          created_at?: string
          updated_at?: string
          raw_user_meta_data?: Json
        }
      }
      candidates: {
        Row: {
          id: string
          slug: string
          field: 'TITLE' | 'DESCRIPTION' | 'ACCEPTANCE_CRITERIA'
          title: string
          description: string
          acceptance_criteria: string
          context: Json | null
          status: 'PENDING' | 'ACCEPTED' | 'NEEDS_REVISION'
          kind: 'ADO_WORK_ITEM' | 'AI_SUGGESTION' | 'APPROVED_SUGGESTION'
          approval_count: number
          approval_reached: boolean
          clarity_score: number | null
          clarity_hash: string | null
          clarity_report: Json | null
          clarity_updated_at: string | null
          source_candidate_id: string | null
          ado_work_item_id: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          slug: string
          field: 'TITLE' | 'DESCRIPTION' | 'ACCEPTANCE_CRITERIA'
          title: string
          description: string
          acceptance_criteria: string
          context?: Json | null
          status?: 'PENDING' | 'ACCEPTED' | 'NEEDS_REVISION'
          kind?: 'ADO_WORK_ITEM' | 'AI_SUGGESTION' | 'APPROVED_SUGGESTION'
          approval_count?: number
          approval_reached?: boolean
          clarity_score?: number | null
          clarity_hash?: string | null
          clarity_report?: Json | null
          clarity_updated_at?: string | null
          source_candidate_id?: string | null
          ado_work_item_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          slug?: string
          field?: 'TITLE' | 'DESCRIPTION' | 'ACCEPTANCE_CRITERIA'
          title?: string
          description?: string
          acceptance_criteria?: string
          context?: Json | null
          status?: 'PENDING' | 'ACCEPTED' | 'NEEDS_REVISION'
          kind?: 'ADO_WORK_ITEM' | 'AI_SUGGESTION' | 'APPROVED_SUGGESTION'
          approval_count?: number
          approval_reached?: boolean
          clarity_score?: number | null
          clarity_hash?: string | null
          clarity_report?: Json | null
          clarity_updated_at?: string | null
          source_candidate_id?: string | null
          ado_work_item_id?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      votes: {
        Row: {
          id: string
          candidate_id: string
          resolution: 'YES' | 'NO'
          reviewer_id: string | null
          created_at: string
        }
        Insert: {
          id?: string
          candidate_id: string
          resolution: 'YES' | 'NO'
          reviewer_id?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          candidate_id?: string
          resolution?: 'YES' | 'NO'
          reviewer_id?: string | null
          created_at?: string
        }
      }
      review_actions: {
        Row: {
          id: string
          candidate_id: string
          reviewer_id: string | null
          resolution: 'YES' | 'NO'
          clarity_score: number | null
          clarity_report: Json | null
          recorded_at: string
        }
        Insert: {
          id?: string
          candidate_id: string
          reviewer_id?: string | null
          resolution: 'YES' | 'NO'
          clarity_score?: number | null
          clarity_report?: Json | null
          recorded_at?: string
        }
        Update: {
          id?: string
          candidate_id?: string
          reviewer_id?: string | null
          resolution?: 'YES' | 'NO'
          clarity_score?: number | null
          clarity_report?: Json | null
          recorded_at?: string
        }
      }
      point_events: {
        Row: {
          id: string
          user_id: string
          point_value: number
          event_type: 'VOTE' | 'QUALITY_VOTE' | 'CONSENSUS' | 'STREAK'
          source_candidate_id: string | null
          metadata: Json | null
          awarded_at: string
        }
        Insert: {
          id?: string
          user_id: string
          point_value: number
          event_type: 'VOTE' | 'QUALITY_VOTE' | 'CONSENSUS' | 'STREAK'
          source_candidate_id?: string | null
          metadata?: Json | null
          awarded_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          point_value?: number
          event_type?: 'VOTE' | 'QUALITY_VOTE' | 'CONSENSUS' | 'STREAK'
          source_candidate_id?: string | null
          metadata?: Json | null
          awarded_at?: string
        }
      }
      background_jobs: {
        Row: {
          id: string
          type: 'CLARITY_SUGGESTION' | 'ADO_SYNC' | 'CONSENSUS_EVALUATION'
          status: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED'
          payload: Json | null
          attempts: number
          max_attempts: number
          last_error: string | null
          run_at: string
          processed_at: string | null
          locked_at: string | null
          locked_by: string | null
          unique_key: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          type: 'CLARITY_SUGGESTION' | 'ADO_SYNC' | 'CONSENSUS_EVALUATION'
          status?: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED'
          payload?: Json | null
          attempts?: number
          max_attempts?: number
          last_error?: string | null
          run_at?: string
          processed_at?: string | null
          locked_at?: string | null
          locked_by?: string | null
          unique_key?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          type?: 'CLARITY_SUGGESTION' | 'ADO_SYNC' | 'CONSENSUS_EVALUATION'
          status?: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED'
          payload?: Json | null
          attempts?: number
          max_attempts?: number
          last_error?: string | null
          run_at?: string
          processed_at?: string | null
          locked_at?: string | null
          locked_by?: string | null
          unique_key?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      agents: {
        Row: {
          id: string
          worker_id: string
          agent_type: 'CLARITY_SUGGESTION' | 'ADO_SYNC' | 'CONSENSUS_EVALUATION'
          status: 'IDLE' | 'PROCESSING' | 'OFFLINE'
          enabled: boolean
          desired_concurrency: number
          metadata: Json | null
          last_heartbeat_at: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          worker_id: string
          agent_type: 'CLARITY_SUGGESTION' | 'ADO_SYNC' | 'CONSENSUS_EVALUATION'
          status?: 'IDLE' | 'PROCESSING' | 'OFFLINE'
          enabled?: boolean
          desired_concurrency?: number
          metadata?: Json | null
          last_heartbeat_at?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          worker_id?: string
          agent_type?: 'CLARITY_SUGGESTION' | 'ADO_SYNC' | 'CONSENSUS_EVALUATION'
          status?: 'IDLE' | 'PROCESSING' | 'OFFLINE'
          enabled?: boolean
          desired_concurrency?: number
          metadata?: Json | null
          last_heartbeat_at?: string
          created_at?: string
          updated_at?: string
        }
      }
      settings: {
        Row: {
          id: string
          key: string
          value: Json
          description: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          key: string
          value: Json
          description?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          key?: string
          value?: Json
          description?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      sync_runs: {
        Row: {
          id: string
          status: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED'
          items_synced: number
          started_at: string | null
          completed_at: string | null
          error: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          status?: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED'
          items_synced?: number
          started_at?: string | null
          completed_at?: string | null
          error?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          status?: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED'
          items_synced?: number
          started_at?: string | null
          completed_at?: string | null
          error?: string | null
          created_at?: string
          updated_at?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      is_admin: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
    }
    Enums: {
      user_role: 'ADMIN' | 'USER'
      field_type: 'TITLE' | 'DESCRIPTION' | 'ACCEPTANCE_CRITERIA'
      candidate_status: 'PENDING' | 'ACCEPTED' | 'NEEDS_REVISION'
      vote_resolution: 'YES' | 'NO'
      point_event_type: 'VOTE' | 'QUALITY_VOTE' | 'CONSENSUS' | 'STREAK'
      background_job_type: 'CLARITY_SUGGESTION' | 'ADO_SYNC' | 'CONSENSUS_EVALUATION'
      background_job_status: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED'
      agent_type: 'CLARITY_SUGGESTION' | 'ADO_SYNC' | 'CONSENSUS_EVALUATION'
      agent_status: 'IDLE' | 'PROCESSING' | 'OFFLINE'
      sync_run_status: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED'
    }
  }
}
