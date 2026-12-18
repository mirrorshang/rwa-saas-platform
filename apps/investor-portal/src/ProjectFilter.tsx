import React, { useEffect, useId, useRef, useState } from 'react';

type Props = {
  label: string;
  options: string[];
  selected: string[];
  onChange: (values: string[]) => void;
  searchable?: boolean;
};

export function ProjectFilter({label, options, selected, onChange, searchable}: Props) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();
  const visible = options.filter(name => name.toLowerCase().includes(search.trim().toLowerCase()));
  const summary = selected.length > 1 ? '已选 ' + selected.length + ' 项' : selected[0] || '全部';

  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);

  return <div className="project-filter" ref={root}
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}
    onKeyDown={event => {
      if (open && event.key === 'Escape') {
        setOpen(false);
        trigger.current?.focus();
      }
    }}>
    <span id={id}>{label}</span>
    <button type="button" ref={trigger} aria-labelledby={id} aria-expanded={open}
      aria-controls={open ? id + '-options' : undefined} title={selected.join('、') || '全部'}
      onClick={() => { setSearch(''); setOpen(!open); }}>
      <span>{summary}</span>
    </button>
    {open && <div className="filter-options" id={id + '-options'} role="group" aria-label={label}>
      {searchable && <input type="search" autoFocus aria-label="搜索发行企业" placeholder="搜索发行企业"
        value={search} onChange={event => setSearch(event.target.value)} />}
      <div className="filter-choices">
        {visible.map(name => <label key={name}>
          <input type="checkbox" checked={selected.includes(name)} onChange={event => {
            onChange(event.target.checked ? [...selected, name] : selected.filter(value => value !== name));
          }} />
          {name}
        </label>)}
        {!visible.length && <p role="status">没有匹配的选项</p>}
      </div>
      <div className="filter-actions">
        <button type="button" disabled={!selected.length} onClick={() => { trigger.current?.focus(); onChange([]); }}>清除此项</button>
        <button type="button" onClick={() => { setOpen(false); trigger.current?.focus(); }}>完成</button>
      </div>
    </div>}
  </div>;
}
