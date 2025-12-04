export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      agent_configs: {
        Row: {
          config_version: string
          enabled_task_types: string[]
          heartbeat_interval_ms: number
          id: string
          max_concurrent_tasks: number
          max_fetcher_requests_per_hour: number
          max_openai_tokens_per_hour: number
          max_suggestion_requests_per_hour: number
          poll_interval_ms: number
          updated_at: string
          updated_by: string | null
          worker_settings: Json | null
          workspace_id: string
        }
        Insert: {
          config_version?: string
          enabled_task_types?: string[]
          heartbeat_interval_ms?: number
          id?: string
          max_concurrent_tasks?: number
          max_fetcher_requests_per_hour?: number
          max_openai_tokens_per_hour?: number
          max_suggestion_requests_per_hour?: number
          poll_interval_ms?: number
          updated_at?: string
          updated_by?: string | null
          worker_settings?: Json | null
          workspace_id: string
        }
        Update: {
          config_version?: string
          enabled_task_types?: string[]
          heartbeat_interval_ms?: number
          id?: string
          max_concurrent_tasks?: number
          max_fetcher_requests_per_hour?: number
          max_openai_tokens_per_hour?: number
          max_suggestion_requests_per_hour?: number
          poll_interval_ms?: number
          updated_at?: string
          updated_by?: string | null
          worker_settings?: Json | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "agent_configs_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: true
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_keys: {
        Row: {
          created_at: string
          created_by: string | null
          enabled: boolean
          expires_at: string | null
          id: string
          key_hash: string
          key_prefix: string
          last_used_at: string | null
          name: string | null
          revoked_at: string | null
          revoked_by: string | null
          workspace_id: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          enabled?: boolean
          expires_at?: string | null
          id?: string
          key_hash: string
          key_prefix: string
          last_used_at?: string | null
          name?: string | null
          revoked_at?: string | null
          revoked_by?: string | null
          workspace_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          enabled?: boolean
          expires_at?: string | null
          id?: string
          key_hash?: string
          key_prefix?: string
          last_used_at?: string | null
          name?: string | null
          revoked_at?: string | null
          revoked_by?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "agent_keys_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_signals: {
        Row: {
          agent_key_id: string
          category: string | null
          id: string
          message: string | null
          payload: Json | null
          received_at: string
          severity: string | null
          signal_type: string
          workspace_id: string
        }
        Insert: {
          agent_key_id: string
          category?: string | null
          id?: string
          message?: string | null
          payload?: Json | null
          received_at?: string
          severity?: string | null
          signal_type: string
          workspace_id: string
        }
        Update: {
          agent_key_id?: string
          category?: string | null
          id?: string
          message?: string | null
          payload?: Json | null
          received_at?: string
          severity?: string | null
          signal_type?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "agent_signals_agent_key_id_fkey"
            columns: ["agent_key_id"]
            isOneToOne: false
            referencedRelation: "agent_keys"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_signals_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_tasks: {
        Row: {
          agent_key_id: string | null
          attempts: number
          claimed_at: string | null
          claimed_by: string | null
          completed_at: string | null
          created_at: string
          error: string | null
          id: string
          max_attempts: number
          payload: Json | null
          priority: number
          result: Json | null
          scheduled_at: string
          started_at: string | null
          status: string
          task_type: string
          unique_key: string | null
          updated_at: string
          workspace_id: string
        }
        Insert: {
          agent_key_id?: string | null
          attempts?: number
          claimed_at?: string | null
          claimed_by?: string | null
          completed_at?: string | null
          created_at?: string
          error?: string | null
          id?: string
          max_attempts?: number
          payload?: Json | null
          priority?: number
          result?: Json | null
          scheduled_at?: string
          started_at?: string | null
          status?: string
          task_type: string
          unique_key?: string | null
          updated_at?: string
          workspace_id: string
        }
        Update: {
          agent_key_id?: string | null
          attempts?: number
          claimed_at?: string | null
          claimed_by?: string | null
          completed_at?: string | null
          created_at?: string
          error?: string | null
          id?: string
          max_attempts?: number
          payload?: Json | null
          priority?: number
          result?: Json | null
          scheduled_at?: string
          started_at?: string | null
          status?: string
          task_type?: string
          unique_key?: string | null
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "agent_tasks_agent_key_id_fkey"
            columns: ["agent_key_id"]
            isOneToOne: false
            referencedRelation: "agent_keys"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_tasks_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_version_rollouts: {
        Row: {
          created_at: string
          id: string
          is_recommended: boolean
          is_required: boolean
          rollout_percentage: number
          updated_at: string
          version_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_recommended?: boolean
          is_required?: boolean
          rollout_percentage?: number
          updated_at?: string
          version_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_recommended?: boolean
          is_required?: boolean
          rollout_percentage?: number
          updated_at?: string
          version_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "agent_version_rollouts_version_id_fkey"
            columns: ["version_id"]
            isOneToOne: true
            referencedRelation: "agent_versions"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_versions: {
        Row: {
          binary_url: string
          checksum_sha256: string
          created_at: string
          id: string
          is_stable: boolean
          min_compatible_version: string | null
          published_at: string
          release_notes: string | null
          release_tag: string
          version: string
        }
        Insert: {
          binary_url: string
          checksum_sha256: string
          created_at?: string
          id?: string
          is_stable?: boolean
          min_compatible_version?: string | null
          published_at?: string
          release_notes?: string | null
          release_tag: string
          version: string
        }
        Update: {
          binary_url?: string
          checksum_sha256?: string
          created_at?: string
          id?: string
          is_stable?: boolean
          min_compatible_version?: string | null
          published_at?: string
          release_notes?: string | null
          release_tag?: string
          version?: string
        }
        Relationships: []
      }
      agents: {
        Row: {
          avg_processing_ms: number | null
          created_at: string
          current_version: string | null
          enabled: boolean
          id: string
          jobs_failed: number
          jobs_processed: number
          jobs_succeeded: number
          last_heartbeat_at: string | null
          last_version_check_at: string | null
          metadata: Json | null
          name: string | null
          started_at: string
          status: Database["public"]["Enums"]["agent_status"]
          type: Database["public"]["Enums"]["agent_type"]
          updated_at: string
          worker_id: string
          workspace_id: string | null
        }
        Insert: {
          avg_processing_ms?: number | null
          created_at?: string
          current_version?: string | null
          enabled?: boolean
          id?: string
          jobs_failed?: number
          jobs_processed?: number
          jobs_succeeded?: number
          last_heartbeat_at?: string | null
          last_version_check_at?: string | null
          metadata?: Json | null
          name?: string | null
          started_at?: string
          status?: Database["public"]["Enums"]["agent_status"]
          type?: Database["public"]["Enums"]["agent_type"]
          updated_at?: string
          worker_id: string
          workspace_id?: string | null
        }
        Update: {
          avg_processing_ms?: number | null
          created_at?: string
          current_version?: string | null
          enabled?: boolean
          id?: string
          jobs_failed?: number
          jobs_processed?: number
          jobs_succeeded?: number
          last_heartbeat_at?: string | null
          last_version_check_at?: string | null
          metadata?: Json | null
          name?: string | null
          started_at?: string
          status?: Database["public"]["Enums"]["agent_status"]
          type?: Database["public"]["Enums"]["agent_type"]
          updated_at?: string
          worker_id?: string
          workspace_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "agents_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      background_jobs: {
        Row: {
          attempts: number
          created_at: string
          id: string
          last_error: string | null
          locked_at: string | null
          locked_by: string | null
          max_attempts: number
          payload: Json | null
          processed_at: string | null
          run_at: string
          status: Database["public"]["Enums"]["background_job_status"]
          type: Database["public"]["Enums"]["background_job_type"]
          unique_key: string | null
          updated_at: string
          workspace_id: string | null
        }
        Insert: {
          attempts?: number
          created_at?: string
          id?: string
          last_error?: string | null
          locked_at?: string | null
          locked_by?: string | null
          max_attempts?: number
          payload?: Json | null
          processed_at?: string | null
          run_at?: string
          status?: Database["public"]["Enums"]["background_job_status"]
          type: Database["public"]["Enums"]["background_job_type"]
          unique_key?: string | null
          updated_at?: string
          workspace_id?: string | null
        }
        Update: {
          attempts?: number
          created_at?: string
          id?: string
          last_error?: string | null
          locked_at?: string | null
          locked_by?: string | null
          max_attempts?: number
          payload?: Json | null
          processed_at?: string | null
          run_at?: string
          status?: Database["public"]["Enums"]["background_job_status"]
          type?: Database["public"]["Enums"]["background_job_type"]
          unique_key?: string | null
          updated_at?: string
          workspace_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "background_jobs_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      quality_patterns: {
        Row: {
          id: string
          workspace_id: string
          pattern_type: string
          pattern_name: string
          description: string | null
          occurrence_count: number
          last_seen_at: string | null
          field_distribution: Json
          guidance_text: string | null
          example_candidate_ids: string[]
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          workspace_id: string
          pattern_type: string
          pattern_name: string
          description?: string | null
          occurrence_count?: number
          last_seen_at?: string | null
          field_distribution?: Json
          guidance_text?: string | null
          example_candidate_ids?: string[]
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          workspace_id?: string
          pattern_type?: string
          pattern_name?: string
          description?: string | null
          occurrence_count?: number
          last_seen_at?: string | null
          field_distribution?: Json
          guidance_text?: string | null
          example_candidate_ids?: string[]
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "quality_patterns_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      user_achievements: {
        Row: {
          id: string
          workspace_id: string
          user_id: string
          achievement_type: string
          achievement_name: string
          achievement_description: string | null
          earned_at: string
          metadata: Json | null
        }
        Insert: {
          id?: string
          workspace_id: string
          user_id: string
          achievement_type: string
          achievement_name: string
          achievement_description?: string | null
          earned_at?: string
          metadata?: Json | null
        }
        Update: {
          id?: string
          workspace_id?: string
          user_id?: string
          achievement_type?: string
          achievement_name?: string
          achievement_description?: string | null
          earned_at?: string
          metadata?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "user_achievements_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      user_daily_metrics: {
        Row: {
          id: string
          workspace_id: string
          user_id: string
          metric_date: string
          reviews_completed: number
          yes_votes: number
          no_votes: number
          current_streak: number
          longest_streak: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          workspace_id: string
          user_id: string
          metric_date: string
          reviews_completed?: number
          yes_votes?: number
          no_votes?: number
          current_streak?: number
          longest_streak?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          workspace_id?: string
          user_id?: string
          metric_date?: string
          reviews_completed?: number
          yes_votes?: number
          no_votes?: number
          current_streak?: number
          longest_streak?: number
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_daily_metrics_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      user_streaks: {
        Row: {
          id: string
          workspace_id: string
          user_id: string
          current_streak: number
          streak_start_date: string | null
          last_activity_date: string | null
          longest_streak: number
          longest_streak_start: string | null
          longest_streak_end: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          workspace_id: string
          user_id: string
          current_streak?: number
          streak_start_date?: string | null
          last_activity_date?: string | null
          longest_streak?: number
          longest_streak_start?: string | null
          longest_streak_end?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          workspace_id?: string
          user_id?: string
          current_streak?: number
          streak_start_date?: string | null
          last_activity_date?: string | null
          longest_streak?: number
          longest_streak_start?: string | null
          longest_streak_end?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_streaks_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      workspace_daily_metrics: {
        Row: {
          id: string
          workspace_id: string
          metric_date: string
          total_reviews: number
          yes_votes: number
          no_votes: number
          acceptance_rate: number | null
          title_reviews: number
          title_yes_votes: number
          description_reviews: number
          description_yes_votes: number
          acceptance_criteria_reviews: number
          acceptance_criteria_yes_votes: number
          unique_reviewers: number
          suggestions_shown: number
          suggestions_accepted: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          workspace_id: string
          metric_date: string
          total_reviews?: number
          yes_votes?: number
          no_votes?: number
          acceptance_rate?: number | null
          title_reviews?: number
          title_yes_votes?: number
          description_reviews?: number
          description_yes_votes?: number
          acceptance_criteria_reviews?: number
          acceptance_criteria_yes_votes?: number
          unique_reviewers?: number
          suggestions_shown?: number
          suggestions_accepted?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          workspace_id?: string
          metric_date?: string
          total_reviews?: number
          yes_votes?: number
          no_votes?: number
          acceptance_rate?: number | null
          title_reviews?: number
          title_yes_votes?: number
          description_reviews?: number
          description_yes_votes?: number
          acceptance_criteria_reviews?: number
          acceptance_criteria_yes_votes?: number
          unique_reviewers?: number
          suggestions_shown?: number
          suggestions_accepted?: number
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_daily_metrics_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      candidates: {
        Row: {
          acceptance_criteria: string | null
          ado_changed_date: string | null
          ado_created_date: string | null
          ado_work_item_id: string | null
          approval_count: number
          approval_reached: boolean
          context: Json | null
          created_at: string
          description: string | null
          dynamic_field_id: string | null
          field: Database["public"]["Enums"]["field_type"]
          field_content: string | null
          field_label: string | null
          id: string
          kind: Database["public"]["Enums"]["candidate_kind"]
          last_viewed_at: string | null
          slug: string
          source_candidate_id: string | null
          status: Database["public"]["Enums"]["candidate_status"]
          suggestion_hash: string | null
          suggestion_report: Json | null
          suggestion_score: number | null
          suggestion_updated_at: string | null
          title: string | null
          updated_at: string
          view_count: number
          vote_count: number
          workspace_id: string
        }
        Insert: {
          acceptance_criteria?: string | null
          ado_changed_date?: string | null
          ado_created_date?: string | null
          ado_work_item_id?: string | null
          approval_count?: number
          approval_reached?: boolean
          context?: Json | null
          created_at?: string
          description?: string | null
          dynamic_field_id?: string | null
          field: Database["public"]["Enums"]["field_type"]
          field_content?: string | null
          field_label?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["candidate_kind"]
          last_viewed_at?: string | null
          slug: string
          source_candidate_id?: string | null
          status?: Database["public"]["Enums"]["candidate_status"]
          suggestion_hash?: string | null
          suggestion_report?: Json | null
          suggestion_score?: number | null
          suggestion_updated_at?: string | null
          title?: string | null
          updated_at?: string
          view_count?: number
          vote_count?: number
          workspace_id: string
        }
        Update: {
          acceptance_criteria?: string | null
          ado_changed_date?: string | null
          ado_created_date?: string | null
          ado_work_item_id?: string | null
          approval_count?: number
          approval_reached?: boolean
          context?: Json | null
          created_at?: string
          description?: string | null
          dynamic_field_id?: string | null
          field?: Database["public"]["Enums"]["field_type"]
          field_content?: string | null
          field_label?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["candidate_kind"]
          last_viewed_at?: string | null
          slug?: string
          source_candidate_id?: string | null
          status?: Database["public"]["Enums"]["candidate_status"]
          suggestion_hash?: string | null
          suggestion_report?: Json | null
          suggestion_score?: number | null
          suggestion_updated_at?: string | null
          title?: string | null
          updated_at?: string
          view_count?: number
          vote_count?: number
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "candidates_source_candidate_id_fkey"
            columns: ["source_candidate_id"]
            isOneToOne: false
            referencedRelation: "candidates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "candidates_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      point_events: {
        Row: {
          awarded_at: string
          event_type: Database["public"]["Enums"]["point_event_type"]
          id: string
          metadata: Json | null
          point_value: number
          source_candidate_id: string | null
          user_id: string
          workspace_id: string
        }
        Insert: {
          awarded_at?: string
          event_type: Database["public"]["Enums"]["point_event_type"]
          id?: string
          metadata?: Json | null
          point_value: number
          source_candidate_id?: string | null
          user_id: string
          workspace_id: string
        }
        Update: {
          awarded_at?: string
          event_type?: Database["public"]["Enums"]["point_event_type"]
          id?: string
          metadata?: Json | null
          point_value?: number
          source_candidate_id?: string | null
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "point_events_source_candidate_id_fkey"
            columns: ["source_candidate_id"]
            isOneToOne: false
            referencedRelation: "candidates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "point_events_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      review_actions: {
        Row: {
          candidate_id: string
          id: string
          recorded_at: string
          resolution: Database["public"]["Enums"]["vote_resolution"]
          reviewer_id: string | null
          suggestion_report: Json | null
          suggestion_score: number | null
          workspace_id: string
        }
        Insert: {
          candidate_id: string
          id?: string
          recorded_at?: string
          resolution: Database["public"]["Enums"]["vote_resolution"]
          reviewer_id?: string | null
          suggestion_report?: Json | null
          suggestion_score?: number | null
          workspace_id: string
        }
        Update: {
          candidate_id?: string
          id?: string
          recorded_at?: string
          resolution?: Database["public"]["Enums"]["vote_resolution"]
          reviewer_id?: string | null
          suggestion_report?: Json | null
          suggestion_score?: number | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "review_actions_candidate_id_fkey"
            columns: ["candidate_id"]
            isOneToOne: false
            referencedRelation: "candidates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "review_actions_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      service_health: {
        Row: {
          circuit_opened_at: string | null
          consecutive_failures: number
          last_failure_at: string | null
          last_failure_code: string | null
          last_failure_error: string | null
          last_success_at: string | null
          service_type: Database["public"]["Enums"]["service_type"]
          state: Database["public"]["Enums"]["health_state"]
          updated_at: string
          workspace_id: string
        }
        Insert: {
          circuit_opened_at?: string | null
          consecutive_failures?: number
          last_failure_at?: string | null
          last_failure_code?: string | null
          last_failure_error?: string | null
          last_success_at?: string | null
          service_type: Database["public"]["Enums"]["service_type"]
          state?: Database["public"]["Enums"]["health_state"]
          updated_at?: string
          workspace_id: string
        }
        Update: {
          circuit_opened_at?: string | null
          consecutive_failures?: number
          last_failure_at?: string | null
          last_failure_code?: string | null
          last_failure_error?: string | null
          last_success_at?: string | null
          service_type?: Database["public"]["Enums"]["service_type"]
          state?: Database["public"]["Enums"]["health_state"]
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_health_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      sync_runs: {
        Row: {
          details: Json | null
          duration_ms: number | null
          error: string | null
          excluded: number | null
          fetched: number
          finished_at: string | null
          id: string
          imported: number
          scope: string
          skipped: number
          started_at: string
          status: Database["public"]["Enums"]["sync_status"]
          updated: number
          workspace_id: string
        }
        Insert: {
          details?: Json | null
          duration_ms?: number | null
          error?: string | null
          excluded?: number | null
          fetched?: number
          finished_at?: string | null
          id?: string
          imported?: number
          scope: string
          skipped?: number
          started_at?: string
          status?: Database["public"]["Enums"]["sync_status"]
          updated?: number
          workspace_id: string
        }
        Update: {
          details?: Json | null
          duration_ms?: number | null
          error?: string | null
          excluded?: number | null
          fetched?: number
          finished_at?: string | null
          id?: string
          imported?: number
          scope?: string
          skipped?: number
          started_at?: string
          status?: Database["public"]["Enums"]["sync_status"]
          updated?: number
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sync_runs_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      votes: {
        Row: {
          candidate_id: string
          created_at: string
          id: string
          resolution: Database["public"]["Enums"]["vote_resolution"]
          reviewer_id: string | null
          workspace_id: string
        }
        Insert: {
          candidate_id: string
          created_at?: string
          id?: string
          resolution: Database["public"]["Enums"]["vote_resolution"]
          reviewer_id?: string | null
          workspace_id: string
        }
        Update: {
          candidate_id?: string
          created_at?: string
          id?: string
          resolution?: Database["public"]["Enums"]["vote_resolution"]
          reviewer_id?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "votes_candidate_id_fkey"
            columns: ["candidate_id"]
            isOneToOne: false
            referencedRelation: "candidates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "votes_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      workspace_invitations: {
        Row: {
          accepted_at: string | null
          accepted_by: string | null
          created_at: string
          email: string
          expires_at: string
          id: string
          invited_at: string
          invited_by: string
          role: Database["public"]["Enums"]["workspace_role"]
          status: Database["public"]["Enums"]["invitation_status"]
          token: string
          updated_at: string
          workspace_id: string
        }
        Insert: {
          accepted_at?: string | null
          accepted_by?: string | null
          created_at?: string
          email: string
          expires_at: string
          id?: string
          invited_at?: string
          invited_by: string
          role?: Database["public"]["Enums"]["workspace_role"]
          status?: Database["public"]["Enums"]["invitation_status"]
          token: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          accepted_at?: string | null
          accepted_by?: string | null
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          invited_at?: string
          invited_by?: string
          role?: Database["public"]["Enums"]["workspace_role"]
          status?: Database["public"]["Enums"]["invitation_status"]
          token?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_invitations_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      workspace_members: {
        Row: {
          created_at: string
          id: string
          invited_at: string | null
          invited_by: string | null
          joined_at: string
          role: Database["public"]["Enums"]["workspace_role"]
          updated_at: string
          user_id: string
          workspace_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          invited_at?: string | null
          invited_by?: string | null
          joined_at?: string
          role?: Database["public"]["Enums"]["workspace_role"]
          updated_at?: string
          user_id: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          id?: string
          invited_at?: string | null
          invited_by?: string | null
          joined_at?: string
          role?: Database["public"]["Enums"]["workspace_role"]
          updated_at?: string
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_members_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      workspaces: {
        Row: {
          ado_exclusions: Json | null
          ado_last_sync_at: string | null
          ado_last_sync_item_count: number | null
          ado_metadata_fields: Json | null
          ado_organization: string | null
          ado_pat_token_encrypted: string | null
          ado_project: string | null
          ado_review_fields: Json | null
          ado_scope_rules: Json | null
          ado_team: string | null
          ado_work_item_type_rules: Json | null
          agent_installed_at: string | null
          agent_last_heartbeat_at: string | null
          agent_status: string | null
          agent_version: string | null
          approval_threshold: number
          created_at: string
          created_by: string | null
          current_onboarding_step: string | null
          first_approval_bonus: number
          id: string
          name: string
          slug: string
          suggestion_api_key_encrypted: string | null
          suggestion_deployment: string | null
          suggestion_endpoint: string | null
          suggestion_points: number
          suggestion_vote_points: number
          updated_at: string
        }
        Insert: {
          ado_exclusions?: Json | null
          ado_last_sync_at?: string | null
          ado_last_sync_item_count?: number | null
          ado_metadata_fields?: Json | null
          ado_organization?: string | null
          ado_pat_token_encrypted?: string | null
          ado_project?: string | null
          ado_review_fields?: Json | null
          ado_scope_rules?: Json | null
          ado_team?: string | null
          ado_work_item_type_rules?: Json | null
          agent_installed_at?: string | null
          agent_last_heartbeat_at?: string | null
          agent_status?: string | null
          agent_version?: string | null
          approval_threshold?: number
          created_at?: string
          created_by?: string | null
          current_onboarding_step?: string | null
          first_approval_bonus?: number
          id?: string
          name: string
          slug: string
          suggestion_api_key_encrypted?: string | null
          suggestion_deployment?: string | null
          suggestion_endpoint?: string | null
          suggestion_points?: number
          suggestion_vote_points?: number
          updated_at?: string
        }
        Update: {
          ado_exclusions?: Json | null
          ado_last_sync_at?: string | null
          ado_last_sync_item_count?: number | null
          ado_metadata_fields?: Json | null
          ado_organization?: string | null
          ado_pat_token_encrypted?: string | null
          ado_project?: string | null
          ado_review_fields?: Json | null
          ado_scope_rules?: Json | null
          ado_team?: string | null
          ado_work_item_type_rules?: Json | null
          agent_installed_at?: string | null
          agent_last_heartbeat_at?: string | null
          agent_status?: string | null
          agent_version?: string | null
          approval_threshold?: number
          created_at?: string
          created_by?: string | null
          current_onboarding_step?: string | null
          first_approval_bonus?: number
          id?: string
          name?: string
          slug?: string
          suggestion_api_key_encrypted?: string | null
          suggestion_deployment?: string | null
          suggestion_endpoint?: string | null
          suggestion_points?: number
          suggestion_vote_points?: number
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      cleanup_expired_invitations: { Args: never; Returns: number }
      generate_agent_key: { Args: never; Returns: string }
      get_last_ado_sync_timestamp: {
        Args: { p_workspace_id: string }
        Returns: string
      }
      get_user_workspace_ids: {
        Args: never
        Returns: {
          workspace_id: string
        }[]
      }
      get_valid_invitation: {
        Args: { token_param: string }
        Returns: {
          accepted_at: string | null
          accepted_by: string | null
          created_at: string
          email: string
          expires_at: string
          id: string
          invited_at: string
          invited_by: string
          role: Database["public"]["Enums"]["workspace_role"]
          status: Database["public"]["Enums"]["invitation_status"]
          token: string
          updated_at: string
          workspace_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "workspace_invitations"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_weighted_random_candidates: {
        Args: {
          p_base_tickets?: number
          p_field_ids: string[]
          p_limit?: number
          p_suggestion_bonus?: number
          p_votes_multiplier?: number
          p_workspace_id: string
        }
        Returns: {
          acceptance_criteria: string | null
          ado_changed_date: string | null
          ado_created_date: string | null
          ado_work_item_id: string | null
          approval_count: number
          approval_reached: boolean
          context: Json | null
          created_at: string
          description: string | null
          dynamic_field_id: string | null
          field: Database["public"]["Enums"]["field_type"]
          field_content: string | null
          field_label: string | null
          id: string
          kind: Database["public"]["Enums"]["candidate_kind"]
          last_viewed_at: string | null
          slug: string
          source_candidate_id: string | null
          status: Database["public"]["Enums"]["candidate_status"]
          suggestion_hash: string | null
          suggestion_report: Json | null
          suggestion_score: number | null
          suggestion_updated_at: string | null
          title: string | null
          updated_at: string
          view_count: number
          vote_count: number
          workspace_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "candidates"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      increment_candidate_view_count: {
        Args: { p_candidate_id: string; p_workspace_id: string }
        Returns: undefined
      }
      is_admin: { Args: never; Returns: boolean }
      is_workspace_admin: { Args: { ws_id: string }; Returns: boolean }
      is_workspace_owner: { Args: { ws_id: string }; Returns: boolean }
      validate_exclusions: { Args: { exclusions: Json }; Returns: boolean }
      validate_metadata_fields: { Args: { fields: Json }; Returns: boolean }
      validate_review_fields: { Args: { fields: Json }; Returns: boolean }
      validate_scope_rules: { Args: { rules: Json }; Returns: boolean }
      validate_work_item_type_rules: { Args: { rules: Json }; Returns: boolean }
    }
    Enums: {
      agent_status: "IDLE" | "PROCESSING" | "OFFLINE"
      agent_type: "SUGGESTION" | "FETCHER" | "APPLY"
      background_job_status: "PENDING" | "RUNNING" | "COMPLETED" | "FAILED"
      background_job_type: "SUGGESTION" | "FETCHER" | "APPLY"
      candidate_kind: "ADO_WORK_ITEM" | "AI_SUGGESTION" | "APPROVED_SUGGESTION"
      candidate_status: "PENDING" | "ACCEPTED" | "NEEDS_REVISION" | "EXCLUDED"
      field_type: "TITLE" | "DESCRIPTION" | "ACCEPTANCE_CRITERIA"
      health_state: "healthy" | "degraded" | "unavailable"
      invitation_status: "PENDING" | "ACCEPTED" | "EXPIRED" | "CANCELLED"
      point_event_type:
        | "SUGGESTION_VOTE"
        | "SUGGESTION_APPROVED"
        | "FIRST_APPROVAL"
      service_type: "azure_devops" | "azure_openai"
      sync_status: "RUNNING" | "SUCCESS" | "FAILED"
      user_role: "ADMIN" | "USER"
      vote_resolution: "YES" | "NO"
      workspace_role: "OWNER" | "ADMIN" | "MEMBER"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      agent_status: ["IDLE", "PROCESSING", "OFFLINE"],
      agent_type: ["SUGGESTION", "FETCHER", "APPLY"],
      background_job_status: ["PENDING", "RUNNING", "COMPLETED", "FAILED"],
      background_job_type: ["SUGGESTION", "FETCHER", "APPLY"],
      candidate_kind: ["ADO_WORK_ITEM", "AI_SUGGESTION", "APPROVED_SUGGESTION"],
      candidate_status: ["PENDING", "ACCEPTED", "NEEDS_REVISION", "EXCLUDED"],
      field_type: ["TITLE", "DESCRIPTION", "ACCEPTANCE_CRITERIA"],
      health_state: ["healthy", "degraded", "unavailable"],
      invitation_status: ["PENDING", "ACCEPTED", "EXPIRED", "CANCELLED"],
      point_event_type: [
        "SUGGESTION_VOTE",
        "SUGGESTION_APPROVED",
        "FIRST_APPROVAL",
      ],
      service_type: ["azure_devops", "azure_openai"],
      sync_status: ["RUNNING", "SUCCESS", "FAILED"],
      user_role: ["ADMIN", "USER"],
      vote_resolution: ["YES", "NO"],
      workspace_role: ["OWNER", "ADMIN", "MEMBER"],
    },
  },
} as const
