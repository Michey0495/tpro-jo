"use client";

import { useState, useEffect } from "react";

type Status = "todo" | "in_progress" | "done";
type Tag = { id: string; name: string; color: string };
type Task = {
  id: string;
  title: string;
  description: string;
  status: Status;
  tagIds: string[];
  createdAt: string;
};

function uid() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

const STATUS_META: Record<Status, { label: string; next: Status | null; nextLabel: string | null }> = {
  todo:        { label: "ToDo",   next: "in_progress", nextLabel: "作業中へ" },
  in_progress: { label: "作業中", next: "done",        nextLabel: "完了へ"   },
  done:        { label: "完了",   next: null,          nextLabel: null       },
};

const PRESET_COLORS = [
  "#374151", "#6b7280", "#9ca3af",
  "#1d4ed8", "#0369a1", "#0f766e",
  "#7c3aed", "#be185d",
];

const INITIAL_TAGS: Tag[] = [
  { id: "t1", name: "フロントエンド", color: "#1d4ed8" },
  { id: "t2", name: "バックエンド",   color: "#374151" },
  { id: "t3", name: "バグ修正",       color: "#be185d" },
  { id: "t4", name: "設計",           color: "#7c3aed" },
  { id: "t5", name: "テスト",         color: "#0f766e" },
];

const INITIAL_TASKS: Task[] = [
  { id: "task1", title: "ユーザー一覧 API 実装",     description: "GET /users エンドポイントを作成する",                          status: "done",        tagIds: ["t2"],       createdAt: "2025-05-10T09:00:00" },
  { id: "task2", title: "タスク作成 API 実装",        description: "POST /tasks エンドポイントを作成する",                         status: "done",        tagIds: ["t2"],       createdAt: "2025-05-10T10:00:00" },
  { id: "task3", title: "Swagger UI 動作確認",        description: "/docs でエンドポイントを確認する",                              status: "done",        tagIds: ["t2", "t5"], createdAt: "2025-05-10T11:00:00" },
  { id: "task4", title: "タグモデル定義",             description: "app/models/tag.py を作成する",                                  status: "in_progress", tagIds: ["t2", "t4"], createdAt: "2025-05-12T09:00:00" },
  { id: "task5", title: "タグ API 実装",              description: "POST /tags, GET /tags/{id}, DELETE /tags/{id}",                 status: "in_progress", tagIds: ["t2"],       createdAt: "2025-05-12T10:00:00" },
  { id: "task6", title: "タスクへのタグ付与 API",     description: "POST /tasks/{id}/tags エンドポイント",                          status: "todo",        tagIds: ["t2", "t4"], createdAt: "2025-05-13T09:00:00" },
  { id: "task7", title: "タグ機能のユニットテスト",   description: "pytest で正常系・異常系を網羅する",                             status: "todo",        tagIds: ["t5"],       createdAt: "2025-05-13T10:00:00" },
  { id: "task8", title: "フロントエンドのタグ表示",   description: "タスクカードにタグチップを表示する",                            status: "todo",        tagIds: ["t1"],       createdAt: "2025-05-13T11:00:00" },
];

// ── タグチップ（グレー地 + 細い左ボーダーで色を示す）──────
function TagChip({ tag, onRemove }: { tag: Tag; onRemove?: () => void }) {
  return (
    <span
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs text-gray-700 bg-gray-100"
      style={{ borderLeft: `3px solid ${tag.color}` }}
    >
      {tag.name}
      {onRemove && (
        <button onClick={onRemove} className="opacity-50 hover:opacity-100 leading-none ml-0.5">&times;</button>
      )}
    </span>
  );
}

// ── タスクカード ─────────────────────────────────────────
function TaskCard({
  task, tags, onAdvance, onDelete,
}: { task: Task; tags: Tag[]; onAdvance: () => void; onDelete: () => void }) {
  const meta = STATUS_META[task.status];
  const taskTags = tags.filter((t) => task.tagIds.includes(t.id));

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4 hover:border-gray-300 transition-colors">
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-sm font-medium text-gray-900 leading-snug">{task.title}</h3>
        <button onClick={onDelete} className="text-gray-300 hover:text-gray-500 transition-colors shrink-0 mt-0.5">
          &times;
        </button>
      </div>
      {task.description && (
        <p className="text-xs text-gray-400 mt-1 leading-relaxed">{task.description}</p>
      )}
      {taskTags.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-2.5">
          {taskTags.map((tag) => <TagChip key={tag.id} tag={tag} />)}
        </div>
      )}
      {meta.next ? (
        <button
          onClick={onAdvance}
          className="mt-3 w-full text-xs py-1.5 text-gray-400 hover:text-gray-700 transition-colors text-left"
        >
          {meta.nextLabel} &rarr;
        </button>
      ) : (
        <p className="mt-3 text-xs text-gray-400">完了</p>
      )}
    </div>
  );
}

// ── カンバン列 ───────────────────────────────────────────
const STATUS_ORDER: Status[] = ["todo", "in_progress", "done"];
const STATUS_DOT: Record<Status, string> = {
  todo:        "bg-gray-300",
  in_progress: "bg-gray-500",
  done:        "bg-gray-800",
};

function Column({ status, tasks, tags, onAdvance, onDelete }: {
  status: Status; tasks: Task[]; tags: Tag[];
  onAdvance: (id: string) => void; onDelete: (id: string) => void;
}) {
  const meta = STATUS_META[status];
  return (
    <div className="flex-1 min-w-0 rounded-xl border border-gray-200 bg-gray-50 p-4">
      <div className="flex items-center gap-2 mb-4">
        <span className={`w-2 h-2 rounded-full ${STATUS_DOT[status]}`} />
        <h2 className="text-sm font-semibold text-gray-700">{meta.label}</h2>
        <span className="ml-auto text-xs text-gray-400 tabular-nums">{tasks.length}</span>
      </div>
      <div className="space-y-2.5 overflow-y-auto max-h-[60vh] scrollbar-thin">
        {tasks.map((task) => (
          <TaskCard
            key={task.id} task={task} tags={tags}
            onAdvance={() => onAdvance(task.id)} onDelete={() => onDelete(task.id)}
          />
        ))}
        {tasks.length === 0 && (
          <div className="text-center py-8 text-gray-300 text-xs">タスクなし</div>
        )}
      </div>
    </div>
  );
}

// ── タスク作成モーダル ────────────────────────────────────
function CreateTaskModal({ tags, onClose, onCreate }: {
  tags: Tag[]; onClose: () => void;
  onCreate: (task: Omit<Task, "id" | "createdAt">) => void;
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<Status>("todo");
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([]);

  const toggleTag = (id: string) =>
    setSelectedTagIds((prev) => prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onCreate({ title: title.trim(), description: description.trim(), status, tagIds: selectedTagIds });
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/20 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-white rounded-xl border border-gray-200 shadow-lg w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-base font-semibold text-gray-900 mb-4">タスクを追加</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs text-gray-500 mb-1">タイトル</label>
            <input
              autoFocus value={title} onChange={(e) => setTitle(e.target.value)}
              placeholder="例: タグ API の実装"
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-gray-400"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">説明（任意）</label>
            <textarea
              value={description} onChange={(e) => setDescription(e.target.value)}
              rows={2} placeholder="詳細説明..."
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-gray-400 resize-none"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">ステータス</label>
            <select
              value={status} onChange={(e) => setStatus(e.target.value as Status)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-gray-400"
            >
              <option value="todo">ToDo</option>
              <option value="in_progress">作業中</option>
              <option value="done">完了</option>
            </select>
          </div>
          {tags.length > 0 && (
            <div>
              <label className="block text-xs text-gray-500 mb-2">タグ</label>
              <div className="flex flex-wrap gap-2">
                {tags.map((tag) => {
                  const active = selectedTagIds.includes(tag.id);
                  return (
                    <button
                      key={tag.id} type="button" onClick={() => toggleTag(tag.id)}
                      className="px-2.5 py-1 rounded text-xs transition-opacity"
                      style={{
                        backgroundColor: "#f3f4f6",
                        color: "#374151",
                        borderLeft: `3px solid ${tag.color}`,
                        opacity: active ? 1 : 0.45,
                        outline: active ? "1px solid #d1d5db" : "none",
                        outlineOffset: "2px",
                      }}
                    >
                      {tag.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose}
              className="flex-1 py-2 rounded-lg border border-gray-200 text-sm text-gray-600 hover:bg-gray-50">
              キャンセル
            </button>
            <button type="submit"
              className="flex-1 py-2 rounded-lg text-sm font-semibold text-white bg-gray-900 hover:bg-gray-700 transition-colors">
              追加する
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── タグ管理パネル ────────────────────────────────────────
function TagManagerPanel({ tags, onAdd, onDelete, onClose }: {
  tags: Tag[]; onAdd: (tag: Tag) => void; onDelete: (id: string) => void; onClose: () => void;
}) {
  const [name, setName] = useState("");
  const [color, setColor] = useState(PRESET_COLORS[0]);

  const handleAdd = () => {
    if (!name.trim()) return;
    onAdd({ id: uid(), name: name.trim(), color });
    setName("");
  };

  return (
    <div className="fixed inset-0 bg-black/20 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-white rounded-xl border border-gray-200 shadow-lg w-full max-w-sm p-6" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-base font-semibold text-gray-900 mb-4">タグを管理</h2>
        <div className="mb-4 space-y-2">
          {tags.map((tag) => (
            <div key={tag.id} className="flex items-center justify-between">
              <TagChip tag={tag} />
              <button onClick={() => onDelete(tag.id)} className="text-xs text-gray-400 hover:text-gray-700">削除</button>
            </div>
          ))}
          {tags.length === 0 && <p className="text-sm text-gray-400">タグがありません</p>}
        </div>
        <div className="border-t border-gray-100 pt-4">
          <p className="text-xs text-gray-500 mb-2">新しいタグ</p>
          <input
            value={name} onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleAdd()}
            placeholder="タグ名"
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-gray-400 mb-2"
          />
          <div className="flex gap-2 mb-3 flex-wrap">
            {PRESET_COLORS.map((c) => (
              <button
                key={c} onClick={() => setColor(c)}
                className="w-5 h-5 rounded-full transition-transform hover:scale-110"
                style={{
                  backgroundColor: c,
                  outline: color === c ? `2px solid ${c}` : "none",
                  outlineOffset: "2px",
                }}
              />
            ))}
          </div>
          <button onClick={handleAdd}
            className="w-full py-2 rounded-lg text-sm font-semibold text-white bg-gray-900 hover:bg-gray-700 transition-colors">
            追加する
          </button>
        </div>
        <button onClick={onClose} className="mt-3 w-full py-2 text-sm text-gray-400 hover:text-gray-600">
          閉じる
        </button>
      </div>
    </div>
  );
}

// ── メインコンポーネント ──────────────────────────────────
export default function HomePage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [filterTagId, setFilterTagId] = useState<string | null>(null);
  const [showCreateTask, setShowCreateTask] = useState(false);
  const [showTagManager, setShowTagManager] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const storedTasks = localStorage.getItem("tpro-tasks");
    const storedTags  = localStorage.getItem("tpro-tags");
    setTasks(storedTasks ? JSON.parse(storedTasks) : INITIAL_TASKS);
    setTags(storedTags  ? JSON.parse(storedTags)  : INITIAL_TAGS);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) {
      localStorage.setItem("tpro-tasks", JSON.stringify(tasks));
      localStorage.setItem("tpro-tags",  JSON.stringify(tags));
    }
  }, [tasks, tags, hydrated]);

  const addTask = (t: Omit<Task, "id" | "createdAt">) =>
    setTasks((prev) => [...prev, { ...t, id: uid(), createdAt: new Date().toISOString() }]);

  const advanceTask = (id: string) =>
    setTasks((prev) =>
      prev.map((t) => t.id === id && STATUS_META[t.status].next
        ? { ...t, status: STATUS_META[t.status].next as Status } : t));

  const deleteTask = (id: string) => setTasks((prev) => prev.filter((t) => t.id !== id));

  const addTag = (tag: Tag) => setTags((prev) => [...prev, tag]);

  const deleteTag = (id: string) => {
    setTags((prev) => prev.filter((t) => t.id !== id));
    setTasks((prev) => prev.map((t) => ({ ...t, tagIds: t.tagIds.filter((tid) => tid !== id) })));
    if (filterTagId === id) setFilterTagId(null);
  };

  const filteredTasks = filterTagId ? tasks.filter((t) => t.tagIds.includes(filterTagId)) : tasks;

  if (!hydrated) return null;

  return (
    <div className="min-h-screen flex flex-col bg-white">
      {/* ヘッダー */}
      <header className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-white">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-md border border-gray-200 flex items-center justify-center">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#374151" strokeWidth="2.5">
              <rect x="3" y="3" width="7" height="7" rx="1" />
              <rect x="14" y="3" width="7" height="7" rx="1" />
              <rect x="14" y="14" width="7" height="7" rx="1" />
              <rect x="3" y="14" width="7" height="7" rx="1" />
            </svg>
          </div>
          <div>
            <h1 className="text-sm font-semibold text-gray-900 leading-none">Task Board</h1>
            <p className="text-xs text-gray-400 mt-0.5">TPRO AI研修 / 情報系デモ</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setShowTagManager(true)}
            className="px-3 py-1.5 rounded-lg border border-gray-200 text-xs text-gray-600 hover:bg-gray-50 transition-colors">
            タグ管理
          </button>
          <button onClick={() => setShowCreateTask(true)}
            className="px-3 py-1.5 rounded-lg bg-gray-900 text-white text-xs font-medium hover:bg-gray-700 transition-colors">
            + タスクを追加
          </button>
        </div>
      </header>

      {/* タグフィルター */}
      <div className="px-6 py-2.5 border-b border-gray-100 flex items-center gap-3 flex-wrap bg-white">
        <span className="text-xs text-gray-400">フィルター:</span>
        <button
          onClick={() => setFilterTagId(null)}
          className={`text-xs px-2.5 py-1 rounded transition-colors ${
            !filterTagId ? "bg-gray-900 text-white" : "text-gray-500 hover:text-gray-800"
          }`}
        >
          すべて ({tasks.length})
        </button>
        {tags.map((tag) => {
          const count = tasks.filter((t) => t.tagIds.includes(tag.id)).length;
          const active = filterTagId === tag.id;
          return (
            <button
              key={tag.id} onClick={() => setFilterTagId(active ? null : tag.id)}
              className={`text-xs px-2.5 py-1 rounded transition-colors bg-gray-100`}
              style={{
                color: active ? tag.color : "#6b7280",
                borderLeft: `2px solid ${tag.color}`,
                fontWeight: active ? 600 : 400,
              }}
            >
              {tag.name} ({count})
            </button>
          );
        })}
      </div>

      {/* カンバン */}
      <main className="flex-1 px-4 py-4 flex gap-3 overflow-x-auto">
        {STATUS_ORDER.map((status) => (
          <Column
            key={status} status={status}
            tasks={filteredTasks.filter((t) => t.status === status)}
            tags={tags} onAdvance={advanceTask} onDelete={deleteTask}
          />
        ))}
      </main>

      {/* フッター */}
      <footer className="px-6 py-2.5 border-t border-gray-100 flex items-center justify-between">
        <p className="text-xs text-gray-400">このアプリはハンズオンで実装するAPIの完成形デモです</p>
        <button
          onClick={() => {
            localStorage.removeItem("tpro-tasks");
            localStorage.removeItem("tpro-tags");
            setTasks(INITIAL_TASKS);
            setTags(INITIAL_TAGS);
            setFilterTagId(null);
          }}
          className="text-xs text-gray-400 hover:text-gray-600 transition-colors"
        >
          リセット
        </button>
      </footer>

      {showCreateTask && (
        <CreateTaskModal tags={tags} onClose={() => setShowCreateTask(false)} onCreate={addTask} />
      )}
      {showTagManager && (
        <TagManagerPanel tags={tags} onAdd={addTag} onDelete={deleteTag} onClose={() => setShowTagManager(false)} />
      )}
    </div>
  );
}
