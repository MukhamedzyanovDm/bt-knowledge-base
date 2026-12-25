export interface DocType {
  key: string;
  label: string;
  category: string;
}

export interface Department {
  slug: string;
  name: string;
  /**
   * Категории документов, которые относятся к отделу.
   * Пока документы есть только у Отдела контента, остальные отделы пустые.
   */
  categories: string[];
}

export const DOC_TYPES: DocType[] = [
  { key: 'instructions', label: 'Инструкции', category: 'Инструкции' },
  { key: 'regulations', label: 'Регламенты', category: 'Регламенты' },
  { key: 'documents', label: 'Документы', category: 'Документы' },
  { key: 'orders', label: 'Приказы', category: 'Приказы' },
];

export const DEPARTMENTS: Department[] = [
  { slug: 'it', name: 'Информационные технологии', categories: [] },
  { slug: 'content', name: 'Отдел контента', categories: ['Инструкции'] },
  { slug: 'accounting', name: 'Бухгалтерия', categories: [] },
  { slug: 'hr', name: 'Отдел кадров', categories: [] },
  { slug: 'logistics', name: 'Отдел логистики', categories: [] },
  { slug: 'warehouse', name: 'Склад', categories: [] },
  { slug: 'audit', name: 'Контрольно-ревизионный отдел', categories: [] },
];

export function getDepartmentBySlug(slug?: string | null) {
  if (!slug) return null;
  return DEPARTMENTS.find(d => d.slug === slug) || null;
}

export function getDocTypeByKey(key?: string | null) {
  if (!key) return null;
  return DOC_TYPES.find(t => t.key === key) || null;
}
