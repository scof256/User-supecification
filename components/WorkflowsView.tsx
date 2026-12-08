'use client';

import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { nextStableId } from '@/lib/spec-metrics';
import type { AccessRule, ProjectBundle, WorkflowRecord } from '@/lib/types';

interface WorkflowsViewProps {
  bundle: ProjectBundle;
  onAddWorkflow: (wf: WorkflowRecord) => void;
  onUpdateWorkflow: (wf: WorkflowRecord) => void;
  onDeleteWorkflow: (id: string) => void;
  onAddAccessRule: (rule: AccessRule) => void;
  onUpdateAccessRule: (rule: AccessRule) => void;
  onDeleteAccessRule: (id: string) => void;
}

export function WorkflowsView({
  bundle,
  onAddWorkflow,
  onUpdateWorkflow,
  onDeleteWorkflow,
  onAddAccessRule,
  onUpdateAccessRule,
  onDeleteAccessRule,
}: WorkflowsViewProps) {
  const [wfName, setWfName] = useState('');
  const [wfOwner, setWfOwner] = useState('');
  const [wfError, setWfError] = useState('');

  const [roleName, setRoleName] = useState('');
  const [recordArea, setRecordArea] = useState('');
  const [allowedActions, setAllowedActions] = useState('');
  const [conditions, setConditions] = useState('');
  const [accessError, setAccessError] = useState('');

  const handleCreateWorkflow = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wfName.trim()) {
      setWfError('Workflow name is required.');
      return;
    }
    const code = nextStableId(
      'WF',
      bundle.workflows.map((w) => w.code),
      2,
    );
    onAddWorkflow({
      id: `wf-${Date.now().toString(36)}`,
      code,
      name: wfName.trim(),
      owner: wfOwner.trim(),
      trigger: '',
      actorsAndSystems: '',
      steps: '',
      statuses: '',
      failurePaths: '',
      recovery: '',
      outcome: '',
    });
    setWfName('');
    setWfOwner('');
    setWfError('');
  };

  const handleCreateAccess = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roleName.trim() || !recordArea.trim()) {
      setAccessError('Role and record area are required.');
      return;
    }
    onAddAccessRule({
      id: `acc-${Date.now().toString(36)}`,
      role: roleName.trim(),
      recordArea: recordArea.trim(),
      allowedActions: allowedActions.trim(),
      conditions: conditions.trim(),
    });
    setRoleName('');
    setRecordArea('');
    setAllowedActions('');
    setConditions('');
    setAccessError('');
  };

  return (
    <div className="space-y-8">
      <div className="workspace-heading">
        <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight text-balance">
          Workflows & access
        </h1>
        <p className="text-sm text-slate-600 max-w-2xl">
          Map how people complete each task, what to do if it fails, and who can access what.
        </p>
      </div>

      {/* Add Workflow */}
      <section className="space-y-4">
        <h2 className="font-display text-base font-semibold text-slate-900">
          Essential Workflows ({bundle.workflows.length})
        </h2>

        <form
          onSubmit={handleCreateWorkflow}
          className="bg-white border border-slate-200 rounded-lg p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
        >
          <div className="md:col-span-6">
            <label htmlFor="wf-new-name" className="block text-xs font-semibold text-slate-700 mb-1">
              Workflow Name *
            </label>
            <input
              id="wf-new-name"
              type="text"
              value={wfName}
              onChange={(e) => {
                setWfName(e.target.value);
                if (wfError) setWfError('');
              }}
              placeholder="e.g. Cancel booking and process deposit refund"
              className="w-full text-sm border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div className="md:col-span-4">
            <label htmlFor="wf-new-owner" className="block text-xs font-semibold text-slate-700 mb-1">
              Process Owner
            </label>
            <input
              id="wf-new-owner"
              type="text"
              value={wfOwner}
              onChange={(e) => setWfOwner(e.target.value)}
              placeholder="e.g. Hannah Reid"
              className="w-full text-sm border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div className="md:col-span-2">
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-600 rounded-md hover:bg-blue-700 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Add Workflow
            </button>
          </div>
          {wfError && <p className="md:col-span-12 text-xs text-red-600">{wfError}</p>}
        </form>

        {bundle.workflows.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-lg p-8 text-center text-sm text-slate-500">
            No essential workflows documented yet. Add WF-01 above to map actors, states, and exceptions.
          </div>
        ) : (
          <div className="space-y-5">
            {bundle.workflows.map((wf) => (
              <div key={wf.id} className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
                <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="font-mono tabular-nums text-sm font-semibold text-blue-700 shrink-0">
                      {wf.code}
                    </span>
                    <input
                      type="text"
                      aria-label={`Workflow ${wf.code} name`}
                      value={wf.name}
                      onChange={(e) => onUpdateWorkflow({ ...wf, name: e.target.value })}
                      className="font-display text-base font-semibold text-slate-900 bg-transparent border-b border-transparent hover:border-slate-300 focus:border-blue-600 focus:outline-none px-1 py-0.5 min-w-0 flex-1"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteWorkflow(wf.id)}
                    aria-label={`Delete workflow ${wf.code}`}
                    className="p-1.5 text-slate-400 hover:text-red-600 rounded shrink-0"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Process Owner
                    </label>
                    <input
                      type="text"
                      value={wf.owner}
                      onChange={(e) => onUpdateWorkflow({ ...wf, owner: e.target.value })}
                      className="w-full text-sm border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      People, Roles & Systems Involved
                    </label>
                    <input
                      type="text"
                      value={wf.actorsAndSystems}
                      onChange={(e) => onUpdateWorkflow({ ...wf, actorsAndSystems: e.target.value })}
                      className="w-full text-sm border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Trigger & Preconditions
                    </label>
                    <textarea
                      rows={2}
                      value={wf.trigger}
                      onChange={(e) => onUpdateWorkflow({ ...wf, trigger: e.target.value })}
                      className="w-full text-sm border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Statuses & Transitions
                    </label>
                    <textarea
                      rows={2}
                      value={wf.statuses}
                      onChange={(e) => onUpdateWorkflow({ ...wf, statuses: e.target.value })}
                      placeholder="e.g. Draft -> Pending Payment -> Confirmed | Expired"
                      className="w-full text-sm border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Main Steps & Actors
                  </label>
                  <textarea
                    rows={3}
                    value={wf.steps}
                    onChange={(e) => onUpdateWorkflow({ ...wf, steps: e.target.value })}
                    className="w-full text-sm border border-slate-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Failure, Cancellation & Repeats
                    </label>
                    <textarea
                      rows={2}
                      value={wf.failurePaths}
                      onChange={(e) => onUpdateWorkflow({ ...wf, failurePaths: e.target.value })}
                      placeholder="Missing data, declines, concurrent edits"
                      className="w-full text-sm border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Recovery, Escalation & Fallback
                    </label>
                    <textarea
                      rows={2}
                      value={wf.recovery}
                      onChange={(e) => onUpdateWorkflow({ ...wf, recovery: e.target.value })}
                      placeholder="How staff recover and notify users"
                      className="w-full text-sm border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Successful Outcome & Evidence
                    </label>
                    <textarea
                      rows={2}
                      value={wf.outcome}
                      onChange={(e) => onUpdateWorkflow({ ...wf, outcome: e.target.value })}
                      className="w-full text-sm border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Role & Access Matrix (Appendix B) */}
      <section className="space-y-4">
        <h2 className="font-display text-base font-semibold text-slate-900">
          Role & Access Matrix ({bundle.accessRules.length})
        </h2>

        <form
          onSubmit={handleCreateAccess}
          className="bg-white border border-slate-200 rounded-lg p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
        >
          <div className="md:col-span-2">
            <label htmlFor="acc-role" className="block text-xs font-semibold text-slate-700 mb-1">
              Role *
            </label>
            <input
              id="acc-role"
              type="text"
              value={roleName}
              onChange={(e) => {
                setRoleName(e.target.value);
                if (accessError) setAccessError('');
              }}
              placeholder="e.g. Finance"
              className="w-full text-sm border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div className="md:col-span-3">
            <label htmlFor="acc-area" className="block text-xs font-semibold text-slate-700 mb-1">
              Records / Area *
            </label>
            <input
              id="acc-area"
              type="text"
              value={recordArea}
              onChange={(e) => {
                setRecordArea(e.target.value);
                if (accessError) setAccessError('');
              }}
              placeholder="e.g. Payouts & Invoices"
              className="w-full text-sm border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div className="md:col-span-3">
            <label htmlFor="acc-actions" className="block text-xs font-semibold text-slate-700 mb-1">
              Allowed Actions
            </label>
            <input
              id="acc-actions"
              type="text"
              value={allowedActions}
              onChange={(e) => setAllowedActions(e.target.value)}
              placeholder="View, export CSV"
              className="w-full text-sm border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div className="md:col-span-2">
            <label htmlFor="acc-cond" className="block text-xs font-semibold text-slate-700 mb-1">
              Exceptions
            </label>
            <input
              id="acc-cond"
              type="text"
              value={conditions}
              onChange={(e) => setConditions(e.target.value)}
              placeholder="Read-only"
              className="w-full text-sm border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div className="md:col-span-2">
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-600 rounded-md hover:bg-blue-700 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Add Rule
            </button>
          </div>
          {accessError && <p className="md:col-span-12 text-xs text-red-600">{accessError}</p>}
        </form>

        <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-2.5 px-4">Role</th>
                <th className="py-2.5 px-4">Records / Area</th>
                <th className="py-2.5 px-4">Allowed Actions</th>
                <th className="py-2.5 px-4">Conditions & Exceptions</th>
                <th className="py-2.5 px-4 w-12">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {bundle.accessRules.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 px-4 text-center text-slate-500">
                    No access matrix rows added yet.
                  </td>
                </tr>
              ) : (
                bundle.accessRules.map((rule) => (
                  <tr key={rule.id} className="hover:bg-slate-50/70">
                    <td className="py-2 px-4">
                      <input
                        type="text"
                        aria-label={`Role for ${rule.role}`}
                        value={rule.role}
                        onChange={(e) => onUpdateAccessRule({ ...rule, role: e.target.value })}
                        className="w-full text-sm font-medium text-slate-900 bg-transparent focus:outline-none focus:underline"
                      />
                    </td>
                    <td className="py-2 px-4">
                      <input
                        type="text"
                        aria-label={`Record area for ${rule.role}`}
                        value={rule.recordArea}
                        onChange={(e) => onUpdateAccessRule({ ...rule, recordArea: e.target.value })}
                        className="w-full text-sm text-slate-700 bg-transparent focus:outline-none focus:underline"
                      />
                    </td>
                    <td className="py-2 px-4">
                      <input
                        type="text"
                        aria-label={`Allowed actions for ${rule.role}`}
                        value={rule.allowedActions}
                        onChange={(e) =>
                          onUpdateAccessRule({ ...rule, allowedActions: e.target.value })
                        }
                        className="w-full text-sm text-slate-700 bg-transparent focus:outline-none focus:underline"
                      />
                    </td>
                    <td className="py-2 px-4">
                      <input
                        type="text"
                        aria-label={`Conditions for ${rule.role}`}
                        value={rule.conditions}
                        onChange={(e) => onUpdateAccessRule({ ...rule, conditions: e.target.value })}
                        className="w-full text-sm text-slate-600 bg-transparent focus:outline-none focus:underline"
                      />
                    </td>
                    <td className="py-2 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteAccessRule(rule.id)}
                        aria-label={`Delete access rule for ${rule.role}`}
                        className="p-1 text-slate-400 hover:text-red-600 rounded"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
