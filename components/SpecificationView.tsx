'use client';

import { useState } from 'react';
import { Check, Copy, Download, Lock, Printer } from 'lucide-react';
import {
  evaluateHandoffReadiness,
  generateSpecificationMarkdown,
  nextRevisionVersion,
} from '@/lib/spec-metrics';
import type { ApprovedRevision, ProjectBundle } from '@/lib/types';

interface SpecificationViewProps {
  bundle: ProjectBundle;
  onApproveRevision: (revision: ApprovedRevision) => void;
}

export function SpecificationView({ bundle, onApproveRevision }: SpecificationViewProps) {
  const [copied, setCopied] = useState(false);
  const [selectedRevisionId, setSelectedRevisionId] = useState<string>('current');

  const [approverName, setApproverName] = useState(bundle.project.clientApprover || '');
  const [approverRole, setApproverRole] = useState('Client Approver');
  const [approvedDate, setApprovedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [approvalEvidence, setApprovalEvidence] = useState('');
  const [deferrals, setDeferrals] = useState('');
  const [effectiveScope, setEffectiveScope] = useState('First-release baseline');
  const [approvalError, setApprovalError] = useState('');

  const readiness = evaluateHandoffReadiness(bundle);
  const nextVersion = nextRevisionVersion(bundle.revisions);

  const selectedRevision =
    selectedRevisionId === 'current'
      ? null
      : bundle.revisions.find((r) => r.id === selectedRevisionId) ?? null;

  const handleCopyMarkdown = async () => {
    const md = selectedRevision
      ? selectedRevision.markdownSnapshot
      : generateSpecificationMarkdown(bundle);
    await navigator.clipboard.writeText(md);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadMarkdown = () => {
    const md = selectedRevision
      ? selectedRevision.markdownSnapshot
      : generateSpecificationMarkdown(bundle);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const versionTag = selectedRevision ? selectedRevision.version : bundle.project.activeRevision;
    a.download = `${bundle.project.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${versionTag}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleLockApproval = (e: React.FormEvent) => {
    e.preventDefault();
    if (!approverName.trim() || !approvalEvidence.trim()) {
      setApprovalError('Approver name and approval evidence (email, note, or sign-off) are required.');
      return;
    }
    const markdownSnapshot = generateSpecificationMarkdown({
      ...bundle,
      project: { ...bundle.project, activeRevision: nextVersion, stage: 'Approved' },
    });

    const rev: ApprovedRevision = {
      id: `rev-${Date.now().toString(36)}`,
      version: nextVersion,
      approverName: approverName.trim(),
      approverRole: approverRole.trim(),
      approvedDate: approvedDate || new Date().toISOString().slice(0, 10),
      approvalEvidence: approvalEvidence.trim(),
      deferrals: deferrals.trim(),
      effectiveScope: effectiveScope.trim(),
      markdownSnapshot,
    };

    onApproveRevision(rev);
    setApprovalEvidence('');
    setDeferrals('');
    setApprovalError('');
    setSelectedRevisionId(rev.id);
  };

  return (
    <div className="space-y-8">
      <div className="workspace-heading section-heading-actions no-print">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight text-balance">
            Specification
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl">
            Review the draft with your client, record their approval, or export the document.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopyMarkdown}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
            ) : (
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            {copied ? 'Copied Markdown' : 'Copy Markdown'}
          </button>
          <button
            type="button"
            onClick={handleDownloadMarkdown}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Download Markdown
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-600 rounded-md hover:bg-blue-700 whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            Print or save PDF
          </button>
        </div>
      </div>

      {/* Revision Selector */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-slate-200 rounded-lg p-4">
        <div className="flex items-center gap-3">
          <label htmlFor="spec-rev-select" className="text-xs font-semibold text-slate-700 whitespace-nowrap">
            Viewing Version
          </label>
          <select
            id="spec-rev-select"
            value={selectedRevisionId}
            onChange={(e) => setSelectedRevisionId(e.target.value)}
            className="text-sm font-medium border border-slate-300 rounded-md px-3 py-1.5 bg-white"
          >
            <option value="current">
              Working Draft ({bundle.project.activeRevision})
            </option>
            {bundle.revisions.map((rev) => (
              <option key={rev.id} value={rev.id}>
                {rev.version} — Approved {rev.approvedDate} by {rev.approverName}
              </option>
            ))}
          </select>
        </div>

        <div className="text-xs text-slate-600">
          {bundle.revisions.length === 0 ? (
            <span>No formally approved revisions yet.</span>
          ) : (
            <span>
              <span className="font-mono tabular-nums font-semibold text-emerald-700">
                {bundle.revisions.length}
              </span>{' '}
              locked revision{bundle.revisions.length > 1 ? 's' : ''} saved
            </span>
          )}
        </div>
      </div>

      {/* Open Items / Readiness Warning */}
      {!readiness.isReady && !selectedRevision && (
        <div className="no-print bg-amber-50 border border-amber-200 rounded-lg p-4 space-y-2">
          <h2 className="text-sm font-semibold text-amber-900">
            Open Items Before Final Engineering Sign-Off
          </h2>
          <ul className="text-xs text-amber-900 space-y-1 list-disc pl-4">
            {readiness.blockers.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Rendered Specification Document */}
      {selectedRevision ? (
        <article className="bg-white border border-slate-200 rounded-lg p-8 space-y-6">
          <div className="pb-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-semibold text-emerald-700">
                Immutable Approved Snapshot · {selectedRevision.version}
              </div>
              <h2 className="font-display text-xl font-bold text-slate-900 mt-1">
                {bundle.project.title}
              </h2>
            </div>
            <div className="text-xs text-slate-600 text-right">
              <div>
                Approved by <span className="font-semibold text-slate-900">{selectedRevision.approverName}</span> ({selectedRevision.approverRole})
              </div>
              <div className="font-mono tabular-nums">{selectedRevision.approvedDate} · {selectedRevision.approvalEvidence}</div>
            </div>
          </div>

          <pre className="whitespace-pre-wrap font-sans text-sm text-slate-800 leading-relaxed">
            {selectedRevision.markdownSnapshot}
          </pre>
        </article>
      ) : (
        <article className="bg-white border border-slate-200 rounded-lg p-8 space-y-8">
          <header className="pb-6 border-b border-slate-200 space-y-2">
            <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
              <span>{bundle.project.organization || 'Client Organisation'}</span>
              <span aria-hidden="true">·</span>
              <span>{bundle.project.stage}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{bundle.project.activeRevision}</span>
            </div>
            <h2 className="font-display text-2xl font-bold text-slate-900">
              User Requirements Specification: {bundle.project.title}
            </h2>
            <p className="text-sm text-slate-600">
              Process Owner: {bundle.project.processOwner || 'TBD'} · Client Approver:{' '}
              {bundle.project.clientApprover || 'TBD'} · Engineering Reviewer:{' '}
              {bundle.project.engineeringReviewer || 'TBD'}
            </p>
          </header>

          {/* 1. Project and scope */}
          <section className="space-y-3">
            <h3 className="font-display text-lg font-semibold text-slate-900">
              1. Project and Scope
            </h3>
            <dl className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-xs font-semibold text-slate-500">Problem & Current Process</dt>
                <dd className="text-slate-800 mt-1">{bundle.project.problemStatement || 'Pending'} — {bundle.project.currentProcess}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-slate-500">Expected Outcome & Target</dt>
                <dd className="text-slate-800 mt-1">{bundle.project.expectedOutcome || 'Pending'} ({bundle.project.baselineAndTarget})</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-slate-500">First-Release Scope</dt>
                <dd className="text-slate-800 mt-1">{bundle.project.firstReleaseScope || 'Pending'}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-slate-500">Exclusions & Constraints</dt>
                <dd className="text-slate-800 mt-1">{bundle.project.exclusions || 'None recorded'} ({bundle.project.budgetAndTiming})</dd>
              </div>
            </dl>
          </section>

          {/* 2. Users and workflow */}
          <section className="space-y-4 pt-6 border-t border-slate-200">
            <h3 className="font-display text-lg font-semibold text-slate-900">
              2. Users and Workflow
            </h3>
            {bundle.accessRules.length > 0 && (
              <div className="overflow-x-auto border border-slate-200 rounded-md">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                      <th className="py-2 px-3">Role</th>
                      <th className="py-2 px-3">Records / Area</th>
                      <th className="py-2 px-3">Allowed Actions</th>
                      <th className="py-2 px-3">Conditions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {bundle.accessRules.map((a) => (
                      <tr key={a.id}>
                        <td className="py-2 px-3 font-medium text-slate-900">{a.role}</td>
                        <td className="py-2 px-3 text-slate-700">{a.recordArea}</td>
                        <td className="py-2 px-3 text-slate-700">{a.allowedActions}</td>
                        <td className="py-2 px-3 text-slate-600">{a.conditions || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="space-y-4">
              {bundle.workflows.map((wf) => (
                <div key={wf.id} className="p-4 bg-slate-50 border border-slate-200 rounded-md space-y-2 text-sm">
                  <div className="font-semibold text-slate-900">
                    <span className="font-mono text-blue-700">{wf.code}</span>
                    <span className="mx-1.5 text-slate-400" aria-hidden="true">·</span>
                    <span>{wf.name}</span>
                  </div>
                  <p className="text-slate-700"><span className="font-semibold">Trigger:</span> {wf.trigger || 'Pending'}</p>
                  <p className="text-slate-700 whitespace-pre-line"><span className="font-semibold">Steps:</span>{'\n'}{wf.steps || 'Pending'}</p>
                  <p className="text-slate-700"><span className="font-semibold">Statuses:</span> {wf.statuses || 'Pending'}</p>
                  <p className="text-slate-700"><span className="font-semibold">Failures & Recovery:</span> {wf.failurePaths || 'Pending'} — {wf.recovery}</p>
                </div>
              ))}
            </div>
          </section>

          {/* 3. Requirements */}
          <section className="space-y-4 pt-6 border-t border-slate-200">
            <h3 className="font-display text-lg font-semibold text-slate-900">
              3. Requirements ({bundle.requirements.length})
            </h3>
            <div className="divide-y divide-slate-200 border border-slate-200 rounded-md">
              {bundle.requirements.map((req) => (
                <div key={req.id} className="p-4 space-y-1.5 text-sm">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono font-semibold text-blue-700">{req.code}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-slate-800">{req.priority}</span>
                    <span aria-hidden="true">·</span>
                    <span>{req.status}</span>
                    <span aria-hidden="true">·</span>
                    <span>Source: {req.sourceRef || 'Missing'}</span>
                  </div>
                  <div className="font-semibold text-slate-900">{req.title}</div>
                  <p className="text-slate-700">{req.statement}</p>
                  <p className="text-xs text-slate-600">
                    <span className="font-semibold text-slate-800">Acceptance test:</span>{' '}
                    {req.acceptanceCriteria || 'Missing'}
                  </p>
                  {req.exceptionNotes && (
                    <p className="text-xs text-slate-600">
                      <span className="font-semibold text-slate-800">Exception:</span>{' '}
                      {req.exceptionNotes}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* 4 & 5. Data, Dependencies, Operating */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 border-t border-slate-200 text-sm">
            <div className="space-y-2">
              <h3 className="font-display text-lg font-semibold text-slate-900">
                4. Data & Dependencies
              </h3>
              <p className="text-slate-700">
                <span className="font-semibold">Artifacts Reviewed:</span>{' '}
                {bundle.project.sampleArtifacts || 'None recorded'}
              </p>
              <p className="text-slate-700">
                <span className="font-semibold">Interviews:</span>{' '}
                {bundle.interviews.map((i) => `${i.code} (${i.date})`).join(', ') || 'None'}
              </p>
            </div>
            <div className="space-y-2">
              <h3 className="font-display text-lg font-semibold text-slate-900">
                5. Operating Requirements
              </h3>
              <p className="text-slate-700">
                {bundle.project.operatingConstraints || 'Pending operating targets.'}
              </p>
            </div>
          </section>

          {/* 6. Delivery & Open Decisions */}
          <section className="space-y-3 pt-6 border-t border-slate-200 text-sm">
            <h3 className="font-display text-lg font-semibold text-slate-900">
              6. Delivery & Open Decisions
            </h3>
            <p className="text-slate-700">
              <span className="font-semibold">Launch & Acceptance:</span>{' '}
              {bundle.project.launchAndTestingPlan || 'Pending'}
            </p>
            {bundle.followUps.length > 0 && (
              <ul className="space-y-1 text-xs text-slate-700 list-disc pl-4">
                {bundle.followUps.map((f) => (
                  <li key={f.id}>
                    <span className="font-mono font-semibold">{f.code}</span> [{f.status}] —{' '}
                    {f.question} (Owner: {f.owner || 'TBD'})
                  </li>
                ))}
              </ul>
            )}
          </section>
        </article>
      )}

      {/* Record Formal Client Approval (Appendix D) */}
      <section className="no-print bg-white border border-slate-200 rounded-lg p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Approve & Lock Specification Revision ({nextVersion})
            </h2>
            <p className="text-xs text-slate-600">
              Saves an immutable snapshot of the current specification along with approver authority, evidence, and any formally deferred decisions.
            </p>
          </div>
          <Lock className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
        </div>

        <form onSubmit={handleLockApproval} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div>
              <label htmlFor="app-name" className="block text-xs font-semibold text-slate-700 mb-1">
                Approver Name *
              </label>
              <input
                id="app-name"
                type="text"
                value={approverName}
                onChange={(e) => {
                  setApproverName(e.target.value);
                  if (approvalError) setApprovalError('');
                }}
                placeholder="e.g. David Chen"
                className="w-full text-sm border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label htmlFor="app-role" className="block text-xs font-semibold text-slate-700 mb-1">
                Approver Role
              </label>
              <input
                id="app-role"
                type="text"
                value={approverRole}
                onChange={(e) => setApproverRole(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label htmlFor="app-date" className="block text-xs font-semibold text-slate-700 mb-1">
                Approval Date
              </label>
              <input
                id="app-date"
                type="date"
                value={approvedDate}
                onChange={(e) => setApprovedDate(e.target.value)}
                className="w-full text-sm font-mono tabular-nums border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label htmlFor="app-evidence" className="block text-xs font-semibold text-slate-700 mb-1">
                Approval Evidence *
              </label>
              <input
                id="app-evidence"
                type="text"
                value={approvalEvidence}
                onChange={(e) => {
                  setApprovalEvidence(e.target.value);
                  if (approvalError) setApprovalError('');
                }}
                placeholder="e.g. Signed email confirmation 2026-12-08"
                className="w-full text-sm border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label htmlFor="app-deferrals" className="block text-xs font-semibold text-slate-700 mb-1">
                Agreed Deferrals, Owners & Due Dates
              </label>
              <input
                id="app-deferrals"
                type="text"
                value={deferrals}
                onChange={(e) => setDeferrals(e.target.value)}
                placeholder="Any deferred items and their owners"
                className="w-full text-sm border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label htmlFor="app-scope" className="block text-xs font-semibold text-slate-700 mb-1">
                Effective Scope & Conditions
              </label>
              <input
                id="app-scope"
                type="text"
                value={effectiveScope}
                onChange={(e) => setEffectiveScope(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          {approvalError && <p className="text-xs text-red-600">{approvalError}</p>}

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-md hover:bg-emerald-800"
            >
              Approve & Lock {nextVersion}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
