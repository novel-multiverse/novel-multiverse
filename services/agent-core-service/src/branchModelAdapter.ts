import type { BranchDraft, BranchToolContext } from './branchTools.js';

export type TurnRequest = {
  userPrompt: string;
  context: BranchToolContext;
  maxToolCallsPerTurn: number;
};

export type DraftRequest = {
  context: BranchToolContext;
  scenePlan: string;
  writingNotes: string;
};

export interface BranchModelAdapter {
  generateTurn(request: TurnRequest): Promise<string>;
  generateBranchNode(request: DraftRequest): Promise<BranchDraft>;
}

