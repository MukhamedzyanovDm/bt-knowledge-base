import { useState, useCallback } from 'react';
import { Upload, FileText, X, Loader2, CheckCircle2, AlertCircle, ChevronDown } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '../ui/dialog';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

interface UploadDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onUploadSuccess: () => void;
}

type UploadStatus = 'idle' | 'uploading' | 'success' | 'error';

export function UploadDialog({ isOpen, onClose, onUploadSuccess }: UploadDialogProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [status, setStatus] = useState<UploadStatus>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [uploadedFile, setUploadedFile] = useState<string | null>(null);
  const [category, setCategory] = useState('INF');

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const uploadFile = async (file: File) => {
    if (!file.name.endsWith('.docx')) {
      setStatus('error');
      setErrorMessage('Поддерживаются только файлы .docx');
      return;
    }

    setStatus('uploading');
    setErrorMessage('');

    const formData = new FormData();
    formData.append('file', file);
    formData.append('category', category);

    try {
      const response = await fetch(`${API_BASE_URL}/upload-docx?category=${category}`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Ошибка при загрузке');
      }

      const data = await response.json();
      setUploadedFile(data.filename);
      setStatus('success');
      
      // Даем пользователю увидеть успех перед закрытием
      setTimeout(() => {
        onUploadSuccess();
        handleClose();
      }, 2000);
    } catch (err: any) {
      setStatus('error');
      setErrorMessage(err.message || 'Произошла ошибка при загрузке файла');
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const file = e.dataTransfer.files[0];
    if (file) {
      uploadFile(file);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      uploadFile(file);
    }
  };

  const handleClose = () => {
    setStatus('idle');
    setErrorMessage('');
    setUploadedFile(null);
    setCategory('INF');
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Загрузить инструкцию</DialogTitle>
          <DialogDescription>
            Выберите категорию и перетащите файл .docx для автоматической конвертации.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4 mt-4">
          {/* Category Selection */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider ml-1">
              Категория документа
            </label>
            <div className="relative">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full appearance-none bg-gray-50 border border-gray-200 rounded-lg pl-3 pr-9 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                disabled={status === 'uploading'}
              >
                <option value="INF">Инструкция (INF)</option>
                <option value="REG">Регламент (REG)</option>
                <option value="DOC">Документ (DOC)</option>
                <option value="PRK">Приказ (PRK)</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            </div>
          </div>

          <div className="flex flex-col items-center justify-center">
            {status === 'idle' || status === 'uploading' ? (
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`w-full h-48 border-2 border-dashed rounded-xl flex flex-col items-center justify-center transition-all relative ${
                  isDragging 
                    ? 'border-blue-500 bg-blue-50/50' 
                    : 'border-gray-200 bg-gray-50'
                } ${status === 'uploading' ? 'opacity-50 pointer-events-none' : ''}`}
              >
                {status === 'uploading' ? (
                  <>
                    <Loader2 className="w-10 h-10 text-blue-500 animate-spin mb-3" />
                    <p className="text-sm font-medium text-gray-700">Обработка документа...</p>
                    <p className="text-xs text-gray-500 mt-1">Конвертируем в Markdown и индексируем</p>
                  </>
                ) : (
                  <>
                    <div className="p-3 bg-white rounded-full shadow-sm mb-3 text-blue-600">
                      <Upload className="w-6 h-6" />
                    </div>
                    <p className="text-sm font-medium text-gray-900 text-center px-4">
                      Нажмите для выбора или перетащите файл
                    </p>
                    <p className="text-xs text-gray-500 mt-1">Только .docx (MS Word)</p>
                    <input
                      type="file"
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      accept=".docx"
                      onChange={handleFileSelect}
                    />
                  </>
                )}
              </div>
            ) : status === 'success' ? (
              <div className="w-full h-48 bg-green-50 border-2 border-green-100 rounded-xl flex flex-col items-center justify-center text-center p-6">
                <CheckCircle2 className="w-12 h-12 text-green-500 mb-3" />
                <p className="text-sm font-bold text-green-800">Файл успешно загружен!</p>
                <p className="text-xs text-green-600 mt-1 truncate max-w-full">
                  {uploadedFile} добавлен в базу знаний.
                </p>
              </div>
            ) : (
              <div className="w-full h-48 bg-red-50 border-2 border-red-100 rounded-xl flex flex-col items-center justify-center text-center p-6">
                <AlertCircle className="w-12 h-12 text-red-500 mb-3" />
                <p className="text-sm font-bold text-red-800">Ошибка загрузки</p>
                <p className="text-xs text-red-600 mt-1 mb-4">{errorMessage}</p>
                <button 
                  onClick={() => setStatus('idle')}
                  className="text-sm font-semibold text-red-700 hover:underline"
                >
                  Попробовать снова
                </button>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
