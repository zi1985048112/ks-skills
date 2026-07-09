export interface User {
  id: number;
  name: string;
  email: string;
  role: string;
  department: string;
  avatar: string;
  created_at: string;
  updated_at: string;
}

export interface Template {
  id: number;
  title: string;
  description: string;
  category: string;
  created_at: string;
  updated_at: string;
}

export interface Issue {
  id: number;
  issue_number: string;
  template_id: number | null;
  template_title: string;
  description: string;
  creator_id: number | null;
  creator_name: string;
  cc_users: string; // JSON array string
  urgency: 'urgent' | 'medium' | 'low';
  status: 'pending' | 'processing' | 'resolved' | 'closed';
  created_at: string;
  updated_at: string;
}

export interface KnowledgeItem {
  id: number;
  title: string;
  description: string;
  category: string;
  content: string;
  file_name: string;
  file_type: string;
  file_size: number;
  created_at: string;
  updated_at: string;
}

export interface SystemConfig {
  id: number;
  key: string;
  value: string;
  description: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface IssueFilters {
  urgency?: string;
  status?: string;
  creator_name?: string;
  start_date?: string;
  end_date?: string;
  keyword?: string;
  page?: number;
  pageSize?: number;
}
