import React, { useEffect, useState } from 'react';
import { Check, Plus, Trash2, X } from 'lucide-react';
import { DOT_PALETTE } from '../data/initialData';
import { Category, DayKey, Priority, Subtask, Task } from '../types/task';
import { WeekDayInfo } from '../utils/dates';

interface TaskSheetProps {
  isOpen: boolean;
  editingTask: Task | null;
  defaultDay: DayKey;
  weekDays: WeekDayInfo[];
  categories: Category[];
  onClose: () => void;
  onSave: (data: {
    id?: string;
    title: string;
    description: string;
    day: DayKey;
    priority: Priority;
    categoryId: string;
    duration: string;
    timeSlot: string;
    subtasks: Subtask[];
  }) => void;
  onDelete: (id: string) => void;
  onAddCategory: (name: string, color: string) => Category;
  onOpenManageDots?: () => void;
}

export const TaskSheet: React.FC<TaskSheetProps> = ({
  isOpen,
  editingTask,
  defaultDay,
  weekDays,
  categories,
  onClose,
  onSave,
  onDelete,
  onAddCategory,
  onOpenManageDots,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [day, setDay] = useState<DayKey>(defaultDay);
  const [priority, setPriority] = useState<Priority>('medium');
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? 'internship');
  const [duration, setDuration] = useState('');
  const [timeSlot, setTimeSlot] = useState('');
  const [subtasks, setSubtasks] = useState<Subtask[]>([]);
  const [newSubtask, setNewSubtask] = useState('');

  const [showNewCat, setShowNewCat] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatColor, setNewCatColor] = useState(DOT_PALETTE[5].color);

  useEffect(() => {
    if (!isOpen) return;
    if (editingTask) {
      setTitle(editingTask.title);
      setDescription(editingTask.description);
      setDay(editingTask.day);
      setPriority(editingTask.priority);
      setCategoryId(editingTask.categoryId);
      setDuration(editingTask.duration ?? '');
      setTimeSlot(editingTask.timeSlot ?? '');
      setSubtasks(editingTask.subtasks);
    } else {
      setTitle('');
      setDescription('');
      setDay(defaultDay);
      setPriority('medium');
      setCategoryId(categories[0]?.id ?? 'internship');
      setDuration('');
      setTimeSlot('');
      setSubtasks([]);
    }
    setNewSubtask('');
    setShowNewCat(false);
    setNewCatName('');
  }, [isOpen, editingTask, defaultDay, categories]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSave({
      id: editingTask?.id,
      title: title.trim(),
      description: description.trim(),
      day,
      priority,
      categoryId,
      duration: duration.trim(),
      timeSlot: timeSlot.trim(),
      subtasks,
    });
    onClose();
  };

  const handleAddSubtask = () => {
    const text = newSubtask.trim();
    if (!text) return;
    setSubtasks((prev) => [
      ...prev,
      { id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, title: text, done: false },
    ]);
    setNewSubtask('');
  };

  const handleCreateCategory = () => {
    if (!newCatName.trim()) return;
    const created = onAddCategory(newCatName.trim(), newCatColor);
    setCategoryId(created.id);
    setNewCatName('');
    setShowNewCat(false);
  };

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <form
        className="ios-sheet"
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
      >
        <div className="sheet-header">
          <button
            type="button"
            className="sheet-text-btn muted"
            onClick={onClose}
          >
            Cancel
          </button>
          <span className="sheet-title">
            {editingTask ? 'Edit Dot' : 'New Dot'}
          </span>
          <button
            type="submit"
            className="sheet-text-btn"
            disabled={!title.trim()}
            style={{ opacity: title.trim() ? 1 : 0.4 }}
          >
            {editingTask ? 'Save' : 'Add'}
          </button>
        </div>

        <div className="sheet-body">
          <div className="ios-input-group">
            <input
              type="text"
              className="ios-input ios-input-title"
              placeholder="Task title (e.g., Review PR or German Dativ)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              autoFocus
            />
            <textarea
              className="ios-textarea"
              placeholder="Notes, links, or details..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 7 }}>
              <span className="field-label" style={{ marginBottom: 0 }}>Track / Colored Dot</span>
              {onOpenManageDots && (
                <button
                  type="button"
                  className="sheet-text-btn"
                  style={{ fontSize: 12, padding: '2px 6px' }}
                  onClick={() => {
                    onClose();
                    onOpenManageDots();
                  }}
                >
                  Edit Dots
                </button>
              )}
            </div>
            <div className="chip-grid">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  className={`choice-chip ${categoryId === cat.id ? 'selected' : ''}`}
                  onClick={() => setCategoryId(cat.id)}
                >
                  <span
                    className="dot dot-sm"
                    style={{ backgroundColor: cat.color }}
                  />
                  {cat.name}
                </button>
              ))}
              <button
                type="button"
                className="choice-chip"
                onClick={() => setShowNewCat((v) => !v)}
              >
                <Plus size={13} />
                New Dot
              </button>
            </div>

            {showNewCat && (
              <div
                className="ios-input-group"
                style={{
                  marginTop: 10,
                  padding: '10px 12px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <input
                  type="text"
                  className="ios-input"
                  style={{ padding: '4px 0', borderBottom: '0.5px solid var(--separator)' }}
                  placeholder="Track name (e.g., Fitness, Reading)"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                />
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <div style={{ display: 'flex', gap: 7, alignItems: 'center' }}>
                    {DOT_PALETTE.map((c) => (
                      <button
                        key={c.color}
                        type="button"
                        onClick={() => setNewCatColor(c.color)}
                        style={{
                          width: 20,
                          height: 20,
                          borderRadius: 999,
                          backgroundColor: c.color,
                          outline:
                            newCatColor === c.color
                              ? `2px solid ${c.color}`
                              : 'none',
                          outlineOffset: 2,
                        }}
                        aria-label={c.name}
                      />
                    ))}
                    <input
                      type="color"
                      value={newCatColor}
                      onChange={(e) => setNewCatColor(e.target.value)}
                      title="Custom color"
                      style={{
                        width: 22,
                        height: 22,
                        border: 'none',
                        background: 'none',
                        padding: 0,
                        cursor: 'pointer',
                      }}
                    />
                  </div>
                  <button
                    type="button"
                    className="sheet-text-btn"
                    onClick={handleCreateCategory}
                  >
                    Create
                  </button>
                </div>
              </div>
            )}
          </div>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 7 }}>
              <span className="field-label" style={{ marginBottom: 0 }}>Schedule Date</span>
              <input
                type="date"
                value={day === 'backlog' ? '' : day}
                onChange={(e) => {
                  if (e.target.value) setDay(e.target.value);
                }}
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  color: 'var(--ios-blue)',
                  background: 'var(--ios-blue-soft)',
                  border: 'none',
                  borderRadius: 8,
                  padding: '3px 8px',
                  cursor: 'pointer',
                }}
                aria-label="Pick any calendar date"
              />
            </div>
            <div className="chip-grid">
              {weekDays.map((d) => (
                <button
                  key={d.key}
                  type="button"
                  className={`choice-chip ${day === d.key ? 'selected' : ''}`}
                  onClick={() => setDay(d.key)}
                >
                  {d.short} <span style={{ opacity: 0.65, fontWeight: 500 }}>{d.dayNum}</span>
                </button>
              ))}
              <button
                type="button"
                className={`choice-chip ${day === 'backlog' ? 'selected' : ''}`}
                onClick={() => setDay('backlog')}
              >
                Backlog
              </button>
            </div>
          </div>

          <div className="two-col-row">
            <div>
              <span className="field-label">Priority Rank</span>
              <div className="chip-grid">
                {(
                  [
                    { key: 'high', label: 'High', color: '#FF3B30', count: 3 },
                    { key: 'medium', label: 'Medium', color: '#FF9500', count: 2 },
                    { key: 'low', label: 'Low', color: '#8E8E93', count: 1 },
                  ] as const
                ).map((p) => (
                  <button
                    key={p.key}
                    type="button"
                    className={`choice-chip ${priority === p.key ? 'selected' : ''}`}
                    onClick={() => setPriority(p.key)}
                  >
                    <span style={{ display: 'inline-flex', gap: 2 }}>
                      {Array.from({ length: p.count }).map((_, i) => (
                        <span
                          key={i}
                          className="dot"
                          style={{ width: 5, height: 5, backgroundColor: p.color }}
                        />
                      ))}
                    </span>
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="field-label">Time & Duration</span>
              <div
                className="ios-input-group"
                style={{ display: 'flex', gap: 8, padding: '2px 12px' }}
              >
                <input
                  type="text"
                  className="ios-input"
                  placeholder="09:30"
                  value={timeSlot}
                  onChange={(e) => setTimeSlot(e.target.value)}
                />
                <input
                  type="text"
                  className="ios-input"
                  placeholder="45m"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div>
            <span className="field-label">Checklist</span>
            <div className="ios-input-group">
              {subtasks.map((st) => (
                <div key={st.id} className="subtask-row">
                  <button
                    type="button"
                    className={`ios-check-btn ${st.done ? 'checked' : ''}`}
                    style={
                      st.done
                        ? { backgroundColor: 'var(--ios-blue)', width: 18, height: 18 }
                        : { width: 18, height: 18 }
                    }
                    onClick={() =>
                      setSubtasks((prev) =>
                        prev.map((item) =>
                          item.id === st.id ? { ...item, done: !item.done } : item
                        )
                      )
                    }
                  >
                    {st.done && <Check size={11} strokeWidth={3} />}
                  </button>
                  <span
                    style={{
                      flex: 1,
                      fontSize: 13.5,
                      textDecoration: st.done ? 'line-through' : 'none',
                      color: st.done ? 'var(--text-tertiary)' : 'var(--text-primary)',
                    }}
                  >
                    {st.title}
                  </span>
                  <button
                    type="button"
                    className="mini-action-btn"
                    onClick={() =>
                      setSubtasks((prev) => prev.filter((item) => item.id !== st.id))
                    }
                  >
                    <X size={13} />
                  </button>
                </div>
              ))}

              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input
                  type="text"
                  className="ios-input"
                  placeholder="Add a step..."
                  value={newSubtask}
                  onChange={(e) => setNewSubtask(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddSubtask();
                    }
                  }}
                />
                {newSubtask.trim() && (
                  <button
                    type="button"
                    className="sheet-text-btn"
                    onClick={handleAddSubtask}
                  >
                    Add
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {editingTask && (
          <div className="sheet-footer">
            <button
              type="button"
              className="danger-btn"
              onClick={() => {
                onDelete(editingTask.id);
                onClose();
              }}
            >
              <Trash2 size={14} />
              Delete Dot
            </button>
            <span className="meta-text">Stored locally</span>
          </div>
        )}
      </form>
    </div>
  );
};
