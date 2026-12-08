'use client';

import { Check, ChevronRight, Cloud, HardDrive, Menu, Plus } from 'lucide-react';
import type { WorkspaceSection } from '@/lib/types';
import { sectionLabel } from '@/lib/workspace-navigation';
import { WorkspaceLink } from './WorkspaceLink';

interface TopNavBarProps {
  activeSection: WorkspaceSection;
  onSelectSection: (section: WorkspaceSection) => void;
  onOpenMenu: () => void;
  menuOpen: boolean;
  onOpenNewProject: () => void;
  syncStatus: 'local' | 'syncing' | 'synced';
  localSaveStatus: 'loading' | 'saved' | 'unavailable';
}

export function TopNavBar({
  activeSection,
  onSelectSection,
  onOpenMenu,
  menuOpen,
  onOpenNewProject,
  syncStatus,
  localSaveStatus,
}: TopNavBarProps) {
  const syncLabel = {
    local: {
      loading: 'Loading project',
      saved: 'Saved in this browser',
      unavailable: 'Browser storage unavailable',
    }[localSaveStatus],
    syncing: 'Syncing to cloud',
    synced: 'Synced to cloud',
  }[syncStatus];
  const SyncIcon = syncStatus === 'local' ? HardDrive : syncStatus === 'syncing' ? Cloud : Check;

  return (
    <header className="workspace-topbar no-print">
      <div className="topbar-context">
        <button
          type="button"
          className="topbar-menu button-icon"
          aria-label="Open workspace menu"
          aria-haspopup="dialog"
          aria-controls="workspace-menu"
          aria-expanded={menuOpen}
          onClick={onOpenMenu}
        >
          <Menu aria-hidden="true" />
        </button>
        <WorkspaceLink section="overview" onNavigate={onSelectSection} className="topbar-brand">
          Specwright
        </WorkspaceLink>
        <nav aria-label="Breadcrumb" className="workspace-breadcrumb">
          <WorkspaceLink section="overview" onNavigate={onSelectSection}>Workspace</WorkspaceLink>
          <ChevronRight aria-hidden="true" />
          <span aria-current="page">{sectionLabel(activeSection)}</span>
        </nav>
      </div>
      <div className="topbar-actions">
        <span className="save-indicator" role="status" title={syncLabel}>
          <SyncIcon aria-hidden="true" />
          <span>{syncLabel}</span>
        </span>
        <button type="button" className="button-primary" onClick={onOpenNewProject}>
          <Plus aria-hidden="true" /> New project
        </button>
      </div>
    </header>
  );
}
