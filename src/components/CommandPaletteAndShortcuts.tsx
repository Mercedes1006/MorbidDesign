import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Keyboard, Search, X } from 'lucide-react';

export interface CommandItem {
  id: string;
  group: string;
  label: string;
  hint?: string;
  shortcut?: string;
  action: () => void;
}

interface CommandPaletteModalProps {
  commands: CommandItem[];
  onClose: () => void;
}

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  commands,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter(
      (c) =>
        c.label.toLowerCase().includes(q) ||
        c.group.toLowerCase().includes(q) ||
        (c.hint?.toLowerCase().includes(q) ?? false),
    );
  }, [commands, query]);

  useEffect(() => {
    setCursor(0);
  }, [query]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setCursor((c) => (filtered.length > 0 ? (c + 1) % filtered.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setCursor((c) => (filtered.length > 0 ? (c - 1 + filtered.length) % filtered.length : 0));
    } else if (e.key === 'Enter' && filtered[cursor]) {
      e.preventDefault();
      filtered[cursor].action();
      onClose();
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="cmd-card" onClick={(e) => e.stopPropagation()} onKeyDown={handleKeyDown}>
        <div className="cmd-input-wrap">
          <Search size={16} color="var(--accent-brass)" />
          <input
            ref={inputRef}
            className="cmd-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to chamber, preset, plate, theme, or quick action…"
          />
          <span className="kbd">ESC</span>
        </div>

        <div className="cmd-list">
          {filtered.length === 0 ? (
            <div className="muted" style={{ padding: 20, textAlign: 'center' }}>
              No matching atelier command.
            </div>
          ) : (
            filtered.slice(0, 18).map((cmd, idx) => (
              <button
                key={cmd.id}
                className={`cmd-item ${idx === cursor ? 'selected' : ''}`}
                onMouseEnter={() => setCursor(idx)}
                onClick={() => {
                  cmd.action();
                  onClose();
                }}
              >
                <div>
                  <span className="font-mono muted" style={{ fontSize: 10.5, marginRight: 8 }}>
                    {cmd.group.toUpperCase()}
                  </span>
                  <span>{cmd.label}</span>
                  {cmd.hint && (
                    <span className="muted" style={{ fontSize: 12, marginLeft: 8 }}>
                      · {cmd.hint}
                    </span>
                  )}
                </div>
                {cmd.shortcut && <span className="kbd">{cmd.shortcut}</span>}
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export const ShortcutsModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const rows = [
    ['⌘K / Ctrl+K', 'Open Command Palette'],
    ['⌘Enter / Ctrl+Enter', 'Expose Plate in Studio'],
    ['1 – 9', 'Switch Atelier Chambers'],
    ['L', 'Toggle Spending Lock / Open Guardrails'],
    ['?', 'Toggle Keyboard Shortcuts Guide'],
    ['Esc', 'Close Active Modal or Lightbox'],
  ];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card compact" onClick={(e) => e.stopPropagation()}>
        <div className="panel-header">
          <h3 className="panel-title">
            <Keyboard size={16} /> Atelier Keyboard Shortcuts
          </h3>
          <button className="btn btn-ghost btn-icon" onClick={onClose}>
            <X size={16} />
          </button>
        </div>
        <div className="panel-body stack-sm">
          {rows.map(([keys, desc]) => (
            <div key={keys} className="row-between" style={{ padding: '6px 0' }}>
              <span>{desc}</span>
              <span className="kbd">{keys}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
