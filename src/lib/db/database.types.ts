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
      agents: {
        Row: {
          avg_processing_ms: number | null
          created_at: string
          enabled: boolean
          id: string
          jobs_failed: number
          jobs_processed: number
          jobs_succeeded: number
          last_heartbeat_at: string | null
          metadata: Json | null
          name: string | null
          started_at: string
          status: Database["public"]["Enums"]["agent_status"]
          type: Database["public"]["Enums"]["agent_type"]
          updated_at: string
          worker_id: string
          workspace_id: string
        }
        Insert: {
          avg_processing_ms?: number | null
          created_at?: string
          enabled?: boolean
          id?: string
          jobs_failed?: number
          jobs_processed?: number
          jobs_succeeded?: number
          last_heartbeat_at?: string | null
          metadata?: Json | null
          name?: string | null
          started_at?: string
          status?: Database["public"]["Enums"]["agent_status"]
          type?: Database["public"]["Enums"]["agent_type"]
          updated_at?: string
          worker_id: string
          workspace_id: string
        }
        Update: {
          avg_processing_ms?: number | null
          created_at?: string
          enabled?: boolean
          id?: string
          jobs_failed?: number
          jobs_processed?: number
          jobs_succeeded?: number
          last_heartbeat_at?: string | null
          metadata?: Json | null
          name?: string | null
          started_at?: string
          status?: Database["public"]["Enums"]["agent_status"]
          type?: Database["public"]["Enums"]["agent_type"]
          updated_at?: string
          worker_id?: string
          workspace_id?: string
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
          workspace_id: string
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
          workspace_id: string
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
          workspace_id?: string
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
      candidates: {
        Row: {
          acceptance_criteria: string
          ado_work_item_id: string | null
          approval_count: number
          approval_reached: boolean
          clarity_hash: string | null
          clarity_report: Json | null
          clarity_score: number | null
          clarity_updated_at: string | null
          context: Json | null
          created_at: string
          description: string
          field: Database["public"]["Enums"]["field"]
          id: string
          kind: Database["public"]["Enums"]["candidate_kind"]
          slug: string
          source_candidate_id: string | null
          status: Database["public"]["Enums"]["candidate_status"]
          title: string
          updated_at: string
          workspace_id: string
        }
        Insert: {
          acceptance_criteria: string
          ado_work_item_id?: string | null
          approval_count?: number
          approval_reached?: boolean
          clarity_hash?: string | null
          clarity_report?: Json | null
          clarity_score?: number | null
          clarity_updated_at?: string | null
          context?: Json | null
          created_at?: string
          description: string
          field: Database["public"]["Enums"]["field"]
          id?: string
          kind?: Database["public"]["Enums"]["candidate_kind"]
          slug: string
          source_candidate_id?: string | null
          status?: Database["public"]["Enums"]["candidate_status"]
          title: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          acceptance_criteria?: string
          ado_work_item_id?: string | null
          approval_count?: number
          approval_reached?: boolean
          clarity_hash?: string | null
          clarity_report?: Json | null
          clarity_score?: number | null
          clarity_updated_at?: string | null
          context?: Json | null
          created_at?: string
          description?: string
          field?: Database["public"]["Enums"]["field"]
          id?: string
          kind?: Database["public"]["Enums"]["candidate_kind"]
          slug?: string
          source_candidate_id?: string | null
          status?: Database["public"]["Enums"]["candidate_status"]
          title?: string
          updated_at?: string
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
      invitations: {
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
            foreignKeyName: "invitations_workspace_id_fkey"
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
          clarity_report: Json | null
          clarity_score: number | null
          id: string
          recorded_at: string
          resolution: Database["public"]["Enums"]["vote_resolution"]
          reviewer_id: string | null
          workspace_id: string
        }
        Insert: {
          candidate_id: string
          clarity_report?: Json | null
          clarity_score?: number | null
          id?: string
          recorded_at?: string
          resolution: Database["public"]["Enums"]["vote_resolution"]
          reviewer_id?: string | null
          workspace_id: string
        }
        Update: {
          candidate_id?: string
          clarity_report?: Json | null
          clarity_score?: number | null
          id?: string
          recorded_at?: string
          resolution?: Database["public"]["Enums"]["vote_resolution"]
          reviewer_id?: string | null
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
      sync_runs: {
        Row: {
          configuration_id: string
          details: Json | null
          duration_ms: number | null
          error: string | null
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
          configuration_id: string
          details?: Json | null
          duration_ms?: number | null
          error?: string | null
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
          configuration_id?: string
          details?: Json | null
          duration_ms?: number | null
          error?: string | null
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
          ado_last_sync_at: string | null
          ado_last_sync_item_count: number | null
          ado_metadata_fields: string[] | null
          ado_organization: string | null
          ado_pat_token_encrypted: string | null
          ado_project: string | null
          ado_team: string | null
          approval_threshold: number
          clarity_api_key_encrypted: string | null
          clarity_deployment: string | null
          clarity_endpoint: string | null
          clarity_rules: string[] | null
          clarity_updated_at: string | null
          clarity_vote_points: number
          created_at: string
          created_by: string | null
          current_onboarding_step: string | null
          first_approval_bonus: number
          id: string
          name: string
          slug: string
          suggestion_points: number
          updated_at: string
        }
        Insert: {
          ado_last_sync_at?: string | null
          ado_last_sync_item_count?: number | null
          ado_metadata_fields?: string[] | null
          ado_organization?: string | null
          ado_pat_token_encrypted?: string | null
          ado_project?: string | null
          ado_team?: string | null
          approval_threshold?: number
          clarity_api_key_encrypted?: string | null
          clarity_deployment?: string | null
          clarity_endpoint?: string | null
          clarity_rules?: string[] | null
          clarity_updated_at?: string | null
          clarity_vote_points?: number
          created_at?: string
          created_by?: string | null
          current_onboarding_step?: string | null
          first_approval_bonus?: number
          id?: string
          name: string
          slug: string
          suggestion_points?: number
          updated_at?: string
        }
        Update: {
          ado_last_sync_at?: string | null
          ado_last_sync_item_count?: number | null
          ado_metadata_fields?: string[] | null
          ado_organization?: string | null
          ado_pat_token_encrypted?: string | null
          ado_project?: string | null
          ado_team?: string | null
          approval_threshold?: number
          clarity_api_key_encrypted?: string | null
          clarity_deployment?: string | null
          clarity_endpoint?: string | null
          clarity_rules?: string[] | null
          clarity_updated_at?: string | null
          clarity_vote_points?: number
          created_at?: string
          created_by?: string | null
          current_onboarding_step?: string | null
          first_approval_bonus?: number
          id?: string
          name?: string
          slug?: string
          suggestion_points?: number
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
      get_user_org_ids: {
        Args: never
        Returns: {
          organization_id: string
        }[]
      }
      get_user_workspace_role: {
        Args: { p_user_id: string; p_workspace_id: string }
        Returns: Database["public"]["Enums"]["workspace_role"]
      }
      get_valid_invitation: {
        Args: { token_param: string }
        Returns: {
          accepted_at: string
          accepted_by: string
          created_at: string
          email: string
          expires_at: string
          id: string
          invited_at: string
          invited_by: string
          organization_id: string
          role: Database["public"]["Enums"]["workspace_role"]
          status: Database["public"]["Enums"]["invitation_status"]
          token: string
          updated_at: string
        }[]
      }
      is_admin: { Args: never; Returns: boolean }
      is_org_admin: { Args: { org_id: string }; Returns: boolean }
      is_org_owner: { Args: { org_id: string }; Returns: boolean }
      is_workspace_member: {
        Args: { p_user_id: string; p_workspace_id: string }
        Returns: boolean
      }
      mark_expired_invitations: { Args: never; Returns: undefined }
      user_organizations: { Args: never; Returns: string[] }
    }
    Enums: {
      agent_status: "IDLE" | "PROCESSING" | "OFFLINE"
      agent_type: "CLARITY_SUGGESTION" | "ADO_SYNC" | "CONSENSUS_EVALUATION"
      background_job_status: "PENDING" | "RUNNING" | "COMPLETED" | "FAILED"
      background_job_type:
        | "CLARITY_SUGGESTION"
        | "ADO_SYNC"
        | "CONSENSUS_EVALUATION"
      candidate_kind: "ADO_WORK_ITEM" | "AI_SUGGESTION" | "APPROVED_SUGGESTION"
      candidate_status: "PENDING" | "ACCEPTED" | "NEEDS_REVISION"
      field: "TITLE" | "DESCRIPTION" | "ACCEPTANCE_CRITERIA"
      invitation_status: "PENDING" | "ACCEPTED" | "EXPIRED" | "CANCELLED"
      point_event_type:
        | "CLARITY_VOTE"
        | "SUGGESTION_APPROVED"
        | "FIRST_APPROVAL"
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
      agent_type: ["CLARITY_SUGGESTION", "ADO_SYNC", "CONSENSUS_EVALUATION"],
      background_job_status: ["PENDING", "RUNNING", "COMPLETED", "FAILED"],
      background_job_type: [
        "CLARITY_SUGGESTION",
        "ADO_SYNC",
        "CONSENSUS_EVALUATION",
      ],
      candidate_kind: ["ADO_WORK_ITEM", "AI_SUGGESTION", "APPROVED_SUGGESTION"],
      candidate_status: ["PENDING", "ACCEPTED", "NEEDS_REVISION"],
      field: ["TITLE", "DESCRIPTION", "ACCEPTANCE_CRITERIA"],
      invitation_status: ["PENDING", "ACCEPTED", "EXPIRED", "CANCELLED"],
      point_event_type: [
        "CLARITY_VOTE",
        "SUGGESTION_APPROVED",
        "FIRST_APPROVAL",
      ],
      sync_status: ["RUNNING", "SUCCESS", "FAILED"],
      user_role: ["ADMIN", "USER"],
      vote_resolution: ["YES", "NO"],
      workspace_role: ["OWNER", "ADMIN", "MEMBER"],
    },
  },
} as const
