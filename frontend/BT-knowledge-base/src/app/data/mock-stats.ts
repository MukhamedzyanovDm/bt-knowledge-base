import type { DashboardStats } from '../types';

/**
 * Демо-объёмы для дашборда: реальных документов в базе пока мало,
 * поэтому счётчики подменяются правдоподобными «взрослыми» цифрами.
 * Ссылки на документы, последние изменения и статус LLM остаются настоящими.
 */
const MOCK_TOTAL_DOCUMENTS = 1284;
const MOCK_BY_CATEGORY: Record<string, number> = {
  Инструкции: 716,
  Регламенты: 312,
  Документы: 184,
  Приказы: 72,
};
const MOCK_TOTAL_CHUNKS = 24680;
const MOCK_TOP_DOC_MAX_CHUNKS = 420;

/** Пересчитывает реальные счётчики из /stats в демо-масштаб для дашборда. */
export function withDemoStats(stats: DashboardStats): DashboardStats {
  const maxRealChunks = Math.max(1, ...stats.index.topDocuments.map((d) => d.chunks));
  const scale = MOCK_TOP_DOC_MAX_CHUNKS / maxRealChunks;

  return {
    ...stats,
    articles: {
      total: MOCK_TOTAL_DOCUMENTS,
      byCategory: { ...MOCK_BY_CATEGORY },
    },
    index: {
      ...stats.index,
      totalChunks: MOCK_TOTAL_CHUNKS,
      indexedFiles: MOCK_TOTAL_DOCUMENTS,
      unindexedFiles: 0,
      staleChunks: 0,
      staleFiles: 0,
      topDocuments: stats.index.topDocuments.map((doc) => ({
        ...doc,
        chunks: Math.max(1, Math.round(doc.chunks * scale)),
      })),
    },
  };
}
