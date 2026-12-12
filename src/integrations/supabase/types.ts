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
      ai_assistant_usage: {
        Row: {
          barber_id: string
          created_at: string
          id: string
          organization_id: string
          scenario: string | null
          usage_type: string
        }
        ComputedFields: never
        Insert: {
          barber_id: string
          created_at?: string
          id?: string
          organization_id: string
          scenario?: string | null
          usage_type: string
        }
        Update: {
          barber_id?: string
          created_at?: string
          id?: string
          organization_id?: string
          scenario?: string | null
          usage_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_assistant_usage_barber_id_fkey"
            columns: ["barber_id"]
            isOneToOne: false
            referencedRelation: "barbers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_assistant_usage_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_assistant_usage_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations_public"
            referencedColumns: ["id"]
          },
        ]
      }
      barbers: {
        Row: {
          created_at: string
          id: string
          name: string
          organization_id: string
          products_commission: number
          services_commission: number
          status: string
          subscription_commission_rate: number | null
          unit_id: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          organization_id: string
          products_commission?: number
          services_commission?: number
          status?: string
          subscription_commission_rate?: number | null
          unit_id: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          organization_id?: string
          products_commission?: number
          services_commission?: number
          status?: string
          subscription_commission_rate?: number | null
          unit_id?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "barbers_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "barbers_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "barbers_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
        ]
      }
      catalog_products: {
        Row: {
          created_at: string
          default_price: number
          fixed_commission: number | null
          id: string
          is_active: boolean
          name: string
          organization_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          default_price?: number
          fixed_commission?: number | null
          id?: string
          is_active?: boolean
          name: string
          organization_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          default_price?: number
          fixed_commission?: number | null
          id?: string
          is_active?: boolean
          name?: string
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "catalog_products_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "catalog_products_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations_public"
            referencedColumns: ["id"]
          },
        ]
      }
      catalog_services: {
        Row: {
          category: string
          created_at: string
          default_price: number
          fixed_commission: number | null
          id: string
          is_active: boolean
          name: string
          organization_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          default_price?: number
          fixed_commission?: number | null
          id?: string
          is_active?: boolean
          name: string
          organization_id: string
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          default_price?: number
          fixed_commission?: number | null
          id?: string
          is_active?: boolean
          name?: string
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "catalog_services_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "catalog_services_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations_public"
            referencedColumns: ["id"]
          },
        ]
      }
      championship_configs: {
        Row: {
          created_at: string
          extra_high_multiplier: number
          extra_high_threshold: number
          extra_points: number
          extras_enabled: boolean
          id: string
          min_revenue: number
          name: string
          organization_id: string
          penalty_dayoff_enabled: boolean
          penalty_dayoff_points: number
          penalty_unconverted_enabled: boolean
          penalty_unconverted_points: number
          plan_multipliers: NonNullable<Json>
          product_points: number
          products_enabled: boolean
          revenue_enabled: boolean
          revenue_points_per_1000: number
          subscription_points: number
          subscriptions_enabled: boolean
          ticket_enabled: boolean
          ticket_tiers: NonNullable<Json>
          updated_at: string
          updated_by: string | null
          validation_enabled: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          extra_high_multiplier?: number
          extra_high_threshold?: number
          extra_points?: number
          extras_enabled?: boolean
          id?: string
          min_revenue?: number
          name?: string
          organization_id: string
          penalty_dayoff_enabled?: boolean
          penalty_dayoff_points?: number
          penalty_unconverted_enabled?: boolean
          penalty_unconverted_points?: number
          plan_multipliers?: NonNullable<Json>
          product_points?: number
          products_enabled?: boolean
          revenue_enabled?: boolean
          revenue_points_per_1000?: number
          subscription_points?: number
          subscriptions_enabled?: boolean
          ticket_enabled?: boolean
          ticket_tiers?: NonNullable<Json>
          updated_at?: string
          updated_by?: string | null
          validation_enabled?: boolean
        }
        Update: {
          created_at?: string
          extra_high_multiplier?: number
          extra_high_threshold?: number
          extra_points?: number
          extras_enabled?: boolean
          id?: string
          min_revenue?: number
          name?: string
          organization_id?: string
          penalty_dayoff_enabled?: boolean
          penalty_dayoff_points?: number
          penalty_unconverted_enabled?: boolean
          penalty_unconverted_points?: number
          plan_multipliers?: NonNullable<Json>
          product_points?: number
          products_enabled?: boolean
          revenue_enabled?: boolean
          revenue_points_per_1000?: number
          subscription_points?: number
          subscriptions_enabled?: boolean
          ticket_enabled?: boolean
          ticket_tiers?: NonNullable<Json>
          updated_at?: string
          updated_by?: string | null
          validation_enabled?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "championship_configs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "championship_configs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations_public"
            referencedColumns: ["id"]
          },
        ]
      }
      client_origin_recompute_logs: {
        Row: {
          duration_ms: number | null
          errors: NonNullable<Json>
          id: string
          no_history: number
          organization_id: string | null
          ran_at: string
          scanned: number
          unchanged: number
          updated: number
        }
        ComputedFields: never
        Insert: {
          duration_ms?: number | null
          errors?: NonNullable<Json>
          id?: string
          no_history?: number
          organization_id?: string | null
          ran_at?: string
          scanned?: number
          unchanged?: number
          updated?: number
        }
        Update: {
          duration_ms?: number | null
          errors?: NonNullable<Json>
          id?: string
          no_history?: number
          organization_id?: string | null
          ran_at?: string
          scanned?: number
          unchanged?: number
          updated?: number
        }
        Relationships: []
      }
      client_purchase_history: {
        Row: {
          amount: number
          client_name: string
          created_at: string
          id: string
          item_name: string
          item_type: string
          mobile_phone: string
          organization_id: string
          purchased_at: string
          quantity: number
        }
        ComputedFields: never
        Insert: {
          amount?: number
          client_name: string
          created_at?: string
          id?: string
          item_name: string
          item_type: string
          mobile_phone: string
          organization_id: string
          purchased_at?: string
          quantity?: number
        }
        Update: {
          amount?: number
          client_name?: string
          created_at?: string
          id?: string
          item_name?: string
          item_type?: string
          mobile_phone?: string
          organization_id?: string
          purchased_at?: string
          quantity?: number
        }
        Relationships: [
          {
            foreignKeyName: "client_purchase_history_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_purchase_history_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations_public"
            referencedColumns: ["id"]
          },
        ]
      }
      clients: {
        Row: {
          created_at: string
          id: string
          migrated_from_legacy: boolean
          mobile_phone: string
          name: string
          normalized_name: string | null
          organization_id: string
          subscription_cancel_reason: string | null
          subscription_cancelled_at: string | null
          subscription_due_date: string | null
          subscription_due_policy: string
          subscription_last_late_days: number | null
          subscription_last_payment_at: string | null
          subscription_payment_shift_flagged_at: string | null
          subscription_plan_id: string | null
          subscription_started_at: string | null
          subscription_unit_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          migrated_from_legacy?: boolean
          mobile_phone: string
          name: string
          normalized_name?: never
          organization_id: string
          subscription_cancel_reason?: string | null
          subscription_cancelled_at?: string | null
          subscription_due_date?: string | null
          subscription_due_policy?: string
          subscription_last_late_days?: number | null
          subscription_last_payment_at?: string | null
          subscription_payment_shift_flagged_at?: string | null
          subscription_plan_id?: string | null
          subscription_started_at?: string | null
          subscription_unit_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          migrated_from_legacy?: boolean
          mobile_phone?: string
          name?: string
          normalized_name?: never
          organization_id?: string
          subscription_cancel_reason?: string | null
          subscription_cancelled_at?: string | null
          subscription_due_date?: string | null
          subscription_due_policy?: string
          subscription_last_late_days?: number | null
          subscription_last_payment_at?: string | null
          subscription_payment_shift_flagged_at?: string | null
          subscription_plan_id?: string | null
          subscription_started_at?: string | null
          subscription_unit_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "clients_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clients_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clients_subscription_plan_id_fkey"
            columns: ["subscription_plan_id"]
            isOneToOne: false
            referencedRelation: "subscription_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      controller_import_batches: {
        Row: {
          created_at: string
          created_by: string | null
          file_name: string | null
          id: string
          organization_id: string
          row_count: number
          total_value: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          file_name?: string | null
          id?: string
          organization_id: string
          row_count?: number
          total_value?: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          file_name?: string | null
          id?: string
          organization_id?: string
          row_count?: number
          total_value?: number
        }
        Relationships: [
          {
            foreignKeyName: "controller_import_batches_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "controller_import_batches_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations_public"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_productions: {
        Row: {
          barber_id: string
          clients_count: number
          coach_message: string | null
          commission_earned: number
          confirmed_presence: boolean
          created_at: string
          date: string
          id: string
          last_coach_at: string | null
          manual_basic_total: number | null
          manual_clients_count: number | null
          manual_extra_total: number | null
          manual_products_count: number | null
          manual_products_total: number | null
          manual_services_count: number | null
          organization_id: string
          presence_type: string | null
          products_count: number
          products_total: number
          services_basic_total: number | null
          services_count: number
          services_extra_total: number | null
          services_total: number
          tx_basic_total: number | null
          tx_clients_count: number | null
          tx_commission_earned: number | null
          tx_extra_total: number | null
          tx_products_count: number | null
          tx_products_total: number | null
          tx_services_count: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          barber_id: string
          clients_count?: number
          coach_message?: string | null
          commission_earned?: number
          confirmed_presence?: boolean
          created_at?: string
          date: string
          id?: string
          last_coach_at?: string | null
          manual_basic_total?: number | null
          manual_clients_count?: number | null
          manual_extra_total?: number | null
          manual_products_count?: number | null
          manual_products_total?: number | null
          manual_services_count?: number | null
          organization_id: string
          presence_type?: string | null
          products_count?: number
          products_total?: number
          services_basic_total?: number | null
          services_count?: number
          services_extra_total?: number | null
          services_total?: number
          tx_basic_total?: number | null
          tx_clients_count?: number | null
          tx_commission_earned?: number | null
          tx_extra_total?: number | null
          tx_products_count?: number | null
          tx_products_total?: number | null
          tx_services_count?: number | null
          updated_at?: string
        }
        Update: {
          barber_id?: string
          clients_count?: number
          coach_message?: string | null
          commission_earned?: number
          confirmed_presence?: boolean
          created_at?: string
          date?: string
          id?: string
          last_coach_at?: string | null
          manual_basic_total?: number | null
          manual_clients_count?: number | null
          manual_extra_total?: number | null
          manual_products_count?: number | null
          manual_products_total?: number | null
          manual_services_count?: number | null
          organization_id?: string
          presence_type?: string | null
          products_count?: number
          products_total?: number
          services_basic_total?: number | null
          services_count?: number
          services_extra_total?: number | null
          services_total?: number
          tx_basic_total?: number | null
          tx_clients_count?: number | null
          tx_commission_earned?: number | null
          tx_extra_total?: number | null
          tx_products_count?: number | null
          tx_products_total?: number | null
          tx_services_count?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_productions_barber_id_fkey"
            columns: ["barber_id"]
            isOneToOne: false
            referencedRelation: "barbers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_productions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_productions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations_public"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_integracao: {
        Row: {
          created_at: string
          daily_production_id: string
          data_venda: string
          id: string
          organization_id: string
          unit_id: string
          updated_at: string
          valor_comissao: number
          valor_venda: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          daily_production_id: string
          data_venda: string
          id?: string
          organization_id: string
          unit_id: string
          updated_at?: string
          valor_comissao?: number
          valor_venda?: number
        }
        Update: {
          created_at?: string
          daily_production_id?: string
          data_venda?: string
          id?: string
          organization_id?: string
          unit_id?: string
          updated_at?: string
          valor_comissao?: number
          valor_venda?: number
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_integracao_daily_production_id_fkey"
            columns: ["daily_production_id"]
            isOneToOne: true
            referencedRelation: "daily_productions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_integracao_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_integracao_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations_public"
            referencedColumns: ["id"]
          },
        ]
      }
      monthly_goals: {
        Row: {
          barber_id: string
          created_at: string
          id: string
          month: number
          organization_id: string
          target_commission: number
          target_extras_per_client: number | null
          target_frequency_uplift_pct: number | null
          target_new_clubs: number | null
          target_productivity_pct: number | null
          target_products_revenue: number | null
          updated_at: string
          work_days: number
          year: number
        }
        ComputedFields: never
        Insert: {
          barber_id: string
          created_at?: string
          id?: string
          month: number
          organization_id: string
          target_commission: number
          target_extras_per_client?: number | null
          target_frequency_uplift_pct?: number | null
          target_new_clubs?: number | null
          target_productivity_pct?: number | null
          target_products_revenue?: number | null
          updated_at?: string
          work_days: number
          year: number
        }
        Update: {
          barber_id?: string
          created_at?: string
          id?: string
          month?: number
          organization_id?: string
          target_commission?: number
          target_extras_per_client?: number | null
          target_frequency_uplift_pct?: number | null
          target_new_clubs?: number | null
          target_productivity_pct?: number | null
          target_products_revenue?: number | null
          updated_at?: string
          work_days?: number
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "monthly_goals_barber_id_fkey"
            columns: ["barber_id"]
            isOneToOne: false
            referencedRelation: "barbers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "monthly_goals_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "monthly_goals_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations_public"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_holidays: {
        Row: {
          created_at: string
          date: string
          description: string | null
          id: string
          organization_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date: string
          description?: string | null
          id?: string
          organization_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          date?: string
          description?: string | null
          id?: string
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_holidays_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_holidays_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations_public"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          access_expires_at: string | null
          auto_deactivate: boolean
          championship_name: string
          created_at: string
          has_subscription_module: boolean
          id: string
          name: string
          stripe_customer_id: string | null
          subscription_status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          access_expires_at?: string | null
          auto_deactivate?: boolean
          championship_name?: string
          created_at?: string
          has_subscription_module?: boolean
          id?: string
          name: string
          stripe_customer_id?: string | null
          subscription_status?: string
          updated_at?: string
        }
        Update: {
          access_expires_at?: string | null
          auto_deactivate?: boolean
          championship_name?: string
          created_at?: string
          has_subscription_module?: boolean
          id?: string
          name?: string
          stripe_customer_id?: string | null
          subscription_status?: string
          updated_at?: string
        }
        Relationships: []
      }
      performance_alert_run_logs: {
        Row: {
          alerts_created: number
          alerts_updated: number
          duration_ms: number | null
          errors: NonNullable<Json>
          id: string
          metas_processadas: number
          other_errors: number
          pacing_errors: number
          ran_at: string
        }
        ComputedFields: never
        Insert: {
          alerts_created?: number
          alerts_updated?: number
          duration_ms?: number | null
          errors?: NonNullable<Json>
          id?: string
          metas_processadas?: number
          other_errors?: number
          pacing_errors?: number
          ran_at?: string
        }
        Update: {
          alerts_created?: number
          alerts_updated?: number
          duration_ms?: number | null
          errors?: NonNullable<Json>
          id?: string
          metas_processadas?: number
          other_errors?: number
          pacing_errors?: number
          ran_at?: string
        }
        Relationships: []
      }
      performance_alerts: {
        Row: {
          alerta_tipo: string
          barber_id: string
          created_at: string
          dias_restantes: number | null
          id: string
          mes_referencia: string
          organization_id: string
          percentual_atingido: number | null
          status: string
          updated_at: string
          valor_deficit_r$: number
        }
        ComputedFields: never
        Insert: {
          alerta_tipo: string
          barber_id: string
          created_at?: string
          dias_restantes?: number | null
          id?: string
          mes_referencia: string
          organization_id: string
          percentual_atingido?: number | null
          status?: string
          updated_at?: string
          valor_deficit_r$?: number
        }
        Update: {
          alerta_tipo?: string
          barber_id?: string
          created_at?: string
          dias_restantes?: number | null
          id?: string
          mes_referencia?: string
          organization_id?: string
          percentual_atingido?: number | null
          status?: string
          updated_at?: string
          valor_deficit_r$?: number
        }
        Relationships: [
          {
            foreignKeyName: "performance_alerts_barber_id_fkey"
            columns: ["barber_id"]
            isOneToOne: false
            referencedRelation: "barbers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "performance_alerts_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "performance_alerts_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations_public"
            referencedColumns: ["id"]
          },
        ]
      }
      presentation_slide_overrides: {
        Row: {
          created_at: string
          id: string
          month: number
          organization_id: string
          payload: NonNullable<Json>
          period_end: string | null
          period_start: string | null
          slide_key: string
          unit_key: string
          updated_at: string
          updated_by: string | null
          year: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          month: number
          organization_id: string
          payload?: NonNullable<Json>
          period_end?: string | null
          period_start?: string | null
          slide_key: string
          unit_key?: string
          updated_at?: string
          updated_by?: string | null
          year: number
        }
        Update: {
          created_at?: string
          id?: string
          month?: number
          organization_id?: string
          payload?: NonNullable<Json>
          period_end?: string | null
          period_start?: string | null
          slide_key?: string
          unit_key?: string
          updated_at?: string
          updated_by?: string | null
          year?: number
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          full_name: string | null
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          full_name?: string | null
          id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          full_name?: string | null
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          barber_id: string
          created_at: string
          endpoint: string
          id: string
          is_active: boolean
          organization_id: string
          p256dh: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          barber_id: string
          created_at?: string
          endpoint: string
          id?: string
          is_active?: boolean
          organization_id: string
          p256dh: string
          updated_at?: string
          user_id: string
        }
        Update: {
          auth?: string
          barber_id?: string
          created_at?: string
          endpoint?: string
          id?: string
          is_active?: boolean
          organization_id?: string
          p256dh?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_subscriptions_barber_id_fkey"
            columns: ["barber_id"]
            isOneToOne: false
            referencedRelation: "barbers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "push_subscriptions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "push_subscriptions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations_public"
            referencedColumns: ["id"]
          },
        ]
      }
      ranking_custom_names: {
        Row: {
          created_at: string
          custom_name: string
          id: string
          is_active: boolean
          organization_id: string
          ranking_key: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          custom_name: string
          id?: string
          is_active?: boolean
          organization_id: string
          ranking_key: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          custom_name?: string
          id?: string
          is_active?: boolean
          organization_id?: string
          ranking_key?: string
          updated_at?: string
        }
        Relationships: []
      }
      sale_transactions: {
        Row: {
          attribution_source: string | null
          barber_id: string | null
          catalog_product_id: string | null
          catalog_service_id: string | null
          client_name: string | null
          commission_amount: number
          commission_rate_used: number
          created_at: string
          created_by: string | null
          daily_production_id: string | null
          description: string | null
          downgrade_reason: string | null
          id: string
          import_batch_id: string | null
          is_new_client: boolean | null
          item_name: string
          item_type: string
          mobile_phone: string | null
          organization_id: string
          previous_plan_id: string | null
          previous_price: number | null
          price_sold: number
          service_category: string | null
          source: string
          subscription_action: string | null
          subscription_plan_id: string | null
          unit_id: string | null
        }
        ComputedFields: never
        Insert: {
          attribution_source?: string | null
          barber_id?: string | null
          catalog_product_id?: string | null
          catalog_service_id?: string | null
          client_name?: string | null
          commission_amount: number
          commission_rate_used: number
          created_at?: string
          created_by?: string | null
          daily_production_id?: string | null
          description?: string | null
          downgrade_reason?: string | null
          id?: string
          import_batch_id?: string | null
          is_new_client?: boolean | null
          item_name: string
          item_type: string
          mobile_phone?: string | null
          organization_id: string
          previous_plan_id?: string | null
          previous_price?: number | null
          price_sold: number
          service_category?: string | null
          source?: string
          subscription_action?: string | null
          subscription_plan_id?: string | null
          unit_id?: string | null
        }
        Update: {
          attribution_source?: string | null
          barber_id?: string | null
          catalog_product_id?: string | null
          catalog_service_id?: string | null
          client_name?: string | null
          commission_amount?: number
          commission_rate_used?: number
          created_at?: string
          created_by?: string | null
          daily_production_id?: string | null
          description?: string | null
          downgrade_reason?: string | null
          id?: string
          import_batch_id?: string | null
          is_new_client?: boolean | null
          item_name?: string
          item_type?: string
          mobile_phone?: string | null
          organization_id?: string
          previous_plan_id?: string | null
          previous_price?: number | null
          price_sold?: number
          service_category?: string | null
          source?: string
          subscription_action?: string | null
          subscription_plan_id?: string | null
          unit_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sale_transactions_barber_id_fkey"
            columns: ["barber_id"]
            isOneToOne: false
            referencedRelation: "barbers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sale_transactions_catalog_product_id_fkey"
            columns: ["catalog_product_id"]
            isOneToOne: false
            referencedRelation: "catalog_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sale_transactions_catalog_service_id_fkey"
            columns: ["catalog_service_id"]
            isOneToOne: false
            referencedRelation: "catalog_services"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sale_transactions_daily_production_id_fkey"
            columns: ["daily_production_id"]
            isOneToOne: false
            referencedRelation: "daily_productions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sale_transactions_import_batch_id_fkey"
            columns: ["import_batch_id"]
            isOneToOne: false
            referencedRelation: "controller_import_batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sale_transactions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sale_transactions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sale_transactions_subscription_plan_id_fkey"
            columns: ["subscription_plan_id"]
            isOneToOne: false
            referencedRelation: "subscription_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sale_transactions_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
        ]
      }
      subscription_plan_services: {
        Row: {
          catalog_service_id: string
          created_at: string
          id: string
          organization_id: string
          subscription_plan_id: string
        }
        ComputedFields: never
        Insert: {
          catalog_service_id: string
          created_at?: string
          id?: string
          organization_id: string
          subscription_plan_id: string
        }
        Update: {
          catalog_service_id?: string
          created_at?: string
          id?: string
          organization_id?: string
          subscription_plan_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscription_plan_services_catalog_service_id_fkey"
            columns: ["catalog_service_id"]
            isOneToOne: false
            referencedRelation: "catalog_services"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscription_plan_services_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscription_plan_services_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscription_plan_services_subscription_plan_id_fkey"
            columns: ["subscription_plan_id"]
            isOneToOne: false
            referencedRelation: "subscription_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      subscription_plans: {
        Row: {
          active: boolean
          created_at: string
          id: string
          name: string
          organization_id: string
          price: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          name: string
          organization_id: string
          price?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          name?: string
          organization_id?: string
          price?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscription_plans_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscription_plans_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations_public"
            referencedColumns: ["id"]
          },
        ]
      }
      unit_seasonality_config: {
        Row: {
          created_at: string
          id: string
          manual_weights: number[] | null
          organization_id: string
          source: Database["public"]["Enums"]["seasonality_source"]
          unit_id: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          manual_weights?: number[] | null
          organization_id: string
          source?: Database["public"]["Enums"]["seasonality_source"]
          unit_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          manual_weights?: number[] | null
          organization_id?: string
          source?: Database["public"]["Enums"]["seasonality_source"]
          unit_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "unit_seasonality_config_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "unit_seasonality_config_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "unit_seasonality_config_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: true
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
        ]
      }
      unit_weekly_growth: {
        Row: {
          growth_pct: number
          id: string
          organization_id: string
          unit_id: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          growth_pct?: number
          id?: string
          organization_id: string
          unit_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          growth_pct?: number
          id?: string
          organization_id?: string
          unit_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "unit_weekly_growth_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "unit_weekly_growth_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "unit_weekly_growth_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
        ]
      }
      units: {
        Row: {
          created_at: string
          external_unit_id: string | null
          id: string
          name: string
          organization_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          external_unit_id?: string | null
          id?: string
          name: string
          organization_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          external_unit_id?: string | null
          id?: string
          name?: string
          organization_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "units_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "units_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations_public"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          organization_id: string | null
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          organization_id?: string | null
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          organization_id?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_roles_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations_public"
            referencedColumns: ["id"]
          },
        ]
      }
      war_plan_executions: {
        Row: {
          barber_id: string
          clients_in_agenda: number | null
          created_at: string
          date: string
          id: string
          organization_id: string
          plan_text: string | null
          result_avg_ticket: number | null
          result_calculated_at: string | null
          result_clients: number | null
          result_commission: number | null
          result_extras_count: number | null
          result_extras_ratio: number | null
          result_products_count: number | null
          result_revenue: number | null
          result_vs_target_pct: number | null
          strategy_focus: string | null
          strategy_id: string
          strategy_name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          barber_id: string
          clients_in_agenda?: number | null
          created_at?: string
          date: string
          id?: string
          organization_id: string
          plan_text?: string | null
          result_avg_ticket?: number | null
          result_calculated_at?: string | null
          result_clients?: number | null
          result_commission?: number | null
          result_extras_count?: number | null
          result_extras_ratio?: number | null
          result_products_count?: number | null
          result_revenue?: number | null
          result_vs_target_pct?: number | null
          strategy_focus?: string | null
          strategy_id: string
          strategy_name: string
          updated_at?: string
        }
        Update: {
          barber_id?: string
          clients_in_agenda?: number | null
          created_at?: string
          date?: string
          id?: string
          organization_id?: string
          plan_text?: string | null
          result_avg_ticket?: number | null
          result_calculated_at?: string | null
          result_clients?: number | null
          result_commission?: number | null
          result_extras_count?: number | null
          result_extras_ratio?: number | null
          result_products_count?: number | null
          result_revenue?: number | null
          result_vs_target_pct?: number | null
          strategy_focus?: string | null
          strategy_id?: string
          strategy_name?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      organizations_public: {
        Row: {
          championship_name: string | null
          has_subscription_module: boolean | null
          id: string | null
          name: string | null
          subscription_status: string | null
        }
        ComputedFields: never
        Insert: {
          championship_name?: string | null
          has_subscription_module?: boolean | null
          id?: string | null
          name?: string | null
          subscription_status?: string | null
        }
        Update: {
          championship_name?: string | null
          has_subscription_module?: boolean | null
          id?: string | null
          name?: string | null
          subscription_status?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      apply_auto_origin_units: {
        Args: { p_organization_id: string }
        Returns: Json
      }
      auto_replicate_goals: { Args: Record<PropertyKey, never>; Returns: Json }
      calc_expected_pacing: {
        Args: { p_barber_id: string; p_ref_date?: string }
        Returns: {
          expected_commission: number
          expected_percent: number
          target_commission: number
          working_days_passed: number
          working_days_total: number
        }[]
      }
      calc_expected_pacing_batch: {
        Args: { p_organization_id: string; p_ref_date?: string }
        Returns: {
          barber_id: string
          comissao_acumulada: number
          expected_commission: number
          expected_percent: number
          target_commission: number
          working_days_passed: number
          working_days_total: number
        }[]
      }
      cleanup_old_client_names: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      controller_create_subscription_plan: {
        Args: { p_name: string; p_organization_id: string; p_price: number }
        Returns: string
      }
      create_sale_and_ensure_production: {
        Args: {
          p_barber_id?: string
          p_date?: string
          p_organization_id: string
          p_source?: string
          p_transactions?: Json
          p_unit_id?: string
        }
        Returns: string
      }
      get_audit_finding_rows: {
        Args: {
          p_check_key: string
          p_end: string
          p_limit?: number
          p_offset?: number
          p_organization_id?: string
          p_start: string
          p_unit_id?: string
        }
        Returns: Json
      }
      get_barber_deep_analysis: {
        Args: {
          p_barber_id: string
          p_end: string
          p_organization_id: string
          p_start: string
        }
        Returns: Json
      }
      get_barber_report_range: {
        Args: {
          p_barber_id: string
          p_end: string
          p_start: string
          p_unit_id?: string
        }
        Returns: Json
      }
      get_barber_subscriber_phones: {
        Args: { p_barber_id: string; p_end: string; p_start: string }
        Returns: {
          mobile_phone: string
        }[]
      }
      get_championship_details: {
        Args: {
          p_end_date: string
          p_extra_threshold?: number
          p_start_date: string
          p_unit_id?: string
        }
        Returns: {
          barber_id: string
          days_off_count: number
          extras_high_count: number
          new_clients_unconverted: number
          subs_by_plan: Json
        }[]
      }
      get_client_units_by_phones: {
        Args: { p_organization_id: string; p_phones: string[] }
        Returns: {
          mobile_phone: string
          unit_id: string
        }[]
      }
      get_clients_subscription_summary: {
        Args: { p_organization_id: string }
        Returns: {
          has_history: boolean
          last_paid_at: string
          mobile_phone: string
        }[]
      }
      get_inactive_clients: {
        Args: { p_barber_id?: string; p_ref_date?: string; p_unit_id?: string }
        Returns: {
          bucket: string
          client_name: string
          days_inactive: number
          is_subscriber: boolean
          last_barber_name: string
          last_unit_name: string
          last_visit: string
          mobile_phone: string
          previous_visit: string
          total_spent: number
          visits: number
        }[]
      }
      get_manager_report_stats: {
        Args: {
          p_barber_id?: string
          p_date_from: string
          p_date_to: string
          p_unit_id?: string
        }
        Returns: {
          average_ticket: number
          total_clients: number
          total_commission: number
          total_revenue: number
        }[]
      }
      get_monthly_presentation: {
        Args: { p_month: number; p_unit_id?: string; p_year: number }
        Returns: Json
      }
      get_organization_rankings: {
        Args: { p_end_date: string; p_start_date: string; p_unit_id?: string }
        Returns: {
          barber_id: string
          barber_name: string
          clients_count: number
          commission_earned: number
          extras_count: number
          products_count: number
          products_total: number
          services_basic_total: number
          services_extra_total: number
          services_total: number
          subscriptions_count: number
          unit_name: string
        }[]
      }
      get_presentation_data_range: {
        Args: {
          p_compare_end: string
          p_compare_start: string
          p_period_end: string
          p_period_start: string
          p_target_ratio?: number
          p_unit_id?: string
        }
        Returns: Json
      }
      get_report_audit_findings: {
        Args: {
          p_end: string
          p_organization_id?: string
          p_start: string
          p_unit_id?: string
        }
        Returns: Json
      }
      get_subscription_intelligence: {
        Args: {
          p_end_date: string
          p_source_filter?: string
          p_start_date: string
          p_unit_id?: string
        }
        Returns: Json
      }
      get_subscription_portfolio_overview: {
        Args: { p_unit_id?: string }
        Returns: Json
      }
      get_unit_weekday_heatmap: {
        Args: {
          p_period_end: string
          p_period_start: string
          p_unit_id?: string
        }
        Returns: Json
      }
      get_unit_weekly_weights: {
        Args: { p_month: number; p_unit_id: string; p_year: number }
        Returns: Json
      }
      get_user_organization: { Args: { _user_id: string }; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      recalc_war_plan_result: {
        Args: { p_barber_id: string; p_date: string }
        Returns: undefined
      }
      recompute_all_client_origins: {
        Args: { p_organization_id: string }
        Returns: Json
      }
      safe_jsonb: { Args: { p: string }; Returns: Json }
      save_subscription_plan: {
        Args: {
          p_name: string
          p_organization_id: string
          p_plan_id: string
          p_price: number
          p_service_ids: string[]
        }
        Returns: string
      }
      suggest_client_origin_units: {
        Args: { p_organization_id: string }
        Returns: {
          basis: string
          client_id: string
          recent_visits: number
          suggested_barber_id: string
          suggested_barber_name: string
          suggested_unit_id: string
          suggested_unit_name: string
        }[]
      }
    }
    Enums: {
      app_role: "super_admin" | "manager" | "barber" | "controller"
      seasonality_source:
        | "linear"
        | "previous_year"
        | "trailing_3m"
        | "combined"
        | "manual"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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
      app_role: ["super_admin", "manager", "barber", "controller"],
      seasonality_source: [
        "linear",
        "previous_year",
        "trailing_3m",
        "combined",
        "manual",
      ],
    },
  },
} as const
