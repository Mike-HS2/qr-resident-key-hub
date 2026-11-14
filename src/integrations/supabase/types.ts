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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      access_credentials: {
        Row: {
          created_at: string
          credential_type: string
          expires_at: string
          id: string
          issued_by: string | null
          property_id: string
          revoked_at: string | null
          revoked_reason: string | null
          status: string
          user_id: string
          valid_from: string
        }
        Insert: {
          created_at?: string
          credential_type?: string
          expires_at: string
          id?: string
          issued_by?: string | null
          property_id: string
          revoked_at?: string | null
          revoked_reason?: string | null
          status?: string
          user_id: string
          valid_from?: string
        }
        Update: {
          created_at?: string
          credential_type?: string
          expires_at?: string
          id?: string
          issued_by?: string | null
          property_id?: string
          revoked_at?: string | null
          revoked_reason?: string | null
          status?: string
          user_id?: string
          valid_from?: string
        }
        Relationships: [
          {
            foreignKeyName: "access_credentials_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "access_credentials_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      access_devices: {
        Row: {
          access_point_id: string | null
          capabilities: string[]
          controller_identifier: string
          created_at: string
          device_key_hash: string | null
          device_type: string
          enabled: boolean
          id: string
          last_heartbeat_at: string | null
          name: string
          property_id: string
          simulation_mode: boolean
          updated_at: string
        }
        Insert: {
          access_point_id?: string | null
          capabilities?: string[]
          controller_identifier?: string
          created_at?: string
          device_key_hash?: string | null
          device_type?: string
          enabled?: boolean
          id?: string
          last_heartbeat_at?: string | null
          name: string
          property_id: string
          simulation_mode?: boolean
          updated_at?: string
        }
        Update: {
          access_point_id?: string | null
          capabilities?: string[]
          controller_identifier?: string
          created_at?: string
          device_key_hash?: string | null
          device_type?: string
          enabled?: boolean
          id?: string
          last_heartbeat_at?: string | null
          name?: string
          property_id?: string
          simulation_mode?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "access_devices_access_point_id_fkey"
            columns: ["access_point_id"]
            isOneToOne: false
            referencedRelation: "access_points"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "access_devices_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      access_events: {
        Row: {
          access_point_id: string | null
          actor_user_id: string | null
          created_at: string
          credential_id: string | null
          decision: string
          device_id: string | null
          hardware_status: string
          id: string
          method: string
          note: string | null
          property_id: string
          reason_code: string
          subject_kind: string
          subject_label: string
          subject_user_id: string | null
          token_fingerprint: string | null
          verification_reference: string
          visitor_pass_id: string | null
        }
        Insert: {
          access_point_id?: string | null
          actor_user_id?: string | null
          created_at?: string
          credential_id?: string | null
          decision: string
          device_id?: string | null
          hardware_status?: string
          id?: string
          method?: string
          note?: string | null
          property_id: string
          reason_code: string
          subject_kind?: string
          subject_label?: string
          subject_user_id?: string | null
          token_fingerprint?: string | null
          verification_reference: string
          visitor_pass_id?: string | null
        }
        Update: {
          access_point_id?: string | null
          actor_user_id?: string | null
          created_at?: string
          credential_id?: string | null
          decision?: string
          device_id?: string | null
          hardware_status?: string
          id?: string
          method?: string
          note?: string | null
          property_id?: string
          reason_code?: string
          subject_kind?: string
          subject_label?: string
          subject_user_id?: string | null
          token_fingerprint?: string | null
          verification_reference?: string
          visitor_pass_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "access_events_access_point_id_fkey"
            columns: ["access_point_id"]
            isOneToOne: false
            referencedRelation: "access_points"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "access_events_actor_user_id_fkey"
            columns: ["actor_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "access_events_credential_id_fkey"
            columns: ["credential_id"]
            isOneToOne: false
            referencedRelation: "access_credentials"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "access_events_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "access_devices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "access_events_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "access_events_subject_user_id_fkey"
            columns: ["subject_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "access_events_visitor_pass_id_fkey"
            columns: ["visitor_pass_id"]
            isOneToOne: false
            referencedRelation: "visitor_passes"
            referencedColumns: ["id"]
          },
        ]
      }
      access_points: {
        Row: {
          allowed_credential_types: string[]
          created_at: string
          id: string
          location_description: string
          name: string
          property_id: string
          status: string
        }
        Insert: {
          allowed_credential_types?: string[]
          created_at?: string
          id?: string
          location_description?: string
          name: string
          property_id: string
          status?: string
        }
        Update: {
          allowed_credential_types?: string[]
          created_at?: string
          id?: string
          location_description?: string
          name?: string
          property_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "access_points_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          actor_user_id: string | null
          created_at: string
          entity_id: string | null
          entity_type: string
          id: string
          property_id: string | null
          safe_metadata: Json
        }
        Insert: {
          action: string
          actor_user_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type: string
          id?: string
          property_id?: string | null
          safe_metadata?: Json
        }
        Update: {
          action?: string
          actor_user_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string
          id?: string
          property_id?: string | null
          safe_metadata?: Json
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      group_pass_members: {
        Row: {
          access_event_id: string | null
          created_at: string
          entered_at: string | null
          entered_by: string | null
          full_name: string
          group_pass_id: string
          id: string
          is_representative: boolean
        }
        Insert: {
          access_event_id?: string | null
          created_at?: string
          entered_at?: string | null
          entered_by?: string | null
          full_name: string
          group_pass_id: string
          id?: string
          is_representative?: boolean
        }
        Update: {
          access_event_id?: string | null
          created_at?: string
          entered_at?: string | null
          entered_by?: string | null
          full_name?: string
          group_pass_id?: string
          id?: string
          is_representative?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "group_pass_members_access_event_id_fkey"
            columns: ["access_event_id"]
            isOneToOne: false
            referencedRelation: "access_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_pass_members_entered_by_fkey"
            columns: ["entered_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_pass_members_group_pass_id_fkey"
            columns: ["group_pass_id"]
            isOneToOne: false
            referencedRelation: "group_passes"
            referencedColumns: ["id"]
          },
        ]
      }
      group_passes: {
        Row: {
          access_point_id: string | null
          created_at: string
          created_by: string
          expires_at: string
          id: string
          max_people: number
          property_id: string
          representative_name: string
          resident_user_id: string
          revoked_at: string | null
          token_hash: string
          unit_id: string | null
          valid_from: string
        }
        Insert: {
          access_point_id?: string | null
          created_at?: string
          created_by: string
          expires_at: string
          id?: string
          max_people: number
          property_id: string
          representative_name: string
          resident_user_id: string
          revoked_at?: string | null
          token_hash: string
          unit_id?: string | null
          valid_from: string
        }
        Update: {
          access_point_id?: string | null
          created_at?: string
          created_by?: string
          expires_at?: string
          id?: string
          max_people?: number
          property_id?: string
          representative_name?: string
          resident_user_id?: string
          revoked_at?: string | null
          token_hash?: string
          unit_id?: string | null
          valid_from?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_passes_access_point_id_fkey"
            columns: ["access_point_id"]
            isOneToOne: false
            referencedRelation: "access_points"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_passes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_passes_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_passes_resident_user_id_fkey"
            columns: ["resident_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_passes_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          link: string | null
          message: string
          notification_type: string
          property_id: string | null
          read_at: string | null
          recipient_user_id: string
          title: string
        }
        Insert: {
          created_at?: string
          id?: string
          link?: string | null
          message?: string
          notification_type: string
          property_id?: string | null
          read_at?: string | null
          recipient_user_id: string
          title: string
        }
        Update: {
          created_at?: string
          id?: string
          link?: string | null
          message?: string
          notification_type?: string
          property_id?: string | null
          read_at?: string | null
          recipient_user_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_recipient_user_id_fkey"
            columns: ["recipient_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          account_status: string
          created_at: string
          email: string
          full_name: string
          id: string
          phone: string | null
          resident_code: string
          updated_at: string
        }
        Insert: {
          account_status?: string
          created_at?: string
          email?: string
          full_name?: string
          id: string
          phone?: string | null
          resident_code?: string
          updated_at?: string
        }
        Update: {
          account_status?: string
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          phone?: string | null
          resident_code?: string
          updated_at?: string
        }
        Relationships: []
      }
      properties: {
        Row: {
          address: string
          created_at: string
          id: string
          max_visitor_pass_hours: number
          name: string
          residents_can_create_passes: boolean
          status: string
          timezone: string
          updated_at: string
          visitor_requires_approval: boolean
        }
        Insert: {
          address?: string
          created_at?: string
          id?: string
          max_visitor_pass_hours?: number
          name: string
          residents_can_create_passes?: boolean
          status?: string
          timezone?: string
          updated_at?: string
          visitor_requires_approval?: boolean
        }
        Update: {
          address?: string
          created_at?: string
          id?: string
          max_visitor_pass_hours?: number
          name?: string
          residents_can_create_passes?: boolean
          status?: string
          timezone?: string
          updated_at?: string
          visitor_requires_approval?: boolean
        }
        Relationships: []
      }
      property_memberships: {
        Row: {
          created_at: string
          id: string
          membership_role: Database["public"]["Enums"]["app_role"]
          property_id: string
          status: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          membership_role: Database["public"]["Enums"]["app_role"]
          property_id: string
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          membership_role?: Database["public"]["Enums"]["app_role"]
          property_id?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "property_memberships_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "property_memberships_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      resident_access_points: {
        Row: {
          access_point_id: string
          created_at: string
          id: string
          property_id: string
          user_id: string
        }
        Insert: {
          access_point_id: string
          created_at?: string
          id?: string
          property_id: string
          user_id: string
        }
        Update: {
          access_point_id?: string
          created_at?: string
          id?: string
          property_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "resident_access_points_access_point_id_fkey"
            columns: ["access_point_id"]
            isOneToOne: false
            referencedRelation: "access_points"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "resident_access_points_access_point_id_property_id_fkey"
            columns: ["access_point_id", "property_id"]
            isOneToOne: false
            referencedRelation: "access_points"
            referencedColumns: ["id", "property_id"]
          },
          {
            foreignKeyName: "resident_access_points_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "resident_access_points_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      resident_assignments: {
        Row: {
          created_at: string
          end_at: string | null
          id: string
          property_id: string
          start_at: string
          status: string
          unit_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          end_at?: string | null
          id?: string
          property_id: string
          start_at?: string
          status?: string
          unit_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          end_at?: string | null
          id?: string
          property_id?: string
          start_at?: string
          status?: string
          unit_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "resident_assignments_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "resident_assignments_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "resident_assignments_unit_id_property_id_fkey"
            columns: ["unit_id", "property_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id", "property_id"]
          },
          {
            foreignKeyName: "resident_assignments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      scan_tokens: {
        Row: {
          created_at: string
          credential_id: string
          expires_at: string
          id: string
          token_hash: string
        }
        Insert: {
          created_at?: string
          credential_id: string
          expires_at: string
          id?: string
          token_hash: string
        }
        Update: {
          created_at?: string
          credential_id?: string
          expires_at?: string
          id?: string
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "scan_tokens_credential_id_fkey"
            columns: ["credential_id"]
            isOneToOne: false
            referencedRelation: "access_credentials"
            referencedColumns: ["id"]
          },
        ]
      }
      units: {
        Row: {
          created_at: string
          id: string
          property_id: string
          status: string
          unit_number: string
        }
        Insert: {
          created_at?: string
          id?: string
          property_id: string
          status?: string
          unit_number: string
        }
        Update: {
          created_at?: string
          id?: string
          property_id?: string
          status?: string
          unit_number?: string
        }
        Relationships: [
          {
            foreignKeyName: "units_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      unlock_commands: {
        Row: {
          access_event_id: string
          acknowledged_at: string | null
          command_status: string
          completed_at: string | null
          device_id: string
          expires_at: string
          failure_code: string | null
          id: string
          requested_at: string
        }
        Insert: {
          access_event_id: string
          acknowledged_at?: string | null
          command_status?: string
          completed_at?: string | null
          device_id: string
          expires_at?: string
          failure_code?: string | null
          id?: string
          requested_at?: string
        }
        Update: {
          access_event_id?: string
          acknowledged_at?: string | null
          command_status?: string
          completed_at?: string | null
          device_id?: string
          expires_at?: string
          failure_code?: string | null
          id?: string
          requested_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "unlock_commands_access_event_id_fkey"
            columns: ["access_event_id"]
            isOneToOne: true
            referencedRelation: "access_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "unlock_commands_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "access_devices"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      visitor_passes: {
        Row: {
          access_point_id: string | null
          consumed_at: string | null
          created_at: string
          created_by: string
          decided_by: string | null
          expires_at: string
          id: string
          property_id: string
          status: string
          token_hash: string
          usage_policy: string
          valid_from: string
          visitor_contact: string | null
          visitor_name: string
        }
        Insert: {
          access_point_id?: string | null
          consumed_at?: string | null
          created_at?: string
          created_by: string
          decided_by?: string | null
          expires_at: string
          id?: string
          property_id: string
          status?: string
          token_hash: string
          usage_policy?: string
          valid_from: string
          visitor_contact?: string | null
          visitor_name: string
        }
        Update: {
          access_point_id?: string | null
          consumed_at?: string | null
          created_at?: string
          created_by?: string
          decided_by?: string | null
          expires_at?: string
          id?: string
          property_id?: string
          status?: string
          token_hash?: string
          usage_policy?: string
          valid_from?: string
          visitor_contact?: string | null
          visitor_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "visitor_passes_access_point_id_fkey"
            columns: ["access_point_id"]
            isOneToOne: false
            referencedRelation: "access_points"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visitor_passes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visitor_passes_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      _issue_unlock: { Args: { _ap: string; _event: string }; Returns: string }
      access_stats: {
        Args: { _from: string; _property: string; _to: string }
        Returns: Json
      }
      add_group_member: {
        Args: { _name: string; _pass: string }
        Returns: undefined
      }
      admin_set_account_status: {
        Args: { _status: string; _user: string }
        Returns: undefined
      }
      check_in_group_member: {
        Args: { _access_point: string; _member: string; _pass: string }
        Returns: Json
      }
      claim_initial_super_admin: { Args: never; Returns: boolean }
      create_group_pass: {
        Args: {
          _access_point: string
          _expires_at: string
          _max_people: number
          _members: string[]
          _property: string
          _representative: string
          _resident: string
          _valid_from: string
        }
        Returns: Json
      }
      create_visitor_pass: {
        Args: {
          _access_point: string
          _contact: string
          _expires_local: string
          _property: string
          _usage: string
          _valid_from_local: string
          _visitor_name: string
        }
        Returns: Json
      }
      decide_visitor_pass: {
        Args: { _approve: boolean; _pass: string }
        Returns: undefined
      }
      device_api: {
        Args: {
          _action: string
          _command?: string
          _device: string
          _failure?: string
          _key: string
          _success?: boolean
        }
        Returns: Json
      }
      group_pass_state: {
        Args: { g: Database["public"]["Tables"]["group_passes"]["Row"] }
        Returns: string
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_property_admin: {
        Args: { _pid: string; _uid: string }
        Returns: boolean
      }
      is_property_member: {
        Args: { _pid: string; _uid: string }
        Returns: boolean
      }
      is_property_staff: {
        Args: { _pid: string; _uid: string }
        Returns: boolean
      }
      is_super_admin: { Args: { _uid: string }; Returns: boolean }
      issue_resident_credential: {
        Args: { _expires_at: string; _property: string; _user: string }
        Returns: string
      }
      issue_scan_token: { Args: { _cred: string }; Returns: Json }
      lookup_group_pass: { Args: { _token: string }; Returns: Json }
      my_context: { Args: never; Returns: Json }
      notify_property_admins: {
        Args: {
          _link: string
          _msg: string
          _pid: string
          _title: string
          _type: string
        }
        Returns: undefined
      }
      notify_user: {
        Args: {
          _link: string
          _msg: string
          _pid: string
          _title: string
          _type: string
          _uid: string
        }
        Returns: undefined
      }
      record_manual_override: {
        Args: {
          _access_point: string
          _decision: string
          _reason: string
          _subject: string
        }
        Returns: Json
      }
      register_device: {
        Args: {
          _access_point: string
          _controller: string
          _name: string
          _property: string
          _simulation: boolean
          _type: string
        }
        Returns: Json
      }
      remove_group_member: { Args: { _member: string }; Returns: undefined }
      report_credential_lost: { Args: { _cred: string }; Returns: undefined }
      revoke_credential: {
        Args: { _cred: string; _reason: string }
        Returns: undefined
      }
      revoke_group_pass: { Args: { _pass: string }; Returns: undefined }
      revoke_visitor_pass: { Args: { _pass: string }; Returns: undefined }
      rotate_device_key: { Args: { _device: string }; Returns: Json }
      rotate_visitor_pass_token: { Args: { _pass: string }; Returns: Json }
      send_resident_pass: {
        Args: {
          _expires_at: string
          _message: string
          _property: string
          _user: string
        }
        Returns: string
      }
      shares_admin_property: {
        Args: { _other: string; _uid: string }
        Returns: boolean
      }
      system_needs_setup: { Args: never; Returns: boolean }
      verify_access: {
        Args: { _access_point: string; _method?: string; _token: string }
        Returns: Json
      }
      write_audit: {
        Args: {
          _action: string
          _eid: string
          _etype: string
          _meta?: Json
          _pid: string
        }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "super_admin" | "property_admin" | "security_guard" | "resident"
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
      app_role: ["super_admin", "property_admin", "security_guard", "resident"],
    },
  },
} as const
