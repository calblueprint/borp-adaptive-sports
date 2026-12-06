export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: '14.18';
  };
  public: {
    Tables: {
      photos: {
        Row: {
          created_at: string;
          id: string;
          storage_path: string;
          survey_id: string;
          survey_item_id: string | null;
          uploaded: boolean;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          storage_path: string;
          survey_id: string;
          survey_item_id?: string | null;
          uploaded?: boolean;
        };
        Update: {
          created_at?: string;
          id?: string;
          storage_path?: string;
          survey_id?: string;
          survey_item_id?: string | null;
          uploaded?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: 'photos_survey_id_fkey';
            columns: ['survey_id'];
            isOneToOne: false;
            referencedRelation: 'surveys';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'photos_survey_item_id_fkey';
            columns: ['survey_item_id'];
            isOneToOne: false;
            referencedRelation: 'survey_items';
            referencedColumns: ['id'];
          },
        ];
      };
      profiles: {
        Row: {
          affiliation: string | null;
          created_at: string;
          email: string;
          id: string;
          mobility_device: string | null;
          name: string;
          phone_number: string | null;
          profile_picture: string | null;
          role: Database['public']['Enums']['role'];
          saved_trails: string[];
        };
        ComputedFields: never;
        Insert: {
          affiliation?: string | null;
          created_at?: string;
          email: string;
          id: string;
          mobility_device?: string | null;
          name: string;
          phone_number?: string | null;
          profile_picture?: string | null;
          role?: Database['public']['Enums']['role'];
          saved_trails?: string[];
        };
        Update: {
          affiliation?: string | null;
          created_at?: string;
          email?: string;
          id?: string;
          mobility_device?: string | null;
          name?: string;
          phone_number?: string | null;
          profile_picture?: string | null;
          role?: Database['public']['Enums']['role'];
          saved_trails?: string[];
        };
        Relationships: [];
      };
      recordings: {
        Row: {
          created_at: string;
          duration_ms: number;
          id: string;
          mime_type: string;
          section: string;
          storage_path: string;
          survey_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          duration_ms: number;
          id: string;
          mime_type?: string;
          section: string;
          storage_path: string;
          survey_id: string;
        };
        Update: {
          created_at?: string;
          duration_ms?: number;
          id?: string;
          mime_type?: string;
          section?: string;
          storage_path?: string;
          survey_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'recordings_survey_id_fkey';
            columns: ['survey_id'];
            isOneToOne: false;
            referencedRelation: 'surveys';
            referencedColumns: ['id'];
          },
        ];
      };
      sites: {
        Row: {
          city: string | null;
          county: string | null;
          created_at: string;
          created_by: string;
          geometry: Json | null;
          id: string;
          lat: number;
          lng: number;
          name: string;
          notes: string | null;
          osm_id: number | null;
          osm_synced_at: string | null;
          osm_tags: Json | null;
          osm_type: string | null;
          park: string | null;
          surface_type: string | null;
          trail_length_m: number | null;
        };
        ComputedFields: never;
        Insert: {
          city?: string | null;
          county?: string | null;
          created_at?: string;
          created_by: string;
          geometry?: Json | null;
          id?: string;
          lat: number;
          lng: number;
          name: string;
          notes?: string | null;
          osm_id?: number | null;
          osm_synced_at?: string | null;
          osm_tags?: Json | null;
          osm_type?: string | null;
          park?: string | null;
          surface_type?: string | null;
          trail_length_m?: number | null;
        };
        Update: {
          city?: string | null;
          county?: string | null;
          created_at?: string;
          created_by?: string;
          geometry?: Json | null;
          id?: string;
          lat?: number;
          lng?: number;
          name?: string;
          notes?: string | null;
          osm_id?: number | null;
          osm_synced_at?: string | null;
          osm_tags?: Json | null;
          osm_type?: string | null;
          park?: string | null;
          surface_type?: string | null;
          trail_length_m?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'sites_created_by_fkey';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      survey_items: {
        Row: {
          created_at: string;
          cross_slope_percent: number | null;
          distance_m: number | null;
          id: string;
          item_order: number;
          lat: number | null;
          lng: number | null;
          notes: string | null;
          running_slope_percent: number | null;
          survey_id: string;
          type: string;
          width_m: number | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          cross_slope_percent?: number | null;
          distance_m?: number | null;
          id?: string;
          item_order: number;
          lat?: number | null;
          lng?: number | null;
          notes?: string | null;
          running_slope_percent?: number | null;
          survey_id: string;
          type: string;
          width_m?: number | null;
        };
        Update: {
          created_at?: string;
          cross_slope_percent?: number | null;
          distance_m?: number | null;
          id?: string;
          item_order?: number;
          lat?: number | null;
          lng?: number | null;
          notes?: string | null;
          running_slope_percent?: number | null;
          survey_id?: string;
          type?: string;
          width_m?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'survey_items_survey_id_fkey';
            columns: ['survey_id'];
            isOneToOne: false;
            referencedRelation: 'surveys';
            referencedColumns: ['id'];
          },
        ];
      };
      surveys: {
        Row: {
          access_campsites: number | null;
          access_parking: number | null;
          access_picnic: number | null;
          access_point: string | null;
          access_vis_center: number | null;
          accessible: number | null;
          activity_ids: number[] | null;
          avg_grade: number | null;
          avg_terrain: number | null;
          avg_width: number | null;
          beach_chair_notes: string | null;
          beach_wheelchair: number | null;
          center_notes: string | null;
          created_at: string;
          dog_id: number | null;
          dog_notes: string | null;
          elev_change: string | null;
          facility_ids: number[] | null;
          feature_ids: number[] | null;
          grade_notes: string | null;
          id: string;
          level_park: number | null;
          obstacles: string | null;
          park_surface_ids: number[] | null;
          parking_notes: string | null;
          pic_firm_surface: number | null;
          pic_firm_travel: number | null;
          pic_knee_clearance: number | null;
          pic_notes: string | null;
          region_ids: number[] | null;
          rest_location: string | null;
          rest_notes: string | null;
          review_notes: string | null;
          reviewer_id: string | null;
          site_id: string;
          site_type_ids: number[] | null;
          status: string;
          street: string | null;
          submitted_at: string | null;
          surveyor_id: string;
          terrain_notes: string | null;
          trail_desc: string | null;
          trail_length: string | null;
          trail_length_id: number | null;
          trail_name: string | null;
          trailhead_width_m: number | null;
          type_ids: number[] | null;
          updated_at: string;
          van_park: number | null;
          version: number;
          width_notes: string | null;
          wp_error: string | null;
          wp_review_site_id: number | null;
          wp_sent_at: string | null;
          wp_status: string | null;
          zip: string | null;
        };
        ComputedFields: never;
        Insert: {
          access_campsites?: number | null;
          access_parking?: number | null;
          access_picnic?: number | null;
          access_point?: string | null;
          access_vis_center?: number | null;
          accessible?: number | null;
          activity_ids?: number[] | null;
          avg_grade?: number | null;
          avg_terrain?: number | null;
          avg_width?: number | null;
          beach_chair_notes?: string | null;
          beach_wheelchair?: number | null;
          center_notes?: string | null;
          created_at?: string;
          dog_id?: number | null;
          dog_notes?: string | null;
          elev_change?: string | null;
          facility_ids?: number[] | null;
          feature_ids?: number[] | null;
          grade_notes?: string | null;
          id?: string;
          level_park?: number | null;
          obstacles?: string | null;
          park_surface_ids?: number[] | null;
          parking_notes?: string | null;
          pic_firm_surface?: number | null;
          pic_firm_travel?: number | null;
          pic_knee_clearance?: number | null;
          pic_notes?: string | null;
          region_ids?: number[] | null;
          rest_location?: string | null;
          rest_notes?: string | null;
          review_notes?: string | null;
          reviewer_id?: string | null;
          site_id: string;
          site_type_ids?: number[] | null;
          status?: string;
          street?: string | null;
          submitted_at?: string | null;
          surveyor_id: string;
          terrain_notes?: string | null;
          trail_desc?: string | null;
          trail_length?: string | null;
          trail_length_id?: number | null;
          trail_name?: string | null;
          trailhead_width_m?: number | null;
          type_ids?: number[] | null;
          updated_at?: string;
          van_park?: number | null;
          version?: number;
          width_notes?: string | null;
          wp_error?: string | null;
          wp_review_site_id?: number | null;
          wp_sent_at?: string | null;
          wp_status?: string | null;
          zip?: string | null;
        };
        Update: {
          access_campsites?: number | null;
          access_parking?: number | null;
          access_picnic?: number | null;
          access_point?: string | null;
          access_vis_center?: number | null;
          accessible?: number | null;
          activity_ids?: number[] | null;
          avg_grade?: number | null;
          avg_terrain?: number | null;
          avg_width?: number | null;
          beach_chair_notes?: string | null;
          beach_wheelchair?: number | null;
          center_notes?: string | null;
          created_at?: string;
          dog_id?: number | null;
          dog_notes?: string | null;
          elev_change?: string | null;
          facility_ids?: number[] | null;
          feature_ids?: number[] | null;
          grade_notes?: string | null;
          id?: string;
          level_park?: number | null;
          obstacles?: string | null;
          park_surface_ids?: number[] | null;
          parking_notes?: string | null;
          pic_firm_surface?: number | null;
          pic_firm_travel?: number | null;
          pic_knee_clearance?: number | null;
          pic_notes?: string | null;
          region_ids?: number[] | null;
          rest_location?: string | null;
          rest_notes?: string | null;
          review_notes?: string | null;
          reviewer_id?: string | null;
          site_id?: string;
          site_type_ids?: number[] | null;
          status?: string;
          street?: string | null;
          submitted_at?: string | null;
          surveyor_id?: string;
          terrain_notes?: string | null;
          trail_desc?: string | null;
          trail_length?: string | null;
          trail_length_id?: number | null;
          trail_name?: string | null;
          trailhead_width_m?: number | null;
          type_ids?: number[] | null;
          updated_at?: string;
          van_park?: number | null;
          version?: number;
          width_notes?: string | null;
          wp_error?: string | null;
          wp_review_site_id?: number | null;
          wp_sent_at?: string | null;
          wp_status?: string | null;
          zip?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'surveys_reviewer_id_fkey';
            columns: ['reviewer_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'surveys_site_id_fkey';
            columns: ['site_id'];
            isOneToOne: false;
            referencedRelation: 'sites';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'surveys_surveyor_id_fkey';
            columns: ['surveyor_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      trail_sessions: {
        Row: {
          created_at: string;
          device_id: string;
          device_session_id: string;
          elevation_absolute: boolean | null;
          elevation_gain_m: number | null;
          elevation_preview: Json | null;
          elevation_source: string | null;
          ended_at: string;
          id: string;
          max_elevation_m: number | null;
          point_count: number;
          recorded_at: string;
          recorded_by: string;
          route: NonNullable<Json>;
          storage_path: string;
          survey_id: string | null;
          total_distance_meters: number;
          track_bytes: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          device_id: string;
          device_session_id: string;
          elevation_absolute?: boolean | null;
          elevation_gain_m?: number | null;
          elevation_preview?: Json | null;
          elevation_source?: string | null;
          ended_at: string;
          id?: string;
          max_elevation_m?: number | null;
          point_count: number;
          recorded_at: string;
          recorded_by?: string;
          route: NonNullable<Json>;
          storage_path: string;
          survey_id?: string | null;
          total_distance_meters: number;
          track_bytes: number;
        };
        Update: {
          created_at?: string;
          device_id?: string;
          device_session_id?: string;
          elevation_absolute?: boolean | null;
          elevation_gain_m?: number | null;
          elevation_preview?: Json | null;
          elevation_source?: string | null;
          ended_at?: string;
          id?: string;
          max_elevation_m?: number | null;
          point_count?: number;
          recorded_at?: string;
          recorded_by?: string;
          route?: NonNullable<Json>;
          storage_path?: string;
          survey_id?: string | null;
          total_distance_meters?: number;
          track_bytes?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'trail_sessions_survey_id_fkey';
            columns: ['survey_id'];
            isOneToOne: false;
            referencedRelation: 'surveys';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      account_email_exists: {
        Args: { email_to_check: string };
        Returns: boolean;
      };
    };
    Enums: {
      role: 'surveyor' | 'admin';
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  'public'
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] &
        DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] &
        DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema['CompositeTypes']
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      role: ['surveyor', 'admin'],
    },
  },
} as const;
