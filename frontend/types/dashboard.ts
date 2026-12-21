export type DashboardProjectItem = {
  id: string;
  name: string;
  description: string | null;
  document_count: number | null;
  latest_version: number | null;
};

export type DashboardActivityItem = {
  id: string;
  project_id: string;
  project_name: string;
  field_name: string;
  old_value: string;
  new_value: string;
  affected_departments: string[];
  status: "pending" | "approved" | "rejected";
  created_at: string;
};

export type DashboardDocumentItem = {
  id: string;
  project_id: string;
  project_name: string;
  filename: string;
  version_number: number;
  created_at: string;
};

export type DashboardData = {
  role: "designer" | "reviewer" | "marketing";
  organisation_name: string;
  project_count: number;
  approved_changes_count: number;
  notifications_count: number;
  pending_reviews_count: number | null;
  rejected_changes_count: number | null;
  document_count: number | null;
  comparison_count: number | null;
  projects: DashboardProjectItem[];
  recent_activity: DashboardActivityItem[];
  recent_documents: DashboardDocumentItem[];
};
