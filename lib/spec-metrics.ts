import { BRANCH_TOPICS, CORE_TOPICS } from './playbook-data';
import type { ApprovedRevision, ProjectBundle, TopicResponse } from './types';

export interface TopicCoverageResult {
  resolved: number;
  total: number;
  percent: number;
}

export interface EvidenceTestabilityResult {
  passing: number;
  totalConfirmedMust: number;
  percent: number;
}

export interface HandoffReadinessResult {
  isReady: boolean;
  blockers: string[];
}

export function isTopicResolved(response: TopicResponse | undefined): boolean {
  if (!response) return false;
  if (response.status === 'Confirmed') return response.answer.trim().length > 0;
  return response.status === 'Inapplicable' &&
    response.reasonIfInapplicable.trim().length > 0 && response.confirmedBy.trim().length > 0;
}

export function calculateTopicCoverage(bundle: ProjectBundle): TopicCoverageResult {
  const activeTopicIds = [
    ...CORE_TOPICS.map((t) => t.id),
    ...BRANCH_TOPICS.filter((b) => bundle.project.triggeredBranches.includes(b.id)).map((b) => b.id),
  ];

  const responseByTopic = new Map(bundle.topics.map((t) => [t.topicId, t]));
  const resolved = activeTopicIds.filter((topicId) => isTopicResolved(responseByTopic.get(topicId))).length;

  const total = activeTopicIds.length;
  const percent = total === 0 ? 0 : Math.round((resolved / total) * 100);
  return { resolved, total, percent };
}

export function calculateEvidenceTestability(bundle: ProjectBundle): EvidenceTestabilityResult {
  const confirmedMusts = bundle.requirements.filter(
    (r) => r.priority === 'Must' && r.status === 'Confirmed',
  );

  const passing = confirmedMusts.filter(
    (r) => r.sourceRef.trim().length > 0 && r.acceptanceCriteria.trim().length > 0,
  ).length;

  const totalConfirmedMust = confirmedMusts.length;
  const percent =
    totalConfirmedMust === 0 ? 0 : Math.round((passing / totalConfirmedMust) * 100);
  return { passing, totalConfirmedMust, percent };
}

export function evaluateHandoffReadiness(bundle: ProjectBundle): HandoffReadinessResult {
  const blockers: string[] = [];

  const openQuestions = bundle.followUps.filter((f) => f.status === 'Open');
  if (openQuestions.length > 0) {
    blockers.push(
      `${openQuestions.length} open follow-up item${openQuestions.length > 1 ? 's' : ''} (${openQuestions.map((q) => q.code).join(', ')}) must be resolved or formally deferred.`,
    );
  }

  const unconfirmedMusts = bundle.requirements.filter(
    (r) => r.priority === 'Must' && r.status !== 'Confirmed',
  );
  if (unconfirmedMusts.length > 0) {
    blockers.push(
      `${unconfirmedMusts.length} Must requirement${unconfirmedMusts.length > 1 ? 's' : ''} not yet Confirmed (${unconfirmedMusts.map((r) => r.code).join(', ')}).`,
    );
  }

  const missingEvidenceMusts = bundle.requirements.filter(
    (r) =>
      r.priority === 'Must' &&
      r.status === 'Confirmed' &&
      (r.sourceRef.trim().length === 0 || r.acceptanceCriteria.trim().length === 0),
  );
  if (missingEvidenceMusts.length > 0) {
    blockers.push(
      `Confirmed Must requirement${missingEvidenceMusts.length > 1 ? 's' : ''} missing source or acceptance criteria (${missingEvidenceMusts.map((r) => r.code).join(', ')}).`,
    );
  }

  if (bundle.workflows.length === 0) {
    blockers.push('At least one essential workflow (WF-01) must be documented.');
  } else {
    const incompleteWf = bundle.workflows.filter(
      (w) => w.failurePaths.trim().length === 0 || w.recovery.trim().length === 0,
    );
    if (incompleteWf.length > 0) {
      blockers.push(
        `Workflow${incompleteWf.length > 1 ? 's' : ''} missing failure or recovery paths (${incompleteWf.map((w) => w.code).join(', ')}).`,
      );
    }
  }

  if (bundle.revisions.length === 0) {
    blockers.push('No client-approved specification revision snapshot recorded yet.');
  }

  return {
    isReady: blockers.length === 0,
    blockers,
  };
}

export function nextStableId(prefix: string, existingCodes: string[], pad = 3): string {
  const pattern = new RegExp(`^${prefix}-(\\d+)$`);
  let maxNum = 0;
  for (const code of existingCodes) {
    const match = code.trim().match(pattern);
    if (match) {
      const n = Number.parseInt(match[1], 10);
      if (n > maxNum) maxNum = n;
    }
  }
  return `${prefix}-${String(maxNum + 1).padStart(pad, '0')}`;
}

export function nextRevisionVersion(revisions: ApprovedRevision[]): string {
  if (revisions.length === 0) return 'v1.0';
  let maxMinor = -1;
  let maxMajor = 1;
  for (const rev of revisions) {
    const match = rev.version.match(/^v(\d+)\.(\d+)$/);
    if (match) {
      const maj = Number.parseInt(match[1], 10);
      const min = Number.parseInt(match[2], 10);
      if (maj > maxMajor || (maj === maxMajor && min > maxMinor)) {
        maxMajor = maj;
        maxMinor = min;
      }
    }
  }
  if (maxMinor < 0) return `v1.${revisions.length}`;
  return `v${maxMajor}.${maxMinor + 1}`;
}

export function generateSpecificationMarkdown(bundle: ProjectBundle): string {
  const { project, interviews, workflows, accessRules, requirements, followUps, revisions, changes } =
    bundle;

  const lines: string[] = [];
  lines.push(`# User Requirements Specification: ${project.title}`);
  lines.push('');
  lines.push(
    `**Organization:** ${project.organization || 'Not specified'}  |  **Client Contact:** ${project.clientContact || 'Not specified'}  |  **Stage:** ${project.stage}  |  **Revision:** ${project.activeRevision}`,
  );
  lines.push('');
  lines.push('---');
  lines.push('');

  lines.push('## 1. Project and Scope');
  lines.push(`- **Problem Statement:** ${project.problemStatement || 'Pending'}`);
  lines.push(`- **Current Process:** ${project.currentProcess || 'Pending'}`);
  lines.push(`- **Expected Outcome:** ${project.expectedOutcome || 'Pending'}`);
  lines.push(`- **Baseline & Success Target:** ${project.baselineAndTarget || 'Pending'}`);
  lines.push(`- **First-Release Scope:** ${project.firstReleaseScope || 'Pending'}`);
  lines.push(`- **Exclusions & Out of Scope:** ${project.exclusions || 'None recorded'}`);
  lines.push(`- **Budget, Timing & Constraints:** ${project.budgetAndTiming || 'Pending'}`);
  lines.push(
    `- **Contacts:** Process Owner: ${project.processOwner || 'TBD'} | Client Approver: ${project.clientApprover || 'TBD'} | Engineering Reviewer: ${project.engineeringReviewer || 'TBD'}`,
  );
  lines.push('');

  lines.push('## 2. Users and Workflow');
  lines.push('### Roles & Access Matrix');
  if (accessRules.length === 0) {
    lines.push('_No access rules recorded yet._');
  } else {
    lines.push('| Role | Records / Area | Allowed Actions | Conditions & Exceptions |');
    lines.push('| --- | --- | --- | --- |');
    for (const rule of accessRules) {
      lines.push(
        `| ${rule.role} | ${rule.recordArea} | ${rule.allowedActions} | ${rule.conditions || 'None'} |`,
      );
    }
  }
  lines.push('');
  lines.push('### Essential Workflows');
  if (workflows.length === 0) {
    lines.push('_No workflows recorded yet._');
  } else {
    for (const wf of workflows) {
      lines.push(`#### ${wf.code}: ${wf.name}`);
      lines.push(`- **Owner:** ${wf.owner || 'Unassigned'}`);
      lines.push(`- **Trigger:** ${wf.trigger || 'Pending'}`);
      lines.push(`- **Actors & Systems:** ${wf.actorsAndSystems || 'Pending'}`);
      lines.push(`- **Steps:**\n${wf.steps || 'Pending'}`);
      lines.push(`- **Statuses:** ${wf.statuses || 'Pending'}`);
      lines.push(`- **Failure & Exceptions:** ${wf.failurePaths || 'Pending'}`);
      lines.push(`- **Recovery & Escalation:** ${wf.recovery || 'Pending'}`);
      lines.push(`- **Successful Outcome:** ${wf.outcome || 'Pending'}`);
      lines.push('');
    }
  }

  lines.push('## 3. Requirements Register');
  if (requirements.length === 0) {
    lines.push('_No requirements recorded yet._');
  } else {
    for (const req of requirements) {
      lines.push(
        `### ${req.code}: ${req.title} [${req.priority} · ${req.status}]`,
      );
      lines.push(
        `- **Workflow:** ${req.linkedWorkflowCode || 'General'} | **Release:** ${req.releaseTarget || 'Release 1'} | **Source:** ${req.sourceRef || 'Missing'} (${req.confirmingPerson || 'Unconfirmed'})`,
      );
      lines.push(`- **Behaviour / Rule:** ${req.statement}`);
      lines.push(`- **Acceptance Criteria:** ${req.acceptanceCriteria || 'Missing'}`);
      if (req.exceptionNotes) {
        lines.push(`- **Exception Handling:** ${req.exceptionNotes}`);
      }
      if (req.linkedFollowUpCode) {
        lines.push(`- **Linked Follow-up:** ${req.linkedFollowUpCode}`);
      }
      lines.push('');
    }
  }

  lines.push('## 4. Data, Artifacts, and Dependencies');
  lines.push(`- **Sample Forms, Reports & Policies Reviewed:** ${project.sampleArtifacts || 'None recorded'}`);
  if (interviews.length > 0) {
    lines.push('- **Interview Sources:**');
    for (const i of interviews) {
      lines.push(`  - **${i.code}** (${i.date}): ${i.participants} — ${i.workflowDiscussed}`);
    }
  }
  lines.push('');

  lines.push('## 5. Operating Requirements');
  lines.push(project.operatingConstraints || '_Devices, volume, speed, and recovery targets pending._');
  lines.push('');

  lines.push('## 6. Delivery, Open Decisions, and Approval');
  lines.push(`- **Launch & Testing Arrangements:** ${project.launchAndTestingPlan || 'Pending'}`);
  lines.push('');
  lines.push('### Follow-Up & Decision Log');
  if (followUps.length === 0) {
    lines.push('_No open questions, assumptions, or conflicts._');
  } else {
    lines.push('| ID | Linked | Type | Question / Decision | Owner | Target | Status | Resolution |');
    lines.push('| --- | --- | --- | --- | --- | --- | --- | --- |');
    for (const f of followUps) {
      lines.push(
        `| ${f.code} | ${f.linkedCode || '-'} | ${f.kind} | ${f.question} | ${f.owner} | ${f.targetDate} | ${f.status} | ${f.answer || 'Pending'} |`,
      );
    }
  }
  lines.push('');
  lines.push('### Approval & Revision History');
  if (revisions.length === 0) {
    lines.push('_Draft specification — not yet formally approved._');
  } else {
    for (const rev of revisions) {
      lines.push(
        `- **${rev.version}** approved on **${rev.approvedDate}** by **${rev.approverName}** (${rev.approverRole}) — Evidence: ${rev.approvalEvidence}`,
      );
      if (rev.deferrals) {
        lines.push(`  - Agreed deferrals: ${rev.deferrals}`);
      }
    }
  }
  if (changes.length > 0) {
    lines.push('');
    lines.push('### Post-Approval Change Log');
    for (const ch of changes) {
      lines.push(
        `- [${ch.decision}] ${ch.requestReason} (Affects: ${ch.affectedRequirements || 'None'}) -> ${ch.resultingRevision || 'Pending'}`,
      );
    }
  }

  return lines.join('\n');
}
