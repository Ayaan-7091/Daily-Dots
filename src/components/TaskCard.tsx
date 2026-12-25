import React from 'react';
import { ArrowDown, ArrowUp, Check, Clock } from 'lucide-react';
import { Category, Priority, Task } from '../types/task';

interface TaskCardProps {
  task: Task;
  rank: number;
  totalInDay: number;
  category?: Category;
  showDayBadge?: boolean;
  dayLabel?: string;
  onToggle: (id: string) => void;
  onEdit: (task: Task) => void;
  onMoveRank: (id: string, direction: 'up' | 'down') => void;
  onDragStart: (e: React.DragEvent, taskId: string) => void;
  onDropOnCard: (e: React.DragEvent, targetTaskId: string) => void;
}

const PRIORITY_DOT_COUNT: Record<Priority, number> = {
  high: 3,
  medium: 2,
  low: 1,
};

const PRIORITY_COLOR: Record<Priority, string> = {
  high: '#FF3B30',
  medium: '#FF9500',
  low: '#8E8E93',
};

export const TaskCard: React.FC<TaskCardProps> = ({
  task,
  rank,
  totalInDay,
  category,
  showDayBadge,
  dayLabel,
  onToggle,
  onEdit,
  onMoveRank,
  onDragStart,
  onDropOnCard,
}) => {
  const dotColor = category?.color ?? '#007AFF';
  const doneSubtasks = task.subtasks.filter((s) => s.done).length;
  const totalSubtasks = task.subtasks.length;
  const priorityDots = PRIORITY_DOT_COUNT[task.priority];

  return (
    <div
      className={`task-card ${task.completed ? 'is-completed' : ''}`}
      style={{ '--card-dot-color': dotColor } as React.CSSProperties}
      draggable
      onDragStart={(e) => onDragStart(e, task.id)}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.stopPropagation();
        onDropOnCard(e, task.id);
      }}
      onClick={() => onEdit(task)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onEdit(task);
        }
      }}
    >
      <div className="task-card-top">
        <span className="task-serial-num tabular" title={`Rank #${rank}`}>
          {rank}
        </span>

        <div className="task-check-and-title">
          <button
            type="button"
            className={`ios-check-btn ${task.completed ? 'checked' : ''}`}
            style={
              task.completed
                ? { backgroundColor: dotColor }
                : { borderColor: `${dotColor}66` }
            }
            aria-label={task.completed ? 'Mark incomplete' : 'Mark complete'}
            onClick={(e) => {
              e.stopPropagation();
              onToggle(task.id);
            }}
          >
            {task.completed && <Check size={12} strokeWidth={3} />}
          </button>
          <span className="task-title">{task.title}</span>
        </div>
      </div>

      {task.description.trim() && <div className="task-desc">{task.description}</div>}

      {totalSubtasks > 0 && (
        <div className="task-subtasks-progress tabular">
          <div className="subtask-bar-track">
            <div
              className="subtask-bar-fill"
              style={{
                width: `${(doneSubtasks / totalSubtasks) * 100}%`,
                backgroundColor: dotColor,
              }}
            />
          </div>
          <span>
            {doneSubtasks}/{totalSubtasks}
          </span>
        </div>
      )}

      <div className="task-card-footer">
        <div className="task-meta-left">
          <span className="category-chip">
            <span className="dot dot-xs" style={{ backgroundColor: dotColor }} />
            {category?.name ?? 'General'}
          </span>

          {showDayBadge && dayLabel && (
            <span className="meta-text">{dayLabel}</span>
          )}

          {(task.timeSlot || task.duration) && (
            <span
              className="meta-text tabular"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}
            >
              <Clock size={10} />
              {[task.timeSlot, task.duration].filter(Boolean).join(' · ')}
            </span>
          )}

          <span
            className="priority-dots"
            title={`${task.priority} priority`}
            aria-label={`${task.priority} priority`}
          >
            {[0, 1, 2].map((idx) => (
              <span
                key={idx}
                className="dot"
                style={{
                  width: 5,
                  height: 5,
                  backgroundColor:
                    idx < priorityDots
                      ? PRIORITY_COLOR[task.priority]
                      : 'var(--bg-secondary)',
                }}
              />
            ))}
          </span>
        </div>

        <div
          className="task-quick-actions"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            className="mini-action-btn"
            disabled={rank === 1}
            style={{ opacity: rank === 1 ? 0.3 : 1 }}
            title="Rank higher"
            onClick={() => onMoveRank(task.id, 'up')}
          >
            <ArrowUp size={13} />
          </button>
          <button
            type="button"
            className="mini-action-btn"
            disabled={rank === totalInDay}
            style={{ opacity: rank === totalInDay ? 0.3 : 1 }}
            title="Rank lower"
            onClick={() => onMoveRank(task.id, 'down')}
          >
            <ArrowDown size={13} />
          </button>
        </div>
      </div>
    </div>
  );
};
