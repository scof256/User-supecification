'use client';

import { useId } from 'react';
import { BookOpen, ChevronDown, Folder, Layers3, LogIn, LogOut, X } from 'lucide-react';
import type { User } from 'firebase/auth';
import { NAV_GROUPS, OVERVIEW_LINK } from '@/lib/workspace-navigation';
import type { ProjectBundle, WorkspaceSection } from '@/lib/types';
import { WorkspaceLink } from './WorkspaceLink';

interface WorkspaceSidebarProps {
  projects: ProjectBundle[];
  activeBundle: ProjectBundle;
  activeSection: WorkspaceSection;
  onSelectProject: (projectId: string) => void;
  onSelectSection: (section: WorkspaceSection) => void;
  isExample: boolean;
  user: User | null;
  authReady: boolean;
  authError: string | null;
  onSignIn: () => void;
  onSignOut: () => void;
  onCloseMenu?: () => void;
}

export function WorkspaceSidebar({
  projects,
  activeBundle,
  activeSection,
  onSelectProject,
  onSelectSection,
  isExample,
  user,
  authReady,
  authError,
  onSignIn,
  onSignOut,
  onCloseMenu,
}: WorkspaceSidebarProps) {
  const projectSelectId = useId();
  const { project } = activeBundle;
  const openCount = activeBundle.followUps.filter(({ status }) => status === 'Open').length;
  const ProjectIcon = isExample ? BookOpen : Folder;

  const renderLink = ({ id, label, icon: Icon }: typeof OVERVIEW_LINK) => (
    <WorkspaceLink
      key={id}
      section={id}
      onNavigate={onSelectSection}
      aria-current={activeSection === id ? 'page' : undefined}
      className="sidebar-link"
    >
      <Icon aria-hidden="true" />
      <span>{label}</span>
      {id === 'followups' && openCount > 0 && (
        <span className="sidebar-count" aria-label={`${openCount} open`}>{openCount}</span>
      )}
    </WorkspaceLink>
  );

  return (
    <aside className={`workspace-sidebar${onCloseMenu ? ' sidebar-drawer' : ''}`}>
      <div className="sidebar-header">
        <WorkspaceLink section="overview" onNavigate={onSelectSection} className="sidebar-brand">
          <span className="brand-mark"><Layers3 aria-hidden="true" /></span>
          <span>Specwright</span>
        </WorkspaceLink>
        {onCloseMenu && (
          <button type="button" className="button-icon sidebar-close" onClick={onCloseMenu} aria-label="Close workspace menu">
            <X aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="sidebar-project">
        <label className="sidebar-label" htmlFor={projectSelectId}>Active project</label>
        <div className="sidebar-project-row">
          <div className="project-switcher">
            <div className="project-switcher-icon"><ProjectIcon aria-hidden="true" /></div>
            <div className="project-switcher-caption" aria-hidden="true">
              <strong>{project.title || 'Untitled project'}</strong>
              <span>{isExample ? 'Example project' : project.organization || project.stage}</span>
            </div>
            <ChevronDown className="project-switcher-chevron" aria-hidden="true" />
            <select id={projectSelectId} value={project.id} onChange={(event) => onSelectProject(event.target.value)}>
              {projects.map(({ project: item }) => (
                <option key={item.id} value={item.id}>{item.title || 'Untitled project'}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <nav aria-label="Project navigation" className="sidebar-nav">
        {renderLink(OVERVIEW_LINK)}
        {NAV_GROUPS.map((group) => (
          <div key={group.label} className="sidebar-group">
            <p className="sidebar-label">{group.label}</p>
            {group.sections.map(renderLink)}
          </div>
        ))}
      </nav>

      <div className="sidebar-account">
        {!authReady ? (
          <p className="sidebar-account-note">Checking sign-in status…</p>
        ) : user ? (
          <>
            <p className="sidebar-account-note" title={user.displayName || user.email || ''}>
              {user.displayName || user.email || 'Google account'}
            </p>
            <button type="button" className="sidebar-account-button" onClick={onSignOut}>
              <LogOut aria-hidden="true" /> Sign out
            </button>
          </>
        ) : (
          <>
            <button type="button" className="sidebar-account-button" onClick={onSignIn}>
              <LogIn aria-hidden="true" /> Sign in with Google
            </button>
            <p className="sidebar-account-note">Sign in to sync across devices.</p>
          </>
        )}
        {authError && <p className="sidebar-auth-error" role="alert">{authError}</p>}
      </div>
    </aside>
  );
}
