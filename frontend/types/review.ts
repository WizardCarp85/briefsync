export type ReviewDecision = {
  id: string;
  organisation_id: string;
  change_id: string;
  reviewer_id: string;
  reviewer_name: string;
  decision: "approved" | "rejected";
  comment: string | null;
  created_at: string;
};

export type ChangeWithContext = {
  id: string;
  organisation_id: string;
  comparison_id: string;
  project_id: string;
  project_name: string;
  old_version_number: number;
  new_version_number: number;
  field_name: string;
  old_value: string;
  new_value: string;
  old_evidence: string;
  new_evidence: string;
  affected_departments: string[];
  suggested_action: string;
  is_inferred: boolean;
  status: "pending" | "approved" | "rejected";
  created_at: string;
  latest_decision: ReviewDecision | null;
};

export type NotificationItem = {
  id: string;
  organisation_id: string;
  change_id: string;
  project_id: string;
  project_name: string;
  department: "Design" | "Marketing" | "Sales";
  title: string;
  message: string;
  created_at: string;
};
