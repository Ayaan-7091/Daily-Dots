import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { Header } from './components/Header';
import { SyncSheet } from './components/SyncSheet';
import { TaskCard } from './components/TaskCard';
import { TaskSheet } from './components/TaskSheet';
import { ALL_DAY_OPTIONS, DAYS } from './data/initialData';
import {
  AppState,
  Category,
  DayKey,
  Priority,
  Subtask,
  SyncConfig,
  SyncStatus,
  Task,
  ViewMode,
} from './types/task';
import {
  clearSyncConfig,
  findDailyDotsGist,
  loadSyncConfig,
  pullFromGist,
  pushToGist,
  saveSyncConfig,
} from './utils/gistSync';
import { getTodayDayKey, loadAppState, saveAppState } from './utils/storage';

export function App() {
  const [appState, setAppState] = useState<AppState>(() => loadAppState());
  const [viewMode, setViewMode] = useState<ViewMode>('week');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | 'all'>('all');

  const [sheetOpen, setSheetOpen] = useState(false);
  const [syncSheetOpen, setSyncSheetOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [defaultDay, setDefaultDay] = useState<DayKey>(() => getTodayDayKey());
  const [dragOverDay, setDragOverDay] = useState<DayKey | null>(null);

  const [syncConfig, setSyncConfig] = useState<SyncConfig>(() => loadSyncConfig());
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(() =>
    loadSyncConfig().token ? 'synced' : 'disconnected'
  );
  const [syncError, setSyncError] = useState<string | null>(null);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const skipNextAutoPushRef = useRef(false);
  const initialSyncRanRef = useRef(false);
  const todayKey = useMemo(() => getTodayDayKey(), []);

  useEffect(() => {
    saveAppState(appState);
    document.documentElement.setAttribute('data-theme', appState.theme);
  }, [appState]);

  const updateData = (updater: (prev: AppState) => AppState) => {
    setAppState((prev) => {
      const next = updater(prev);
      return { ...next, updatedAt: Date.now() };
    });
  };

  // Initial pull on startup if GitHub Gist sync is configured
  useEffect(() => {
    if (initialSyncRanRef.current || !syncConfig.token) return;
    initialSyncRanRef.current = true;

    const runInitialSync = async () => {
      setSyncStatus('syncing');
      setSyncError(null);
      try {
        let targetGistId = syncConfig.gistId;
        if (!targetGistId) {
          targetGistId = await findDailyDotsGist(syncConfig.token);
        }
        if (targetGistId) {
          const remote = await pullFromGist(syncConfig.token, targetGistId);
          const localUpdatedAt = appState.updatedAt ?? 0;
          if (remote.updatedAt > localUpdatedAt) {
            skipNextAutoPushRef.current = true;
            setAppState((prev) => ({
              ...prev,
              tasks: remote.tasks,
              categories: remote.categories,
              updatedAt: remote.updatedAt,
            }));
          } else if (localUpdatedAt > remote.updatedAt) {
            await pushToGist(syncConfig.token, targetGistId, appState);
          }
          const updatedCfg: SyncConfig = {
            ...syncConfig,
            gistId: targetGistId,
            lastSyncedAt: Date.now(),
          };
          setSyncConfig(updatedCfg);
          saveSyncConfig(updatedCfg);
          setSyncStatus('synced');
        } else {
          const pushed = await pushToGist(syncConfig.token, null, appState);
          const updatedCfg: SyncConfig = {
            ...syncConfig,
            gistId: pushed.gistId,
            lastSyncedAt: Date.now(),
          };
          setSyncConfig(updatedCfg);
          saveSyncConfig(updatedCfg);
          setSyncStatus('synced');
        }
      } catch (err) {
        setSyncStatus('error');
        setSyncError(err instanceof Error ? err.message : 'Sync failed');
      }
    };

    void runInitialSync();
  }, [syncConfig.token]);

  // Debounced auto-push whenever tasks or categories change
  useEffect(() => {
    if (!syncConfig.token || !appState.updatedAt) return;
    if (skipNextAutoPushRef.current) {
      skipNextAutoPushRef.current = false;
      return;
    }

    const timer = setTimeout(async () => {
      setSyncStatus('syncing');
      setSyncError(null);
      try {
        const pushed = await pushToGist(syncConfig.token, syncConfig.gistId, appState);
        const updatedCfg: SyncConfig = {
          ...syncConfig,
          gistId: pushed.gistId,
          lastSyncedAt: Date.now(),
        };
        setSyncConfig(updatedCfg);
        saveSyncConfig(updatedCfg);
        setSyncStatus('synced');
      } catch (err) {
        setSyncStatus('error');
        setSyncError(err instanceof Error ? err.message : 'Auto-sync failed');
      }
    }, 1200);

    return () => clearTimeout(timer);
  }, [appState.tasks, appState.categories, appState.updatedAt, syncConfig.token, syncConfig.gistId]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable;

      if (e.key === 'Escape') {
        if (sheetOpen) setSheetOpen(false);
        if (syncSheetOpen) setSyncSheetOpen(false);
        return;
      }

      if (isTyping || sheetOpen || syncSheetOpen) return;

      if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        openNewTaskSheet(todayKey);
      } else if (e.key === '/') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [sheetOpen, syncSheetOpen, todayKey]);

  const categoryMap = useMemo(
    () => new Map(appState.categories.map((c) => [c.id, c])),
    [appState.categories]
  );

  const dayLabelMap = useMemo(
    () => new Map(ALL_DAY_OPTIONS.map((d) => [d.key, d.short])),
    []
  );

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return appState.tasks.filter((task) => {
      if (selectedCategoryId !== 'all' && task.categoryId !== selectedCategoryId) {
        return false;
      }
      if (!q) return true;
      return (
        task.title.toLowerCase().includes(q) ||
        task.description.toLowerCase().includes(q)
      );
    });
  }, [appState.tasks, selectedCategoryId, searchQuery]);

  const getTasksForDay = (day: DayKey) =>
    filteredTasks
      .filter((t) => t.day === day)
      .sort((a, b) => a.order - b.order || a.createdAt - b.createdAt);

  const openNewTaskSheet = (day: DayKey = todayKey) => {
    setEditingTask(null);
    setDefaultDay(day);
    setSheetOpen(true);
  };

  const openEditTaskSheet = (task: Task) => {
    setEditingTask(task);
    setDefaultDay(task.day);
    setSheetOpen(true);
  };

  const handleToggleTask = (id: string) => {
    updateData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === id
          ? {
              ...t,
              completed: !t.completed,
              completedAt: !t.completed ? Date.now() : undefined,
            }
          : t
      ),
    }));
  };

  const handleSaveTask = (data: {
    id?: string;
    title: string;
    description: string;
    day: DayKey;
    priority: Priority;
    categoryId: string;
    duration: string;
    timeSlot: string;
    subtasks: Subtask[];
  }) => {
    updateData((prev) => {
      if (data.id) {
        const existing = prev.tasks.find((t) => t.id === data.id);
        const dayChanged = existing && existing.day !== data.day;
        const nextOrder = dayChanged
          ? prev.tasks.filter((t) => t.day === data.day).length
          : existing?.order ?? 0;

        return {
          ...prev,
          tasks: prev.tasks.map((t) =>
            t.id === data.id
              ? {
                  ...t,
                  title: data.title,
                  description: data.description,
                  day: data.day,
                  priority: data.priority,
                  categoryId: data.categoryId,
                  duration: data.duration || undefined,
                  timeSlot: data.timeSlot || undefined,
                  subtasks: data.subtasks,
                  order: nextOrder,
                }
              : t
          ),
        };
      }

      const dayTasksCount = prev.tasks.filter((t) => t.day === data.day).length;
      const newTask: Task = {
        id: `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: data.title,
        description: data.description,
        day: data.day,
        order: dayTasksCount,
        priority: data.priority,
        categoryId: data.categoryId,
        duration: data.duration || undefined,
        timeSlot: data.timeSlot || undefined,
        subtasks: data.subtasks,
        completed: false,
        createdAt: Date.now(),
      };

      return {
        ...prev,
        tasks: [...prev.tasks, newTask],
      };
    });
  };

  const handleDeleteTask = (id: string) => {
    updateData((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== id),
    }));
  };

  const handleClearCompleted = () => {
    updateData((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => !t.completed),
    }));
  };

  const handleMoveRank = (id: string, direction: 'up' | 'down') => {
    updateData((prev) => {
      const target = prev.tasks.find((t) => t.id === id);
      if (!target) return prev;

      const dayTasks = prev.tasks
        .filter((t) => t.day === target.day)
        .sort((a, b) => a.order - b.order || a.createdAt - b.createdAt);

      const idx = dayTasks.findIndex((t) => t.id === id);
      const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (swapIdx < 0 || swapIdx >= dayTasks.length) return prev;

      const reordered = [...dayTasks];
      const [moved] = reordered.splice(idx, 1);
      reordered.splice(swapIdx, 0, moved);

      const orderMap = new Map(reordered.map((t, i) => [t.id, i]));

      return {
        ...prev,
        tasks: prev.tasks.map((t) =>
          orderMap.has(t.id) ? { ...t, order: orderMap.get(t.id)! } : t
        ),
      };
    });
  };

  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    e.dataTransfer.setData('text/plain', taskId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const moveTaskToDay = (
    draggedTaskId: string,
    targetDay: DayKey,
    insertBeforeTaskId?: string
  ) => {
    updateData((prev) => {
      const dragged = prev.tasks.find((t) => t.id === draggedTaskId);
      if (!dragged || draggedTaskId === insertBeforeTaskId) return prev;

      const targetDayTasks = prev.tasks
        .filter((t) => t.day === targetDay && t.id !== draggedTaskId)
        .sort((a, b) => a.order - b.order || a.createdAt - b.createdAt);

      let insertIndex = targetDayTasks.length;
      if (insertBeforeTaskId) {
        const foundIdx = targetDayTasks.findIndex((t) => t.id === insertBeforeTaskId);
        if (foundIdx !== -1) insertIndex = foundIdx;
      }

      const updatedDragged: Task = { ...dragged, day: targetDay };
      targetDayTasks.splice(insertIndex, 0, updatedDragged);

      const newOrders = new Map(targetDayTasks.map((t, i) => [t.id, i]));

      return {
        ...prev,
        tasks: prev.tasks.map((t) => {
          if (t.id === draggedTaskId) {
            return { ...updatedDragged, order: newOrders.get(t.id)! };
          }
          if (newOrders.has(t.id)) {
            return { ...t, order: newOrders.get(t.id)! };
          }
          return t;
        }),
      };
    });
  };

  const handleDropOnDay = (e: React.DragEvent, targetDay: DayKey) => {
    e.preventDefault();
    setDragOverDay(null);
    const draggedId = e.dataTransfer.getData('text/plain');
    if (draggedId) {
      moveTaskToDay(draggedId, targetDay);
    }
  };

  const handleDropOnCard = (e: React.DragEvent, targetTaskId: string) => {
    e.preventDefault();
    setDragOverDay(null);
    const draggedId = e.dataTransfer.getData('text/plain');
    const targetTask = appState.tasks.find((t) => t.id === targetTaskId);
    if (draggedId && targetTask) {
      moveTaskToDay(draggedId, targetTask.day, targetTaskId);
    }
  };

  const handleAddCategory = (name: string, color: string): Category => {
    const newCat: Category = {
      id: `cat-${Date.now().toString(36)}`,
      name,
      color,
    };
    updateData((prev) => ({
      ...prev,
      categories: [...prev.categories, newCat],
    }));
    return newCat;
  };

  const handleConnectAndSync = async (token: string, gistId: string | null) => {
    setSyncStatus('syncing');
    setSyncError(null);
    try {
      let targetGistId = gistId;
      if (!targetGistId) {
        targetGistId = await findDailyDotsGist(token);
      }
      if (targetGistId) {
        const remote = await pullFromGist(token, targetGistId);
        const localUpdatedAt = appState.updatedAt ?? 0;
        if (remote.updatedAt >= localUpdatedAt) {
          skipNextAutoPushRef.current = true;
          setAppState((prev) => ({
            ...prev,
            tasks: remote.tasks,
            categories: remote.categories,
            updatedAt: remote.updatedAt,
          }));
        } else {
          await pushToGist(token, targetGistId, appState);
        }
        const cfg: SyncConfig = { token, gistId: targetGistId, lastSyncedAt: Date.now() };
        setSyncConfig(cfg);
        saveSyncConfig(cfg);
        setSyncStatus('synced');
      } else {
        const pushed = await pushToGist(token, null, appState);
        const cfg: SyncConfig = { token, gistId: pushed.gistId, lastSyncedAt: Date.now() };
        setSyncConfig(cfg);
        saveSyncConfig(cfg);
        setSyncStatus('synced');
      }
    } catch (err) {
      setSyncStatus('error');
      setSyncError(err instanceof Error ? err.message : 'Failed to connect');
    }
  };

  const handlePullFromGist = async () => {
    if (!syncConfig.token) return;
    setSyncStatus('syncing');
    setSyncError(null);
    try {
      const targetId = syncConfig.gistId ?? (await findDailyDotsGist(syncConfig.token));
      if (!targetId) {
        throw new Error('No existing Daily Dots Gist found. Push first to create one.');
      }
      const remote = await pullFromGist(syncConfig.token, targetId);
      skipNextAutoPushRef.current = true;
      setAppState((prev) => ({
        ...prev,
        tasks: remote.tasks,
        categories: remote.categories,
        updatedAt: remote.updatedAt,
      }));
      const cfg: SyncConfig = { ...syncConfig, gistId: targetId, lastSyncedAt: Date.now() };
      setSyncConfig(cfg);
      saveSyncConfig(cfg);
      setSyncStatus('synced');
    } catch (err) {
      setSyncStatus('error');
      setSyncError(err instanceof Error ? err.message : 'Pull failed');
    }
  };

  const handlePushToGist = async () => {
    if (!syncConfig.token) return;
    setSyncStatus('syncing');
    setSyncError(null);
    try {
      const pushed = await pushToGist(syncConfig.token, syncConfig.gistId, appState);
      const cfg: SyncConfig = { ...syncConfig, gistId: pushed.gistId, lastSyncedAt: Date.now() };
      setSyncConfig(cfg);
      saveSyncConfig(cfg);
      setSyncStatus('synced');
    } catch (err) {
      setSyncStatus('error');
      setSyncError(err instanceof Error ? err.message : 'Push failed');
    }
  };

  const handleDisconnectSync = () => {
    clearSyncConfig();
    setSyncConfig({ token: '', gistId: null });
    setSyncStatus('disconnected');
    setSyncError(null);
  };

  const backlogTasks = getTasksForDay('backlog');
  const todayTasks = getTasksForDay(todayKey);
  const todayDoneCount = todayTasks.filter((t) => t.completed).length;

  const allSortedTasks = useMemo(() => {
    const dayOrder = new Map(ALL_DAY_OPTIONS.map((d, i) => [d.key, i]));
    return [...filteredTasks].sort((a, b) => {
      const da = dayOrder.get(a.day) ?? 99;
      const db = dayOrder.get(b.day) ?? 99;
      if (da !== db) return da - db;
      return a.order - b.order || a.createdAt - b.createdAt;
    });
  }, [filteredTasks]);

  return (
    <div className="app-shell">
      <Header
        viewMode={viewMode}
        onChangeView={setViewMode}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchInputRef={searchInputRef}
        selectedCategoryId={selectedCategoryId}
        onSelectCategory={setSelectedCategoryId}
        categories={appState.categories}
        tasks={appState.tasks}
        theme={appState.theme}
        syncStatus={syncStatus}
        onOpenSync={() => setSyncSheetOpen(true)}
        onToggleTheme={() =>
          setAppState((prev) => ({
            ...prev,
            theme: prev.theme === 'light' ? 'dark' : 'light',
          }))
        }
        onNewTask={() => openNewTaskSheet(todayKey)}
        onClearCompleted={handleClearCompleted}
      />

      <main className="main-content">
        {viewMode === 'week' && (
          <>
            <div className="week-board-wrap">
              {DAYS.map((day) => {
                const dayTasks = getTasksForDay(day.key);
                const isToday = day.key === todayKey;
                const activeCount = dayTasks.filter((t) => !t.completed).length;

                return (
                  <section
                    key={day.key}
                    className={`day-column ${isToday ? 'is-today' : ''} ${
                      dragOverDay === day.key ? 'drag-over' : ''
                    }`}
                    onDragOver={(e) => {
                      e.preventDefault();
                      if (dragOverDay !== day.key) setDragOverDay(day.key);
                    }}
                    onDragLeave={() => setDragOverDay(null)}
                    onDrop={(e) => handleDropOnDay(e, day.key)}
                  >
                    <div className="day-col-header">
                      <div className="day-col-title-wrap">
                        <span className="day-col-title">{day.label}</span>
                        {isToday && <span className="today-badge">Today</span>}
                      </div>

                      <div className="day-col-meta">
                        <span className="day-count tabular">
                          {activeCount}/{dayTasks.length}
                        </span>
                        <button
                          type="button"
                          className="day-add-btn"
                          title={`Add dot to ${day.label}`}
                          onClick={() => openNewTaskSheet(day.key)}
                        >
                          <Plus size={15} />
                        </button>
                      </div>
                    </div>

                    <div className="day-dots-strip">
                      {dayTasks.map((t) => (
                        <span
                          key={t.id}
                          className="dot dot-xs"
                          style={{
                            backgroundColor:
                              categoryMap.get(t.categoryId)?.color ?? '#007AFF',
                            opacity: t.completed ? 0.28 : 1,
                          }}
                        />
                      ))}
                    </div>

                    <div className="day-cards-list">
                      {dayTasks.length === 0 ? (
                        <div
                          className="empty-day-slot"
                          onClick={() => openNewTaskSheet(day.key)}
                        >
                          + Add dot
                        </div>
                      ) : (
                        dayTasks.map((task, idx) => (
                          <TaskCard
                            key={task.id}
                            task={task}
                            rank={idx + 1}
                            totalInDay={dayTasks.length}
                            category={categoryMap.get(task.categoryId)}
                            onToggle={handleToggleTask}
                            onEdit={openEditTaskSheet}
                            onMoveRank={handleMoveRank}
                            onDragStart={handleDragStart}
                            onDropOnCard={handleDropOnCard}
                          />
                        ))
                      )}
                    </div>
                  </section>
                );
              })}
            </div>

            <section
              className={`backlog-section ${
                dragOverDay === 'backlog' ? 'drag-over' : ''
              }`}
              onDragOver={(e) => {
                e.preventDefault();
                if (dragOverDay !== 'backlog') setDragOverDay('backlog');
              }}
              onDragLeave={() => setDragOverDay(null)}
              onDrop={(e) => handleDropOnDay(e, 'backlog')}
            >
              <div className="backlog-header">
                <div className="backlog-title">
                  <span
                    className="dot dot-sm"
                    style={{ backgroundColor: 'var(--text-tertiary)' }}
                  />
                  <span>Unscheduled Backlog</span>
                  <span className="day-count tabular">{backlogTasks.length}</span>
                </div>
                <button
                  type="button"
                  className="sheet-text-btn"
                  onClick={() => openNewTaskSheet('backlog')}
                >
                  + Add to Backlog
                </button>
              </div>

              {backlogTasks.length === 0 ? (
                <div
                  className="empty-day-slot"
                  onClick={() => openNewTaskSheet('backlog')}
                >
                  Drop unscheduled dots here or click to add
                </div>
              ) : (
                <div className="backlog-grid">
                  {backlogTasks.map((task, idx) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      rank={idx + 1}
                      totalInDay={backlogTasks.length}
                      category={categoryMap.get(task.categoryId)}
                      onToggle={handleToggleTask}
                      onEdit={openEditTaskSheet}
                      onMoveRank={handleMoveRank}
                      onDragStart={handleDragStart}
                      onDropOnCard={handleDropOnCard}
                    />
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        {viewMode === 'today' && (
          <div className="focus-container">
            <div className="focus-hero-card">
              <div>
                <h2 className="focus-hero-title">
                  Today’s Ranked Queue
                </h2>
                <p className="focus-hero-sub tabular">
                  {todayDoneCount} of {todayTasks.length} dots completed
                </p>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div className="dot-matrix-mini">
                  {todayTasks.map((t) => (
                    <span
                      key={t.id}
                      className="dot dot-sm"
                      style={{
                        backgroundColor:
                          categoryMap.get(t.categoryId)?.color ?? '#007AFF',
                        opacity: t.completed ? 1 : 0.25,
                      }}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  className="primary-btn"
                  onClick={() => openNewTaskSheet(todayKey)}
                >
                  <Plus size={14} strokeWidth={2.5} />
                  Add for Today
                </button>
              </div>
            </div>

            <div className="focus-list">
              {todayTasks.length === 0 ? (
                <div
                  className="empty-day-slot"
                  onClick={() => openNewTaskSheet(todayKey)}
                >
                  No dots scheduled for today. Click to add one.
                </div>
              ) : (
                todayTasks.map((task, idx) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    rank={idx + 1}
                    totalInDay={todayTasks.length}
                    category={categoryMap.get(task.categoryId)}
                    onToggle={handleToggleTask}
                    onEdit={openEditTaskSheet}
                    onMoveRank={handleMoveRank}
                    onDragStart={handleDragStart}
                    onDropOnCard={handleDropOnCard}
                  />
                ))
              )}
            </div>
          </div>
        )}

        {viewMode === 'all' && (
          <div className="focus-container">
            <div className="focus-hero-card">
              <div>
                <h2 className="focus-hero-title">All Dots</h2>
                <p className="focus-hero-sub tabular">
                  Showing {allSortedTasks.length} tasks across your week
                </p>
              </div>
              <button
                type="button"
                className="primary-btn"
                onClick={() => openNewTaskSheet(todayKey)}
              >
                <Plus size={14} strokeWidth={2.5} />
                New Dot
              </button>
            </div>

            <div className="focus-list">
              {allSortedTasks.length === 0 ? (
                <div
                  className="empty-day-slot"
                  onClick={() => openNewTaskSheet(todayKey)}
                >
                  No matching dots found.
                </div>
              ) : (
                allSortedTasks.map((task) => {
                  const sameDayList = getTasksForDay(task.day);
                  const rankInDay = sameDayList.findIndex((t) => t.id === task.id) + 1;
                  return (
                    <TaskCard
                      key={task.id}
                      task={task}
                      rank={rankInDay || 1}
                      totalInDay={sameDayList.length || 1}
                      category={categoryMap.get(task.categoryId)}
                      showDayBadge
                      dayLabel={dayLabelMap.get(task.day)}
                      onToggle={handleToggleTask}
                      onEdit={openEditTaskSheet}
                      onMoveRank={handleMoveRank}
                      onDragStart={handleDragStart}
                      onDropOnCard={handleDropOnCard}
                    />
                  );
                })
              )}
            </div>
          </div>
        )}
      </main>

      <TaskSheet
        isOpen={sheetOpen}
        editingTask={editingTask}
        defaultDay={defaultDay}
        categories={appState.categories}
        onClose={() => setSheetOpen(false)}
        onSave={handleSaveTask}
        onDelete={handleDeleteTask}
        onAddCategory={handleAddCategory}
      />

      <SyncSheet
        isOpen={syncSheetOpen}
        syncConfig={syncConfig}
        syncStatus={syncStatus}
        syncError={syncError}
        onClose={() => setSyncSheetOpen(false)}
        onConnectAndSync={handleConnectAndSync}
        onPull={handlePullFromGist}
        onPush={handlePushToGist}
        onDisconnect={handleDisconnectSync}
      />
    </div>
  );
}

export default App;
