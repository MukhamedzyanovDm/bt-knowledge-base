import * as SelectPrimitive from '@radix-ui/react-select';
import { CaretDown, Check } from '@phosphor-icons/react';
import { cn } from './utils';

export interface HeritageSelectOption {
  value: string;
  label: string;
}

interface HeritageSelectProps {
  id?: string;
  value: string;
  onValueChange: (value: string) => void;
  options: HeritageSelectOption[];
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

/**
 * Выпадающий список в стиле Heritage. Заменяет нативный <select>,
 * чей раскрытый список рисует ОС и невозможно оформить под дизайн-систему.
 */
export function HeritageSelect({
  id,
  value,
  onValueChange,
  options,
  placeholder,
  disabled,
  className,
}: HeritageSelectProps) {
  return (
    <SelectPrimitive.Root value={value} onValueChange={onValueChange} disabled={disabled}>
      <SelectPrimitive.Trigger
        id={id}
        className={cn('input-heritage select-heritage-trigger', className)}
      >
        <SelectPrimitive.Value placeholder={placeholder} />
        <SelectPrimitive.Icon asChild>
          <CaretDown weight="bold" className="select-heritage-caret" aria-hidden="true" />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          position="popper"
          sideOffset={6}
          collisionPadding={8}
          className="select-heritage-content"
        >
          <SelectPrimitive.Viewport className="select-heritage-viewport">
            {options.map((option) => (
              <SelectPrimitive.Item
                key={option.value}
                value={option.value}
                className="select-heritage-item"
              >
                <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
                <SelectPrimitive.ItemIndicator className="select-heritage-indicator">
                  <Check weight="bold" aria-hidden="true" />
                </SelectPrimitive.ItemIndicator>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}
