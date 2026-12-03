export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type ProfileStatus =
  | "looking_for_team"
  | "building_project"
  | "open_to_offers";
export type ProjectStage = "idea" | "prototype" | "mvp" | "launched";
export type ProjectStatus = "open" | "closed" | "archived";
export type ApplicationStatus = "pending" | "accepted" | "rejected" | "withdrawn";
export type MemberType = "owner" | "member";

type Table<Row, Insert, Update> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

export type Database = {
  public: {
    Tables: {
      profiles: Table<
        {
          id: string;
          username: string | null;
          full_name: string;
          avatar_url: string | null;
          bio: string;
          direction: string;
          desired_role: string;
          status: ProfileStatus;
          github_url: string | null;
          portfolio_url: string | null;
          created_at: string;
          updated_at: string;
        },
        {
          id: string;
          username?: string | null;
          full_name?: string;
          avatar_url?: string | null;
          bio?: string;
          direction?: string;
          desired_role?: string;
          status?: ProfileStatus;
          github_url?: string | null;
          portfolio_url?: string | null;
          created_at?: string;
          updated_at?: string;
        },
        {
          username?: string | null;
          full_name?: string;
          avatar_url?: string | null;
          bio?: string;
          direction?: string;
          desired_role?: string;
          status?: ProfileStatus;
          github_url?: string | null;
          portfolio_url?: string | null;
          updated_at?: string;
        }
      >;
      skills: Table<
        { id: number; name: string; slug: string; category: string },
        { id?: number; name: string; slug: string; category: string },
        { name?: string; slug?: string; category?: string }
      >;
      profile_skills: Table<
        { profile_id: string; skill_id: number; level: number; created_at: string },
        { profile_id: string; skill_id: number; level?: number; created_at?: string },
        { level?: number }
      >;
      projects: Table<
        {
          id: string;
          owner_id: string;
          title: string;
          tagline: string;
          description: string;
          stage: ProjectStage;
          status: ProjectStatus;
          created_at: string;
          updated_at: string;
        },
        {
          id?: string;
          owner_id: string;
          title: string;
          tagline?: string;
          description?: string;
          stage?: ProjectStage;
          status?: ProjectStatus;
          created_at?: string;
          updated_at?: string;
        },
        {
          title?: string;
          tagline?: string;
          description?: string;
          stage?: ProjectStage;
          status?: ProjectStatus;
          updated_at?: string;
        }
      >;
      project_roles: Table<
        {
          id: string;
          project_id: string;
          title: string;
          description: string;
          slots: number;
          is_open: boolean;
          created_at: string;
        },
        {
          id?: string;
          project_id: string;
          title: string;
          description?: string;
          slots?: number;
          is_open?: boolean;
          created_at?: string;
        },
        {
          title?: string;
          description?: string;
          slots?: number;
          is_open?: boolean;
        }
      >;
      project_role_skills: Table<
        { role_id: string; skill_id: number },
        { role_id: string; skill_id: number },
        never
      >;
      project_members: Table<
        {
          project_id: string;
          profile_id: string;
          role_id: string | null;
          member_type: MemberType;
          joined_at: string;
        },
        {
          project_id: string;
          profile_id: string;
          role_id?: string | null;
          member_type?: MemberType;
          joined_at?: string;
        },
        { role_id?: string | null }
      >;
      applications: Table<
        {
          id: string;
          project_id: string;
          role_id: string;
          applicant_id: string;
          message: string;
          status: ApplicationStatus;
          created_at: string;
          updated_at: string;
          resolved_at: string | null;
        },
        {
          id?: string;
          project_id: string;
          role_id: string;
          applicant_id: string;
          message?: string;
          status?: ApplicationStatus;
          created_at?: string;
          updated_at?: string;
          resolved_at?: string | null;
        },
        { status?: ApplicationStatus }
      >;
    };
    Views: Record<string, never>;
    Functions: {
      role_match_score: {
        Args: { p_role_id: string; p_profile_id?: string };
        Returns: number | null;
      };
    };
    Enums: {
      profile_status: ProfileStatus;
      project_stage: ProjectStage;
      project_status: ProjectStatus;
      application_status: ApplicationStatus;
      member_type: MemberType;
    };
    CompositeTypes: Record<string, never>;
  };
};

export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];
