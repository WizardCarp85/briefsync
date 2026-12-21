export type UserRole = "designer" | "reviewer" | "marketing";

export type Department = "Design" | "Marketing" | "Sales";

export type OrganisationSummary = {
  id: string;
  name: string;
};

export type AuthUser = {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  department: Department;
  organisation: OrganisationSummary;
};

export type LoginResponse = {
  access_token: string;
  token_type: string;
  user: AuthUser;
};
