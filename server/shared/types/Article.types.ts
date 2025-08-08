export interface Article {
  shortId?: string;
  title: string;
  date?: string;
  query?: string;
  queryNumber?: number;
  relevance_score?: number;
  expanded?: boolean;
  content?: string;
  description?: string;
  source_name?: string;
  publisher?: string;
  type?: string;
  source?: string;
  score?: number;
  published_date?: string;
  [key: string]: unknown;
}