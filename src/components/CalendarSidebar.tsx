import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { Category, Task } from '../types/task';
import {
  formatMonthYear,
  formatWeekRange,
  getMondayOfWeek,
  getMonthGridWeeks,
  getTodayKey,
  toDateKey,
} from '../utils/dates';

interface CalendarSidebarProps {
  isOpen: boolean;
  selectedWeekMonday: Date;
  selectedDateKey: string;
  tasks: Task[];
  categories: Category[];
  onSelectDate: (date: Date) => void;
  onJumpToToday: () => void;
  onClose: () => void;
}

const WEEKDAY_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export const CalendarSidebar: React.FC<CalendarSidebarProps> = ({
  isOpen,
  selectedWeekMonday,
  selectedDateKey,
  tasks,
  categories,
  onSelectDate,
  onJumpToToday,
  onClose,
}) => {
  const [viewYear, setViewYear] = useState(() => selectedWeekMonday.getFullYear());
  const [viewMonth, setViewMonth] = useState(() => selectedWeekMonday.getMonth());
  const [weeksExpanded, setWeeksExpanded] = useState(false);

  const todayKey = getTodayKey();
  const selectedWeekKey = toDateKey(selectedWeekMonday);

  const categoryColorMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c.color])),
    [categories]
  );

  const tasksByDate = useMemo(() => {
    const map = new Map<string, Task[]>();
    for (const t of tasks) {
      if (t.day === 'backlog') continue;
      const list = map.get(t.day) ?? [];
      list.push(t);
      map.set(t.day, list);
    }
    return map;
  }, [tasks]);

  const monthWeeks = useMemo(
    () => getMonthGridWeeks(viewYear, viewMonth),
    [viewYear, viewMonth]
  );

  if (!isOpen) return null;

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleTodayClick = () => {
    const now = new Date();
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
    onJumpToToday();
    onClose();
  };

  return (
    <div className="calendar-popover-backdrop" onClick={onClose}>
      <aside
        className="calendar-popover"
        aria-label="Monthly calendar and weeks"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="cal-popover-topbar">
          <span className="cal-popover-title">Calendar &amp; Weeks</span>
          <button
            type="button"
            className="mini-action-btn"
            onClick={onClose}
            aria-label="Close calendar"
          >
            <X size={15} />
          </button>
        </div>

        <div className="cal-header">
          <span className="cal-month-title">{formatMonthYear(viewYear, viewMonth)}</span>
          <div className="cal-nav-group">
            <button
              type="button"
              className="cal-today-btn"
              onClick={handleTodayClick}
            >
              Today
            </button>
            <button
              type="button"
              className="mini-action-btn"
              onClick={handlePrevMonth}
              aria-label="Previous month"
            >
              <ChevronLeft size={15} />
            </button>
            <button
              type="button"
              className="mini-action-btn"
              onClick={handleNextMonth}
              aria-label="Next month"
            >
              <ChevronRight size={15} />
            </button>
          </div>
        </div>

        <div className="cal-weekdays">
          {WEEKDAY_LETTERS.map((letter, idx) => (
            <span key={idx} className="cal-weekday-label">
              {letter}
            </span>
          ))}
        </div>

        <div className="cal-weeks-grid">
          {monthWeeks.map((week) => {
            const weekMondayKey = toDateKey(week[0]);
            const isSelectedWeek = weekMondayKey === selectedWeekKey;

            return (
              <div
                key={weekMondayKey}
                className={`cal-week-row ${isSelectedWeek ? 'selected' : ''}`}
              >
                {week.map((dateObj) => {
                  const key = toDateKey(dateObj);
                  const isCurrentMonth = dateObj.getMonth() === viewMonth;
                  const isToday = key === todayKey;
                  const isFocused = key === selectedDateKey;
                  const dayTasks = tasksByDate.get(key) ?? [];

                  return (
                    <button
                      key={key}
                      type="button"
                      className={`cal-day-cell ${!isCurrentMonth ? 'outside' : ''} ${
                        isToday ? 'today' : ''
                      } ${isFocused && !isToday ? 'focused' : ''}`}
                      onClick={() => {
                        onSelectDate(dateObj);
                        onClose();
                      }}
                    >
                      <span className="cal-day-num tabular">{dateObj.getDate()}</span>
                      <span className="cal-day-dots">
                        {dayTasks.slice(0, 3).map((t) => (
                          <span
                            key={t.id}
                            className="dot"
                            style={{
                              width: 4,
                              height: 4,
                              backgroundColor:
                                categoryColorMap.get(t.categoryId) ?? '#007AFF',
                              opacity: t.completed ? 0.35 : 1,
                            }}
                          />
                        ))}
                      </span>
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>

        {/* Collapsible Weeks of the Month Quick List */}
        <div className="cal-weeks-accordion">
          <button
            type="button"
            className="cal-accordion-toggle"
            onClick={() => setWeeksExpanded((v) => !v)}
          >
            <span>Weeks in {new Date(viewYear, viewMonth, 1).toLocaleDateString('en-US', { month: 'short' })}</span>
            <span className="meta-text">{weeksExpanded ? 'Hide' : 'Show'}</span>
          </button>

          {weeksExpanded && (
            <div className="weeks-list">
              {monthWeeks.map((week, idx) => {
                const monday = week[0];
                const mondayKey = toDateKey(monday);
                const isSelected = mondayKey === selectedWeekKey;
                const isCurrentWeek =
                  mondayKey === toDateKey(getMondayOfWeek(new Date()));

                let total = 0;
                let done = 0;
                for (const d of week) {
                  const list = tasksByDate.get(toDateKey(d)) ?? [];
                  total += list.length;
                  done += list.filter((t) => t.completed).length;
                }

                return (
                  <button
                    key={mondayKey}
                    type="button"
                    className={`week-list-item ${isSelected ? 'active' : ''}`}
                    onClick={() => {
                      onSelectDate(monday);
                      onClose();
                    }}
                  >
                    <div className="week-list-left">
                      <span className="week-list-title">
                        Week {idx + 1}
                        {isCurrentWeek && <span className="week-now-pill">Now</span>}
                      </span>
                      <span className="week-list-range tabular">
                        {formatWeekRange(monday)}
                      </span>
                    </div>
                    <span className="week-list-count tabular">
                      {total > 0 ? `${done}/${total}` : '—'}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};
