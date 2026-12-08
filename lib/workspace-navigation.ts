import {
  CircleHelp,
  ClipboardList,
  FileCheck2,
  FileText,
  LayoutGrid,
  MessagesSquare,
  Send,
  Workflow,
  type LucideIcon,
} from 'lucide-react';
import type { WorkspaceSection } from './types';

interface SectionLink {
  id: WorkspaceSection;
  label: string;
  icon: LucideIcon;
}

export const OVERVIEW_LINK: SectionLink = { id: 'overview', label: 'Overview', icon: LayoutGrid };

export const NAV_GROUPS: { label: string; sections: SectionLink[] }[] = [
  {
    label: 'Discover',
    sections: [
      { id: 'intake', label: 'Project brief', icon: ClipboardList },
      { id: 'interview', label: 'Client interview', icon: MessagesSquare },
      { id: 'workflows', label: 'Workflows & access', icon: Workflow },
    ],
  },
  {
    label: 'Define & deliver',
    sections: [
      { id: 'requirements', label: 'Requirements', icon: FileCheck2 },
      { id: 'followups', label: 'Questions & decisions', icon: CircleHelp },
      { id: 'specification', label: 'Specification', icon: FileText },
      { id: 'handoff', label: 'Handoff', icon: Send },
    ],
  },
];

export const PROJECT_STEPS = NAV_GROUPS.flatMap((group) => group.sections);

export function sectionFromUrl(search: string): WorkspaceSection {
  const sectionId = new URLSearchParams(search).get('section');
  return PROJECT_STEPS.find(({ id }) => id === sectionId)?.id ?? 'overview';
}

export function sectionLabel(section: WorkspaceSection) {
  return PROJECT_STEPS.find(({ id }) => id === section)?.label ?? OVERVIEW_LINK.label;
}
