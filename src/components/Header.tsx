import React, { useState } from 'react';
import {
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Cloud,
  Moon,
  Plus,
  Search,
  SlidersHorizontal,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import { Category, SyncStatus, Task, ViewMode } from '../types/task';

interface HeaderProps {
  viewMode: ViewMode;
  onChangeView: (mode: ViewMode) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  searchInputRef: React.RefObject<HTMLInputElement>;
  selectedCategoryId: string | 'all';
  onSelectCategory: (id: string | 'all') => void;
  categories: Category[];
  tasks: Task[];
  theme: 'light' | 'dark';
  syncStatus: SyncStatus;
  sidebarOpen: boolean;
  weekSubtitle: string;
  onToggleSidebar: () => void;
  onPrevWeek: () => void;
  onNextWeek: () => void;
  onOpenSync: () => void;
  onOpenManageDots: () => void;
  onToggleTheme: () => void;
  onNewTask: () => void;
  onClearCompleted: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  viewMode,
  onChangeView,
  searchQuery,
  onSearchChange,
  searchInputRef,
  selectedCategoryId,
  onSelectCategory,
  categories,
  tasks,
  theme,
  syncStatus,
  sidebarOpen,
  weekSubtitle,
  onToggleSidebar,
  onPrevWeek,
  onNextWeek,
  onOpenSync,
  onOpenManageDots,
  onToggleTheme,
  onNewTask,
  onClearCompleted,
}) => {
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const completedCount = tasks.filter((t) => t.completed).length;
  const totalCount = tasks.length;

  const todayFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  const categoryColorMap = new Map(categories.map((c) => [c.id, c.color]));

  const syncLabel =
    syncStatus === 'synced'
      ? 'Synced across devices'
      : syncStatus === 'syncing'
      ? 'Syncing...'
      : syncStatus === 'error'
      ? 'Sync error'
      : 'Local only';

  return (
    <header className="ios-header">
      <div className="ios-header-inner">
        <div className="header-top-row">
          <div className="brand-identity">
            <img
              src="/logo.svg"
              alt="Daily Dots logo"
              className="brand-logo-img"
            />
            <div className="brand-title-wrap">
              <h1 className="brand-title">Daily Dots</h1>
              <span className="brand-subtitle tabular">{todayFormatted}</span>
            </div>
          </div>

          <div className="week-nav-pill">
            <button
              type="button"
              className="week-nav-step"
              onClick={onPrevWeek}
              title="Previous week"
              aria-label="Previous week"
            >
              <ChevronLeft size={15} />
            </button>
            <button
              type="button"
              className={`week-nav-trigger tabular ${sidebarOpen ? 'open' : ''}`}
              onClick={onToggleSidebar}
              title="Open month calendar & weeks"
            >
              <Calendar size={14} />
              <span>{weekSubtitle}</span>
              <ChevronDown size={13} />
            </button>
            <button
              type="button"
              className="week-nav-step"
              onClick={onNextWeek}
              title="Next week"
              aria-label="Next week"
            >
              <ChevronRight size={15} />
            </button>
          </div>

          <div className="segmented-control" role="tablist" aria-label="View mode">
            {(
              [
                { key: 'week', label: 'Week' },
                { key: 'today', label: 'Today' },
                { key: 'all', label: 'All' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={viewMode === tab.key}
                className={`segmented-btn ${viewMode === tab.key ? 'active' : ''}`}
                onClick={() => onChangeView(tab.key)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="search-pill">
            <Search size={14} color="var(--text-tertiary)" />
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Search dots..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                style={{ color: 'var(--text-tertiary)', display: 'flex' }}
                aria-label="Clear search"
              >
                <X size={13} />
              </button>
            )}
          </div>

          <div className="header-top-actions">
            {completedCount > 0 && (
              <button
                type="button"
                className="icon-btn"
                title="Clear completed dots"
                onClick={onClearCompleted}
              >
                <Trash2 size={15} />
              </button>
            )}

            <button
              type="button"
              className="filter-pill sync-pill-btn"
              onClick={onOpenSync}
              title="GitHub Gist Sync Settings"
              style={{ padding: '7px 11px', borderRadius: 10 }}
            >
              <Cloud size={14} />
              <span
                className="dot dot-xs"
                style={{
                  backgroundColor:
                    syncStatus === 'synced'
                      ? '#34C759'
                      : syncStatus === 'syncing'
                      ? '#007AFF'
                      : syncStatus === 'error'
                      ? '#FF3B30'
                      : '#8E8E93',
                }}
              />
              <span className="sync-label-text">{syncLabel}</span>
            </button>

            <button
              type="button"
              className="icon-btn"
              title={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
              onClick={onToggleTheme}
            >
              {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
            </button>
          </div>

          <button type="button" className="primary-btn new-dot-btn" onClick={onNewTask}>
            <Plus size={15} strokeWidth={2.5} />
            New Dot
          </button>
        </div>

        {/* Mobile-only collapsible toggle for Tracks & Progress */}
        <button
          type="button"
          className="mobile-filters-toggle"
          onClick={() => setMobileFiltersOpen((v) => !v)}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
            <SlidersHorizontal size={13} color="var(--ios-blue)" />
            <span>
              {selectedCategoryId === 'all'
                ? 'Tracks & Progress'
                : categories.find((c) => c.id === selectedCategoryId)?.name ?? 'Tracks'}
            </span>
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <span className="meta-text tabular">
              {completedCount}/{totalCount}
            </span>
            {mobileFiltersOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </span>
        </button>

        <div className={`header-sub-row ${mobileFiltersOpen ? 'mobile-open' : ''}`}>
          <div className="filter-pills">
            <button
              type="button"
              className={`filter-pill ${selectedCategoryId === 'all' ? 'active' : ''}`}
              onClick={() => onSelectCategory('all')}
            >
              All Tracks
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className={`filter-pill ${selectedCategoryId === cat.id ? 'active' : ''}`}
                onClick={() =>
                  onSelectCategory(selectedCategoryId === cat.id ? 'all' : cat.id)
                }
              >
                <span
                  className="dot dot-xs"
                  style={{ backgroundColor: cat.color }}
                />
                {cat.name}
              </button>
            ))}

            <button
              type="button"
              className="manage-dots-pill"
              onClick={onOpenManageDots}
              title="Rename, recolor, add, or delete dots"
            >
              <SlidersHorizontal size={12} />
              Edit Dots
            </button>
          </div>

          <div className="dot-summary-bar tabular">
            <div className="dot-matrix-mini" title="Weekly dot progress">
              {tasks.slice(0, 18).map((t) => (
                <span
                  key={t.id}
                  className="dot-matrix-pip"
                  style={{
                    backgroundColor: categoryColorMap.get(t.categoryId) ?? '#007AFF',
                    opacity: t.completed ? 1 : 0.25,
                    transform: t.completed ? 'scale(1.1)' : 'scale(0.9)',
                  }}
                />
              ))}
            </div>
            <div className="completion-ring-wrap">
              <svg className="completion-ring" width="18" height="18" viewBox="0 0 20 20">
                <circle
                  cx="10"
                  cy="10"
                  r="7.5"
                  fill="none"
                  stroke="var(--bg-secondary)"
                  strokeWidth="2.5"
                />
                <circle
                  cx="10"
                  cy="10"
                  r="7.5"
                  fill="none"
                  stroke="var(--ios-green)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 7.5}
                  strokeDashoffset={
                    2 *
                    Math.PI *
                    7.5 *
                    (1 - (totalCount > 0 ? completedCount / totalCount : 0))
                  }
                  style={{ transition: 'stroke-dashoffset 0.35s ease' }}
                />
              </svg>
              <span>
                {completedCount}/{totalCount} done
              </span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
