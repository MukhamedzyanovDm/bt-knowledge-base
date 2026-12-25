export type ArticleStatus = 'draft' | 'published';

export interface Article {
  id: string;
  title: string;
  category: string;
  content: string;
  lastUpdated: string;
  updatedBy?: string;
  views: number;
  status: ArticleStatus;
}

export interface ArticleListItem {
  id: string;
  title: string;
  category: string;
  lastUpdated: string;
  views: number;
  status: ArticleStatus;
}

export interface AIAnswer {
  answer: string;
  sources: string[];
}

export interface SearchResult {
  content: string;
  metadata: {
    filename: string;
    chunk_index: number;
    [key: string]: any;
  };
  score: float;
}
