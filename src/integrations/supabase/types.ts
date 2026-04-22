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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      addresses: {
        Row: {
          city: string
          contact_name: string | null
          contact_phone: string | null
          country: Database["public"]["Enums"]["country_code"]
          created_at: string
          has_pets: boolean
          id: string
          instructions: string | null
          is_self: boolean
          label: string
          num_bedrooms: number
          pet_caged: boolean | null
          pet_type: string | null
          postal_code: string
          property_type: Database["public"]["Enums"]["property_type"]
          state_province: string | null
          street: string
          updated_at: string
          user_id: string
        }
        Insert: {
          city: string
          contact_name?: string | null
          contact_phone?: string | null
          country: Database["public"]["Enums"]["country_code"]
          created_at?: string
          has_pets?: boolean
          id?: string
          instructions?: string | null
          is_self?: boolean
          label?: string
          num_bedrooms?: number
          pet_caged?: boolean | null
          pet_type?: string | null
          postal_code: string
          property_type?: Database["public"]["Enums"]["property_type"]
          state_province?: string | null
          street: string
          updated_at?: string
          user_id: string
        }
        Update: {
          city?: string
          contact_name?: string | null
          contact_phone?: string | null
          country?: Database["public"]["Enums"]["country_code"]
          created_at?: string
          has_pets?: boolean
          id?: string
          instructions?: string | null
          is_self?: boolean
          label?: string
          num_bedrooms?: number
          pet_caged?: boolean | null
          pet_type?: string | null
          postal_code?: string
          property_type?: Database["public"]["Enums"]["property_type"]
          state_province?: string | null
          street?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      bookings: {
        Row: {
          address_id: string
          completion_photo_url: string | null
          created_at: string
          customer_id: string
          extra_time_minutes: number
          extras: Json | null
          id: string
          job_started_at: string | null
          notes: string | null
          package_id: string
          provider_id: string | null
          schedule_id: string | null
          scheduled_date: string
          scheduled_time: string
          status: Database["public"]["Enums"]["booking_status"]
          total_price: number
          total_time_minutes: number
          updated_at: string
        }
        Insert: {
          address_id: string
          completion_photo_url?: string | null
          created_at?: string
          customer_id: string
          extra_time_minutes?: number
          extras?: Json | null
          id?: string
          job_started_at?: string | null
          notes?: string | null
          package_id: string
          provider_id?: string | null
          schedule_id?: string | null
          scheduled_date: string
          scheduled_time: string
          status?: Database["public"]["Enums"]["booking_status"]
          total_price: number
          total_time_minutes: number
          updated_at?: string
        }
        Update: {
          address_id?: string
          completion_photo_url?: string | null
          created_at?: string
          customer_id?: string
          extra_time_minutes?: number
          extras?: Json | null
          id?: string
          job_started_at?: string | null
          notes?: string | null
          package_id?: string
          provider_id?: string | null
          schedule_id?: string | null
          scheduled_date?: string
          scheduled_time?: string
          status?: Database["public"]["Enums"]["booking_status"]
          total_price?: number
          total_time_minutes?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bookings_address_id_fkey"
            columns: ["address_id"]
            isOneToOne: false
            referencedRelation: "addresses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "packages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_schedule_id_fkey"
            columns: ["schedule_id"]
            isOneToOne: false
            referencedRelation: "recurring_schedules"
            referencedColumns: ["id"]
          },
        ]
      }
      cta_banners: {
        Row: {
          bg_color: string
          button_bg_color: string
          button_link: string
          button_text: string
          button_text_color: string
          button_text_pt: string | null
          created_at: string
          id: string
          image_alt: string | null
          image_url: string
          is_active: boolean
          sort_order: number
          text_color: string
          title: string
          title_pt: string | null
        }
        Insert: {
          bg_color?: string
          button_bg_color?: string
          button_link?: string
          button_text: string
          button_text_color?: string
          button_text_pt?: string | null
          created_at?: string
          id?: string
          image_alt?: string | null
          image_url: string
          is_active?: boolean
          sort_order?: number
          text_color?: string
          title: string
          title_pt?: string | null
        }
        Update: {
          bg_color?: string
          button_bg_color?: string
          button_link?: string
          button_text?: string
          button_text_color?: string
          button_text_pt?: string | null
          created_at?: string
          id?: string
          image_alt?: string | null
          image_url?: string
          is_active?: boolean
          sort_order?: number
          text_color?: string
          title?: string
          title_pt?: string | null
        }
        Relationships: []
      }
      customer_reviews: {
        Row: {
          booking_id: string
          comment: string | null
          created_at: string
          customer_id: string
          id: string
          provider_id: string
          rating: number
        }
        Insert: {
          booking_id: string
          comment?: string | null
          created_at?: string
          customer_id: string
          id?: string
          provider_id: string
          rating: number
        }
        Update: {
          booking_id?: string
          comment?: string | null
          created_at?: string
          customer_id?: string
          id?: string
          provider_id?: string
          rating?: number
        }
        Relationships: [
          {
            foreignKeyName: "customer_reviews_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: true
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_transactions: {
        Row: {
          amount: number
          booking_id: string | null
          created_at: string
          customer_id: string
          description: string | null
          failure_reason: string | null
          id: string
          payment_card_id: string | null
          status: Database["public"]["Enums"]["customer_txn_status"]
          stripe_charge_id: string | null
        }
        Insert: {
          amount: number
          booking_id?: string | null
          created_at?: string
          customer_id: string
          description?: string | null
          failure_reason?: string | null
          id?: string
          payment_card_id?: string | null
          status?: Database["public"]["Enums"]["customer_txn_status"]
          stripe_charge_id?: string | null
        }
        Update: {
          amount?: number
          booking_id?: string | null
          created_at?: string
          customer_id?: string
          description?: string | null
          failure_reason?: string | null
          id?: string
          payment_card_id?: string | null
          status?: Database["public"]["Enums"]["customer_txn_status"]
          stripe_charge_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "customer_transactions_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_transactions_payment_card_id_fkey"
            columns: ["payment_card_id"]
            isOneToOne: false
            referencedRelation: "payment_cards"
            referencedColumns: ["id"]
          },
        ]
      }
      extra_time_requests: {
        Row: {
          booking_id: string
          created_at: string
          id: string
          minutes: number
          provider_id: string
          reason: string
          responded_at: string | null
          status: Database["public"]["Enums"]["extra_time_status"]
        }
        Insert: {
          booking_id: string
          created_at?: string
          id?: string
          minutes?: number
          provider_id: string
          reason: string
          responded_at?: string | null
          status?: Database["public"]["Enums"]["extra_time_status"]
        }
        Update: {
          booking_id?: string
          created_at?: string
          id?: string
          minutes?: number
          provider_id?: string
          reason?: string
          responded_at?: string | null
          status?: Database["public"]["Enums"]["extra_time_status"]
        }
        Relationships: [
          {
            foreignKeyName: "extra_time_requests_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      extras: {
        Row: {
          country: Database["public"]["Enums"]["country_code"]
          created_at: string
          id: string
          is_active: boolean
          name_en: string
          name_pt: string
          price: number
          time_minutes: number
        }
        Insert: {
          country: Database["public"]["Enums"]["country_code"]
          created_at?: string
          id?: string
          is_active?: boolean
          name_en: string
          name_pt: string
          price: number
          time_minutes?: number
        }
        Update: {
          country?: Database["public"]["Enums"]["country_code"]
          created_at?: string
          id?: string
          is_active?: boolean
          name_en?: string
          name_pt?: string
          price?: number
          time_minutes?: number
        }
        Relationships: []
      }
      job_applications: {
        Row: {
          booking_id: string
          created_at: string
          id: string
          message: string | null
          provider_id: string
          status: Database["public"]["Enums"]["application_status"]
          updated_at: string
        }
        Insert: {
          booking_id: string
          created_at?: string
          id?: string
          message?: string | null
          provider_id: string
          status?: Database["public"]["Enums"]["application_status"]
          updated_at?: string
        }
        Update: {
          booking_id?: string
          created_at?: string
          id?: string
          message?: string | null
          provider_id?: string
          status?: Database["public"]["Enums"]["application_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_applications_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          booking_id: string
          content: string
          created_at: string
          id: string
          read: boolean
          sender_id: string
        }
        Insert: {
          booking_id: string
          content: string
          created_at?: string
          id?: string
          read?: boolean
          sender_id: string
        }
        Update: {
          booking_id?: string
          content?: string
          created_at?: string
          id?: string
          read?: boolean
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string
          created_at: string
          data: Json | null
          id: string
          read: boolean
          title: string
          type: string
          user_id: string
        }
        Insert: {
          body: string
          created_at?: string
          data?: Json | null
          id?: string
          read?: boolean
          title: string
          type?: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          data?: Json | null
          id?: string
          read?: boolean
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      packages: {
        Row: {
          base_price: number
          base_time_minutes: number
          country: Database["public"]["Enums"]["country_code"]
          created_at: string
          description_en: string | null
          description_pt: string | null
          id: string
          is_active: boolean
          name_en: string
          name_pt: string
          package_type: Database["public"]["Enums"]["package_type"]
          updated_at: string
        }
        Insert: {
          base_price: number
          base_time_minutes: number
          country: Database["public"]["Enums"]["country_code"]
          created_at?: string
          description_en?: string | null
          description_pt?: string | null
          id?: string
          is_active?: boolean
          name_en: string
          name_pt: string
          package_type: Database["public"]["Enums"]["package_type"]
          updated_at?: string
        }
        Update: {
          base_price?: number
          base_time_minutes?: number
          country?: Database["public"]["Enums"]["country_code"]
          created_at?: string
          description_en?: string | null
          description_pt?: string | null
          id?: string
          is_active?: boolean
          name_en?: string
          name_pt?: string
          package_type?: Database["public"]["Enums"]["package_type"]
          updated_at?: string
        }
        Relationships: []
      }
      payment_cards: {
        Row: {
          brand: string
          cardholder_name: string
          created_at: string
          exp_month: number
          exp_year: number
          id: string
          is_default: boolean
          last_four: string
          stripe_payment_method_id: string | null
          user_id: string
        }
        Insert: {
          brand?: string
          cardholder_name: string
          created_at?: string
          exp_month: number
          exp_year: number
          id?: string
          is_default?: boolean
          last_four: string
          stripe_payment_method_id?: string | null
          user_id: string
        }
        Update: {
          brand?: string
          cardholder_name?: string
          created_at?: string
          exp_month?: number
          exp_year?: number
          id?: string
          is_default?: boolean
          last_four?: string
          stripe_payment_method_id?: string | null
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          cleaning_types: string[] | null
          country: Database["public"]["Enums"]["country_code"] | null
          created_at: string
          first_name: string
          gender: Database["public"]["Enums"]["gender_type"] | null
          id: string
          language: string
          languages_spoken: string[] | null
          last_name: string
          ok_with_pets: boolean | null
          onboarding_completed: boolean
          phone: string | null
          transport: string | null
          updated_at: string
          user_id: string
          years_experience: number | null
        }
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          cleaning_types?: string[] | null
          country?: Database["public"]["Enums"]["country_code"] | null
          created_at?: string
          first_name?: string
          gender?: Database["public"]["Enums"]["gender_type"] | null
          id?: string
          language?: string
          languages_spoken?: string[] | null
          last_name?: string
          ok_with_pets?: boolean | null
          onboarding_completed?: boolean
          phone?: string | null
          transport?: string | null
          updated_at?: string
          user_id: string
          years_experience?: number | null
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          cleaning_types?: string[] | null
          country?: Database["public"]["Enums"]["country_code"] | null
          created_at?: string
          first_name?: string
          gender?: Database["public"]["Enums"]["gender_type"] | null
          id?: string
          language?: string
          languages_spoken?: string[] | null
          last_name?: string
          ok_with_pets?: boolean | null
          onboarding_completed?: boolean
          phone?: string | null
          transport?: string | null
          updated_at?: string
          user_id?: string
          years_experience?: number | null
        }
        Relationships: []
      }
      provider_invoices: {
        Row: {
          created_at: string
          gross_amount: number
          id: string
          jobs_count: number
          net_amount: number
          paid_at: string | null
          period_end: string
          period_start: string
          platform_fee: number
          provider_id: string
          status: Database["public"]["Enums"]["invoice_status"]
        }
        Insert: {
          created_at?: string
          gross_amount?: number
          id?: string
          jobs_count?: number
          net_amount?: number
          paid_at?: string | null
          period_end: string
          period_start: string
          platform_fee?: number
          provider_id: string
          status?: Database["public"]["Enums"]["invoice_status"]
        }
        Update: {
          created_at?: string
          gross_amount?: number
          id?: string
          jobs_count?: number
          net_amount?: number
          paid_at?: string | null
          period_end?: string
          period_start?: string
          platform_fee?: number
          provider_id?: string
          status?: Database["public"]["Enums"]["invoice_status"]
        }
        Relationships: []
      }
      provider_payout_info: {
        Row: {
          city: string
          country: string
          created_at: string
          date_of_birth: string
          iban: string
          id: string
          legal_full_name: string
          postal_code: string
          street: string
          updated_at: string
          user_id: string
        }
        Insert: {
          city: string
          country?: string
          created_at?: string
          date_of_birth: string
          iban: string
          id?: string
          legal_full_name: string
          postal_code: string
          street: string
          updated_at?: string
          user_id: string
        }
        Update: {
          city?: string
          country?: string
          created_at?: string
          date_of_birth?: string
          iban?: string
          id?: string
          legal_full_name?: string
          postal_code?: string
          street?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          p256dh: string
          user_id: string
        }
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
          user_id?: string
        }
        Relationships: []
      }
      recurring_schedules: {
        Row: {
          address_id: string
          created_at: string
          customer_id: string
          discount_percent: number
          end_date: string | null
          extras: Json | null
          frequency: Database["public"]["Enums"]["schedule_frequency"]
          id: string
          last_generated_date: string | null
          notes: string | null
          package_id: string
          preferred_day: number
          preferred_provider_id: string | null
          preferred_provider_status: string
          preferred_time: string
          start_date: string
          status: Database["public"]["Enums"]["schedule_status"]
          total_price_per_visit: number
          updated_at: string
        }
        Insert: {
          address_id: string
          created_at?: string
          customer_id: string
          discount_percent?: number
          end_date?: string | null
          extras?: Json | null
          frequency: Database["public"]["Enums"]["schedule_frequency"]
          id?: string
          last_generated_date?: string | null
          notes?: string | null
          package_id: string
          preferred_day: number
          preferred_provider_id?: string | null
          preferred_provider_status?: string
          preferred_time: string
          start_date: string
          status?: Database["public"]["Enums"]["schedule_status"]
          total_price_per_visit: number
          updated_at?: string
        }
        Update: {
          address_id?: string
          created_at?: string
          customer_id?: string
          discount_percent?: number
          end_date?: string | null
          extras?: Json | null
          frequency?: Database["public"]["Enums"]["schedule_frequency"]
          id?: string
          last_generated_date?: string | null
          notes?: string | null
          package_id?: string
          preferred_day?: number
          preferred_provider_id?: string | null
          preferred_provider_status?: string
          preferred_time?: string
          start_date?: string
          status?: Database["public"]["Enums"]["schedule_status"]
          total_price_per_visit?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "recurring_schedules_address_id_fkey"
            columns: ["address_id"]
            isOneToOne: false
            referencedRelation: "addresses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recurring_schedules_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "packages"
            referencedColumns: ["id"]
          },
        ]
      }
      reviews: {
        Row: {
          booking_id: string
          comment: string | null
          created_at: string
          customer_id: string
          id: string
          provider_id: string
          rating: number
        }
        Insert: {
          booking_id: string
          comment?: string | null
          created_at?: string
          customer_id: string
          id?: string
          provider_id: string
          rating: number
        }
        Update: {
          booking_id?: string
          comment?: string | null
          created_at?: string
          customer_id?: string
          id?: string
          provider_id?: string
          rating?: number
        }
        Relationships: [
          {
            foreignKeyName: "reviews_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: true
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      transactions: {
        Row: {
          amount: number
          booking_id: string | null
          created_at: string
          description: string | null
          id: string
          type: Database["public"]["Enums"]["transaction_type"]
          wallet_id: string
        }
        Insert: {
          amount: number
          booking_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          type: Database["public"]["Enums"]["transaction_type"]
          wallet_id: string
        }
        Update: {
          amount?: number
          booking_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          type?: Database["public"]["Enums"]["transaction_type"]
          wallet_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "transactions_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_wallet_id_fkey"
            columns: ["wallet_id"]
            isOneToOne: false
            referencedRelation: "wallets"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      wallets: {
        Row: {
          balance: number
          created_at: string
          id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          balance?: number
          created_at?: string
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          balance?: number
          created_at?: string
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      ensure_user_bootstrap: {
        Args: {
          _country?: Database["public"]["Enums"]["country_code"]
          _first_name?: string
          _last_name?: string
          _phone?: string
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: undefined
      }
      generate_resumed_schedule_bookings: {
        Args: { _schedule_id: string }
        Returns: number
      }
      get_customer_rating: {
        Args: { _customer_id: string }
        Returns: {
          avg_rating: number
          review_count: number
        }[]
      }
      get_provider_rating: {
        Args: { _provider_id: string }
        Returns: {
          avg_rating: number
          review_count: number
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "customer" | "provider"
      application_status: "pending" | "accepted" | "rejected"
      booking_status:
        | "posted"
        | "applied"
        | "accepted"
        | "on_the_way"
        | "arrived"
        | "job_started"
        | "in_progress"
        | "completed"
        | "cancelled"
      country_code: "PT" | "CA"
      customer_txn_status: "succeeded" | "failed" | "pending" | "refunded"
      extra_time_status: "pending" | "approved" | "rejected"
      gender_type: "male" | "female" | "other"
      invoice_status: "pending" | "paid" | "cancelled"
      package_type: "bachelor" | "1bed" | "2bed" | "3bed" | "4bed"
      property_type: "apartment" | "house"
      schedule_frequency: "weekly" | "biweekly" | "monthly"
      schedule_status: "active" | "paused" | "cancelled"
      transaction_type: "earning" | "withdrawal" | "refund"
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
      app_role: ["admin", "customer", "provider"],
      application_status: ["pending", "accepted", "rejected"],
      booking_status: [
        "posted",
        "applied",
        "accepted",
        "on_the_way",
        "arrived",
        "job_started",
        "in_progress",
        "completed",
        "cancelled",
      ],
      country_code: ["PT", "CA"],
      customer_txn_status: ["succeeded", "failed", "pending", "refunded"],
      extra_time_status: ["pending", "approved", "rejected"],
      gender_type: ["male", "female", "other"],
      invoice_status: ["pending", "paid", "cancelled"],
      package_type: ["bachelor", "1bed", "2bed", "3bed", "4bed"],
      property_type: ["apartment", "house"],
      schedule_frequency: ["weekly", "biweekly", "monthly"],
      schedule_status: ["active", "paused", "cancelled"],
      transaction_type: ["earning", "withdrawal", "refund"],
    },
  },
} as const
