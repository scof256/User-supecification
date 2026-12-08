'use client';

import { HANDOFF_CHECKLIST } from '@/lib/playbook-data';
import {
  calculateEvidenceTestability,
  calculateTopicCoverage,
  evaluateHandoffReadiness,
} from '@/lib/spec-metrics';
import type { HandoffStatus, ProjectBundle, SpecProject } from '@/lib/types';

interface HandoffPilotViewProps {
  bundle: ProjectBundle;
  allProjects: ProjectBundle[];
  onUpdateProject: (patch: Partial<SpecProject>, group: 'handoff' | 'pilot') => void;
}

export function HandoffPilotView({
  bundle,
  allProjects,
  onUpdateProject,
}: HandoffPilotViewProps) {
  const { project } = bundle;
  const readiness = evaluateHandoffReadiness(bundle);

  const toggleCheck = (checkId: string) => {
    const exists = project.handoffChecklistDone.includes(checkId);
    const next = exists
      ? project.handoffChecklistDone.filter((id) => id !== checkId)
      : [...project.handoffChecklistDone, checkId];
    onUpdateProject({ handoffChecklistDone: next }, 'handoff');
  };

  return (
    <div className="space-y-8">
      <div className="workspace-heading">
        <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight text-balance">
          Handoff
        </h1>
        <p className="text-sm text-slate-600 max-w-2xl">
          Check that the delivery team has enough information to start designing the system.
        </p>
      </div>

      {/* Readiness Gate */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Handoff Gate Verification
            </h2>
            <p className="text-xs text-slate-600">
              Checks open follow-ups, confirmed Must requirements with source and acceptance criteria, workflow failure paths, and client approval.
            </p>
          </div>
          <span
            className={`text-xs font-semibold px-3 py-1.5 rounded-md border whitespace-nowrap shrink-0 ${
              readiness.isReady
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-amber-50 text-amber-800 border-amber-200'
            }`}
          >
            {readiness.isReady ? 'All Gate Checks Passed' : `${readiness.blockers.length} Blocker(s) Open`}
          </span>
        </div>

        {readiness.blockers.length > 0 && (
          <ul className="text-xs text-amber-900 bg-amber-50/60 border border-amber-200 rounded-md p-3 space-y-1 list-disc pl-6">
            {readiness.blockers.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        )}

        <div className="space-y-2 pt-2">
          <div className="text-xs font-semibold text-slate-700">
            System Design Input Checklist ({project.handoffChecklistDone.length}/{HANDOFF_CHECKLIST.length})
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {HANDOFF_CHECKLIST.map((item) => {
              const checked = project.handoffChecklistDone.includes(item.id);
              return (
                <label
                  key={item.id}
                  className="flex items-start gap-3 p-3 border border-slate-200 rounded-md hover:bg-slate-50 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleCheck(item.id)}
                    className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                  />
                  <div className="space-y-0.5">
                    <div className="text-xs font-semibold text-slate-900">{item.discoveryInput}</div>
                    <div className="text-xs text-slate-600">{item.supportsInDesign}</div>
                  </div>
                </label>
              );
            })}
          </div>
        </div>
      </section>

      {/* Independent Engineering Review Record */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
        <h2 className="font-display text-base font-semibold text-slate-900">
          Independent Engineering Review (Appendix D)
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label htmlFor="ho-reviewer" className="block text-xs font-semibold text-slate-700 mb-1">
              Engineering Reviewer
            </label>
            <input
              id="ho-reviewer"
              type="text"
              value={project.handoffReviewer}
              onChange={(e) => onUpdateProject({ handoffReviewer: e.target.value }, 'handoff')}
              placeholder="Engineer who missed interviews"
              className="w-full text-sm border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div>
            <label htmlFor="ho-date" className="block text-xs font-semibold text-slate-700 mb-1">
              Review Date
            </label>
            <input
              id="ho-date"
              type="date"
              value={project.handoffDate}
              onChange={(e) => onUpdateProject({ handoffDate: e.target.value }, 'handoff')}
              className="w-full text-sm font-mono tabular-nums border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div>
            <label htmlFor="ho-status" className="block text-xs font-semibold text-slate-700 mb-1">
              Handoff Outcome
            </label>
            <select
              id="ho-status"
              value={project.handoffStatus}
              onChange={(e) => {
                const nextStatus = e.target.value as HandoffStatus;
                onUpdateProject(
                  {
                    handoffStatus: nextStatus,
                    stage: nextStatus === 'Ready for design' ? 'Handoff Complete' : project.stage,
                  },
                  'handoff',
                );
              }}
              className="w-full text-sm border border-slate-300 rounded-md px-3 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="Pending">Pending</option>
              <option value="Ready for design">Ready for design</option>
              <option value="Follow-up required">Follow-up required</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="ho-gaps" className="block text-xs font-semibold text-slate-700 mb-1">
              Business Gaps Found & Owner
            </label>
            <textarea
              id="ho-gaps"
              rows={3}
              value={project.handoffGaps}
              onChange={(e) => onUpdateProject({ handoffGaps: e.target.value }, 'handoff')}
              placeholder="New business questions preventing design or credible estimate"
              className="w-full text-sm border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div>
            <label htmlFor="ho-tech" className="block text-xs font-semibold text-slate-700 mb-1">
              Technical Decisions & Owner
            </label>
            <textarea
              id="ho-tech"
              rows={3}
              value={project.handoffTechDecisions}
              onChange={(e) => onUpdateProject({ handoffTechDecisions: e.target.value }, 'handoff')}
              placeholder="Architecture decisions assigned to engineering with constraints"
              className="w-full text-sm border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        </div>
      </section>

      {/* Pilot Scorecard Metrics (Section 7 & Appendix D) */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
        <div className="space-y-1">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Pilot Scorecard Across Projects (Section 7)
          </h2>
          <p className="text-xs text-slate-600">
            Record time & effort for the active project and compare discovery coverage and testability across your pilot projects.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label htmlFor="pilot-days" className="block text-xs font-semibold text-slate-700 mb-1">
              Working Days to Approval
            </label>
            <input
              id="pilot-days"
              type="number"
              min={0}
              step={1}
              value={project.pilotDaysToApproval}
              onChange={(e) =>
                onUpdateProject({ pilotDaysToApproval: Number(e.target.value) || 0 }, 'pilot')
              }
              className="w-full text-sm font-mono tabular-nums border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div>
            <label htmlFor="pilot-hours" className="block text-xs font-semibold text-slate-700 mb-1">
              Interviewer Effort (Hours)
            </label>
            <input
              id="pilot-hours"
              type="number"
              min={0}
              step={0.5}
              value={project.pilotInterviewerHours}
              onChange={(e) =>
                onUpdateProject({ pilotInterviewerHours: Number(e.target.value) || 0 }, 'pilot')
              }
              className="w-full text-sm font-mono tabular-nums border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div>
            <label htmlFor="pilot-gaps" className="block text-xs font-semibold text-slate-700 mb-1">
              Blocking Gaps at Handoff
            </label>
            <input
              id="pilot-gaps"
              type="number"
              min={0}
              step={1}
              value={project.pilotBlockingGapsCount}
              onChange={(e) =>
                onUpdateProject({ pilotBlockingGapsCount: Number(e.target.value) || 0 }, 'pilot')
              }
              className="w-full text-sm font-mono tabular-nums border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div>
            <label htmlFor="pilot-notes" className="block text-xs font-semibold text-slate-700 mb-1">
              Pilot Observation Note
            </label>
            <input
              id="pilot-notes"
              type="text"
              value={project.pilotNotes}
              onChange={(e) => onUpdateProject({ pilotNotes: e.target.value }, 'pilot')}
              placeholder="Where did the guide help or add effort?"
              className="w-full text-sm border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        </div>

        <div className="border border-slate-200 rounded-md overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-2.5 px-4">Project</th>
                <th className="py-2.5 px-4 text-right">Topics Resolved / Total</th>
                <th className="py-2.5 px-4 text-right">Musts w/ Source & Test</th>
                <th className="py-2.5 px-4 text-right">Blocking Gaps</th>
                <th className="py-2.5 px-4 text-right">Days / Hours</th>
                <th className="py-2.5 px-4">Handoff</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {allProjects.map((item) => {
                const cov = calculateTopicCoverage(item);
                const ev = calculateEvidenceTestability(item);
                return (
                  <tr key={item.project.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-4 font-medium text-slate-900">
                      {item.project.title}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700">
                      {cov.resolved}/{cov.total} ({cov.percent}%)
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700">
                      {ev.passing}/{ev.totalConfirmedMust} ({ev.percent}%)
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700">
                      {item.project.pilotBlockingGapsCount}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700">
                      {item.project.pilotDaysToApproval}d / {item.project.pilotInterviewerHours}h
                    </td>
                    <td className="py-2.5 px-4 text-xs font-semibold text-slate-700">
                      {item.project.handoffStatus}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
