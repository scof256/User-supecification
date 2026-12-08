'use client';

import { useState } from 'react';
import { ArrowLeft, ArrowRight, ClipboardList, Flag, Users } from 'lucide-react';
import type { ProjectStage, SpecProject } from '@/lib/types';

interface IntakeViewProps {
  project: SpecProject;
  onUpdateProject: (patch: Partial<SpecProject>) => void;
  onContinueToInterview: () => void;
}

const STAGES: ProjectStage[] = [
  'Discovery', 'Drafting', 'Client Review', 'Approved', 'Handoff Complete',
];

const PANELS = [
  {
    title: 'Project basics',
    description: 'Write down who the project is for and the problem they want to solve.',
    icon: ClipboardList,
    fields: [
      { key: 'title', id: 'title', label: 'Project title', example: 'e.g. Studio Booking Portal' },
      { key: 'organization', id: 'org', label: 'Client organisation', example: 'e.g. Meridian Studio' },
      { key: 'clientContact', id: 'contact', label: 'Main client contact', example: 'e.g. Hannah Reid, Studio Manager' },
      { key: 'problemStatement', id: 'problem', label: 'What problem are we solving?', example: 'e.g. Bookings come in by phone and email, so rooms get double-booked.', rows: 3 },
    ],
  },
  {
    title: 'Goals & scope',
    description: 'Agree on what a successful first version needs to do.',
    icon: Flag,
    fields: [
      { key: 'currentProcess', id: 'current', label: 'How does the work happen today?', example: 'Describe the current steps and tools.', rows: 3 },
      { key: 'expectedOutcome', id: 'outcome', label: 'What should improve?', example: 'e.g. Clients can find a free room and confirm a booking online.', rows: 3 },
      { key: 'baselineAndTarget', id: 'baseline', label: 'How will you measure success?', example: 'e.g. Reduce double-bookings from four a month to zero.', rows: 3 },
      { key: 'userGroups', id: 'users', label: 'Who will use it, and where?', example: 'e.g. Clients on their phones and reception staff at their desks.', rows: 3 },
      { key: 'firstReleaseScope', id: 'scope', label: 'What goes in the first release?', example: 'List the tasks people must be able to complete on launch day.', rows: 3 },
      { key: 'exclusions', id: 'exclusions', label: 'What can wait?', example: 'List work that belongs in a later release or outside the app.', rows: 3 },
    ],
  },
  {
    title: 'People & launch',
    description: 'Identify who can approve the work and what the team needs to prepare for launch.',
    icon: Users,
    fields: [
      { key: 'processOwner', id: 'process-owner', label: 'Day-to-day process owner', example: 'Who is responsible for the current process?' },
      { key: 'clientApprover', id: 'approver', label: 'Client approver', example: 'Who can sign off on the scope?' },
      { key: 'engineeringReviewer', id: 'eng-reviewer', label: 'Engineering reviewer', example: 'Who will check that the team can build this?' },
      { key: 'budgetAndTiming', id: 'budget', label: 'Budget, dates & dependencies', example: 'List the deadlines and anything the work depends on.' },
      { key: 'sampleArtifacts', id: 'artifacts', label: 'Sample files & policies', example: 'List forms, reports, screenshots, or rules the client shared.', rows: 3 },
      { key: 'operatingConstraints', id: 'operating', label: 'Devices, performance & recovery', example: 'Note any device limits, speed targets, offline needs, or recovery plans.', rows: 3 },
      { key: 'launchAndTestingPlan', id: 'launch', label: 'Launch, training & user testing', example: 'Who will test the main tasks, train users, and agree the app is ready?', rows: 3 },
    ],
  },
] as const;

export function IntakeView({ project, onUpdateProject, onContinueToInterview }: IntakeViewProps) {
  const [panelIndex, setPanelIndex] = useState(0);
  const panel = PANELS[panelIndex];

  const changePanel = (index: number) => {
    setPanelIndex(index);
    document.getElementById(`brief-step-${index}`)?.focus();
  };

  return (
    <div className="space-y-6">
      <div className="workspace-heading section-heading-actions">
        <div>
          <h1>Project brief</h1>
          <p>Agree on who the app is for, what it should do, and what comes first.</p>
        </div>
        <button type="button" className="button-secondary" onClick={onContinueToInterview}>
          Open interview <ArrowRight aria-hidden="true" />
        </button>
      </div>

      <div className="section-switcher" role="group" aria-label="Project brief sections">
        {PANELS.map(({ title, icon: StepIcon }, index) => (
          <button
            key={title}
            id={`brief-step-${index}`}
            type="button"
            aria-pressed={panelIndex === index}
            aria-controls="project-brief-fields"
            onClick={() => setPanelIndex(index)}
          >
            <StepIcon aria-hidden="true" /> {title}
          </button>
        ))}
      </div>

      <section id="project-brief-fields" className="surface brief-panel" aria-labelledby="brief-panel-heading">
        <div className="brief-panel-heading">
          <h2 id="brief-panel-heading">{panel.title}</h2>
          <p>{panel.description}</p>
        </div>
        <div className="brief-field-grid">
          {panel.fields.map((field) => {
            const id = `intake-${field.id}`;
            const value = project[field.key];
            const className = 'form-field';
            return (
              <div key={id} className={field.key === 'problemStatement' || field.key === 'launchAndTestingPlan' ? 'brief-wide-field' : undefined}>
                <label className="form-label" htmlFor={id}>{field.label}</label>
                {'rows' in field ? (
                  <textarea
                    id={id}
                    rows={field.rows}
                    placeholder={field.example}
                    value={value}
                    onChange={(event) => onUpdateProject({ [field.key]: event.target.value })}
                    className={className}
                  />
                ) : (
                  <input
                    id={id}
                    type="text"
                    placeholder={field.example}
                    value={value}
                    onChange={(event) => onUpdateProject({ [field.key]: event.target.value })}
                    className={className}
                  />
                )}
              </div>
            );
          })}
          {panelIndex === 0 && (
            <div className="brief-stage-field">
              <label className="form-label" htmlFor="intake-stage">Project stage</label>
              <select
                id="intake-stage"
                value={project.stage}
                onChange={(event) => onUpdateProject({ stage: event.target.value as ProjectStage })}
                className="form-field"
              >
                {STAGES.map((stage) => <option key={stage}>{stage}</option>)}
              </select>
            </div>
          )}
        </div>
        <div className="brief-footer">
          {panelIndex > 0 && (
            <button type="button" className="button-secondary" onClick={() => changePanel(panelIndex - 1)}>
              <ArrowLeft aria-hidden="true" /> {PANELS[panelIndex - 1].title}
            </button>
          )}
          <button
            type="button"
            className="button-primary"
            onClick={panelIndex === PANELS.length - 1 ? onContinueToInterview : () => changePanel(panelIndex + 1)}
          >
            {PANELS[panelIndex + 1]?.title ?? 'Continue to interview'} <ArrowRight aria-hidden="true" />
          </button>
        </div>
      </section>
    </div>
  );
}
