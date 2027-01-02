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
    PostgrestVersion: "14.17"
  }
  public: {
    Tables: {
      account_deletion_logs: {
        Row: {
          created_at: string
          email: string | null
          id: string
          ip: string | null
          reason: string | null
          status: string
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          id?: string
          ip?: string | null
          reason?: string | null
          status?: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
          ip?: string | null
          reason?: string | null
          status?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      account_moderation: {
        Row: {
          created_at: string
          external_send_paused: boolean
          external_send_paused_at: string | null
          external_send_resumed_at: string | null
          mail_frozen: boolean
          metadata_delivery: boolean
          note: string | null
          suspended: boolean
          updated_at: string
          updated_by: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          external_send_paused?: boolean
          external_send_paused_at?: string | null
          external_send_resumed_at?: string | null
          mail_frozen?: boolean
          metadata_delivery?: boolean
          note?: string | null
          suspended?: boolean
          updated_at?: string
          updated_by?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          external_send_paused?: boolean
          external_send_paused_at?: string | null
          external_send_resumed_at?: string | null
          mail_frozen?: boolean
          metadata_delivery?: boolean
          note?: string | null
          suspended?: boolean
          updated_at?: string
          updated_by?: string | null
          user_id?: string
        }
        Relationships: []
      }
      admin_audit_log: {
        Row: {
          action: string
          actor_email: string | null
          actor_id: string
          created_at: string
          details: NonNullable<Json>
          id: string
          target_email: string | null
          target_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_email?: string | null
          actor_id: string
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          target_email?: string | null
          target_id?: string | null
        }
        Update: {
          action?: string
          actor_email?: string | null
          actor_id?: string
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          target_email?: string | null
          target_id?: string | null
        }
        Relationships: []
      }
      app_user_connections: {
        Row: {
          account_label: string | null
          connection_key_ciphertext: string
          connector_id: string
          created_at: string
          id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account_label?: string | null
          connection_key_ciphertext: string
          connector_id: string
          created_at?: string
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          account_label?: string | null
          connection_key_ciphertext?: string
          connector_id?: string
          created_at?: string
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      attachments: {
        Row: {
          chunk_count: number | null
          cipher_id: string | null
          content_id: string | null
          created_at: string
          encrypted_metadata: string | null
          encryption_version: number
          expires_at: string | null
          filename: string
          id: string
          iv: string
          key_for_recipient: string | null
          key_for_sender: string | null
          message_id: string | null
          mime_type: string
          nonce_prefix: string | null
          owner_id: string
          plain_size_bytes: number | null
          recipient_id: string | null
          size_bytes: number
          storage_path: string
        }
        ComputedFields: never
        Insert: {
          chunk_count?: number | null
          cipher_id?: string | null
          content_id?: string | null
          created_at?: string
          encrypted_metadata?: string | null
          encryption_version?: number
          expires_at?: string | null
          filename: string
          id?: string
          iv: string
          key_for_recipient?: string | null
          key_for_sender?: string | null
          message_id?: string | null
          mime_type?: string
          nonce_prefix?: string | null
          owner_id: string
          plain_size_bytes?: number | null
          recipient_id?: string | null
          size_bytes?: number
          storage_path: string
        }
        Update: {
          chunk_count?: number | null
          cipher_id?: string | null
          content_id?: string | null
          created_at?: string
          encrypted_metadata?: string | null
          encryption_version?: number
          expires_at?: string | null
          filename?: string
          id?: string
          iv?: string
          key_for_recipient?: string | null
          key_for_sender?: string | null
          message_id?: string | null
          mime_type?: string
          nonce_prefix?: string | null
          owner_id?: string
          plain_size_bytes?: number | null
          recipient_id?: string | null
          size_bytes?: number
          storage_path?: string
        }
        Relationships: [
          {
            foreignKeyName: "attachments_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
        ]
      }
      autoreply_log: {
        Row: {
          id: string
          sender_email: string
          sent_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          sender_email: string
          sent_at?: string
          user_id: string
        }
        Update: {
          id?: string
          sender_email?: string
          sent_at?: string
          user_id?: string
        }
        Relationships: []
      }
      billing_profiles: {
        Row: {
          address: string
          city: string
          company_name: string | null
          country: string
          created_at: string
          customer_type: string
          full_name: string
          pec: string | null
          postal_code: string
          province: string | null
          sdi_code: string | null
          tax_code: string | null
          updated_at: string
          user_id: string
          vat_number: string | null
        }
        ComputedFields: never
        Insert: {
          address: string
          city: string
          company_name?: string | null
          country?: string
          created_at?: string
          customer_type?: string
          full_name: string
          pec?: string | null
          postal_code: string
          province?: string | null
          sdi_code?: string | null
          tax_code?: string | null
          updated_at?: string
          user_id: string
          vat_number?: string | null
        }
        Update: {
          address?: string
          city?: string
          company_name?: string | null
          country?: string
          created_at?: string
          customer_type?: string
          full_name?: string
          pec?: string | null
          postal_code?: string
          province?: string | null
          sdi_code?: string | null
          tax_code?: string | null
          updated_at?: string
          user_id?: string
          vat_number?: string | null
        }
        Relationships: []
      }
      calendar_events: {
        Row: {
          all_day: boolean
          created_at: string
          description: string | null
          ends_at: string | null
          id: string
          location: string | null
          reminder_minutes: number | null
          reminder_offsets_minutes: number[] | null
          reminder_sent_at: string | null
          reminder_sent_offsets_minutes: number[]
          source_uid: string | null
          starts_at: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          all_day?: boolean
          created_at?: string
          description?: string | null
          ends_at?: string | null
          id?: string
          location?: string | null
          reminder_minutes?: number | null
          reminder_offsets_minutes?: number[] | null
          reminder_sent_at?: string | null
          reminder_sent_offsets_minutes?: number[]
          source_uid?: string | null
          starts_at: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          all_day?: boolean
          created_at?: string
          description?: string | null
          ends_at?: string | null
          id?: string
          location?: string | null
          reminder_minutes?: number | null
          reminder_offsets_minutes?: number[] | null
          reminder_sent_at?: string | null
          reminder_sent_offsets_minutes?: number[]
          source_uid?: string | null
          starts_at?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ccc_monitor_state: {
        Row: {
          id: boolean
          initialized_at: string | null
          last_checked_at: string | null
          last_error: string | null
          last_new_count: number
        }
        ComputedFields: never
        Insert: {
          id?: boolean
          initialized_at?: string | null
          last_checked_at?: string | null
          last_error?: string | null
          last_new_count?: number
        }
        Update: {
          id?: boolean
          initialized_at?: string | null
          last_checked_at?: string | null
          last_error?: string | null
          last_new_count?: number
        }
        Relationships: []
      }
      ccc_news: {
        Row: {
          description: string
          discovered_at: string
          is_new: boolean
          published_at: string | null
          title: string
          url: string
        }
        ComputedFields: never
        Insert: {
          description?: string
          discovered_at?: string
          is_new?: boolean
          published_at?: string | null
          title: string
          url: string
        }
        Update: {
          description?: string
          discovered_at?: string
          is_new?: boolean
          published_at?: string | null
          title?: string
          url?: string
        }
        Relationships: []
      }
      chat_conversations: {
        Row: {
          created_at: string
          id: string
          label_for_a: string
          label_for_b: string
          last_message_at: string
          user_a: string
          user_b: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          label_for_a: string
          label_for_b: string
          last_message_at?: string
          user_a: string
          user_b: string
        }
        Update: {
          created_at?: string
          id?: string
          label_for_a?: string
          label_for_b?: string
          last_message_at?: string
          user_a?: string
          user_b?: string
        }
        Relationships: []
      }
      chat_identities: {
        Row: {
          chat_id: string
          created_at: string
          discoverable_by_email: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          chat_id?: string
          created_at?: string
          discoverable_by_email?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          chat_id?: string
          created_at?: string
          discoverable_by_email?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      chat_messages: {
        Row: {
          ciphertext: string
          conversation_id: string
          created_at: string
          expires_at: string | null
          id: string
          iv: string
          key_for_recipient: string
          key_for_sender: string
          read_at: string | null
          recipient_id: string
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          ciphertext: string
          conversation_id: string
          created_at?: string
          expires_at?: string | null
          id?: string
          iv: string
          key_for_recipient: string
          key_for_sender: string
          read_at?: string | null
          recipient_id: string
          sender_id: string
        }
        Update: {
          ciphertext?: string
          conversation_id?: string
          created_at?: string
          expires_at?: string | null
          id?: string
          iv?: string
          key_for_recipient?: string
          key_for_sender?: string
          read_at?: string | null
          recipient_id?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "chat_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      contacts: {
        Row: {
          address: string
          birthday_day: number | null
          birthday_month: number | null
          birthday_year: number | null
          city: string | null
          company: string | null
          country: string | null
          created_at: string
          display_name: string
          encrypted_email: string | null
          first_name: string | null
          id: string
          is_favorite: boolean
          job_title: string | null
          labels: string[]
          last_name: string | null
          notes: string | null
          phone: string | null
          phone_prefix: string | null
          postal_code: string | null
          street: string | null
          updated_at: string
          user_id: string
          website: string | null
        }
        ComputedFields: never
        Insert: {
          address: string
          birthday_day?: number | null
          birthday_month?: number | null
          birthday_year?: number | null
          city?: string | null
          company?: string | null
          country?: string | null
          created_at?: string
          display_name: string
          encrypted_email?: string | null
          first_name?: string | null
          id?: string
          is_favorite?: boolean
          job_title?: string | null
          labels?: string[]
          last_name?: string | null
          notes?: string | null
          phone?: string | null
          phone_prefix?: string | null
          postal_code?: string | null
          street?: string | null
          updated_at?: string
          user_id: string
          website?: string | null
        }
        Update: {
          address?: string
          birthday_day?: number | null
          birthday_month?: number | null
          birthday_year?: number | null
          city?: string | null
          company?: string | null
          country?: string | null
          created_at?: string
          display_name?: string
          encrypted_email?: string | null
          first_name?: string | null
          id?: string
          is_favorite?: boolean
          job_title?: string | null
          labels?: string[]
          last_name?: string | null
          notes?: string | null
          phone?: string | null
          phone_prefix?: string | null
          postal_code?: string | null
          street?: string | null
          updated_at?: string
          user_id?: string
          website?: string | null
        }
        Relationships: []
      }
      desktop_packages: {
        Row: {
          approval_pq_signature: string
          created_at: string
          id: string
          object_path: string
          platform: string
          release_id: string
          release_pq_signature: string
          second_signature: string
          sha256: string
          signature: string
          size_bytes: number
        }
        ComputedFields: never
        Insert: {
          approval_pq_signature?: string
          created_at?: string
          id?: string
          object_path: string
          platform: string
          release_id: string
          release_pq_signature?: string
          second_signature?: string
          sha256: string
          signature?: string
          size_bytes?: number
        }
        Update: {
          approval_pq_signature?: string
          created_at?: string
          id?: string
          object_path?: string
          platform?: string
          release_id?: string
          release_pq_signature?: string
          second_signature?: string
          sha256?: string
          signature?: string
          size_bytes?: number
        }
        Relationships: [
          {
            foreignKeyName: "desktop_packages_release_id_fkey"
            columns: ["release_id"]
            isOneToOne: false
            referencedRelation: "desktop_releases"
            referencedColumns: ["id"]
          },
        ]
      }
      desktop_releases: {
        Row: {
          created_at: string
          id: string
          is_published: boolean
          notes: string
          published_at: string | null
          updated_at: string
          version: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_published?: boolean
          notes?: string
          published_at?: string | null
          updated_at?: string
          version: string
        }
        Update: {
          created_at?: string
          id?: string
          is_published?: boolean
          notes?: string
          published_at?: string | null
          updated_at?: string
          version?: string
        }
        Relationships: []
      }
      drafts: {
        Row: {
          ciphertext: string | null
          created_at: string
          encrypted_aes_key: string | null
          id: string
          iv: string | null
          key_id: string | null
          scheduled_at: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ciphertext?: string | null
          created_at?: string
          encrypted_aes_key?: string | null
          id?: string
          iv?: string | null
          key_id?: string | null
          scheduled_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          ciphertext?: string | null
          created_at?: string
          encrypted_aes_key?: string | null
          id?: string
          iv?: string | null
          key_id?: string | null
          scheduled_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      external_delivery_reports: {
        Row: {
          created_at: string
          event_id: string
          kind: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_id: string
          kind: string
          user_id: string
        }
        Update: {
          created_at?: string
          event_id?: string
          kind?: string
          user_id?: string
        }
        Relationships: []
      }
      external_send_log: {
        Row: {
          created_at: string
          kind: string
          provider_message_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          kind: string
          provider_message_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          kind?: string
          provider_message_id?: string
          user_id?: string
        }
        Relationships: []
      }
      gmail_access: {
        Row: {
          created_at: string
          enabled: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          enabled?: boolean
          user_id: string
        }
        Update: {
          created_at?: string
          enabled?: boolean
          user_id?: string
        }
        Relationships: []
      }
      mail_folders: {
        Row: {
          color: string
          created_at: string
          id: string
          name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          id?: string
          name: string
          user_id: string
        }
        Update: {
          color?: string
          created_at?: string
          id?: string
          name?: string
          user_id?: string
        }
        Relationships: []
      }
      mail_image_senders: {
        Row: {
          created_at: string
          sender_email: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          sender_email: string
          user_id: string
        }
        Update: {
          created_at?: string
          sender_email?: string
          user_id?: string
        }
        Relationships: []
      }
      mail_import_cleanup: {
        Row: {
          attempts: number
          id: string
          last_attempt_at: string | null
          not_before: string
          owner_id: string
          upload_id: string | null
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          id: string
          last_attempt_at?: string | null
          not_before?: string
          owner_id: string
          upload_id?: string | null
        }
        Update: {
          attempts?: number
          id?: string
          last_attempt_at?: string | null
          not_before?: string
          owner_id?: string
          upload_id?: string | null
        }
        Relationships: []
      }
      mail_imports: {
        Row: {
          chunk_count: number
          created_at: string
          encrypted_metadata: string
          id: string
          nonce_prefix: string
          owner_id: string
          reserved_bytes: number
          size_bytes: number
          source_hash: string
          state: string
          upload_id: string | null
          wrapped_key: string
        }
        ComputedFields: never
        Insert: {
          chunk_count: number
          created_at?: string
          encrypted_metadata: string
          id?: string
          nonce_prefix: string
          owner_id: string
          reserved_bytes: number
          size_bytes: number
          source_hash: string
          state?: string
          upload_id?: string | null
          wrapped_key: string
        }
        Update: {
          chunk_count?: number
          created_at?: string
          encrypted_metadata?: string
          id?: string
          nonce_prefix?: string
          owner_id?: string
          reserved_bytes?: number
          size_bytes?: number
          source_hash?: string
          state?: string
          upload_id?: string | null
          wrapped_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "mail_imports_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      mail_openpgp_keys: {
        Row: {
          address: string
          created_at: string
          domain: string
          fingerprint: string
          local_part: string
          public_key_base64: string
          published: boolean
          updated_at: string
          user_id: string
          wkd_hash: string
        }
        ComputedFields: never
        Insert: {
          address: string
          created_at?: string
          domain: string
          fingerprint: string
          local_part: string
          public_key_base64: string
          published?: boolean
          updated_at?: string
          user_id: string
          wkd_hash: string
        }
        Update: {
          address?: string
          created_at?: string
          domain?: string
          fingerprint?: string
          local_part?: string
          public_key_base64?: string
          published?: boolean
          updated_at?: string
          user_id?: string
          wkd_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "mail_openpgp_keys_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      mail_rules: {
        Row: {
          action: string
          body_contains: string
          created_at: string
          enabled: boolean
          folder_id: string | null
          from_contains: string
          has_attachments: boolean
          id: string
          mark_read: boolean
          name: string
          never_spam: boolean
          star: boolean
          subject_contains: string
          to_contains: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action?: string
          body_contains?: string
          created_at?: string
          enabled?: boolean
          folder_id?: string | null
          from_contains?: string
          has_attachments?: boolean
          id?: string
          mark_read?: boolean
          name?: string
          never_spam?: boolean
          star?: boolean
          subject_contains?: string
          to_contains?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          action?: string
          body_contains?: string
          created_at?: string
          enabled?: boolean
          folder_id?: string | null
          from_contains?: string
          has_attachments?: boolean
          id?: string
          mark_read?: boolean
          name?: string
          never_spam?: boolean
          star?: boolean
          subject_contains?: string
          to_contains?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mail_rules_folder_id_fkey"
            columns: ["folder_id"]
            isOneToOne: false
            referencedRelation: "mail_folders"
            referencedColumns: ["id"]
          },
        ]
      }
      mail_signatures: {
        Row: {
          content: string
          created_at: string
          id: string
          is_default: boolean
          name: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content?: string
          created_at?: string
          id?: string
          is_default?: boolean
          name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          is_default?: boolean
          name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      mail_text_senders: {
        Row: {
          created_at: string
          sender_email: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          sender_email: string
          user_id: string
        }
        Update: {
          created_at?: string
          sender_email?: string
          user_id?: string
        }
        Relationships: []
      }
      messages: {
        Row: {
          archived_at: string | null
          ciphertext: string | null
          copied_from_message_id: string | null
          created_at: string
          deleted_at: string | null
          direction: string
          encrypted_aes_key: string | null
          external_address: string | null
          folder_id: string | null
          has_attachments: boolean
          html_envelope: Json | null
          id: string
          in_reply_to: string | null
          inbound_completed_at: string | null
          inbound_dedup_key: string | null
          is_encrypted: boolean
          is_spam: boolean
          is_starred: boolean
          iv: string | null
          key_id: string | null
          plain_body: string | null
          plain_subject: string | null
          read_at: string | null
          recipient_email: string
          recipient_id: string | null
          recipient_purged_at: string | null
          scheduled_at: string | null
          send_hold_reason: string | null
          sender_archived_at: string | null
          sender_ciphertext: string | null
          sender_deleted_at: string | null
          sender_email: string
          sender_encrypted_aes_key: string | null
          sender_folder_id: string | null
          sender_id: string | null
          sender_is_starred: boolean
          sender_iv: string | null
          sender_key_id: string | null
          sender_purged_at: string | null
          snoozed_until: string | null
          spam_reason: string | null
          spam_score: number | null
          status: string
          thread_id: string | null
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          ciphertext?: string | null
          copied_from_message_id?: string | null
          created_at?: string
          deleted_at?: string | null
          direction?: string
          encrypted_aes_key?: string | null
          external_address?: string | null
          folder_id?: string | null
          has_attachments?: boolean
          html_envelope?: Json | null
          id?: string
          in_reply_to?: string | null
          inbound_completed_at?: string | null
          inbound_dedup_key?: string | null
          is_encrypted?: boolean
          is_spam?: boolean
          is_starred?: boolean
          iv?: string | null
          key_id?: string | null
          plain_body?: string | null
          plain_subject?: string | null
          read_at?: string | null
          recipient_email: string
          recipient_id?: string | null
          recipient_purged_at?: string | null
          scheduled_at?: string | null
          send_hold_reason?: string | null
          sender_archived_at?: string | null
          sender_ciphertext?: string | null
          sender_deleted_at?: string | null
          sender_email: string
          sender_encrypted_aes_key?: string | null
          sender_folder_id?: string | null
          sender_id?: string | null
          sender_is_starred?: boolean
          sender_iv?: string | null
          sender_key_id?: string | null
          sender_purged_at?: string | null
          snoozed_until?: string | null
          spam_reason?: string | null
          spam_score?: number | null
          status?: string
          thread_id?: string | null
        }
        Update: {
          archived_at?: string | null
          ciphertext?: string | null
          copied_from_message_id?: string | null
          created_at?: string
          deleted_at?: string | null
          direction?: string
          encrypted_aes_key?: string | null
          external_address?: string | null
          folder_id?: string | null
          has_attachments?: boolean
          html_envelope?: Json | null
          id?: string
          in_reply_to?: string | null
          inbound_completed_at?: string | null
          inbound_dedup_key?: string | null
          is_encrypted?: boolean
          is_spam?: boolean
          is_starred?: boolean
          iv?: string | null
          key_id?: string | null
          plain_body?: string | null
          plain_subject?: string | null
          read_at?: string | null
          recipient_email?: string
          recipient_id?: string | null
          recipient_purged_at?: string | null
          scheduled_at?: string | null
          send_hold_reason?: string | null
          sender_archived_at?: string | null
          sender_ciphertext?: string | null
          sender_deleted_at?: string | null
          sender_email?: string
          sender_encrypted_aes_key?: string | null
          sender_folder_id?: string | null
          sender_id?: string | null
          sender_is_starred?: boolean
          sender_iv?: string | null
          sender_key_id?: string | null
          sender_purged_at?: string | null
          snoozed_until?: string | null
          spam_reason?: string | null
          spam_score?: number | null
          status?: string
          thread_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "messages_folder_id_fkey"
            columns: ["folder_id"]
            isOneToOne: false
            referencedRelation: "mail_folders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_folder_id_fkey"
            columns: ["sender_folder_id"]
            isOneToOne: false
            referencedRelation: "mail_folders"
            referencedColumns: ["id"]
          },
        ]
      }
      org_domains: {
        Row: {
          created_at: string
          dns_records: NonNullable<Json>
          domain: string
          id: string
          org_id: string
          status: string
          updated_at: string
          verified_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dns_records?: NonNullable<Json>
          domain: string
          id?: string
          org_id: string
          status?: string
          updated_at?: string
          verified_at?: string | null
        }
        Update: {
          created_at?: string
          dns_records?: NonNullable<Json>
          domain?: string
          id?: string
          org_id?: string
          status?: string
          updated_at?: string
          verified_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "org_domains_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      org_members: {
        Row: {
          address: string
          address_approved: boolean
          created_at: string
          id: string
          org_id: string
          role: Database["public"]["Enums"]["org_role"]
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address: string
          address_approved?: boolean
          created_at?: string
          id?: string
          org_id: string
          role?: Database["public"]["Enums"]["org_role"]
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          address?: string
          address_approved?: boolean
          created_at?: string
          id?: string
          org_id?: string
          role?: Database["public"]["Enums"]["org_role"]
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "org_members_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          created_at: string
          id: string
          name: string
          owner_user_id: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          owner_user_id?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          owner_user_id?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string | null
          email: string
          encrypted_private_key: Json | null
          id: string
          mailcripty_address: string | null
          public_key_jwk: string | null
          recovery_encrypted_private_key: Json | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string | null
          email: string
          encrypted_private_key?: Json | null
          id: string
          mailcripty_address?: string | null
          public_key_jwk?: string | null
          recovery_encrypted_private_key?: Json | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          email?: string
          encrypted_private_key?: Json | null
          id?: string
          mailcripty_address?: string | null
          public_key_jwk?: string | null
          recovery_encrypted_private_key?: Json | null
          updated_at?: string
        }
        Relationships: []
      }
      reserved_handles: {
        Row: {
          created_at: string
          handle: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          handle: string
        }
        Update: {
          created_at?: string
          handle?: string
        }
        Relationships: []
      }
      scheduled_send_holds: {
        Row: {
          author_id: string
          created_at: string
          message_id: string
          reason: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          created_at?: string
          message_id: string
          reason: string
        }
        Update: {
          author_id?: string
          created_at?: string
          message_id?: string
          reason?: string
        }
        Relationships: [
          {
            foreignKeyName: "scheduled_send_holds_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: true
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
        ]
      }
      secure_attachments: {
        Row: {
          chunk_count: number
          created_at: string
          encrypted_metadata: string
          expires_at: string
          id: string
          iv: string
          nonce_prefix: string
          owner_id: string
          plain_size_bytes: number
          size_bytes: number
          storage_path: string
          thread_id: string
        }
        ComputedFields: never
        Insert: {
          chunk_count: number
          created_at?: string
          encrypted_metadata: string
          expires_at: string
          id?: string
          iv: string
          nonce_prefix: string
          owner_id: string
          plain_size_bytes: number
          size_bytes: number
          storage_path: string
          thread_id: string
        }
        Update: {
          chunk_count?: number
          created_at?: string
          encrypted_metadata?: string
          expires_at?: string
          id?: string
          iv?: string
          nonce_prefix?: string
          owner_id?: string
          plain_size_bytes?: number
          size_bytes?: number
          storage_path?: string
          thread_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "secure_attachments_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "secure_attachments_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "secure_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      secure_messages: {
        Row: {
          ciphertext: string
          created_at: string
          direction: string
          id: string
          iv: string
          subject_ciphertext: string | null
          thread_id: string
        }
        ComputedFields: never
        Insert: {
          ciphertext: string
          created_at?: string
          direction: string
          id?: string
          iv: string
          subject_ciphertext?: string | null
          thread_id: string
        }
        Update: {
          ciphertext?: string
          created_at?: string
          direction?: string
          id?: string
          iv?: string
          subject_ciphertext?: string | null
          thread_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "secure_messages_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "secure_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      secure_threads: {
        Row: {
          created_at: string
          expires_at: string
          expiry_days: number
          guest_user_id: string | null
          id: string
          opened_at: string | null
          otp_hash: string
          recipient_email: string
          salt: string
          sender_address: string
          sender_id: string
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string
          expiry_days?: number
          guest_user_id?: string | null
          id?: string
          opened_at?: string | null
          otp_hash: string
          recipient_email: string
          salt: string
          sender_address: string
          sender_id: string
          token_hash: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          expiry_days?: number
          guest_user_id?: string | null
          id?: string
          opened_at?: string | null
          otp_hash?: string
          recipient_email?: string
          salt?: string
          sender_address?: string
          sender_id?: string
          token_hash?: string
        }
        Relationships: []
      }
      shared_alias_assignments: {
        Row: {
          alias_id: string
          created_at: string
          created_by: string | null
          id: string
          manager_id: string
        }
        ComputedFields: never
        Insert: {
          alias_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          manager_id: string
        }
        Update: {
          alias_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          manager_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shared_alias_assignments_alias_id_fkey"
            columns: ["alias_id"]
            isOneToOne: false
            referencedRelation: "user_aliases"
            referencedColumns: ["id"]
          },
        ]
      }
      shared_alias_key_wraps: {
        Row: {
          alias_key_id: string
          ciphertext: string
          created_at: string
          encrypted_aes_key: string
          iv: string
          member_key_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          alias_key_id: string
          ciphertext: string
          created_at?: string
          encrypted_aes_key: string
          iv: string
          member_key_id: string
          user_id: string
        }
        Update: {
          alias_key_id?: string
          ciphertext?: string
          created_at?: string
          encrypted_aes_key?: string
          iv?: string
          member_key_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shared_alias_key_wraps_alias_key_id_fkey"
            columns: ["alias_key_id"]
            isOneToOne: false
            referencedRelation: "shared_alias_keys"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shared_alias_key_wraps_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      shared_alias_keys: {
        Row: {
          alias_id: string | null
          created_at: string
          id: string
          key_id: string
          public_key_jwk: string
        }
        ComputedFields: never
        Insert: {
          alias_id?: string | null
          created_at?: string
          id?: string
          key_id: string
          public_key_jwk: string
        }
        Update: {
          alias_id?: string | null
          created_at?: string
          id?: string
          key_id?: string
          public_key_jwk?: string
        }
        Relationships: [
          {
            foreignKeyName: "shared_alias_keys_alias_id_fkey"
            columns: ["alias_id"]
            isOneToOne: false
            referencedRelation: "user_aliases"
            referencedColumns: ["id"]
          },
        ]
      }
      spam_feedback: {
        Row: {
          created_at: string
          id: string
          learning_started_at: string | null
          message_id: string | null
          processed_at: string | null
          review_status: string
          reviewed_at: string | null
          reviewed_by: string | null
          sender_email: string
          user_id: string
          verdict: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          learning_started_at?: string | null
          message_id?: string | null
          processed_at?: string | null
          review_status?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          sender_email: string
          user_id: string
          verdict: string
        }
        Update: {
          created_at?: string
          id?: string
          learning_started_at?: string | null
          message_id?: string | null
          processed_at?: string | null
          review_status?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          sender_email?: string
          user_id?: string
          verdict?: string
        }
        Relationships: [
          {
            foreignKeyName: "spam_feedback_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
        ]
      }
      spam_filter_state: {
        Row: {
          config: NonNullable<Json>
          model: NonNullable<Json>
          stats: NonNullable<Json>
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          config?: NonNullable<Json>
          model?: NonNullable<Json>
          stats?: NonNullable<Json>
          updated_at?: string
          user_id: string
        }
        Update: {
          config?: NonNullable<Json>
          model?: NonNullable<Json>
          stats?: NonNullable<Json>
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      spam_job_state: {
        Row: {
          id: string
          last_result: Json | null
          last_run_at: string | null
          lease_until: string | null
          paused_at: string | null
          paused_reason: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string
          last_result?: Json | null
          last_run_at?: string | null
          lease_until?: string | null
          paused_at?: string | null
          paused_reason?: string | null
        }
        Update: {
          id?: string
          last_result?: Json | null
          last_run_at?: string | null
          lease_until?: string | null
          paused_at?: string | null
          paused_reason?: string | null
        }
        Relationships: []
      }
      spam_reputation: {
        Row: {
          ham_count: number
          id: string
          kind: string
          score: number
          spam_count: number
          updated_at: string
          value: string
        }
        ComputedFields: never
        Insert: {
          ham_count?: number
          id?: string
          kind: string
          score?: number
          spam_count?: number
          updated_at?: string
          value: string
        }
        Update: {
          ham_count?: number
          id?: string
          kind?: string
          score?: number
          spam_count?: number
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      spam_rules: {
        Row: {
          created_at: string
          enabled: boolean
          hits: number
          id: string
          is_regex: boolean
          origin: string
          pattern: string
          weight: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          enabled?: boolean
          hits?: number
          id?: string
          is_regex?: boolean
          origin?: string
          pattern: string
          weight?: number
        }
        Update: {
          created_at?: string
          enabled?: boolean
          hits?: number
          id?: string
          is_regex?: boolean
          origin?: string
          pattern?: string
          weight?: number
        }
        Relationships: []
      }
      spam_signatures: {
        Row: {
          created_at: string
          embedding: string
          hits: number
          id: string
          last_seen_at: string
          sample: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          embedding: string
          hits?: number
          id?: string
          last_seen_at?: string
          sample: string
        }
        Update: {
          created_at?: string
          embedding?: string
          hits?: number
          id?: string
          last_seen_at?: string
          sample?: string
        }
        Relationships: []
      }
      spam_tokens: {
        Row: {
          ham_count: number
          spam_count: number
          token: string
          updated_at: string
          weight: number
        }
        ComputedFields: never
        Insert: {
          ham_count?: number
          spam_count?: number
          token: string
          updated_at?: string
          weight?: number
        }
        Update: {
          ham_count?: number
          spam_count?: number
          token?: string
          updated_at?: string
          weight?: number
        }
        Relationships: []
      }
      storage_alert_log: {
        Row: {
          last_percent: number | null
          last_sent_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          last_percent?: number | null
          last_sent_at?: string
          user_id: string
        }
        Update: {
          last_percent?: number | null
          last_sent_at?: string
          user_id?: string
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          cancel_at_period_end: boolean
          created_at: string
          current_period_end: string | null
          current_period_start: string | null
          environment: string
          id: string
          paddle_customer_id: string
          paddle_subscription_id: string
          price_id: string
          product_id: string
          status: string
          trial_reminder_sent_at: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cancel_at_period_end?: boolean
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          environment?: string
          id?: string
          paddle_customer_id: string
          paddle_subscription_id: string
          price_id: string
          product_id: string
          status?: string
          trial_reminder_sent_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          cancel_at_period_end?: boolean
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          environment?: string
          id?: string
          paddle_customer_id?: string
          paddle_subscription_id?: string
          price_id?: string
          product_id?: string
          status?: string
          trial_reminder_sent_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      support_request_limits: {
        Row: {
          caller_hash: string
          requests: number
          window_start: string
        }
        ComputedFields: never
        Insert: {
          caller_hash: string
          requests?: number
          window_start?: string
        }
        Update: {
          caller_hash?: string
          requests?: number
          window_start?: string
        }
        Relationships: []
      }
      support_tickets: {
        Row: {
          category: string
          created_at: string
          id: string
          lang: string
          message: string
          platform: string
          reply_contact: string
          sender_name: string
          status: string
          subject: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          id?: string
          lang?: string
          message: string
          platform?: string
          reply_contact: string
          sender_name: string
          status?: string
          subject: string
          user_id?: string | null
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          lang?: string
          message?: string
          platform?: string
          reply_contact?: string
          sender_name?: string
          status?: string
          subject?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "support_tickets_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      translation_overrides: {
        Row: {
          id: string
          key: string
          lang: string
          updated_at: string
          updated_by: string | null
          value: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          key: string
          lang: string
          updated_at?: string
          updated_by?: string | null
          value: string
        }
        Update: {
          id?: string
          key?: string
          lang?: string
          updated_at?: string
          updated_by?: string | null
          value?: string
        }
        Relationships: []
      }
      user_aliases: {
        Row: {
          address: string
          created_at: string
          id: string
          is_active: boolean
          org_domain_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address: string
          created_at?: string
          id?: string
          is_active?: boolean
          org_domain_id?: string | null
          user_id: string
        }
        Update: {
          address?: string
          created_at?: string
          id?: string
          is_active?: boolean
          org_domain_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_aliases_org_domain_id_fkey"
            columns: ["org_domain_id"]
            isOneToOne: false
            referencedRelation: "org_domains"
            referencedColumns: ["id"]
          },
        ]
      }
      user_plans: {
        Row: {
          created_at: string
          expires_at: string | null
          plan: Database["public"]["Enums"]["plan_tier"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string | null
          plan?: Database["public"]["Enums"]["plan_tier"]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string | null
          plan?: Database["public"]["Enums"]["plan_tier"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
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
      user_settings: {
        Row: {
          analytics_consent: string | null
          analytics_consent_at: string | null
          autoreply_body: string
          autoreply_enabled: boolean
          autoreply_from: string | null
          autoreply_subject: string
          autoreply_to: string | null
          created_at: string
          preferred_edition: string | null
          reading_pane: string
          signature: string
          signature_enabled: boolean
          spam_ai_consent_at: string | null
          spam_blocklist: string[]
          spam_filter_enabled: boolean
          spam_safelist: string[]
          spam_severity: string
          trash_retention_days: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          analytics_consent?: string | null
          analytics_consent_at?: string | null
          autoreply_body?: string
          autoreply_enabled?: boolean
          autoreply_from?: string | null
          autoreply_subject?: string
          autoreply_to?: string | null
          created_at?: string
          preferred_edition?: string | null
          reading_pane?: string
          signature?: string
          signature_enabled?: boolean
          spam_ai_consent_at?: string | null
          spam_blocklist?: string[]
          spam_filter_enabled?: boolean
          spam_safelist?: string[]
          spam_severity?: string
          trash_retention_days?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          analytics_consent?: string | null
          analytics_consent_at?: string | null
          autoreply_body?: string
          autoreply_enabled?: boolean
          autoreply_from?: string | null
          autoreply_subject?: string
          autoreply_to?: string | null
          created_at?: string
          preferred_edition?: string | null
          reading_pane?: string
          signature?: string
          signature_enabled?: boolean
          spam_ai_consent_at?: string | null
          spam_blocklist?: string[]
          spam_filter_enabled?: boolean
          spam_safelist?: string[]
          spam_severity?: string
          trash_retention_days?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      vault_enforcement: {
        Row: {
          enabled_at: string
          scope: string
        }
        ComputedFields: never
        Insert: {
          enabled_at?: string
          scope: string
        }
        Update: {
          enabled_at?: string
          scope?: string
        }
        Relationships: []
      }
      vault_unlock_sessions: {
        Row: {
          challenge_expires_at: string | null
          challenge_hash: string | null
          created_at: string
          session_id: string
          unlocked_until: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          challenge_expires_at?: string | null
          challenge_hash?: string | null
          created_at?: string
          session_id: string
          unlocked_until?: string | null
          user_id: string
        }
        Update: {
          challenge_expires_at?: string | null
          challenge_hash?: string | null
          created_at?: string
          session_id?: string
          unlocked_until?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vault_unlock_sessions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      warrant_canary_declarations: {
        Row: {
          expires_on: string
          issued_on: string
          payload: string
          published_at: string
          published_by: string | null
          signature: string
          statements: NonNullable<Json>
          version: number
        }
        ComputedFields: never
        Insert: {
          expires_on: string
          issued_on: string
          payload: string
          published_at?: string
          published_by?: string | null
          signature: string
          statements: NonNullable<Json>
          version: number
        }
        Update: {
          expires_on?: string
          issued_on?: string
          payload?: string
          published_at?: string
          published_by?: string | null
          signature?: string
          statements?: NonNullable<Json>
          version?: number
        }
        Relationships: []
      }
      warrant_canary_reminders: {
        Row: {
          kind: string
          sent_at: string
          version: number
        }
        ComputedFields: never
        Insert: {
          kind: string
          sent_at?: string
          version: number
        }
        Update: {
          kind?: string
          sent_at?: string
          version?: number
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_platform_stats: { Args: { _requester: string }; Returns: Json }
      admin_set_vault_secret: {
        Args: { p_name: string; p_secret: string }
        Returns: undefined
      }
      bump_spam_tokens: {
        Args: { _tokens: string[]; _verdict: string }
        Returns: number
      }
      chat_peer_key: {
        Args: { _conversation: string }
        Returns: {
          peer_id: string
          public_key_jwk: string
        }[]
      }
      check_mail_handle_available: {
        Args: { _domain: string; _handle: string }
        Returns: boolean
      }
      claim_oauth_mail_address: {
        Args: { _handle: string; _user_id: string }
        Returns: string
      }
      claim_spam_feedback_learning: {
        Args: { _feedback_id: string }
        Returns: boolean
      }
      consume_support_request: {
        Args: { p_caller_hash: string; p_limit: number }
        Returns: boolean
      }
      current_plan: {
        Args: { _user_id: string }
        Returns: Database["public"]["Enums"]["plan_tier"]
      }
      delete_expired_secure_threads: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      has_active_subscription: {
        Args: { check_env?: string; user_uuid: string }
        Returns: boolean
      }
      has_mail_access: { Args: { _user_id: string }; Returns: boolean }
      has_org_role: {
        Args: {
          _org_id: string
          _role: Database["public"]["Enums"]["org_role"]
          _user_id: string
        }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_handle_available: { Args: { _handle: string }; Returns: boolean }
      is_mfa_session_verified: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      is_org_member: {
        Args: { _org_id: string; _user_id: string }
        Returns: boolean
      }
      lookup_recipient: {
        Args: { _address: string }
        Returns: {
          email: string
          id: string
          public_key_jwk: string
        }[]
      }
      lookup_wkd_key: {
        Args: { _domain: string; _hash: string; _local?: string }
        Returns: {
          address: string
          public_key_base64: string
        }[]
      }
      mailbox_storage_bytes: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      match_spam_signatures: {
        Args: { match_count?: number; query_embedding: string }
        Returns: {
          id: string
          sample: string
          similarity: number
        }[]
      }
      mc_canon_address: { Args: { _addr: string }; Returns: string }
      my_chat_identity: {
        Args: Record<PropertyKey, never>
        Returns: {
          chat_id: string
          discoverable_by_email: boolean
        }[]
      }
      my_mail_access: { Args: Record<PropertyKey, never>; Returns: boolean }
      my_mail_counts: {
        Args: Record<PropertyKey, never>
        Returns: {
          inbox: number
          total: number
          trash: number
          unread: number
          unread_all: number
        }[]
      }
      my_recent_mail: {
        Args: { _limit: number; _unread_only: boolean }
        Returns: {
          created_at: string
          has_attachments: boolean
          id: string
          is_encrypted: boolean
          plain_subject: string
          read_at: string
          recipient_email: string
          sender_email: string
        }[]
      }
      plan_quota_bytes: {
        Args: { _plan: Database["public"]["Enums"]["plan_tier"] }
        Returns: number
      }
      purge_old_trash: { Args: Record<PropertyKey, never>; Returns: number }
      reserve_mail_import: {
        Args: {
          _hash: string
          _metadata: string
          _nonce: string
          _owner: string
          _size: number
          _wrapped: string
        }
        Returns: Json
      }
      resolve_inbound_recipient: { Args: { _address: string }; Returns: string }
      resolve_login_email: { Args: { _address: string }; Returns: string }
      start_chat: { Args: { _query: string }; Returns: string }
      storage_used_bytes: { Args: { _user_id: string }; Returns: number }
      users_over_storage_threshold: {
        Args: { _threshold?: number }
        Returns: {
          email: string
          plan: string
          quota_bytes: number
          used_bytes: number
          user_id: string
        }[]
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user" | "manager"
      org_role: "org_admin" | "member"
      plan_tier: "free" | "pro" | "top"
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
      app_role: ["admin", "moderator", "user", "manager"],
      org_role: ["org_admin", "member"],
      plan_tier: ["free", "pro", "top"],
    },
  },
} as const
