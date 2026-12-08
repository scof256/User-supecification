'use client';

import Image from 'next/image';
import { ArrowRight, BookOpen, Check, ChevronRight, CircleHelp, FileCheck2, FileText, MessagesSquare } from 'lucide-react';
import { calculateEvidenceTestability, calculateTopicCoverage } from '@/lib/spec-metrics';
import type { ProjectBundle, WorkspaceSection } from '@/lib/types';
import { PROJECT_STEPS } from '@/lib/workspace-navigation';
import { WorkspaceLink } from './WorkspaceLink';

interface ProjectOverviewProps {
  bundle: ProjectBundle;
  isExample: boolean;
  onNavigate: (section: WorkspaceSection) => void;
  onRemoveProject?: () => void;
}

const stepDescriptions = {
  intake: 'Agree on the problem, users, and scope.',
  interview: 'Ask guided questions and capture answers.',
  workflows: 'Map how people work and who can do what.',
  requirements: 'Write what the system must do and how to test it.',
  followups: 'Track unanswered questions and decisions.',
  specification: 'Review the document with your client.',
  handoff: 'Get the delivery team ready to start.',
};

const nextAction: Record<keyof typeof stepDescriptions, string> = {
  intake: 'Complete project brief',
  interview: 'Continue interview',
  workflows: 'Map a workflow',
  requirements: 'Add requirements',
  followups: 'Review open questions',
  specification: 'Review specification',
  handoff: 'Open handoff',
};

const shortDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

export function ProjectOverview({ bundle, isExample, onNavigate, onRemoveProject }: ProjectOverviewProps) {
  const { project, workflows, requirements, revisions } = bundle;
  const coverage = calculateTopicCoverage(bundle);
  const testability = calculateEvidenceTestability(bundle);
  const openQuestions = bundle.followUps.filter(({ status }) => status === 'Open');
  const briefReady = [project.title, project.problemStatement, project.expectedOutcome, project.firstReleaseScope, project.userGroups]
    .every((field) => field.trim());
  const handoffComplete = project.stage === 'Handoff Complete';

  let nextStep: keyof typeof stepDescriptions = 'handoff';
  if (!briefReady) nextStep = 'intake';
  else if (coverage.resolved < coverage.total) nextStep = 'interview';
  else if (!workflows.length) nextStep = 'workflows';
  else if (!requirements.length) nextStep = 'requirements';
  else if (openQuestions.length) nextStep = 'followups';
  else if (!revisions.length) nextStep = 'specification';

  const statuses = {
    intake: briefReady ? 'Ready' : 'To do',
    interview: `${coverage.resolved} of ${coverage.total} covered`,
    workflows: workflows.length ? `${workflows.length} mapped` : 'To do',
    requirements: requirements.length ? `${requirements.length} recorded` : 'To do',
    followups: openQuestions.length ? `${openQuestions.length} open` : 'None open',
    specification: revisions.length ? 'Approval recorded' : 'Draft',
    handoff: handoffComplete ? 'Complete' : 'Pending',
  };
  const stats = [
    {
      label: 'Interview coverage',
      value: coverage.resolved,
      total: coverage.total,
      detail: 'Topics covered',
      tone: 'violet',
      icon: MessagesSquare,
      section: 'interview',
    },
    {
      label: 'Testable must-haves',
      value: testability.passing,
      total: testability.totalConfirmedMust,
      detail: 'With tests and sources',
      tone: 'green',
      icon: FileCheck2,
      section: 'requirements',
    },
    {
      label: 'Open follow‑ups',
      value: openQuestions.length,
      detail: openQuestions.length ? 'Waiting for an answer' : 'Everything is up to date',
      tone: 'amber',
      icon: CircleHelp,
      section: 'followups',
    },
  ] as const;

  return (
    <div className="project-overview">
      <div className="workspace-heading">
        <h1>Project overview</h1>
        <p>See your progress and pick up where you left off.</p>
      </div>

      <section className="project-hero" aria-labelledby="project-name">
        <div className="project-hero-copy">
          <span className="hero-badge">
            {isExample ? <BookOpen aria-hidden="true" /> : <span className="hero-stage-dot" />}
            {isExample ? 'Example project' : project.stage}
          </span>
          <h2 id="project-name">{project.title || 'Untitled project'}</h2>
          <p>
            {isExample
              ? 'Explore a worked example, from the first client questions to a specification you can share.'
              : project.problemStatement || 'Start with the client’s goals, who will use the app, and what the first version needs to do.'}
          </p>
          <div className="hero-actions">
            <WorkspaceLink section={nextStep} onNavigate={onNavigate} className="button-primary">
              {nextAction[nextStep]} <ArrowRight aria-hidden="true" />
            </WorkspaceLink>
            {nextStep !== 'specification' && (
              <WorkspaceLink section="specification" onNavigate={onNavigate} className="button-secondary">
                <FileText aria-hidden="true" /> View specification
              </WorkspaceLink>
            )}
          </div>
        </div>
        <div className="project-hero-art" aria-hidden="true">
          <Image
            src="/images/discovery-workspace.webp"
            alt=""
            width={840}
            height={560}
            priority
            sizes="(min-width: 1000px) 424px, (min-width: 640px) 30vw, 1px"
          />
        </div>
      </section>

      <div className="overview-stats" aria-label="Project progress">
        {stats.map(({ label, value, detail, tone, icon: Icon, section, ...fraction }) => (
          <WorkspaceLink key={label} section={section} onNavigate={onNavigate} className="overview-stat surface">
            <span className="stat-topline">
              <span className={`overview-icon icon-${tone}`}><Icon aria-hidden="true" /></span>
              <span>{label}</span>
              <ChevronRight className="stat-arrow" aria-hidden="true" />
            </span>
            <span className="stat-total">
              {value}{'total' in fraction && fraction.total > 0 && <small>/{fraction.total}</small>}
            </span>
            <span className="stat-detail">{detail}</span>
          </WorkspaceLink>
        ))}
      </div>

      <div className="overview-columns">
        <section className="overview-panel surface" aria-labelledby="checklist-title">
          <div className="panel-heading">
            <h2 id="checklist-title">Project checklist</h2>
            <p>Follow these steps from the first conversation to handoff.</p>
          </div>
          <ol className="checklist">
            {PROJECT_STEPS.map(({ id, label, icon: Icon }) => {
              if (id === 'overview') return null;
              const done = (id === 'intake' && briefReady) ||
                (id === 'interview' && coverage.resolved === coverage.total) ||
                (id === 'handoff' && handoffComplete);
              const isNext = id === nextStep && !done;

              return (
                <li key={id}>
                  <WorkspaceLink section={id} onNavigate={onNavigate} className="checklist-link">
                    <span className={`overview-icon ${done ? 'icon-green' : isNext ? 'icon-violet' : 'icon-neutral'}`}>
                      {done ? <Check aria-hidden="true" /> : <Icon aria-hidden="true" />}
                    </span>
                    <span className="checklist-copy">
                      <strong>{label}</strong>
                      <span>{stepDescriptions[id]}</span>
                    </span>
                    <span className={`step-status${isNext ? ' step-status-next' : ''}`}>
                      {isNext ? 'Up next' : statuses[id]}
                    </span>
                    <ChevronRight className="row-arrow" aria-hidden="true" />
                  </WorkspaceLink>
                </li>
              );
            })}
          </ol>
        </section>

        <div className="overview-rail">
          <section className="overview-panel surface" aria-labelledby="questions-title">
            <div className="panel-heading panel-heading-inline">
              <span className="overview-icon icon-amber"><CircleHelp aria-hidden="true" /></span>
              <h2 id="questions-title">Open questions</h2>
              <span className="panel-count">{openQuestions.length}</span>
            </div>
            {openQuestions.length ? (
              <ul className="overview-questions">
                {openQuestions.slice(0, 2).map((item) => {
                  const date = new Date(item.targetDate);
                  return (
                    <li key={item.id} className="overview-question">
                      <div className="question-meta">
                        <span>{item.code}</span>
                        {!Number.isNaN(date.valueOf()) && <time dateTime={item.targetDate}>Due {shortDate.format(date)}</time>}
                      </div>
                      <p>{item.question || 'Untitled follow-up'}</p>
                      {item.owner && <span className="question-owner">{item.owner}</span>}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="panel-empty">Record anything that needs an answer before the team can move forward.</p>
            )}
            <WorkspaceLink section="followups" onNavigate={onNavigate} className="panel-link">
              {openQuestions.length ? 'Review follow-ups' : 'Log a question'} <ArrowRight aria-hidden="true" />
            </WorkspaceLink>
          </section>

          <section className="overview-panel surface" aria-labelledby="details-title">
            <div className="panel-heading">
              <h2 id="details-title">Project details</h2>
            </div>
            <dl className="project-details">
              <div><dt>Client</dt><dd>{project.organization || 'To be added'}</dd></div>
              <div><dt>Stage</dt><dd>{project.stage}</dd></div>
              <div><dt>Revision</dt><dd>{project.activeRevision}</dd></div>
            </dl>
            <WorkspaceLink section="intake" onNavigate={onNavigate} className="panel-link">
              Edit project brief <ArrowRight aria-hidden="true" />
            </WorkspaceLink>
            {onRemoveProject && (
              <button type="button" className="project-remove" onClick={onRemoveProject}>
                Remove from this browser
              </button>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
