import React, { useEffect, useState } from 'react';
import {
  Check,
  Cloud,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  RefreshCw,
  Upload,
} from 'lucide-react';
import { SyncConfig, SyncStatus } from '../types/task';

interface SyncSheetProps {
  isOpen: boolean;
  syncConfig: SyncConfig;
  syncStatus: SyncStatus;
  syncError: string | null;
  onClose: () => void;
  onConnectAndSync: (token: string, gistId: string | null) => Promise<void>;
  onPull: () => Promise<void>;
  onPush: () => Promise<void>;
  onDisconnect: () => void;
}

const STATUS_DOT_COLOR: Record<SyncStatus, string> = {
  disconnected: '#8E8E93',
  syncing: '#007AFF',
  synced: '#34C759',
  error: '#FF3B30',
};

const STATUS_LABEL: Record<SyncStatus, string> = {
  disconnected: 'Local only (not synced)',
  syncing: 'Syncing with GitHub Gist...',
  synced: 'Synced via Private GitHub Gist',
  error: 'Sync error',
};

export const SyncSheet: React.FC<SyncSheetProps> = ({
  isOpen,
  syncConfig,
  syncStatus,
  syncError,
  onClose,
  onConnectAndSync,
  onPull,
  onPush,
  onDisconnect,
}) => {
  const [token, setToken] = useState(syncConfig.token);
  const [gistId, setGistId] = useState(syncConfig.gistId ?? '');
  const [showToken, setShowToken] = useState(false);
  const [copiedId, setCopiedId] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setToken(syncConfig.token);
    setGistId(syncConfig.gistId ?? '');
    setCopiedId(false);
  }, [isOpen, syncConfig.token, syncConfig.gistId]);

  if (!isOpen) return null;

  const isConnected = Boolean(syncConfig.token);
  const isBusy = syncStatus === 'syncing';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token.trim() || isBusy) return;
    await onConnectAndSync(token.trim(), gistId.trim() || null);
  };

  const handleCopyGistId = async () => {
    if (!syncConfig.gistId) return;
    try {
      await navigator.clipboard.writeText(syncConfig.gistId);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const lastSyncedText = syncConfig.lastSyncedAt
    ? new Date(syncConfig.lastSyncedAt).toLocaleString([], {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : null;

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
            Close
          </button>
          <span className="sheet-title" style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
            <Cloud size={16} color="var(--ios-blue)" />
            GitHub Gist Sync
          </span>
          <button
            type="submit"
            className="sheet-text-btn"
            disabled={!token.trim() || isBusy}
            style={{ opacity: token.trim() && !isBusy ? 1 : 0.4 }}
          >
            {isBusy ? 'Syncing...' : isConnected ? 'Update' : 'Connect'}
          </button>
        </div>

        <div className="sheet-body">
          {/* Status Banner */}
          <div
            className="ios-input-group"
            style={{
              padding: '12px 14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <span
                className="dot dot-sm"
                style={{ backgroundColor: STATUS_DOT_COLOR[syncStatus] }}
              />
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 600 }}>
                  {STATUS_LABEL[syncStatus]}
                </div>
                {lastSyncedText && (
                  <div className="meta-text tabular">
                    Last synced {lastSyncedText}
                  </div>
                )}
              </div>
            </div>
          </div>

          {syncError && (
            <div
              style={{
                padding: '10px 13px',
                borderRadius: 12,
                background: 'rgba(255, 59, 48, 0.1)',
                color: 'var(--ios-red)',
                fontSize: 12.5,
                fontWeight: 500,
                lineHeight: 1.4,
              }}
            >
              {syncError}
            </div>
          )}

          {/* Setup Guide */}
          <div
            style={{
              background: 'var(--bg-grouped)',
              border: '0.5px solid var(--separator)',
              borderRadius: 14,
              padding: '12px 14px',
              fontSize: 12.5,
              lineHeight: 1.5,
              color: 'var(--text-secondary)',
            }}
          >
            <div
              style={{
                fontWeight: 700,
                color: 'var(--text-primary)',
                marginBottom: 6,
              }}
            >
              How to sync PC &amp; Phone for free:
            </div>
            <ol style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 4 }}>
              <li>
                Create a GitHub token with only the <strong>gist</strong> permission:{' '}
                <a
                  href="https://github.com/settings/tokens/new?scopes=gist&description=Daily%20Dots%20Sync"
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    color: 'var(--ios-blue)',
                    fontWeight: 600,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 3,
                  }}
                >
                  Generate Token <ExternalLink size={11} />
                </a>
              </li>
              <li>Paste the token below and tap <strong>Connect</strong>. A private Gist is created automatically.</li>
              <li>On your phone, open your Vercel URL and paste the <strong>same token</strong> — it will auto-find your Gist.</li>
            </ol>
          </div>

          {/* Token Input */}
          <div>
            <span className="field-label">GitHub Personal Access Token</span>
            <div
              className="ios-input-group"
              style={{ display: 'flex', alignItems: 'center', gap: 8 }}
            >
              <input
                type={showToken ? 'text' : 'password'}
                className="ios-input"
                placeholder="ghp_xxxxxxxxxxxxxxxxxxxx"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                autoComplete="off"
              />
              <button
                type="button"
                className="mini-action-btn"
                onClick={() => setShowToken((v) => !v)}
                aria-label={showToken ? 'Hide token' : 'Show token'}
              >
                {showToken ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          {/* Optional Gist ID */}
          <div>
            <span className="field-label">Gist ID (Auto-detected if blank)</span>
            <div
              className="ios-input-group"
              style={{ display: 'flex', alignItems: 'center', gap: 8 }}
            >
              <input
                type="text"
                className="ios-input tabular"
                placeholder="Leave blank to auto-create or auto-find"
                value={gistId}
                onChange={(e) => setGistId(e.target.value)}
                autoComplete="off"
              />
              {syncConfig.gistId && (
                <button
                  type="button"
                  className="mini-action-btn"
                  onClick={handleCopyGistId}
                  title="Copy Gist ID"
                >
                  {copiedId ? <Check size={14} color="var(--ios-green)" /> : <Copy size={14} />}
                </button>
              )}
            </div>
          </div>

          {/* Manual Sync Actions when connected */}
          {isConnected && (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="choice-chip"
                style={{ flex: 1, justifyContent: 'center', padding: '9px 12px' }}
                disabled={isBusy}
                onClick={onPull}
              >
                <Download size={14} />
                Pull from Gist
              </button>
              <button
                type="button"
                className="choice-chip"
                style={{ flex: 1, justifyContent: 'center', padding: '9px 12px' }}
                disabled={isBusy}
                onClick={onPush}
              >
                <Upload size={14} />
                Push to Gist
              </button>
              <button
                type="button"
                className="choice-chip"
                style={{ justifyContent: 'center', padding: '9px 12px' }}
                disabled={isBusy}
                onClick={() => onConnectAndSync(token.trim(), gistId.trim() || null)}
                title="Smart sync"
              >
                <RefreshCw size={14} />
              </button>
            </div>
          )}
        </div>

        {isConnected && (
          <div className="sheet-footer">
            <button
              type="button"
              className="danger-btn"
              onClick={onDisconnect}
            >
              Disconnect Sync
            </button>
            <span className="meta-text">Token stored only on this device</span>
          </div>
        )}
      </form>
    </div>
  );
};
