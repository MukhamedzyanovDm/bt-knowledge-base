import { useState } from 'react';
import { Link } from 'react-router';
import { Clock, Tag, FileText, Trash2, AlertTriangle, Loader2 } from 'lucide-react';
import { ArticleListItem } from '../../types';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../ui/alert-dialog';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

interface ArticleCardProps {
  article: ArticleListItem;
  onRefresh: () => void;
  searchQuery?: string;
}

export function ArticleCard({ article, onRefresh, searchQuery }: ArticleCardProps) {
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    setIsDeleting(true);
    try {
      const response = await fetch(`${API_BASE_URL}/articles/${article.id}`, {
        method: 'DELETE',
      });
      
      if (!response.ok) throw new Error('Failed to delete');
      
      onRefresh();
    } catch (err) {
      console.error('Delete error:', err);
      alert('Ошибка при удалении статьи');
    } finally {
      setIsDeleting(false);
      setIsDeleteDialogOpen(false);
    }
  };

  const openDeleteDialog = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDeleteDialogOpen(true);
  };

  // Логика выбора цвета иконки в зависимости от категории
  const getIconStyles = (category: string) => {
    switch (category) {
      case 'Регламенты': 
        return 'text-amber-600 bg-amber-50 border-amber-100';
      case 'Документы': 
        return 'text-emerald-600 bg-emerald-50 border-emerald-100';
      default: 
        return 'text-blue-600 bg-blue-50 border-blue-100'; // Для Инструкций
    }
  };

  const iconStyles = getIconStyles(article.category);

  return (
    <>
      <Link
        to={`/articles/${article.id}${searchQuery?.trim() ? `?q=${encodeURIComponent(searchQuery.trim())}` : ''}`}
        className="group block bg-transparent rounded-lg p-1.5 hover:bg-gray-100 transition-all duration-200 relative"
      >
        <div className="flex items-center gap-3">
          {/* Иконка слева в уменьшенном контейнере */}
          <div className={`p-1.5 rounded-md shrink-0 border transition-colors ${iconStyles}`}>
            <FileText className="w-4 h-4" />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3">
              <h3 className="font-medium text-gray-900 group-hover:text-blue-600 transition-colors truncate text-sm leading-tight">
                {article.title}
              </h3>
              {article.status === 'draft' && (
                <span className="px-1.5 py-0.5 bg-yellow-100 text-yellow-700 text-[9px] font-bold uppercase rounded tracking-wider shrink-0">
                  Черновик
                </span>
              )}
              
              <div className="ml-auto flex items-center gap-4 text-[11px] text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity pr-2">
                <div className="flex items-center gap-1">
                  <Tag className="w-3 h-3" />
                  <span>{article.category}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  <span>{article.lastUpdated}</span>
                </div>
                
                {/* Delete Button */}
                <button
                  onClick={openDeleteDialog}
                  className="p-1 hover:bg-red-100 hover:text-red-600 rounded transition-colors"
                  title="Удалить статью"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </Link>

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-red-600">
              <AlertTriangle className="w-5 h-5" />
              Подтвердите удаление
            </AlertDialogTitle>
            <AlertDialogDescription>
              Вы уверены, что хотите удалить статью <strong>"{article.title}"</strong>? 
              Это действие необратимо и удалит данные из векторного поиска.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Отмена</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={isDeleting}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  Удаление...
                </>
              ) : (
                'Удалить статью'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
