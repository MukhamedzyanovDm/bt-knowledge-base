import { Article, ArticleListItem, AIAnswer, DashboardStats } from '../types';
import { withDemoStats } from '../data/mock-stats';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export async function fetchArticles(): Promise<ArticleListItem[]> {
  const response = await fetch(`${API_BASE_URL}/list-articles`);
  if (!response.ok) {
    throw new Error('Failed to fetch articles');
  }
  return response.json();
}

export async function fetchArticle(id: string): Promise<Article> {
  const response = await fetch(`${API_BASE_URL}/articles/${id}`);
  if (!response.ok) {
    throw new Error('Failed to fetch article');
  }
  const data = await response.json();
  
  // Extract title from content if needed (logic from ArticleView)
  const lines = data.content.split(/\r?\n/);
  const firstLine = lines[0] ? lines[0].replace(/^#+\s*/, '') : '';
  const cleanTitle = firstLine.replace(/\\/g, '').trim() || data.filename.replace('.md', '').replace('_', ' ');
  
  const prefix = data.filename.slice(0, 4);
  const categoryMap: Record<string, string> = {
    'INF_': 'Инструкции',
    'REG_': 'Регламенты',
    'DOC_': 'Документы',
    'PRK_': 'Приказы',
  };

  return {
    id: data.filename,
    title: cleanTitle,
    category: categoryMap[prefix] || 'Инструкции',
    content: data.content,
    lastUpdated: data.lastUpdated || '',
    updatedBy: 'System Admin',
    views: 0,
    status: 'published'
  };
}

export async function fetchArticleSummary(
  id: string, 
  query?: string, 
  onChunk?: (chunk: string) => void
): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/articles/${id}/summary`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query })
  });
  
  if (!response.ok) {
    throw new Error('Failed to fetch article summary');
  }
  
  const reader = response.body?.getReader();
  if (!reader) throw new Error('ReadableStream not supported');
  
  const decoder = new TextDecoder();
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    
    const chunk = decoder.decode(value, { stream: true });
    if (onChunk) onChunk(chunk);
  }
}

export async function askAI(query: string): Promise<AIAnswer> {
  const response = await fetch(`${API_BASE_URL}/ask`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query })
  });
  
  if (!response.ok) {
    throw new Error('AI Request failed');
  }
  
  const data = await response.json();
  if (!data || !data.answer) {
    throw new Error('Invalid AI response format');
  }
  
  return data;
}

export async function updateArticle(id: string, content: string): Promise<{ status: string; lastUpdated?: string }> {
  const response = await fetch(`${API_BASE_URL}/articles/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ content }),
  });

  if (!response.ok) {
    let detail = 'Не удалось сохранить статью';
    try {
      const data = await response.json();
      if (data?.detail) detail = data.detail;
    } catch {
      // ignore
    }
    throw new Error(detail);
  }

  return response.json();
}

export async function fetchStats(): Promise<DashboardStats> {
  const response = await fetch(`${API_BASE_URL}/stats`);
  if (!response.ok) {
    throw new Error('Failed to fetch stats');
  }
  const data: DashboardStats = await response.json();
  return withDemoStats(data);
}
