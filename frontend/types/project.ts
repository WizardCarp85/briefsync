export type Project = {
  id: string;
  organisation_id: string;
  name: string;
  description: string | null;
  document_count: number;
  latest_version: number | null;
  created_at: string;
  updated_at: string;
};

export type DocumentItem = {
  id: string;
  organisation_id: string;
  project_id: string;
  filename: string;
  version_number: number;
  uploaded_by: string;
  uploaded_by_name: string;
  character_count: number;
  created_at: string;
};

export type DocumentDetail = DocumentItem & {
  content: string;
};
