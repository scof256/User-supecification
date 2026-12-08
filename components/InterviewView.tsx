'use client';

import { useState } from 'react';
import { ChevronDown, ChevronUp, CircleHelp, FolderOpen, GitBranch, Plus, Trash2 } from 'lucide-react';
import {
  BRANCH_TOPICS,
  CORE_TOPICS,
  INTERVIEW_PACING,
  OPENING_QUESTION,
  READBACK_QUESTION,
} from '@/lib/playbook-data';
import { calculateTopicCoverage, isTopicResolved, nextStableId } from '@/lib/spec-metrics';
import type { InterviewRecord, ProjectBundle, TopicResponse, TopicStatus } from '@/lib/types';

interface InterviewViewProps {
  bundle: ProjectBundle;
  onToggleBranch: (branchId: string) => void;
  onUpsertTopic: (response: TopicResponse) => void;
  onAddInterview: (record: InterviewRecord) => void;
  onUpdateInterview: (record: InterviewRecord) => void;
  onDeleteInterview: (id: string) => void;
}

const INTERVIEW_PANELS = [
  { id: 'questions', label: 'Interview questions', icon: CircleHelp },
  { id: 'sessions', label: 'Session notes', icon: FolderOpen },
  { id: 'extra', label: 'Extra topics', icon: GitBranch },
] as const;

const STATUS_LABELS: Record<TopicStatus, string> = {
  Unanswered: 'To discuss',
  Confirmed: 'Confirmed',
  Inapplicable: 'Doesn’t apply',
};

export function InterviewView({
  bundle,
  onToggleBranch,
  onUpsertTopic,
  onAddInterview,
  onUpdateInterview,
  onDeleteInterview,
}: InterviewViewProps) {
  const coverage = calculateTopicCoverage(bundle);
  const responseMap = new Map(bundle.topics.map((t) => [t.topicId, t]));
  const activeExtraTopics = BRANCH_TOPICS.filter(({ id }) => bundle.project.triggeredBranches.includes(id));
  const pendingCoreTopic = CORE_TOPICS.find(({ id }) => !isTopicResolved(responseMap.get(id)));
  const pendingExtraTopic = activeExtraTopics.find(({ id }) => !isTopicResolved(responseMap.get(id)));
  const [panel, setPanel] = useState<(typeof INTERVIEW_PANELS)[number]['id']>(
    !pendingCoreTopic && pendingExtraTopic ? 'extra' : 'questions',
  );
  const [expandedTopic, setExpandedTopic] = useState<string | null>(
    (pendingCoreTopic ?? pendingExtraTopic ?? CORE_TOPICS[0]).id,
  );
  const [showGuide, setShowGuide] = useState(false);
  const [newIntDate, setNewIntDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [newIntParticipants, setNewIntParticipants] = useState('');
  const [newIntWorkflow, setNewIntWorkflow] = useState('');
  const [formError, setFormError] = useState('');

  const getTopicState = (topicId: string): TopicResponse => {
    return (
      responseMap.get(topicId) ?? {
        id: `topic-${topicId}`,
        topicId,
        status: 'Unanswered',
        answer: '',
        sourceRef: '',
        reasonIfInapplicable: '',
        confirmedBy: '',
      }
    );
  };

  const handleAddSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newIntParticipants.trim()) {
      setFormError('List at least the client participant(s) and interviewer.');
      return;
    }
    const code = nextStableId(
      'INT',
      bundle.interviews.map((i) => i.code),
      2,
    );
    const created: InterviewRecord = {
      id: `int-${Date.now().toString(36)}`,
      code,
      date: newIntDate || new Date().toISOString().slice(0, 10),
      participants: newIntParticipants.trim(),
      workflowDiscussed: newIntWorkflow.trim(),
      evidenceReviewed: '',
      confirmedFacts: '',
      questionsConflicts: '',
      correctionsNext: '',
    };
    onAddInterview(created);
    setNewIntParticipants('');
    setNewIntWorkflow('');
    setFormError('');
  };

  const renderTopicCard = (
    topicId: string,
    heading: string,
    questions: string[],
    captureHint?: string,
  ) => {
    const resp = getTopicState(topicId);
    const isExpanded = expandedTopic === topicId;
    const isResolved = isTopicResolved(resp);
    const statusLabel = resp.status === 'Unanswered' || isResolved ? STATUS_LABELS[resp.status] : 'Needs notes';
    const updateField = (patch: Partial<TopicResponse>) => {
      onUpsertTopic({
        ...resp,
        ...patch,
      });
    };

    return (
      <article key={topicId} className="surface interview-topic">
        <h3>
          <button
            type="button"
            id={`${topicId}-heading`}
            className="topic-summary"
            aria-expanded={isExpanded}
            aria-controls={`${topicId}-content`}
            onClick={() => setExpandedTopic(isExpanded ? null : topicId)}
          >
            <span className="topic-title">{heading}</span>
            <span className={`step-status ${isResolved ? 'topic-resolved' : ''}`}>{statusLabel}</span>
            <ChevronDown aria-hidden="true" />
          </button>
        </h3>
        <div
          id={`${topicId}-content`}
          aria-labelledby={`${topicId}-heading`}
          className="topic-content"
          hidden={!isExpanded}
        >
          <div className="topic-prompts">
            <h4>Ask the client</h4>
            <ul>
              {questions.map((question) => <li key={question}>{question}</li>)}
            </ul>
            {captureHint && <p>{captureHint}</p>}
          </div>

          <div
            role="group"
            aria-label={`Status for ${heading}`}
            className="inline-flex max-w-full flex-wrap items-center gap-0.5 p-0.5 bg-slate-100 rounded-md"
          >
            {(['Unanswered', 'Confirmed', 'Inapplicable'] as TopicStatus[]).map((statusOption) => {
              const active = resp.status === statusOption;
              return (
                <button
                  key={statusOption}
                  type="button"
                  aria-pressed={active}
                  onClick={() => updateField({ status: statusOption })}
                  className={`px-2.5 py-2 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? statusOption === 'Confirmed'
                        ? 'bg-emerald-700 text-white'
                        : statusOption === 'Inapplicable'
                          ? 'bg-slate-700 text-white'
                          : 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {STATUS_LABELS[statusOption]}
                </button>
              );
            })}
          </div>

          {resp.status === 'Inapplicable' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
              <div>
                <label
                  htmlFor={`${topicId}-reason`}
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Why doesn’t this apply?
                </label>
                <input
                  id={`${topicId}-reason`}
                  type="text"
                  value={resp.reasonIfInapplicable}
                  onChange={(e) => updateField({ reasonIfInapplicable: e.target.value })}
                  placeholder="e.g. No historical records migrated in Release 1"
                  className="w-full text-sm border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div>
                <label
                  htmlFor={`${topicId}-inapp-by`}
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Confirmed By
                </label>
                <input
                  id={`${topicId}-inapp-by`}
                  type="text"
                  value={resp.confirmedBy}
                  onChange={(e) => updateField({ confirmedBy: e.target.value })}
                  placeholder="Client representative name"
                  className="w-full text-sm border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <div>
                <label
                  htmlFor={`${topicId}-answer`}
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Client answer
                </label>
                <textarea
                  id={`${topicId}-answer`}
                  rows={2}
                  value={resp.answer}
                  onChange={(e) => updateField({ answer: e.target.value })}
                  placeholder="Capture the client’s answer, a specific number, or an example."
                  className="w-full text-sm border border-slate-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor={`${topicId}-source`}
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Source Reference
                  </label>
                  <input
                    id={`${topicId}-source`}
                    type="text"
                    value={resp.sourceRef}
                    onChange={(e) => updateField({ sourceRef: e.target.value })}
                    placeholder="e.g. INT-02, note 4"
                    className="w-full text-sm border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label
                    htmlFor={`${topicId}-confirmed-by`}
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Confirming Person
                  </label>
                  <input
                    id={`${topicId}-confirmed-by`}
                    type="text"
                    value={resp.confirmedBy}
                    onChange={(e) => updateField({ confirmedBy: e.target.value })}
                    placeholder="e.g. Hannah Reid"
                    className="w-full text-sm border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </article>
    );
  };

  return (
    <div className="space-y-6">
      <div className="workspace-heading section-heading-actions">
        <div>
          <h1>Client interview</h1>
          <p>Use the questions during the call and record what the client confirms.</p>
        </div>
        <div className="interview-progress">
          <span>Topics covered</span>
          <strong>{coverage.resolved} of {coverage.total}</strong>
          <progress max={coverage.total} value={coverage.resolved} aria-label="Topics covered" />
        </div>
      </div>

      <div className="section-switcher" role="group" aria-label="Client interview sections">
        {INTERVIEW_PANELS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            aria-pressed={panel === id}
            onClick={() => {
              if (panel === id) return;
              setPanel(id);
              if (id === 'questions') setExpandedTopic(pendingCoreTopic?.id ?? CORE_TOPICS[0].id);
              if (id === 'extra') setExpandedTopic(pendingExtraTopic?.id ?? activeExtraTopics[0]?.id ?? null);
            }}
          >
            <Icon aria-hidden="true" /> {label}
          </button>
        ))}
      </div>

      {panel === 'questions' && (
        <div className="space-y-5">
          {/* Collapsible 60-Min Pacing & Question Prompts */}
          <section className="bg-white border border-slate-200 rounded-lg">
            <button
              type="button"
              onClick={() => setShowGuide((v) => !v)}
              aria-expanded={showGuide}
              className="w-full px-5 py-3.5 flex items-center justify-between gap-4 text-left hover:bg-slate-50 transition-colors rounded-lg"
            >
              <span className="text-sm font-semibold text-slate-900">
                Open the 60-minute interview guide
              </span>
              {showGuide ? (
                <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
              )}
            </button>

            {showGuide && (
              <div className="px-5 pb-5 pt-2 border-t border-slate-200 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {INTERVIEW_PACING.map((slot) => (
                    <div key={slot.minutes} className="p-3 bg-slate-50 border border-slate-200 rounded-md space-y-1">
                      <div className="font-mono tabular-nums text-xs font-semibold text-blue-700">
                        {slot.minutes}
                      </div>
                      <div className="text-xs font-semibold text-slate-900">{slot.focus}</div>
                      <p className="text-xs text-slate-600 leading-relaxed">{slot.prompt}</p>
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-700">
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-md">
                    <span className="font-semibold text-slate-900 block mb-1">Opening question</span>
                    “{OPENING_QUESTION}”
                  </div>
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-md">
                    <span className="font-semibold text-slate-900 block mb-1">Check your understanding</span>
                    “{READBACK_QUESTION}”
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* 9 Core Discovery Topics */}
          <section className="space-y-4">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Core interview topics
            </h2>
            <div className="grid gap-2.5">
              {CORE_TOPICS.map((topic) =>
                renderTopicCard(
                  topic.id,
                  topic.title,
                  topic.questions,
                  topic.capture,
                ),
              )}
            </div>
          </section>
        </div>
      )}
      {panel === 'sessions' && (
        <div>
          {/* Interview Sessions Log (Appendix A) */}
          <section className="space-y-4">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Interview sessions ({bundle.interviews.length})
            </h2>

            <form
              onSubmit={handleAddSession}
              className="bg-white border border-slate-200 rounded-lg p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
            >
              <div className="md:col-span-3">
                <label htmlFor="new-int-date" className="block text-xs font-semibold text-slate-700 mb-1">
                  Session Date
                </label>
                <input
                  id="new-int-date"
                  type="date"
                  value={newIntDate}
                  onChange={(e) => setNewIntDate(e.target.value)}
                  className="w-full text-sm font-mono tabular-nums border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div className="md:col-span-4">
                <label htmlFor="new-int-part" className="block text-xs font-semibold text-slate-700 mb-1">
                  Participants *
                </label>
                <input
                  id="new-int-part"
                  type="text"
                  value={newIntParticipants}
                  onChange={(e) => {
                    setNewIntParticipants(e.target.value);
                    if (formError) setFormError('');
                  }}
                  placeholder="e.g. Hannah Reid, Alex Patel"
                  className="w-full text-sm border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div className="md:col-span-3">
                <label htmlFor="new-int-wf" className="block text-xs font-semibold text-slate-700 mb-1">
                  Workflow / Case Discussed
                </label>
                <input
                  id="new-int-wf"
                  type="text"
                  value={newIntWorkflow}
                  onChange={(e) => setNewIntWorkflow(e.target.value)}
                  placeholder="e.g. WF-01 Exception cases"
                  className="w-full text-sm border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div className="md:col-span-2">
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-600 rounded-md hover:bg-blue-700 whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  Log Session
                </button>
              </div>
              {formError && <p className="md:col-span-12 text-xs text-red-600">{formError}</p>}
            </form>

            <div className="space-y-3">
              {bundle.interviews.map((session) => (
                <div key={session.id} className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="font-mono tabular-nums font-semibold text-blue-700">
                        {session.code}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span className="font-mono tabular-nums text-xs text-slate-600">
                        {session.date}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span className="font-medium text-slate-900">{session.participants}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteInterview(session.id)}
                      aria-label={`Delete interview ${session.code}`}
                      className="p-1.5 text-slate-400 hover:text-red-600 rounded"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Confirmed Facts & Decisions
                      </label>
                      <textarea
                        rows={2}
                        value={session.confirmedFacts}
                        onChange={(e) =>
                          onUpdateInterview({ ...session, confirmedFacts: e.target.value })
                        }
                        className="w-full text-sm border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Evidence Reviewed & Follow-up Corrections
                      </label>
                      <textarea
                        rows={2}
                        value={session.evidenceReviewed}
                        onChange={(e) =>
                          onUpdateInterview({ ...session, evidenceReviewed: e.target.value })
                        }
                        className="w-full text-sm border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
      {panel === 'extra' && (
        <div>
          {/* Triggered Follow-Up Branches */}
          <section className="space-y-4">
            <div className="space-y-1">
              <h2 className="font-display text-base font-semibold text-slate-900">
                Ask about features that apply
              </h2>
              <p className="text-xs text-slate-600">
                Select features the client mentions, such as payments or bookings, to add their questions to your interview.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {BRANCH_TOPICS.map((branch) => {
                const active = bundle.project.triggeredBranches.includes(branch.id);
                return (
                  <button
                    key={branch.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onToggleBranch(branch.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {active ? 'Active: ' : '+ '}
                    {branch.triggerLabel}
                  </button>
                );
              })}
            </div>

            <div className="grid gap-2.5">
              {activeExtraTopics.map((topic) => renderTopicCard(topic.id, topic.triggerLabel, topic.questions))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
