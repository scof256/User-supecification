export type ProjectStage =
  | 'Discovery'
  | 'Drafting'
  | 'Client Review'
  | 'Approved'
  | 'Handoff Complete';

export type TopicStatus = 'Unanswered' | 'Confirmed' | 'Inapplicable';
export type RequirementPriority = 'Must' | 'Should' | 'Later';
export type RequirementStatus = 'Draft' | 'Confirmed' | 'Needs decision';
export type FollowUpKind = 'Question' | 'Assumption' | 'Conflict';
export type FollowUpStatus = 'Open' | 'Resolved' | 'Deferred';
export type HandoffStatus = 'Pending' | 'Ready for design' | 'Follow-up required';
export type ChangeDecision = 'Pending' | 'Approved' | 'Deferred' | 'Rejected';

export type WorkspaceSection =
  | 'overview'
  | 'intake'
  | 'interview'
  | 'workflows'
  | 'requirements'
  | 'followups'
  | 'specification'
  | 'handoff';

export interface TopicResponse {
  id: string;
  topicId: string;
  status: TopicStatus;
  answer: string;
  sourceRef: string;
  reasonIfInapplicable: string;
  confirmedBy: string;
}

export interface InterviewRecord {
  id: string;
  code: string;
  date: string;
  participants: string;
  workflowDiscussed: string;
  evidenceReviewed: string;
  confirmedFacts: string;
  questionsConflicts: string;
  correctionsNext: string;
}

export interface WorkflowRecord {
  id: string;
  code: string;
  name: string;
  owner: string;
  trigger: string;
  actorsAndSystems: string;
  steps: string;
  statuses: string;
  failurePaths: string;
  recovery: string;
  outcome: string;
}

export interface AccessRule {
  id: string;
  role: string;
  recordArea: string;
  allowedActions: string;
  conditions: string;
}

export interface RequirementRecord {
  id: string;
  code: string;
  title: string;
  linkedWorkflowCode: string;
  statement: string;
  priority: RequirementPriority;
  releaseTarget: string;
  status: RequirementStatus;
  sourceRef: string;
  sourceDate: string;
  confirmingPerson: string;
  acceptanceCriteria: string;
  exceptionNotes: string;
  linkedFollowUpCode: string;
}

export interface FollowUpItem {
  id: string;
  code: string;
  kind: FollowUpKind;
  linkedCode: string;
  question: string;
  owner: string;
  targetDate: string;
  status: FollowUpStatus;
  answer: string;
  evidence: string;
}

export interface ApprovedRevision {
  id: string;
  version: string;
  approverName: string;
  approverRole: string;
  approvedDate: string;
  approvalEvidence: string;
  deferrals: string;
  effectiveScope: string;
  markdownSnapshot: string;
}

export interface ChangeRequest {
  id: string;
  requestReason: string;
  affectedRequirements: string;
  impact: string;
  decision: ChangeDecision;
  approver: string;
  resultingRevision: string;
}

export interface SpecProject {
  id: string;
  title: string;
  organization: string;
  clientContact: string;
  stage: ProjectStage;
  activeRevision: string;
  triggeredBranches: string[];
  problemStatement: string;
  currentProcess: string;
  expectedOutcome: string;
  baselineAndTarget: string;
  firstReleaseScope: string;
  exclusions: string;
  userGroups: string;
  processOwner: string;
  clientApprover: string;
  engineeringReviewer: string;
  budgetAndTiming: string;
  sampleArtifacts: string;
  operatingConstraints: string;
  launchAndTestingPlan: string;
  handoffReviewer: string;
  handoffDate: string;
  handoffStatus: HandoffStatus;
  handoffGaps: string;
  handoffTechDecisions: string;
  handoffChecklistDone: string[];
  pilotDaysToApproval: number;
  pilotInterviewerHours: number;
  pilotBlockingGapsCount: number;
  pilotNotes: string;
  updatedAtIso: string;
}

export interface ProjectBundle {
  project: SpecProject;
  topics: TopicResponse[];
  interviews: InterviewRecord[];
  workflows: WorkflowRecord[];
  accessRules: AccessRule[];
  requirements: RequirementRecord[];
  followUps: FollowUpItem[];
  revisions: ApprovedRevision[];
  changes: ChangeRequest[];
}

export interface CoreTopicDefinition {
  id: string;
  index: number;
  title: string;
  questions: string[];
  capture: string;
}

export interface BranchTopicDefinition {
  id: string;
  triggerLabel: string;
  questions: string[];
}

export interface HandoffCheckDefinition {
  id: string;
  discoveryInput: string;
  supportsInDesign: string;
}
