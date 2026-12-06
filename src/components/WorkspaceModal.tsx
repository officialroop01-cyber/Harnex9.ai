import React, { useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import type { WorkspaceRecord } from '../types/novyx';

interface WorkspaceModalProps {
  isOpen: boolean;
  onClose: () => void;
  workspaces: WorkspaceRecord[];
  onCreateWorkspace: (data: { name: string; description: string; systemContext: string }) => Promise<void>;
  onUpdateWorkspace: (id: string, data: { name: string; description: string; systemContext: string }) => Promise<void>;
  onDeleteWorkspace: (id: string) => Promise<void>;
}

export function WorkspaceModal({
  isOpen,
  onClose,
  workspaces,
  onCreateWorkspace,
  onUpdateWorkspace,
  onDeleteWorkspace,
}: WorkspaceModalProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [systemContext, setSystemContext] = useState('');
  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setDescription('');
    setSystemContext('');
  };

  const startEdit = (ws: WorkspaceRecord) => {
    setEditingId(ws.id);
    setName(ws.name);
    setDescription(ws.description);
    setSystemContext(ws.systemContext);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || saving) return;
    setSaving(true);
    try {
      if (editingId) {
        await onUpdateWorkspace(editingId, { name, description, systemContext });
      } else {
        await onCreateWorkspace({ name, description, systemContext });
      }
      resetForm();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center sm:p-4 bg-black/75 backdrop-blur-md">
      <div className="w-full sm:max-w-2xl rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-white/12 glass-panel overflow-hidden max-h-[90dvh] flex flex-col pb-[env(safe-area-inset-bottom)]">
        <div className="flex items-center justify-between px-5 sm:px-6 h-14 border-b border-slate-200 dark:border-white/10 pure-black-surface shrink-0">
          <h2 className="font-display text-base font-semibold text-[#0F172A] dark:text-[#F4F7FB]">
            Projects &amp; Family Workspaces
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          <form onSubmit={handleSubmit} className="space-y-3.5 pb-5 border-b border-slate-200 dark:border-white/10">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {editingId ? 'Edit Project' : 'Create New Project'}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Project name (e.g., Family Budget, School Study)"
                className="min-h-[44px] px-3.5 rounded-2xl text-sm pure-black-surface border border-slate-200 dark:border-white/12 text-[#0F172A] dark:text-[#F4F7FB] placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-cyan-400/70"
              />
              <input
                type="text"
                maxLength={300}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short description (optional)"
                className="min-h-[44px] px-3.5 rounded-2xl text-sm pure-black-surface border border-slate-200 dark:border-white/12 text-[#0F172A] dark:text-[#F4F7FB] placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-cyan-400/70"
              />
            </div>
            <textarea
              rows={3}
              maxLength={4000}
              value={systemContext}
              onChange={(e) => setSystemContext(e.target.value)}
              placeholder="Helpful instructions or context applied to all chats in this project..."
              className="w-full p-3.5 rounded-2xl text-sm pure-black-surface border border-slate-200 dark:border-white/12 text-[#0F172A] dark:text-[#F4F7FB] placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-cyan-400/70 resize-y"
            />
            <div className="flex items-center justify-end gap-2">
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="min-h-[40px] px-4 text-xs font-medium rounded-xl border border-slate-200 dark:border-white/12 pure-black-surface text-slate-500 dark:text-slate-400 cursor-pointer"
                >
                  Cancel Edit
                </button>
              )}
              <button
                type="submit"
                disabled={saving || !name.trim()}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-5 text-xs font-semibold rounded-xl gloss-button disabled:opacity-50 text-white cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{editingId ? 'Save Changes' : 'Create Project'}</span>
              </button>
            </div>
          </form>

          <div className="space-y-2.5">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Your Projects ({workspaces.length})
            </div>
            {workspaces.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400 py-4">
                No custom projects yet. Create one above to keep family, school, or business chats neatly organized.
              </p>
            ) : (
              workspaces.map((ws) => (
                <div
                  key={ws.id}
                  className="flex items-start justify-between gap-4 p-4 rounded-2xl border border-slate-200 dark:border-white/12 pure-black-surface"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="text-sm font-semibold text-[#0F172A] dark:text-[#F4F7FB] truncate">
                      {ws.name}
                    </div>
                    {ws.description && (
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {ws.description}
                      </div>
                    )}
                    {ws.systemContext && (
                      <div className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 pt-1">
                        {ws.systemContext}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEdit(ws)}
                      title="Edit project"
                      aria-label="Edit project"
                      className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:text-cyan-400 cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDeleteWorkspace(ws.id)}
                      title="Delete project"
                      aria-label="Delete project"
                      className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:text-rose-500 dark:hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
