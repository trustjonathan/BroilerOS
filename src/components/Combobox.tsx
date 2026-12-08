import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from './Icon';

export type ComboboxOption = {
  value: string;
  label: string;
  description?: string;
  group?: string;
};

type ComboboxProps = {
  label: string;
  value: string;
  options: ComboboxOption[];
  onValueChange: (value: string) => void;
  placeholder?: string;
  className?: string;
};

export function Combobox({ label, value, options, onValueChange, placeholder, className = '' }: ComboboxProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const activeId = `${listId}-option-${activeIndex}`;
  const selected = options.find((option) => option.value === value);
  const filteredOptions = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    return options.filter((option) =>
      `${option.label} ${option.description ?? ''} ${option.group ?? ''}`.toLocaleLowerCase().includes(needle),
    );
  }, [options, query]);
  const groupedOptions = useMemo(() => filteredOptions.reduce<Array<{
    group?: string;
    items: Array<{ option: ComboboxOption; index: number }>;
  }>>((groups, option, index) => {
    let group = groups[groups.length - 1];
    if (!group || group.group !== option.group) {
      group = { group: option.group, items: [] };
      groups.push(group);
    }
    group.items.push({ option, index });
    return groups;
  }, []), [filteredOptions]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  function choose(option: ComboboxOption) {
    onValueChange(option.value);
    setQuery('');
    setOpen(false);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        setQuery('');
        setActiveIndex(0);
      } else {
        setActiveIndex((index) => Math.min(index + 1, filteredOptions.length - 1));
      }
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        setQuery('');
        setActiveIndex(Math.max(0, filteredOptions.length - 1));
      } else {
        setActiveIndex((index) => Math.max(index - 1, 0));
      }
    } else if (event.key === 'Enter' && open) {
      event.preventDefault();
      const option = filteredOptions[activeIndex];
      if (option) choose(option);
    } else if (event.key === 'Escape' && open) {
      event.preventDefault();
      setOpen(false);
      setQuery('');
    }
  }

  return (
    <div className={`combobox ${className}`} ref={rootRef}>
      <label className="sr-only" htmlFor={listId}>{label}</label>
      <div className={`combobox-control ${open ? 'is-open' : ''}`}>
        <input
          ref={inputRef}
          id={listId}
          role="combobox"
          aria-label={label}
          aria-autocomplete="list"
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-controls={open ? `${listId}-listbox` : undefined}
          aria-activedescendant={open && filteredOptions[activeIndex] ? activeId : undefined}
          autoComplete="off"
          value={open ? query : selected?.label ?? ''}
          placeholder={placeholder}
          onFocus={() => {
            if (!open) {
              setQuery('');
              setOpen(true);
              setActiveIndex(Math.max(options.findIndex((option) => option.value === value), 0));
            }
          }}
          onBlur={() => {
            setOpen(false);
            setQuery('');
          }}
          onChange={(event) => {
            setQuery(event.target.value);
            setActiveIndex(0);
            setOpen(true);
          }}
          onKeyDown={handleKeyDown}
        />
        <Icon name="chevron" size={16} className={open ? 'combobox-chevron is-open' : 'combobox-chevron'} />
      </div>
      {open && (
        <div className="combobox-popover">
          <div className="combobox-options" id={`${listId}-listbox`} role="listbox" aria-label={label}>
            {groupedOptions.map((group, groupIndex) => {
              const items = group.items.map(({ option, index }) => (
                <div
                  key={option.value}
                  role="option"
                  id={`${listId}-option-${index}`}
                  aria-selected={option.value === value}
                  className={`combobox-option ${index === activeIndex ? 'is-active' : ''}`}
                  onMouseEnter={() => setActiveIndex(index)}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => choose(option)}
                >
                  <span className="combobox-option-copy">
                    <strong>{option.label}</strong>
                    {option.description && <small>{option.description}</small>}
                  </span>
                  {option.value === value && <Icon name="check" size={16} />}
                </div>
              ));
              return group.group ? (
                <div role="group" aria-label={group.group} key={`${group.group}-${groupIndex}`}>
                  <div className="combobox-group-label" aria-hidden="true">{group.group}</div>
                  {items}
                </div>
              ) : items;
            })}
          </div>
          {filteredOptions.length === 0 && <div className="combobox-empty" role="status">{t('combobox.noOptions')}</div>}
        </div>
      )}
    </div>
  );
}
