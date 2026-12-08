'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronDown, FolderPlus, X } from 'lucide-react';
import type { ProjectBundle } from '@/lib/types';

interface NewProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (bundle: ProjectBundle) => void;
}

export function NewProjectModal({ isOpen, onClose, onCreate }: NewProjectModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState('');
  const [organization, setOrganization] = useState('');
  const [clientContact, setClientContact] = useState('');
  const [problemStatement, setProblemStatement] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) {
      dialog.showModal();
      titleRef.current?.focus();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!title.trim()) {
      setError('Enter a project name to continue.');
      titleRef.current?.focus();
      return;
    }

    const id = `proj-${Date.now().toString(36)}`;
    const newBundle: ProjectBundle = {
      project: {
        id,
        title: title.trim(),
        organization: organization.trim(),
        clientContact: clientContact.trim(),
        stage: 'Discovery',
        activeRevision: 'v0.1-draft',
        triggeredBranches: [],
        problemStatement: problemStatement.trim(),
        currentProcess: '',
        expectedOutcome: '',
        baselineAndTarget: '',
        firstReleaseScope: '',
        exclusions: '',
        userGroups: '',
        processOwner: clientContact.trim(),
        clientApprover: '',
        engineeringReviewer: '',
        budgetAndTiming: '',
        sampleArtifacts: '',
        operatingConstraints: '',
        launchAndTestingPlan: '',
        handoffReviewer: '',
        handoffDate: '',
        handoffStatus: 'Pending',
        handoffGaps: '',
        handoffTechDecisions: '',
        handoffChecklistDone: [],
        pilotDaysToApproval: 0,
        pilotInterviewerHours: 0,
        pilotBlockingGapsCount: 0,
        pilotNotes: '',
        updatedAtIso: new Date().toISOString(),
      },
      topics: [],
      interviews: [],
      workflows: [],
      accessRules: [],
      requirements: [],
      followUps: [],
      revisions: [],
      changes: [],
    };

    dialogRef.current?.close();
    onCreate(newBundle);
    setTitle('');
    setOrganization('');
    setClientContact('');
    setProblemStatement('');
    setError('');
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="new-project-modal-title"
      className="new-project-dialog"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) dialogRef.current?.close();
      }}
    >
      <div className="new-project-inner">
        <div className="new-project-top">
          <span className="overview-icon icon-violet"><FolderPlus aria-hidden="true" /></span>
          <button type="button" onClick={() => dialogRef.current?.close()} className="button-icon" aria-label="Close new project">
            <X aria-hidden="true" />
          </button>
        </div>
        <div className="new-project-heading">
          <h2 id="new-project-modal-title">Create a project</h2>
          <p>Give your project a name. You can fill out the rest in the project brief.</p>
        </div>
        <form onSubmit={handleSubmit} className="new-project-form">
          <div>
            <label className="form-label" htmlFor="new-proj-title">Project name</label>
            <input
              id="new-proj-title"
              ref={titleRef}
              type="text"
              value={title}
              required
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? 'project-name-error' : undefined}
              onChange={(event) => {
                setTitle(event.target.value);
                setError('');
              }}
              placeholder="e.g. Studio Booking Portal"
              className="form-field"
            />
            {error && <p id="project-name-error" role="alert" className="mt-1.5 text-sm text-red-700">{error}</p>}
          </div>
          <div>
            <label className="form-label" htmlFor="new-proj-org">Client organisation <small>Optional</small></label>
            <input
              id="new-proj-org"
              type="text"
              value={organization}
              onChange={(event) => setOrganization(event.target.value)}
              placeholder="e.g. Meridian Studio"
              className="form-field"
            />
          </div>
          <details className="new-project-optional">
            <summary>Add contact or problem details <ChevronDown aria-hidden="true" /></summary>
            <div className="space-y-3 pt-3">
              <div>
                <label className="form-label" htmlFor="new-proj-contact">Main client contact</label>
                <input id="new-proj-contact" value={clientContact} onChange={(event) => setClientContact(event.target.value)} className="form-field" />
              </div>
              <div>
                <label className="form-label" htmlFor="new-proj-problem">What problem are we solving?</label>
                <textarea id="new-proj-problem" rows={3} value={problemStatement} onChange={(event) => setProblemStatement(event.target.value)} className="form-field" />
              </div>
            </div>
          </details>
          <div className="new-project-actions">
            <button type="button" className="button-secondary" onClick={() => dialogRef.current?.close()}>Cancel</button>
            <button type="submit" className="button-primary">Create project <ArrowRight aria-hidden="true" /></button>
          </div>
        </form>
      </div>
    </dialog>
  );
}
