'use client';

import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { nextStableId } from '@/lib/spec-metrics';
import type {
  ChangeDecision,
  ChangeRequest,
  FollowUpItem,
  FollowUpKind,
  FollowUpStatus,
  ProjectBundle,
} from '@/lib/types';

interface FollowUpLogViewProps {
  bundle: ProjectBundle;
  onAddFollowUp: (item: FollowUpItem) => void;
  onUpdateFollowUp: (item: FollowUpItem) => void;
  onDeleteFollowUp: (id: string) => void;
  onAddChangeRequest: (ch: ChangeRequest) => void;
  onUpdateChangeRequest: (ch: ChangeRequest) => void;
  onDeleteChangeRequest: (id: string) => void;
}

export function FollowUpLogView({
  bundle,
  onAddFollowUp,
  onUpdateFollowUp,
  onDeleteFollowUp,
  onAddChangeRequest,
  onUpdateChangeRequest,
  onDeleteChangeRequest,
}: FollowUpLogViewProps) {
  const [kind, setKind] = useState<FollowUpKind>('Question');
  const [linkedCode, setLinkedCode] = useState('');
  const [question, setQuestion] = useState('');
  const [owner, setOwner] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [formError, setFormError] = useState('');

  const [changeReason, setChangeReason] = useState('');
  const [affectedReqs, setAffectedReqs] = useState('');
  const [changeImpact, setChangeImpact] = useState('');
  const [changeError, setChangeError] = useState('');

  const handleAddFollowUp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) {
      setFormError('Describe the open question, assumption, or conflict.');
      return;
    }
    const prefix = kind === 'Question' ? 'Q' : kind === 'Assumption' ? 'A' : 'C';
    const code = nextStableId(
      prefix,
      bundle.followUps.map((f) => f.code),
      3,
    );
    onAddFollowUp({
      id: `fu-${Date.now().toString(36)}`,
      code,
      kind,
      linkedCode: linkedCode.trim(),
      question: question.trim(),
      owner: owner.trim(),
      targetDate: targetDate.trim(),
      status: 'Open',
      answer: '',
      evidence: '',
    });
    setQuestion('');
    setLinkedCode('');
    setOwner('');
    setTargetDate('');
    setFormError('');
  };

  const handleAddChange = (e: React.FormEvent) => {
    e.preventDefault();
    if (!changeReason.trim()) {
      setChangeError('Describe the requested change and reason.');
      return;
    }
    onAddChangeRequest({
      id: `chg-${Date.now().toString(36)}`,
      requestReason: changeReason.trim(),
      affectedRequirements: affectedReqs.trim(),
      impact: changeImpact.trim(),
      decision: 'Pending',
      approver: bundle.project.clientApprover,
      resultingRevision: '',
    });
    setChangeReason('');
    setAffectedReqs('');
    setChangeImpact('');
    setChangeError('');
  };

  return (
    <div className="space-y-8">
      <div className="workspace-heading">
        <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight text-balance">
          Questions & decisions
        </h1>
        <p className="text-sm text-slate-600 max-w-2xl">
          Track what still needs an answer, who will follow it up, and what the client decides.
        </p>
      </div>

      {/* Add Open Question / Assumption / Conflict */}
      <section className="space-y-4">
        <h2 className="font-display text-base font-semibold text-slate-900">
          Open Questions, Assumptions & Conflicts ({bundle.followUps.length})
        </h2>

        <form
          onSubmit={handleAddFollowUp}
          className="bg-white border border-slate-200 rounded-lg p-4 space-y-3"
        >
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-2">
              <label htmlFor="fu-kind" className="block text-xs font-semibold text-slate-700 mb-1">
                Entry Type
              </label>
              <select
                id="fu-kind"
                value={kind}
                onChange={(e) => setKind(e.target.value as FollowUpKind)}
                className="w-full text-sm border border-slate-300 rounded-md px-2.5 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="Question">Question (Q)</option>
                <option value="Assumption">Assumption (A)</option>
                <option value="Conflict">Conflict (C)</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label htmlFor="fu-linked" className="block text-xs font-semibold text-slate-700 mb-1">
                Linked ID
              </label>
              <input
                id="fu-linked"
                type="text"
                value={linkedCode}
                onChange={(e) => setLinkedCode(e.target.value)}
                placeholder="WF-01 / REQ-012"
                className="w-full text-sm font-mono border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div className="md:col-span-4">
              <label htmlFor="fu-owner" className="block text-xs font-semibold text-slate-700 mb-1">
                Decision Owner
              </label>
              <input
                id="fu-owner"
                type="text"
                value={owner}
                onChange={(e) => setOwner(e.target.value)}
                placeholder="e.g. Hannah Reid"
                className="w-full text-sm border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div className="md:col-span-2">
              <label htmlFor="fu-date" className="block text-xs font-semibold text-slate-700 mb-1">
                Target Date
              </label>
              <input
                id="fu-date"
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full text-sm font-mono tabular-nums border border-slate-300 rounded-md px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div className="md:col-span-2 flex items-end">
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-600 rounded-md hover:bg-blue-700 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                Log Item
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="fu-question" className="block text-xs font-semibold text-slate-700 mb-1">
              Question, Assumption, or Conflict *
            </label>
            <input
              id="fu-question"
              type="text"
              value={question}
              onChange={(e) => {
                setQuestion(e.target.value);
                if (formError) setFormError('');
              }}
              placeholder="What decision is needed before engineering or client sign-off?"
              className="w-full text-sm border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          {formError && <p className="text-xs text-red-600">{formError}</p>}
        </form>

        <div className="space-y-3">
          {bundle.followUps.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-lg p-6 text-center text-sm text-slate-500">
              No open follow-up items recorded.
            </div>
          ) : (
            bundle.followUps.map((item) => (
              <div key={item.id} className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono tabular-nums font-semibold text-blue-700">
                      {item.code}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-slate-800">{item.kind}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={`font-semibold ${
                        item.status === 'Resolved'
                          ? 'text-emerald-700'
                          : item.status === 'Deferred'
                            ? 'text-slate-600'
                            : 'text-amber-700'
                      }`}
                    >
                      {item.status}
                    </span>
                    {item.linkedCode && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">Linked: {item.linkedCode}</span>
                      </>
                    )}
                    {item.targetDate && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">Due {item.targetDate}</span>
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <select
                      aria-label={`Status for ${item.code}`}
                      value={item.status}
                      onChange={(e) =>
                        onUpdateFollowUp({ ...item, status: e.target.value as FollowUpStatus })
                      }
                      className="text-xs font-medium border border-slate-300 rounded-md px-2.5 py-1 bg-white"
                    >
                      <option value="Open">Open</option>
                      <option value="Resolved">Resolved</option>
                      <option value="Deferred">Deferred</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => onDeleteFollowUp(item.id)}
                      aria-label={`Delete ${item.code}`}
                      className="p-1.5 text-slate-400 hover:text-red-600 rounded"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <p className="text-sm font-medium text-slate-900">{item.question}</p>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Owner
                    </label>
                    <input
                      type="text"
                      value={item.owner}
                      onChange={(e) => onUpdateFollowUp({ ...item, owner: e.target.value })}
                      className="w-full text-sm border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Decision / Answer
                    </label>
                    <input
                      type="text"
                      value={item.answer}
                      onChange={(e) => onUpdateFollowUp({ ...item, answer: e.target.value })}
                      placeholder="Recorded answer or agreed deferral"
                      className="w-full text-sm border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Confirming Evidence
                    </label>
                    <input
                      type="text"
                      value={item.evidence}
                      onChange={(e) => onUpdateFollowUp({ ...item, evidence: e.target.value })}
                      placeholder="e.g. Email 2026-12-09 from David Chen"
                      className="w-full text-sm border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Post-Approval Change Log (Appendix C) */}
      <section className="space-y-4">
        <h2 className="font-display text-base font-semibold text-slate-900">
          Changes Requested After Approval ({bundle.changes.length})
        </h2>

        <form
          onSubmit={handleAddChange}
          className="bg-white border border-slate-200 rounded-lg p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
        >
          <div className="md:col-span-5">
            <label htmlFor="chg-reason" className="block text-xs font-semibold text-slate-700 mb-1">
              Request & Reason *
            </label>
            <input
              id="chg-reason"
              type="text"
              value={changeReason}
              onChange={(e) => {
                setChangeReason(e.target.value);
                if (changeError) setChangeError('');
              }}
              placeholder="What changed after sign-off and why?"
              className="w-full text-sm border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div className="md:col-span-2">
            <label htmlFor="chg-reqs" className="block text-xs font-semibold text-slate-700 mb-1">
              Affected IDs
            </label>
            <input
              id="chg-reqs"
              type="text"
              value={affectedReqs}
              onChange={(e) => setAffectedReqs(e.target.value)}
              placeholder="REQ-012"
              className="w-full text-sm font-mono border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div className="md:col-span-3">
            <label htmlFor="chg-impact" className="block text-xs font-semibold text-slate-700 mb-1">
              Scope / Delivery Impact
            </label>
            <input
              id="chg-impact"
              type="text"
              value={changeImpact}
              onChange={(e) => setChangeImpact(e.target.value)}
              placeholder="+2 days estimate"
              className="w-full text-sm border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div className="md:col-span-2">
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-600 rounded-md hover:bg-blue-700 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Log Change
            </button>
          </div>
          {changeError && <p className="md:col-span-12 text-xs text-red-600">{changeError}</p>}
        </form>

        {bundle.changes.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-4">Request & Reason</th>
                  <th className="py-2.5 px-4">Affected IDs</th>
                  <th className="py-2.5 px-4">Impact</th>
                  <th className="py-2.5 px-4">Decision</th>
                  <th className="py-2.5 px-4">Revision</th>
                  <th className="py-2.5 px-4 w-12">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {bundle.changes.map((ch) => (
                  <tr key={ch.id}>
                    <td className="py-2.5 px-4 text-slate-900">{ch.requestReason}</td>
                    <td className="py-2.5 px-4 font-mono text-xs text-slate-700">
                      {ch.affectedRequirements || '-'}
                    </td>
                    <td className="py-2.5 px-4 text-slate-700">{ch.impact || '-'}</td>
                    <td className="py-2.5 px-4">
                      <select
                        aria-label="Change decision"
                        value={ch.decision}
                        onChange={(e) =>
                          onUpdateChangeRequest({
                            ...ch,
                            decision: e.target.value as ChangeDecision,
                          })
                        }
                        className="text-xs border border-slate-300 rounded px-2 py-1 bg-white"
                      >
                        <option value="Pending">Pending</option>
                        <option value="Approved">Approved</option>
                        <option value="Deferred">Deferred</option>
                        <option value="Rejected">Rejected</option>
                      </select>
                    </td>
                    <td className="py-2.5 px-4">
                      <input
                        type="text"
                        aria-label="Resulting revision"
                        value={ch.resultingRevision}
                        onChange={(e) =>
                          onUpdateChangeRequest({ ...ch, resultingRevision: e.target.value })
                        }
                        placeholder="v1.1"
                        className="w-20 text-xs font-mono border border-slate-300 rounded px-2 py-1"
                      />
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteChangeRequest(ch.id)}
                        aria-label="Delete change request"
                        className="p-1 text-slate-400 hover:text-red-600 rounded"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
