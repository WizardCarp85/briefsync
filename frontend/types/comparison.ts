export type ComparisonStatus = "pending" | "processing" | "completed" | "failed";

export type ChangeStatus = "pending" | "approved" | "rejected";

export type ComparisonDocumentSummary = {
  id: string;
  filename: string;
  version_number: number;
  content: string;
  created_at: string;
};

export type ChangeItem = {
  id: string;
  organisation_id: string;
  comparison_id: string;
  field_name: string;
  old_value: string;
  new_value: string;
  old_evidence: string;
  new_evidence: string;
  affected_departments: string[];
  suggested_action: string;
  is_inferred: boolean;
  status: ChangeStatus;
  created_at: string;
};

export type ComparisonListItem = {
  id: string;
  organisation_id: string;
  project_id: string;
  old_document_id: string;
  new_document_id: string;
  old_version_number: number;
  new_version_number: number;
  old_filename: string;
  new_filename: string;
  status: ComparisonStatus;
  error_message: string | null;
  change_count: number;
  created_by: string;
  created_at: string;
  completed_at: string | null;
};

export type ComparisonDetail = {
  id: string;
  organisation_id: string;
  project_id: string;
  status: ComparisonStatus;
  error_message: string | null;
  created_by: string;
  created_at: string;
  completed_at: string | null;
  old_document: ComparisonDocumentSummary;
  new_document: ComparisonDocumentSummary;
  changes: ChangeItem[];
};
