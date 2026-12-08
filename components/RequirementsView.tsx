'use client';

import { useState } from 'react';
import { ChevronDown, Plus, Search, Trash2, Wand2 } from 'lucide-react';
import { calculateEvidenceTestability, nextStableId } from '@/lib/spec-metrics';
import type {
  ProjectBundle,
  RequirementPriority,
  RequirementRecord,
  RequirementStatus,
} from '@/lib/types';

interface RequirementsViewProps {
  bundle: ProjectBundle;
  onAddRequirement: (req: RequirementRecord) => void;
  onUpdateRequirement: (req: RequirementRecord) => void;
  onDeleteRequirement: (id: string) => void;
}

const EDIT_FIELDS = [
  { key: 'title', label: 'Title' },
  { key: 'linkedWorkflowCode', label: 'Related workflow' },
  { key: 'statement', label: 'What should the system do?', rows: 3 },
  { key: 'acceptanceCriteria', label: 'How will you test it?', rows: 3 },
  { key: 'sourceRef', label: 'Source reference' },
  { key: 'confirmingPerson', label: 'Confirmed by' },
  { key: 'exceptionNotes', label: 'What could go wrong?' },
] as const;

export function RequirementsView({
  bundle,
  onAddRequirement,
  onUpdateRequirement,
  onDeleteRequirement,
}: RequirementsViewProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<'ALL' | RequirementPriority>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | RequirementStatus>('ALL');

  const [showAddForm, setShowAddForm] = useState(bundle.requirements.length === 0);
  const [savedRequirement, setSavedRequirement] = useState('');
  const [showDraftAssist, setShowDraftAssist] = useState(false);
  const [rawNotes, setRawNotes] = useState('');
  const [draftSourceRef, setDraftSourceRef] = useState('');
  const [isDrafting, setIsDrafting] = useState(false);
  const [draftError, setDraftError] = useState('');

  // New requirement form state
  const [title, setTitle] = useState('');
  const [linkedWorkflowCode, setLinkedWorkflowCode] = useState(
    bundle.workflows[0]?.code ?? '',
  );
  const [statement, setStatement] = useState('');
  const [priority, setPriority] = useState<RequirementPriority>('Must');
  const [status, setStatus] = useState<RequirementStatus>('Draft');
  const [sourceRef, setSourceRef] = useState('');
  const [confirmingPerson, setConfirmingPerson] = useState('');
  const [acceptanceCriteria, setAcceptanceCriteria] = useState('');
  const [exceptionNotes, setExceptionNotes] = useState('');
  const [formError, setFormError] = useState('');

  const testability = calculateEvidenceTestability(bundle);

  const filtered = bundle.requirements.filter((req) => {
    if (priorityFilter !== 'ALL' && req.priority !== priorityFilter) return false;
    if (statusFilter !== 'ALL' && req.status !== statusFilter) return false;
    if (searchTerm.trim()) {
      const q = searchTerm.trim().toLowerCase();
      return (
        req.code.toLowerCase().includes(q) ||
        req.title.toLowerCase().includes(q) ||
        req.statement.toLowerCase().includes(q) ||
        req.sourceRef.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !statement.trim()) {
      setFormError('Requirement title and behaviour statement are required.');
      return;
    }
    const code = nextStableId(
      'REQ',
      bundle.requirements.map((r) => r.code),
      3,
    );
    onAddRequirement({
      id: `req-${Date.now().toString(36)}`,
      code,
      title: title.trim(),
      linkedWorkflowCode: linkedWorkflowCode.trim(),
      statement: statement.trim(),
      priority,
      releaseTarget: priority === 'Later' ? 'Phase 2' : 'Release 1',
      status,
      sourceRef: sourceRef.trim(),
      sourceDate: new Date().toISOString().slice(0, 10),
      confirmingPerson: confirmingPerson.trim(),
      acceptanceCriteria: acceptanceCriteria.trim(),
      exceptionNotes: exceptionNotes.trim(),
      linkedFollowUpCode: '',
    });
    setTitle('');
    setStatement('');
    setSourceRef('');
    setConfirmingPerson('');
    setAcceptanceCriteria('');
    setExceptionNotes('');
    setFormError('');
    setSavedRequirement(`Saved ${code}`);
  };

  const handleDraftWithGemini = async () => {
    setDraftError('');
    if (rawNotes.trim().length < 10) {
      setDraftError('Paste at least a short sentence of interview notes first.');
      return;
    }
    setIsDrafting(true);
    try {
      const res = await fetch('/api/draft-requirement', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          notes: rawNotes,
          workflowContext: bundle.workflows.map((w) => `${w.code}: ${w.name}`).join('; '),
          sourceRef: draftSourceRef,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setDraftError(data.error || 'Unable to generate draft.');
        if (res.status === 503) setShowAddForm(true);
        return;
      }
      const d = data.draft;
      setTitle(d.title || '');
      setStatement(d.statement || '');
      setPriority(d.priority || 'Should');
      setStatus('Draft'); // Playbook Section 8: always treat assisted drafts as Draft for human confirmation
      setSourceRef(draftSourceRef.trim());
      setAcceptanceCriteria(d.acceptanceCriteria || '');
      setExceptionNotes(d.exceptionNotes || '');
      setShowDraftAssist(false);
      setShowAddForm(true);
    } catch {
      setDraftError('Network error while drafting requirement.');
    } finally {
      setIsDrafting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="workspace-heading section-heading-actions">
        <div>
          <h1>Requirements</h1>
          <p>Describe what the system must do and how you’ll know it works.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowDraftAssist((value) => !value)}
            aria-expanded={showDraftAssist}
            aria-controls="draft-from-notes"
            className="button-secondary"
          >
            <Wand2 aria-hidden="true" /> Draft from notes
          </button>
          <button
            type="button"
            onClick={() => setShowAddForm((value) => !value)}
            aria-expanded={showAddForm}
            aria-controls="add-requirement"
            className={showAddForm ? 'button-secondary' : 'button-primary'}
          >
            {showAddForm ? 'Close form' : <><Plus aria-hidden="true" /> Add requirement</>}
          </button>
        </div>
      </div>

      {/* Optional Gemini Assisted Drafting Drawer */}
      {showDraftAssist && (
        <section id="draft-from-notes" className="bg-white border border-blue-200 rounded-lg p-5 space-y-4">
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-slate-900">
              Draft a requirement from interview notes
            </h2>
            <p className="text-xs text-slate-600">
              Paste a short excerpt from an interview. Review the draft against your notes before confirming it.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="md:col-span-2">
              <label htmlFor="ai-raw-notes" className="block text-xs font-semibold text-slate-700 mb-1">
                Raw Interview Notes
              </label>
              <textarea
                id="ai-raw-notes"
                rows={3}
                value={rawNotes}
                onChange={(e) => setRawNotes(e.target.value)}
                placeholder="e.g. Studio manager said if a client cancels more than 48h before session, refund full deposit; within 48h, hold deposit as credit."
                className="w-full text-sm border border-slate-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div className="space-y-3">
              <div>
                <label htmlFor="ai-source-ref" className="block text-xs font-semibold text-slate-700 mb-1">
                  Source Citation
                </label>
                <input
                  id="ai-source-ref"
                  type="text"
                  value={draftSourceRef}
                  onChange={(e) => setDraftSourceRef(e.target.value)}
                  className="w-full text-sm border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <button
                type="button"
                disabled={isDrafting}
                onClick={handleDraftWithGemini}
                className="w-full px-3 py-2 text-xs font-semibold text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-60"
              >
                {isDrafting ? 'Drafting...' : 'Generate Draft Fields'}
              </button>
            </div>
          </div>
          {draftError && <p role="alert" className="text-sm text-red-700">{draftError}</p>}
        </section>
      )}

      {showAddForm && (
        <form
          id="add-requirement"
          onSubmit={handleAddSubmit}
          className="bg-white border border-slate-200 rounded-lg p-5 space-y-4"
        >
          <h2 className="font-display text-base font-semibold text-slate-900">
            Add Requirement
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-5">
              <label htmlFor="req-new-title" className="block text-xs font-semibold text-slate-700 mb-1">
                Requirement Title *
              </label>
              <input
                id="req-new-title"
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (formError) setFormError('');
                }}
                placeholder="e.g. Refund deposit on 48-hour cancellation"
                className="w-full text-sm border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div className="md:col-span-2">
              <label htmlFor="req-new-wf" className="block text-xs font-semibold text-slate-700 mb-1">
                Related workflow
              </label>
              <input
                id="req-new-wf"
                type="text"
                value={linkedWorkflowCode}
                onChange={(e) => setLinkedWorkflowCode(e.target.value)}
                placeholder="e.g. WF-01"
                className="w-full text-sm font-mono border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div className="md:col-span-2">
              <label htmlFor="req-new-prio" className="block text-xs font-semibold text-slate-700 mb-1">
                Priority
              </label>
              <select
                id="req-new-prio"
                value={priority}
                onChange={(e) => setPriority(e.target.value as RequirementPriority)}
                className="w-full text-sm border border-slate-300 rounded-md px-2.5 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="Must">Must</option>
                <option value="Should">Should</option>
                <option value="Later">Later</option>
              </select>
            </div>
            <div className="md:col-span-3">
              <label htmlFor="req-new-status" className="block text-xs font-semibold text-slate-700 mb-1">
                Confirmation Status
              </label>
              <select
                id="req-new-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as RequirementStatus)}
                className="w-full text-sm border border-slate-300 rounded-md px-2.5 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="Draft">Draft</option>
                <option value="Confirmed">Confirmed</option>
                <option value="Needs decision">Needs decision</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label htmlFor="req-new-stmt" className="block text-xs font-semibold text-slate-700 mb-1">
                Behaviour or Quality Statement *
              </label>
              <textarea
                id="req-new-stmt"
                rows={2}
                value={statement}
                onChange={(e) => {
                  setStatement(e.target.value);
                  if (formError) setFormError('');
                }}
                placeholder="Actor, condition/event, and expected system result"
                className="w-full text-sm border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label htmlFor="req-new-ac" className="block text-xs font-semibold text-slate-700 mb-1">
                Observable Acceptance Criteria (Given / When / Then)
              </label>
              <textarea
                id="req-new-ac"
                rows={2}
                value={acceptanceCriteria}
                onChange={(e) => setAcceptanceCriteria(e.target.value)}
                placeholder="Given..., when..., then..."
                className="w-full text-sm border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <div className="md:col-span-3">
              <label htmlFor="req-new-src" className="block text-xs font-semibold text-slate-700 mb-1">
                Source Reference
              </label>
              <input
                id="req-new-src"
                type="text"
                value={sourceRef}
                onChange={(e) => setSourceRef(e.target.value)}
                placeholder="e.g. INT-02, note 4"
                className="w-full text-sm border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div className="md:col-span-3">
              <label htmlFor="req-new-conf" className="block text-xs font-semibold text-slate-700 mb-1">
                Confirming Person
              </label>
              <input
                id="req-new-conf"
                type="text"
                value={confirmingPerson}
                onChange={(e) => setConfirmingPerson(e.target.value)}
                placeholder="e.g. Hannah Reid"
                className="w-full text-sm border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div className="md:col-span-4">
              <label htmlFor="req-new-exc" className="block text-xs font-semibold text-slate-700 mb-1">
                Exception Handling
              </label>
              <input
                id="req-new-exc"
                type="text"
                value={exceptionNotes}
                onChange={(e) => setExceptionNotes(e.target.value)}
                placeholder="What happens if input fails or times out?"
                className="w-full text-sm border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div className="md:col-span-2">
              <button
                type="submit"
                className="button-primary w-full"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                Save requirement
              </button>
            </div>
          </div>
          {formError && <p role="alert" className="text-sm text-red-700">{formError}</p>}
        </form>
      )}

      <div className="requirement-list-caption">
        <h2>{bundle.requirements.length} {bundle.requirements.length === 1 ? 'requirement' : 'requirements'}</h2>
        <span>{testability.passing} of {testability.totalConfirmedMust} confirmed must-haves have a test and source</span>
        <span className="sr-only" role="status">{savedRequirement}</span>
      </div>
      {/* Filter Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search requirements"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search requirements"
            className="w-full text-sm bg-white border border-slate-300 rounded-md pl-9 pr-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Filter by priority" className="inline-flex items-center p-0.5 bg-slate-200/70 rounded-md">
            {(['ALL', 'Must', 'Should', 'Later'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPriorityFilter(p)}
                aria-pressed={priorityFilter === p}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                  priorityFilter === p
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {p === 'ALL' ? 'Any priority' : p}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter by confirmation status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'ALL' | RequirementStatus)}
            className="text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="ALL">All Statuses</option>
            <option value="Confirmed">Confirmed</option>
            <option value="Draft">Draft</option>
            <option value="Needs decision">Needs decision</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="surface requirement-empty">
          {bundle.requirements.length
            ? 'No requirements match your filters.'
            : 'Add your first requirement when you have an agreed behaviour or quality target.'}
        </div>
      ) : (
        <div className="grid gap-3">
          {filtered.map((req) => {
            const missingEvidence = req.priority === 'Must' && req.status === 'Confirmed' &&
              (!req.sourceRef.trim() || !req.acceptanceCriteria.trim());

            return (
              <article key={req.id} className="surface requirement-card">
                <div className="requirement-meta">
                  <span className="requirement-code">{req.code}</span>
                  <span className="step-status">{req.priority}</span>
                  <span className={`step-status ${req.status === 'Confirmed' ? 'topic-resolved' : ''}`}>{req.status}</span>
                  {req.linkedWorkflowCode && <span>{req.linkedWorkflowCode}</span>}
                </div>
                <h3>{req.title || 'Untitled requirement'}</h3>
                <p>{req.statement || 'Add a description of what the system should do.'}</p>
                {req.sourceRef && <p className="requirement-source">Source {req.sourceRef}</p>}
                {missingEvidence && (
                  <p className="text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-md p-2">
                    Add the source and test criteria for this confirmed must-have.
                  </p>
                )}

                <details className="requirement-editor">
                  <summary>Edit details <ChevronDown aria-hidden="true" /></summary>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {EDIT_FIELDS.map((field) => {
                      const id = `${req.id}-${field.key}`;
                      return (
                        <div key={field.key}>
                          <label htmlFor={id} className="form-label">{field.label}</label>
                          {'rows' in field ? (
                            <textarea
                              id={id}
                              className="form-field"
                              rows={field.rows}
                              value={req[field.key]}
                              onChange={(event) => onUpdateRequirement({ ...req, [field.key]: event.target.value })}
                            />
                          ) : (
                            <input
                              id={id}
                              className="form-field"
                              value={req[field.key]}
                              onChange={(event) => onUpdateRequirement({ ...req, [field.key]: event.target.value })}
                            />
                          )}
                        </div>
                      );
                    })}
                    <div>
                      <label htmlFor={`${req.id}-priority`} className="form-label">Priority</label>
                      <select
                        id={`${req.id}-priority`}
                        className="form-field"
                        value={req.priority}
                        onChange={(event) => onUpdateRequirement({ ...req, priority: event.target.value as RequirementPriority })}
                      >
                        <option value="Must">Must</option>
                        <option value="Should">Should</option>
                        <option value="Later">Later</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor={`${req.id}-status`} className="form-label">Status</label>
                      <select
                        id={`${req.id}-status`}
                        className="form-field"
                        value={req.status}
                        onChange={(event) => onUpdateRequirement({ ...req, status: event.target.value as RequirementStatus })}
                      >
                        <option value="Draft">Draft</option>
                        <option value="Confirmed">Confirmed</option>
                        <option value="Needs decision">Needs decision</option>
                      </select>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="requirement-delete"
                    onClick={() => {
                      if (window.confirm(`Delete requirement ${req.code}?`)) onDeleteRequirement(req.id);
                    }}
                  >
                    <Trash2 aria-hidden="true" /> Delete requirement
                  </button>
                </details>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
