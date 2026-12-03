import type {
  ApplicationStatus,
  MemberType,
  ProfileStatus,
  ProjectStage,
  ProjectStatus,
  Tables,
} from "@/types/database";

export type Profile = Tables<"profiles">;
export type Skill = Tables<"skills">;
export type ProfileSkill = Tables<"profile_skills">;
export type Project = Tables<"projects">;
export type ProjectRole = Tables<"project_roles">;
export type ProjectRoleSkill = Tables<"project_role_skills">;
export type ProjectMember = Tables<"project_members">;
export type Application = Tables<"applications">;

export type SkillWithLevel = Skill & { level: number };
export type RoleWithSkills = ProjectRole & { skills: Skill[]; filledSlots: number };
export type ProjectCard = Project & {
  owner: Pick<Profile, "id" | "full_name" | "avatar_url" | "direction">;
  roles: RoleWithSkills[];
  members: Array<Pick<Profile, "id" | "full_name" | "avatar_url"> & { role: string | null }>;
};

export type MatchScore = number | null;
export type ApplicationStatusLabel = Record<ApplicationStatus, string>;
export type ProfileStatusLabel = Record<ProfileStatus, string>;
export type ProjectStageLabel = Record<ProjectStage, string>;
export type ProjectStatusLabel = Record<ProjectStatus, string>;
export type MemberTypeLabel = Record<MemberType, string>;

export const applicationStatusLabels: ApplicationStatusLabel = {
  pending: "На рассмотрении",
  accepted: "Принят",
  rejected: "Отклонён",
  withdrawn: "Отозван",
};

export const projectStageLabels: ProjectStageLabel = {
  idea: "Идея",
  prototype: "Прототип",
  mvp: "MVP",
  launched: "Запущен",
};
