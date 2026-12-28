import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Trash, Warning, CircleNotch, DotsThreeVertical, PencilSimple } from '@phosphor-icons/react';
import { ArticleListItem } from '../../types';
import { useAuth } from '../../auth';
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
  const navigate = useNavigate();
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const { can } = useAuth();
  const canEdit = can('edit');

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

  return (
    <>
      <div className="relative group border-b border-border">
        <Link
          to={`/articles/${article.id}${searchQuery?.trim() ? `?q=${encodeURIComponent(searchQuery.trim())}` : ''}`}
          className="flex flex-wrap sm:flex-nowrap items-center gap-x-6 gap-y-1.5 py-5 px-4 -mx-4 pr-14 hover:bg-card transition-colors"
        >
          <h3 className="flex-1 min-w-0 text-[17px] font-medium leading-snug tracking-[-0.01em] text-foreground group-hover:text-tertiary-text transition-colors">
            {article.title}
          </h3>
          {article.status === 'draft' && (
            <span className="label-caps text-[10.5px] text-tertiary-text shrink-0">Черновик</span>
          )}
          <span className="label-caps text-[11px] text-bronze/80 shrink-0 whitespace-nowrap hidden sm:inline sm:w-[96px] sm:text-right">
            {article.category}
          </span>
          <span className="label-caps text-[11px] text-bronze shrink-0 tabular-nums whitespace-nowrap sm:w-[76px] sm:text-right">
            {article.lastUpdated}
          </span>
        </Link>

        {canEdit && (
          <DropdownMenu.Root modal={false}>
            <DropdownMenu.Trigger asChild>
              <button
                type="button"
                aria-label={`Действия со статьёй «${article.title}»`}
                className="absolute right-0 top-1/2 -translate-y-1/2 p-2 rounded-sm text-bronze hover:text-foreground hover:bg-secondary focus-visible:text-foreground focus-visible:bg-secondary transition-colors"
              >
                <DotsThreeVertical weight="bold" className="w-[17px] h-[17px]" aria-hidden="true" />
              </button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content align="end" sideOffset={4} collisionPadding={8} className="row-menu-content">
                <DropdownMenu.Item
                  className="row-menu-item"
                  onSelect={() => navigate(`/articles/${article.id}/edit`)}
                >
                  <PencilSimple weight="bold" className="row-menu-icon" aria-hidden="true" />
                  Редактировать
                </DropdownMenu.Item>
                <DropdownMenu.Item
                  className="row-menu-item row-menu-item--danger"
                  onSelect={() => setIsDeleteDialogOpen(true)}
                >
                  <Trash weight="bold" className="row-menu-icon" aria-hidden="true" />
                  Удалить
                </DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
        )}
      </div>

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2.5 text-[20px] font-semibold text-foreground">
              <Warning weight="bold" className="w-5 h-5 text-destructive" aria-hidden="true" />
              Удалить статью?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-[14.5px] leading-relaxed text-bronze">
              Статья <strong className="font-medium text-foreground">«{article.title}»</strong> будет удалена из
              каталога и из векторного индекса. Это действие необратимо.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting} className="btn-secondary">
              Отмена
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={isDeleting}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-[4px] font-display text-[13px] font-semibold bg-destructive text-destructive-foreground hover:bg-destructive/90 transition-colors"
            >
              {isDeleting ? (
                <>
                  <CircleNotch weight="bold" className="w-4 h-4 animate-spin" aria-hidden="true" />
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
