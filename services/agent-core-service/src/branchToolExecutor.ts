import type { ToolCall } from '@novel-multiverse/agent-protocol';
import type { BranchDraft, BranchToolContext } from './branchTools.js';

export class BranchToolExecutor {
  private currentDraft: BranchDraft | null = null;

  constructor(private readonly ctx: BranchToolContext) {}

  getContext(): BranchToolContext {
    return this.ctx;
  }

  setCurrentDraft(draft: BranchDraft | null): void {
    this.currentDraft = draft;
  }

  getCurrentDraft(): BranchDraft | null {
    return this.currentDraft;
  }

  async execute(call: ToolCall): Promise<string> {
    switch (call.tool) {
      case 'inspect_source_node_snapshot':
        return this.inspectSourceNodeSnapshot();
      case 'query_character_state':
        return this.queryCharacterState(String(call.args.character_name ?? 'all'));
      case 'query_timeline':
        return this.queryTimeline(String(call.args.scope ?? 'current'));
      case 'query_open_loops':
        return this.queryOpenLoops();
      case 'design_scene_sequence':
        return this.designSceneSequence(String(call.args.goal ?? ''), String(call.args.constraints ?? ''));
      case 'write_branch_node':
        return this.writeBranchNode(String(call.args.scene_plan ?? ''), String(call.args.writing_notes ?? ''));
      case 'finish':
        return '[FINISH_SIGNAL]' + String(call.args.branch_text ?? '');
      default:
        return `Unknown tool: ${call.tool}`;
    }
  }

  private inspectSourceNodeSnapshot(): string {
    return JSON.stringify({
      storyId: this.ctx.storyId,
      sourceNodeId: this.ctx.sourceNodeId,
      sourceNodeTitle: this.ctx.sourceNodeTitle,
      inheritedWorldStateKeys: Object.keys(this.ctx.worldStateSnapshot),
      inheritedCharacterKeys: Object.keys(this.ctx.characterStateSnapshot),
      inheritedTimelineKeys: Object.keys(this.ctx.timelineSnapshot),
      openLoopCount: this.ctx.openLoops.length,
      digest: this.ctx.promptContextDigest || '(empty)',
    }, null, 2);
  }

  private queryCharacterState(name: string): string {
    if (name === 'all') {
      return JSON.stringify(this.ctx.characterStateSnapshot, null, 2);
    }
    const entry = this.ctx.characterStateSnapshot[name];
    return JSON.stringify(entry ?? { missing: name }, null, 2);
  }

  private queryTimeline(scope: string): string {
    return JSON.stringify({
      scope,
      snapshot: this.ctx.timelineSnapshot,
    }, null, 2);
  }

  private queryOpenLoops(): string {
    return JSON.stringify({
      openLoops: this.ctx.openLoops,
      continuityNotes: this.ctx.continuityNotes,
    }, null, 2);
  }

  private designSceneSequence(goal: string, constraints: string): string {
    const firstLoop = this.ctx.openLoops[0] ?? 'the first unresolved pressure';
    const secondLoop = this.ctx.openLoops[1] ?? 'the next consequence of the branch';

    return JSON.stringify({
      branchIntent: this.ctx.branchIntent,
      goal: goal || this.ctx.branchIntent,
      constraints,
      scenes: [
        {
          order: 1,
          purpose: 'Make the branch decision explicit and irreversible',
          conflict: `Choosing the branch path immediately intensifies ${firstLoop}`,
          emotionalBeat: 'hesitation -> defiance',
        },
        {
          order: 2,
          purpose: 'Reveal a new pressure linked to the source node',
          conflict: `The decision triggers a response tied to ${secondLoop}`,
          emotionalBeat: 'pressure -> calculation',
        },
        {
          order: 3,
          purpose: 'End on a hook that widens the branch consequence',
          conflict: 'The branch solves nothing cleanly and opens a bigger problem',
          emotionalBeat: 'brief control -> sharper danger',
        },
      ],
      hook: `Close on a sharper question around ${firstLoop}.`,
    }, null, 2);
  }

  private writeBranchNode(scenePlan: string, writingNotes: string): string {
    return '[WRITE_BRANCH_NODE_SIGNAL]' + JSON.stringify({ scenePlan, writingNotes });
  }
}

