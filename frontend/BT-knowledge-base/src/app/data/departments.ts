import { Monitor, PenLine, Calculator, UserRound, Truck, Package, ClipboardCheck, type LucideIcon } from 'lucide-react';

export interface DocType {
  key: string;
  label: string;
  category: string;
}

export interface Department {
  slug: string;
  name: string;
  icon: LucideIcon;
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
  { slug: 'it', name: 'Информационные технологии', icon: Monitor, categories: [] },
  { slug: 'content', name: 'Отдел контента', icon: PenLine, categories: ['Инструкции'] },
  { slug: 'accounting', name: 'Бухгалтерия', icon: Calculator, categories: [] },
  { slug: 'hr', name: 'Отдел кадров', icon: UserRound, categories: [] },
  { slug: 'logistics', name: 'Отдел логистики', icon: Truck, categories: [] },
  { slug: 'warehouse', name: 'Склад', icon: Package, categories: [] },
  { slug: 'audit', name: 'Контрольно-ревизионный отдел', icon: ClipboardCheck, categories: [] },
];

export function getDepartmentBySlug(slug?: string | null) {
  if (!slug) return null;
  return DEPARTMENTS.find(d => d.slug === slug) || null;
}

export function getDocTypeByKey(key?: string | null) {
  if (!key) return null;
  return DOC_TYPES.find(t => t.key === key) || null;
}
