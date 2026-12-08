'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { DEMO_PROJECTS } from '@/lib/playbook-data';
import { PROJECT_STEPS, sectionFromUrl } from '@/lib/workspace-navigation';
import {
  deleteSubcollectionDoc,
  fetchUserProjects,
  saveProjectBundleToFirestore,
  updateProjectRootFields,
  upsertSubcollectionDoc,
} from '@/lib/firestore-sync';
import type {
  AccessRule,
  ApprovedRevision,
  ChangeRequest,
  FollowUpItem,
  InterviewRecord,
  ProjectBundle,
  RequirementRecord,
  SpecProject,
  TopicResponse,
  WorkflowRecord,
  WorkspaceSection,
} from '@/lib/types';
import { useFirebaseAuth } from './FirebaseProvider';
import { TopNavBar } from './TopNavBar';
import { WorkspaceSidebar } from './WorkspaceSidebar';
import { NewProjectModal } from './NewProjectModal';
import { IntakeView } from './IntakeView';
import { InterviewView } from './InterviewView';
import { WorkflowsView } from './WorkflowsView';
import { RequirementsView } from './RequirementsView';
import { FollowUpLogView } from './FollowUpLogView';
import { SpecificationView } from './SpecificationView';
import { HandoffPilotView } from './HandoffPilotView';
import { ProjectOverview } from './ProjectOverview';
import { WorkspaceLink } from './WorkspaceLink';

const STORAGE_KEY = 'specwright_projects_v1';
const ACTIVE_PROJECT_KEY = 'specwright_active_project_v1';

export function SpecwrightWorkspace() {
  const { user, authReady, authError, signInWithGoogle, signOutUser } = useFirebaseAuth();

  const [projects, setProjects] = useState<ProjectBundle[]>(DEMO_PROJECTS);
  const [activeProjectId, setActiveProjectId] = useState<string>(DEMO_PROJECTS[0].project.id);
  const [activeSection, setActiveSection] = useState<WorkspaceSection>('overview');
  const [isNewProjectOpen, setIsNewProjectOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [localSaveStatus, setLocalSaveStatus] = useState<'loading' | 'saved' | 'unavailable'>('loading');
  const [syncStatus, setSyncStatus] = useState<'local' | 'syncing' | 'synced'>('local');

  const mainRef = useRef<HTMLElement>(null);
  const menuRef = useRef<HTMLDialogElement>(null);
  const focusMain = useRef(false);
  const cloudInitializedUid = useRef<string | null>(null);
  const rootSaveTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const subSaveTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  // Hydrate from localStorage + optional ?section= query param
  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (cancelled) return;
      setActiveSection(sectionFromUrl(window.location.search));
      try {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as ProjectBundle[];
          if (Array.isArray(parsed) && parsed.length > 0) {
            setProjects(parsed);
            const savedActive = window.localStorage.getItem(ACTIVE_PROJECT_KEY);
            if (savedActive && parsed.some((p) => p.project.id === savedActive)) {
              setActiveProjectId(savedActive);
            } else {
              setActiveProjectId(parsed[0].project.id);
            }
          }
        }
      } catch {
        // Fall back to deterministic seed projects
      } finally {
        if (!cancelled) {
          setHydrated(true);
        }
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Persist locally whenever projects change after hydration
  useEffect(() => {
    if (!hydrated) return;
    queueMicrotask(() => {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
        window.localStorage.setItem(ACTIVE_PROJECT_KEY, activeProjectId);
        setLocalSaveStatus('saved');
      } catch {
        setLocalSaveStatus('unavailable');
      }
    });
  }, [projects, activeProjectId, hydrated]);

  useEffect(() => {
    const restoreSection = () => {
      menuRef.current?.close();
      focusMain.current = true;
      setActiveSection(sectionFromUrl(window.location.search));
    };
    const desktop = window.matchMedia('(min-width: 1024px)');
    const closeDesktopMenu = () => {
      if (desktop.matches) menuRef.current?.close();
    };
    window.addEventListener('popstate', restoreSection);
    desktop.addEventListener('change', closeDesktopMenu);
    return () => {
      window.removeEventListener('popstate', restoreSection);
      desktop.removeEventListener('change', closeDesktopMenu);
    };
  }, []);

  useEffect(() => {
    if (!focusMain.current) return;
    focusMain.current = false;
    mainRef.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [activeSection, activeProjectId]);

  const navigateToSection = (section: WorkspaceSection) => {
    if (section === activeSection) return;
    const url = new URL(window.location.href);
    if (section === 'overview') url.searchParams.delete('section');
    else url.searchParams.set('section', section);
    url.hash = '';
    window.history.pushState(null, '', url);
    focusMain.current = true;
    setActiveSection(section);
  };

  // Sync with Firestore once when user signs in
  useEffect(() => {
    if (!authReady || !user) {
      cloudInitializedUid.current = null;
      return;
    }
    if (cloudInitializedUid.current === user.uid) return;
    cloudInitializedUid.current = user.uid;

    const uid = user.uid;
    let cancelled = false;

    Promise.resolve()
      .then(() => {
        if (cancelled) return [];
        setSyncStatus('syncing');
        return fetchUserProjects(uid);
      })
      .then(async (cloudProjects) => {
        if (cancelled) return;
        if (cloudProjects.length > 0) {
          setProjects(cloudProjects);
          setActiveProjectId(cloudProjects[0].project.id);
          setSyncStatus('synced');
        } else {
          // Seed current local workspace projects into user's Firestore account once
          for (const b of projects) {
            await saveProjectBundleToFirestore(uid, b);
          }
          if (!cancelled) setSyncStatus('synced');
        }
      })
      .catch(() => {
        if (!cancelled) setSyncStatus('local');
      });

    return () => {
      cancelled = true;
    };
    // Intentionally depend only on authReady and user?.uid to avoid re-seeding loops
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, user?.uid]);

  const effectiveSyncStatus: 'local' | 'syncing' | 'synced' =
    !authReady || !user ? 'local' : syncStatus;

  const activeBundle =
    projects.find((p) => p.project.id === activeProjectId) ?? projects[0];

  const scheduleProjectRootSync = useCallback(
    (project: SpecProject, group: 'intake' | 'handoff' | 'pilot') => {
      if (!user) return;
      const key = `${project.id}:${group}`;
      if (rootSaveTimers.current[key]) clearTimeout(rootSaveTimers.current[key]);
      setSyncStatus('syncing');
      rootSaveTimers.current[key] = setTimeout(() => {
        void updateProjectRootFields(user.uid, project, group)
          .then(() => setSyncStatus('synced'))
          .catch(() => setSyncStatus('local'));
      }, 1000);
    },
    [user],
  );

  const scheduleSubDocSync = useCallback(
    (
      projectId: string,
      sub:
        | 'topics'
        | 'interviews'
        | 'workflows'
        | 'accessRules'
        | 'requirements'
        | 'followUps'
        | 'changes',
      docId: string,
      payload: Record<string, unknown>,
      isCreate: boolean,
    ) => {
      if (!user) return;
      const key = `${projectId}:${sub}:${docId}`;
      if (subSaveTimers.current[key]) clearTimeout(subSaveTimers.current[key]);
      setSyncStatus('syncing');
      subSaveTimers.current[key] = setTimeout(() => {
        void upsertSubcollectionDoc(user.uid, projectId, sub, docId, payload, isCreate)
          .then(() => setSyncStatus('synced'))
          .catch(() => setSyncStatus('local'));
      }, 800);
    },
    [user],
  );

  const updateActiveBundle = (updater: (prev: ProjectBundle) => ProjectBundle) => {
    setProjects((prev) =>
      prev.map((item) => (item.project.id === activeBundle.project.id ? updater(item) : item)),
    );
  };

  const handleUpdateProject = (
    patch: Partial<SpecProject>,
    group: 'intake' | 'handoff' | 'pilot' = 'intake',
  ) => {
    const updatedProject: SpecProject = {
      ...activeBundle.project,
      ...patch,
      updatedAtIso: new Date().toISOString(),
    };
    updateActiveBundle((b) => ({ ...b, project: updatedProject }));
    scheduleProjectRootSync(updatedProject, group);
  };

  const handleToggleBranch = (branchId: string) => {
    const exists = activeBundle.project.triggeredBranches.includes(branchId);
    const nextBranches = exists
      ? activeBundle.project.triggeredBranches.filter((id) => id !== branchId)
      : [...activeBundle.project.triggeredBranches, branchId];
    handleUpdateProject({ triggeredBranches: nextBranches }, 'intake');
  };

  const handleUpsertTopic = (response: TopicResponse) => {
    const exists = activeBundle.topics.some((t) => t.topicId === response.topicId);
    updateActiveBundle((b) => ({
      ...b,
      topics: exists
        ? b.topics.map((t) => (t.topicId === response.topicId ? response : t))
        : [...b.topics, response],
    }));
    scheduleSubDocSync(
      activeBundle.project.id,
      'topics',
      response.id,
      {
        topicId: response.topicId,
        status: response.status,
        answer: response.answer,
        sourceRef: response.sourceRef,
        reasonIfInapplicable: response.reasonIfInapplicable,
        confirmedBy: response.confirmedBy,
      },
      !exists,
    );
  };

  const handleAddInterview = (record: InterviewRecord) => {
    updateActiveBundle((b) => ({ ...b, interviews: [...b.interviews, record] }));
    if (user) {
      void upsertSubcollectionDoc(
        user.uid,
        activeBundle.project.id,
        'interviews',
        record.id,
        {
          code: record.code,
          date: record.date,
          participants: record.participants,
          workflowDiscussed: record.workflowDiscussed,
          evidenceReviewed: record.evidenceReviewed,
          confirmedFacts: record.confirmedFacts,
          questionsConflicts: record.questionsConflicts,
          correctionsNext: record.correctionsNext,
        },
        true,
      );
    }
  };

  const handleUpdateInterview = (record: InterviewRecord) => {
    updateActiveBundle((b) => ({
      ...b,
      interviews: b.interviews.map((i) => (i.id === record.id ? record : i)),
    }));
    scheduleSubDocSync(
      activeBundle.project.id,
      'interviews',
      record.id,
      {
        date: record.date,
        participants: record.participants,
        workflowDiscussed: record.workflowDiscussed,
        evidenceReviewed: record.evidenceReviewed,
        confirmedFacts: record.confirmedFacts,
        questionsConflicts: record.questionsConflicts,
        correctionsNext: record.correctionsNext,
      },
      false,
    );
  };

  const handleDeleteInterview = (id: string) => {
    updateActiveBundle((b) => ({
      ...b,
      interviews: b.interviews.filter((i) => i.id !== id),
    }));
    if (user) void deleteSubcollectionDoc(activeBundle.project.id, 'interviews', id);
  };

  const handleAddWorkflow = (wf: WorkflowRecord) => {
    updateActiveBundle((b) => ({ ...b, workflows: [...b.workflows, wf] }));
    if (user) {
      void upsertSubcollectionDoc(
        user.uid,
        activeBundle.project.id,
        'workflows',
        wf.id,
        {
          code: wf.code,
          name: wf.name,
          owner: wf.owner,
          trigger: wf.trigger,
          actorsAndSystems: wf.actorsAndSystems,
          steps: wf.steps,
          statuses: wf.statuses,
          failurePaths: wf.failurePaths,
          recovery: wf.recovery,
          outcome: wf.outcome,
        },
        true,
      );
    }
  };

  const handleUpdateWorkflow = (wf: WorkflowRecord) => {
    updateActiveBundle((b) => ({
      ...b,
      workflows: b.workflows.map((w) => (w.id === wf.id ? wf : w)),
    }));
    scheduleSubDocSync(
      activeBundle.project.id,
      'workflows',
      wf.id,
      {
        name: wf.name,
        owner: wf.owner,
        trigger: wf.trigger,
        actorsAndSystems: wf.actorsAndSystems,
        steps: wf.steps,
        statuses: wf.statuses,
        failurePaths: wf.failurePaths,
        recovery: wf.recovery,
        outcome: wf.outcome,
      },
      false,
    );
  };

  const handleDeleteWorkflow = (id: string) => {
    updateActiveBundle((b) => ({
      ...b,
      workflows: b.workflows.filter((w) => w.id !== id),
    }));
    if (user) void deleteSubcollectionDoc(activeBundle.project.id, 'workflows', id);
  };

  const handleAddAccessRule = (rule: AccessRule) => {
    updateActiveBundle((b) => ({ ...b, accessRules: [...b.accessRules, rule] }));
    if (user) {
      void upsertSubcollectionDoc(
        user.uid,
        activeBundle.project.id,
        'accessRules',
        rule.id,
        {
          role: rule.role,
          recordArea: rule.recordArea,
          allowedActions: rule.allowedActions,
          conditions: rule.conditions,
        },
        true,
      );
    }
  };

  const handleUpdateAccessRule = (rule: AccessRule) => {
    updateActiveBundle((b) => ({
      ...b,
      accessRules: b.accessRules.map((a) => (a.id === rule.id ? rule : a)),
    }));
    scheduleSubDocSync(
      activeBundle.project.id,
      'accessRules',
      rule.id,
      {
        role: rule.role,
        recordArea: rule.recordArea,
        allowedActions: rule.allowedActions,
        conditions: rule.conditions,
      },
      false,
    );
  };

  const handleDeleteAccessRule = (id: string) => {
    updateActiveBundle((b) => ({
      ...b,
      accessRules: b.accessRules.filter((a) => a.id !== id),
    }));
    if (user) void deleteSubcollectionDoc(activeBundle.project.id, 'accessRules', id);
  };

  const handleAddRequirement = (req: RequirementRecord) => {
    updateActiveBundle((b) => ({ ...b, requirements: [...b.requirements, req] }));
    if (user) {
      void upsertSubcollectionDoc(
        user.uid,
        activeBundle.project.id,
        'requirements',
        req.id,
        {
          code: req.code,
          title: req.title,
          linkedWorkflowCode: req.linkedWorkflowCode,
          statement: req.statement,
          priority: req.priority,
          releaseTarget: req.releaseTarget,
          status: req.status,
          sourceRef: req.sourceRef,
          sourceDate: req.sourceDate,
          confirmingPerson: req.confirmingPerson,
          acceptanceCriteria: req.acceptanceCriteria,
          exceptionNotes: req.exceptionNotes,
          linkedFollowUpCode: req.linkedFollowUpCode,
        },
        true,
      );
    }
  };

  const handleUpdateRequirement = (req: RequirementRecord) => {
    updateActiveBundle((b) => ({
      ...b,
      requirements: b.requirements.map((r) => (r.id === req.id ? req : r)),
    }));
    scheduleSubDocSync(
      activeBundle.project.id,
      'requirements',
      req.id,
      {
        title: req.title,
        linkedWorkflowCode: req.linkedWorkflowCode,
        statement: req.statement,
        priority: req.priority,
        releaseTarget: req.releaseTarget,
        status: req.status,
        sourceRef: req.sourceRef,
        sourceDate: req.sourceDate,
        confirmingPerson: req.confirmingPerson,
        acceptanceCriteria: req.acceptanceCriteria,
        exceptionNotes: req.exceptionNotes,
        linkedFollowUpCode: req.linkedFollowUpCode,
      },
      false,
    );
  };

  const handleDeleteRequirement = (id: string) => {
    updateActiveBundle((b) => ({
      ...b,
      requirements: b.requirements.filter((r) => r.id !== id),
    }));
    if (user) void deleteSubcollectionDoc(activeBundle.project.id, 'requirements', id);
  };

  const handleAddFollowUp = (item: FollowUpItem) => {
    updateActiveBundle((b) => ({ ...b, followUps: [...b.followUps, item] }));
    if (user) {
      void upsertSubcollectionDoc(
        user.uid,
        activeBundle.project.id,
        'followUps',
        item.id,
        {
          code: item.code,
          kind: item.kind,
          linkedCode: item.linkedCode,
          question: item.question,
          owner: item.owner,
          targetDate: item.targetDate,
          status: item.status,
          answer: item.answer,
          evidence: item.evidence,
        },
        true,
      );
    }
  };

  const handleUpdateFollowUp = (item: FollowUpItem) => {
    updateActiveBundle((b) => ({
      ...b,
      followUps: b.followUps.map((f) => (f.id === item.id ? item : f)),
    }));
    scheduleSubDocSync(
      activeBundle.project.id,
      'followUps',
      item.id,
      {
        kind: item.kind,
        linkedCode: item.linkedCode,
        question: item.question,
        owner: item.owner,
        targetDate: item.targetDate,
        status: item.status,
        answer: item.answer,
        evidence: item.evidence,
      },
      false,
    );
  };

  const handleDeleteFollowUp = (id: string) => {
    updateActiveBundle((b) => ({
      ...b,
      followUps: b.followUps.filter((f) => f.id !== id),
    }));
    if (user) void deleteSubcollectionDoc(activeBundle.project.id, 'followUps', id);
  };

  const handleAddChangeRequest = (ch: ChangeRequest) => {
    updateActiveBundle((b) => ({ ...b, changes: [...b.changes, ch] }));
    if (user) {
      void upsertSubcollectionDoc(
        user.uid,
        activeBundle.project.id,
        'changes',
        ch.id,
        {
          requestReason: ch.requestReason,
          affectedRequirements: ch.affectedRequirements,
          impact: ch.impact,
          decision: ch.decision,
          approver: ch.approver,
          resultingRevision: ch.resultingRevision,
        },
        true,
      );
    }
  };

  const handleUpdateChangeRequest = (ch: ChangeRequest) => {
    updateActiveBundle((b) => ({
      ...b,
      changes: b.changes.map((c) => (c.id === ch.id ? ch : c)),
    }));
    scheduleSubDocSync(
      activeBundle.project.id,
      'changes',
      ch.id,
      {
        affectedRequirements: ch.affectedRequirements,
        impact: ch.impact,
        decision: ch.decision,
        approver: ch.approver,
        resultingRevision: ch.resultingRevision,
      },
      false,
    );
  };

  const handleDeleteChangeRequest = (id: string) => {
    updateActiveBundle((b) => ({
      ...b,
      changes: b.changes.filter((c) => c.id !== id),
    }));
    if (user) void deleteSubcollectionDoc(activeBundle.project.id, 'changes', id);
  };

  const handleApproveRevision = (revision: ApprovedRevision) => {
    const nextProject: SpecProject = {
      ...activeBundle.project,
      activeRevision: revision.version,
      stage: 'Approved',
      updatedAtIso: new Date().toISOString(),
    };
    updateActiveBundle((b) => ({
      ...b,
      project: nextProject,
      revisions: [...b.revisions, revision],
    }));
    if (user) {
      void upsertSubcollectionDoc(
        user.uid,
        activeBundle.project.id,
        'revisions',
        revision.id,
        {
          version: revision.version,
          approverName: revision.approverName,
          approverRole: revision.approverRole,
          approvedDate: revision.approvedDate,
          approvalEvidence: revision.approvalEvidence,
          deferrals: revision.deferrals,
          effectiveScope: revision.effectiveScope,
          markdownSnapshot: revision.markdownSnapshot,
        },
        true,
      );
      void updateProjectRootFields(user.uid, nextProject, 'intake');
    }
  };

  const handleCreateProject = (newBundle: ProjectBundle) => {
    setProjects((prev) => [newBundle, ...prev]);
    setActiveProjectId(newBundle.project.id);
    focusMain.current = true;
    navigateToSection('intake');
    if (user) {
      setSyncStatus('syncing');
      void saveProjectBundleToFirestore(user.uid, newBundle)
        .then(() => setSyncStatus('synced'))
        .catch(() => setSyncStatus('local'));
    }
  };

  const selectProject = (projectId: string) => {
    focusMain.current = true;
    setActiveProjectId(projectId);
    navigateToSection('overview');
  };

  const handleDeleteProject = (projectId: string) => {
    if (projects.length <= 1) return;
    const removed = projects.find(({ project }) => project.id === projectId);
    if (!removed || !window.confirm(`Remove “${removed.project.title || 'Untitled project'}” from this browser?`)) return;
    const remaining = projects.filter(({ project }) => project.id !== projectId);
    setProjects(remaining);
    if (activeProjectId === projectId) selectProject(remaining[0].project.id);
  };

  const openMenu = () => {
    if (!menuRef.current?.open) menuRef.current?.showModal();
    setMenuOpen(true);
  };

  const closeMenu = () => menuRef.current?.close();
  const isExample = DEMO_PROJECTS.some(({ project }) => project.id === activeBundle.project.id);
  const sidebarProps = {
    projects,
    activeBundle,
    activeSection,
    onSelectProject: selectProject,
    onSelectSection: navigateToSection,
    isExample,
    user,
    authReady,
    authError,
    onSignIn: signInWithGoogle,
    onSignOut: signOutUser,
  };

  const stepIndex = PROJECT_STEPS.findIndex(({ id }) => id === activeSection);
  const previousStep = PROJECT_STEPS[stepIndex - 1];
  const nextStep = PROJECT_STEPS[stepIndex + 1];

  return (
    <div className="workspace-shell">
      <a className="skip-to-content" href="#workspace">Skip to workspace</a>
      <WorkspaceSidebar {...sidebarProps} />

      <div className="workspace-body">
        <TopNavBar
          activeSection={activeSection}
          onSelectSection={navigateToSection}
          onOpenMenu={openMenu}
          menuOpen={menuOpen}
          onOpenNewProject={() => setIsNewProjectOpen(true)}
          syncStatus={effectiveSyncStatus}
          localSaveStatus={localSaveStatus}
        />

        <main ref={mainRef} id="workspace" tabIndex={-1} className="workspace-main">
          <div
            key={`${activeBundle.project.id}:${activeSection}`}
            className={activeSection === 'overview' ? 'workspace-content' : 'workspace-content workspace-detail'}
          >
            {activeSection === 'overview' && (
              <ProjectOverview
                bundle={activeBundle}
                isExample={isExample}
                onNavigate={navigateToSection}
                onRemoveProject={projects.length > 1 ? () => handleDeleteProject(activeBundle.project.id) : undefined}
              />
            )}
            {activeSection === 'intake' && (
              <IntakeView
                project={activeBundle.project}
                onUpdateProject={(patch) => handleUpdateProject(patch, 'intake')}
                onContinueToInterview={() => navigateToSection('interview')}
              />
            )}
            {activeSection === 'interview' && (
              <InterviewView
                bundle={activeBundle}
                onToggleBranch={handleToggleBranch}
                onUpsertTopic={handleUpsertTopic}
                onAddInterview={handleAddInterview}
                onUpdateInterview={handleUpdateInterview}
                onDeleteInterview={handleDeleteInterview}
              />
            )}
            {activeSection === 'workflows' && (
              <WorkflowsView
                bundle={activeBundle}
                onAddWorkflow={handleAddWorkflow}
                onUpdateWorkflow={handleUpdateWorkflow}
                onDeleteWorkflow={handleDeleteWorkflow}
                onAddAccessRule={handleAddAccessRule}
                onUpdateAccessRule={handleUpdateAccessRule}
                onDeleteAccessRule={handleDeleteAccessRule}
              />
            )}
            {activeSection === 'requirements' && (
              <RequirementsView
                bundle={activeBundle}
                onAddRequirement={handleAddRequirement}
                onUpdateRequirement={handleUpdateRequirement}
                onDeleteRequirement={handleDeleteRequirement}
              />
            )}
            {activeSection === 'followups' && (
              <FollowUpLogView
                bundle={activeBundle}
                onAddFollowUp={handleAddFollowUp}
                onUpdateFollowUp={handleUpdateFollowUp}
                onDeleteFollowUp={handleDeleteFollowUp}
                onAddChangeRequest={handleAddChangeRequest}
                onUpdateChangeRequest={handleUpdateChangeRequest}
                onDeleteChangeRequest={handleDeleteChangeRequest}
              />
            )}
            {activeSection === 'specification' && (
              <SpecificationView
                bundle={activeBundle}
                onApproveRevision={handleApproveRevision}
              />
            )}
            {activeSection === 'handoff' && (
              <HandoffPilotView
                bundle={activeBundle}
                allProjects={projects}
                onUpdateProject={handleUpdateProject}
              />
            )}
            {stepIndex > 0 && (
              <nav className="step-footer no-print" aria-label="Adjacent project steps">
                {previousStep && (
                  <WorkspaceLink section={previousStep.id} onNavigate={navigateToSection} className="button-secondary">
                    <ArrowLeft aria-hidden="true" /> {previousStep.label}
                  </WorkspaceLink>
                )}
                {nextStep && (
                  <WorkspaceLink section={nextStep.id} onNavigate={navigateToSection} className="button-primary">
                    {nextStep.label} <ArrowRight aria-hidden="true" />
                  </WorkspaceLink>
                )}
              </nav>
            )}
          </div>
        </main>
      </div>

      <dialog
        id="workspace-menu"
        ref={menuRef}
        className="workspace-menu"
        aria-label="Workspace menu"
        onClose={() => setMenuOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) closeMenu();
        }}
      >
        <WorkspaceSidebar
          {...sidebarProps}
          onCloseMenu={closeMenu}
          onSelectSection={(section) => {
            closeMenu();
            navigateToSection(section);
          }}
          onSelectProject={(projectId) => {
            closeMenu();
            selectProject(projectId);
          }}
        />
      </dialog>

      <NewProjectModal
        isOpen={isNewProjectOpen}
        onClose={() => setIsNewProjectOpen(false)}
        onCreate={handleCreateProject}
      />
    </div>
  );
}
