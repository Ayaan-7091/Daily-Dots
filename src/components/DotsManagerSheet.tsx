import React, { useState } from 'react';
import { Check, Palette, Plus, Trash2 } from 'lucide-react';
import { DOT_PALETTE } from '../data/initialData';
import { Category, Task } from '../types/task';

interface DotsManagerSheetProps {
  isOpen: boolean;
  categories: Category[];
  tasks: Task[];
  onClose: () => void;
  onAddCategory: (name: string, color: string) => Category;
  onUpdateCategory: (id: string, updates: Partial<Pick<Category, 'name' | 'color'>>) => void;
  onDeleteCategory: (id: string) => void;
}

export const DotsManagerSheet: React.FC<DotsManagerSheetProps> = ({
  isOpen,
  categories,
  tasks,
  onClose,
  onAddCategory,
  onUpdateCategory,
  onDeleteCategory,
}) => {
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState(DOT_PALETTE[0].color);
  const [expandedColorId, setExpandedColorId] = useState<string | null>(null);

  if (!isOpen) return null;

  const taskCountByCategory = new Map<string, number>();
  for (const t of tasks) {
    taskCountByCategory.set(t.categoryId, (taskCountByCategory.get(t.categoryId) ?? 0) + 1);
  }

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    onAddCategory(trimmed, newColor);
    setNewName('');
  };

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="ios-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-header">
          <span style={{ width: 48 }} />
          <span className="sheet-title">Manage Dots</span>
          <button type="button" className="sheet-text-btn" onClick={onClose}>
            Done
          </button>
        </div>

        <div className="sheet-body">
          {/* Existing Dots List */}
          <div>
            <span className="field-label">Your Colored Dots ({categories.length})</span>
            <div className="ios-input-group" style={{ padding: '4px 12px' }}>
              {categories.map((cat, idx) => {
                const count = taskCountByCategory.get(cat.id) ?? 0;
                const isColorOpen = expandedColorId === cat.id;

                return (
                  <div
                    key={cat.id}
                    style={{
                      padding: '10px 2px',
                      borderBottom:
                        idx < categories.length - 1
                          ? '0.5px solid var(--separator)'
                          : 'none',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                      }}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedColorId(isColorOpen ? null : cat.id)
                        }
                        title="Change dot color"
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: 999,
                          backgroundColor: cat.color,
                          flexShrink: 0,
                          boxShadow: isColorOpen
                            ? `0 0 0 2px var(--bg-sheet), 0 0 0 4px ${cat.color}`
                            : '0 1px 3px rgba(0,0,0,0.16)',
                          transition: 'box-shadow 0.15s ease, transform 0.15s ease',
                        }}
                      />

                      <input
                        type="text"
                        className="ios-input"
                        style={{
                          padding: '4px 6px',
                          fontWeight: 600,
                          fontSize: 14,
                          borderRadius: 8,
                        }}
                        value={cat.name}
                        onChange={(e) =>
                          onUpdateCategory(cat.id, { name: e.target.value })
                        }
                        onBlur={(e) => {
                          if (!e.target.value.trim()) {
                            onUpdateCategory(cat.id, { name: 'Untitled' });
                          }
                        }}
                        aria-label={`Rename ${cat.name}`}
                      />

                      <span className="meta-text tabular" style={{ flexShrink: 0 }}>
                        {count} {count === 1 ? 'task' : 'tasks'}
                      </span>

                      <button
                        type="button"
                        className="mini-action-btn"
                        title="Pick color"
                        onClick={() =>
                          setExpandedColorId(isColorOpen ? null : cat.id)
                        }
                      >
                        <Palette size={14} />
                      </button>

                      <button
                        type="button"
                        className="mini-action-btn"
                        disabled={categories.length <= 1}
                        style={{
                          opacity: categories.length <= 1 ? 0.25 : 1,
                          color: 'var(--ios-red)',
                        }}
                        title={
                          categories.length <= 1
                            ? 'Keep at least one dot'
                            : 'Delete dot'
                        }
                        onClick={() => onDeleteCategory(cat.id)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>

                    {isColorOpen && (
                      <div
                        style={{
                          marginTop: 10,
                          padding: '8px 10px',
                          borderRadius: 12,
                          background: 'var(--bg-card)',
                          border: '0.5px solid var(--separator)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                          flexWrap: 'wrap',
                        }}
                      >
                        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                          {DOT_PALETTE.map((swatch) => {
                            const selected =
                              cat.color.toLowerCase() === swatch.color.toLowerCase();
                            return (
                              <button
                                key={swatch.color}
                                type="button"
                                onClick={() =>
                                  onUpdateCategory(cat.id, { color: swatch.color })
                                }
                                title={swatch.name}
                                style={{
                                  width: 22,
                                  height: 22,
                                  borderRadius: 999,
                                  backgroundColor: swatch.color,
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  color: '#fff',
                                  outline: selected ? `2px solid ${swatch.color}` : 'none',
                                  outlineOffset: 2,
                                }}
                              >
                                {selected && <Check size={12} strokeWidth={3} />}
                              </button>
                            );
                          })}
                        </div>

                        <label
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                            fontSize: 12,
                            fontWeight: 600,
                            color: 'var(--text-secondary)',
                            cursor: 'pointer',
                          }}
                        >
                          Custom
                          <input
                            type="color"
                            value={cat.color}
                            onChange={(e) =>
                              onUpdateCategory(cat.id, { color: e.target.value })
                            }
                            style={{
                              width: 24,
                              height: 24,
                              border: 'none',
                              background: 'none',
                              padding: 0,
                              cursor: 'pointer',
                            }}
                          />
                        </label>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Add New Dot */}
          <form onSubmit={handleCreate}>
            <span className="field-label">Create New Dot</span>
            <div
              className="ios-input-group"
              style={{
                padding: '10px 14px',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span
                  className="dot dot-md"
                  style={{ backgroundColor: newColor }}
                />
                <input
                  type="text"
                  className="ios-input"
                  style={{ padding: '4px 0', fontSize: 14 }}
                  placeholder="New dot name (e.g., Projects, Gym, Reading)"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                />
                <button
                  type="submit"
                  className="primary-btn"
                  disabled={!newName.trim()}
                  style={{
                    padding: '6px 12px',
                    fontSize: 12.5,
                    opacity: newName.trim() ? 1 : 0.4,
                  }}
                >
                  <Plus size={13} strokeWidth={2.5} />
                  Add
                </button>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  paddingTop: 6,
                  borderTop: '0.5px solid var(--separator)',
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ display: 'flex', gap: 7, alignItems: 'center', flexWrap: 'wrap' }}>
                  {DOT_PALETTE.map((c) => {
                    const selected =
                      newColor.toLowerCase() === c.color.toLowerCase();
                    return (
                      <button
                        key={c.color}
                        type="button"
                        onClick={() => setNewColor(c.color)}
                        title={c.name}
                        style={{
                          width: 20,
                          height: 20,
                          borderRadius: 999,
                          backgroundColor: c.color,
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: '#fff',
                          outline: selected ? `2px solid ${c.color}` : 'none',
                          outlineOffset: 2,
                        }}
                      >
                        {selected && <Check size={11} strokeWidth={3} />}
                      </button>
                    );
                  })}
                </div>

                <label
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    fontSize: 12,
                    fontWeight: 600,
                    color: 'var(--text-secondary)',
                    cursor: 'pointer',
                  }}
                >
                  Custom
                  <input
                    type="color"
                    value={newColor}
                    onChange={(e) => setNewColor(e.target.value)}
                    style={{
                      width: 22,
                      height: 22,
                      border: 'none',
                      background: 'none',
                      padding: 0,
                      cursor: 'pointer',
                    }}
                  />
                </label>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
