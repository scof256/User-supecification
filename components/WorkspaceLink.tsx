import type { ComponentProps } from 'react';
import type { WorkspaceSection } from '@/lib/types';

interface WorkspaceLinkProps extends Omit<ComponentProps<'a'>, 'href' | 'onClick'> {
  section: WorkspaceSection;
  onNavigate: (section: WorkspaceSection) => void;
}

export function WorkspaceLink({ section, onNavigate, ...props }: WorkspaceLinkProps) {
  return (
    <a
      {...props}
      href={section === 'overview' ? '/' : `?section=${section}`}
      onClick={(event) => {
        if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        onNavigate(section);
      }}
    />
  );
}
