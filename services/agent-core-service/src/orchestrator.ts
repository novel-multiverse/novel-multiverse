import { z } from 'zod';
import type { AgentConfig, AgentTrace, AgentTurn, ToolCall } from '@novel-multiverse/agent-protocol';
import { buildContinueBranchPrompt, promptTasks } from '@novel-multiverse/prompt-assets';
import type { BranchDraft, BranchToolContext } from './branchTools.js';
import { AI_TOOLS, TOOL_DEFINITIONS } from './branchTools.js';
import { BranchToolExecutor } from './branchToolExecutor.js';
import { ScriptedBranchModelAdapter } from './scriptedBranchModelAdapter.js';

const AgentTurnOutputSchema = z.object({
  thought: z.string(),
  tool_calls: z.array(z.object({
    tool: z.string(),
    args: z.record(z.any()),
  })).optional(),
  final_output: z.string().optional(),
  confidence: z.number().min(0).max(1).optional(),
  phase: z.string().optional(),
});

type BranchAgentState = {
  scratchpad: string;
  currentDraft: BranchDraft | null;
  turnCount: number;
};

const DEFAULT_AGENT_CONFIG: AgentConfig = {
  maxTurns: 6,
  maxToolCallsPerTurn: 3,
  enableReaderSimulation: false,
  maxAICalls: 12,
};

export class BranchAgentOrchestrator {
  private readonly state: BranchAgentState = {
    scratchpad: '',
    currentDraft: null,
    turnCount: 0,
  };

  private aiCallCount = 0;

  constructor(
    private readonly context: BranchToolContext,
    private readonly toolExecutor: BranchToolExecutor,
    private readonly modelAdapter: ScriptedBranchModelAdapter,
    private readonly config: AgentConfig = DEFAULT_AGENT_CONFIG,
  ) {}

  async run(): Promise<{
    draft: BranchDraft;
    trace: AgentTrace;
    promptPreview: string;
  }> {
    const promptPreview = buildContinueBranchPrompt({
      branchIntent: this.context.branchIntent,
      sourceNodeTitle: this.context.sourceNodeTitle,
      sourceNodeContent: this.context.sourceNodeContent,
      openLoops: this.context.openLoops,
      continuityNotes: this.context.continuityNotes,
      promptContextDigest: this.context.promptContextDigest,
    });

    this.state.scratchpad = promptPreview;
    const startedAt = Date.now();
    const trace: AgentTrace = {
      turns: [],
      totalTurns: 0,
      totalDurationMs: 0,
      totalToolCalls: 0,
    };

    for (let turn = 0; turn < this.config.maxTurns; turn += 1) {
      this.state.turnCount = turn;
      const turnStartedAt = Date.now();
      const agentTurn = await this.getNextTurn();
      this.aiCallCount += 1;

      const turnRecord = {
        turnIndex: turn,
        thought: agentTurn.thought,
        toolCalls: [] as { tool: string; args: Record<string, any>; result: string }[],
        durationMs: 0,
      };

      if (agentTurn.finalOutput && this.state.currentDraft) {
        turnRecord.durationMs = Date.now() - turnStartedAt;
        trace.turns.push(turnRecord);
        trace.totalTurns = trace.turns.length;
        trace.totalDurationMs = Date.now() - startedAt;
        trace.totalToolCalls = this.countTotalToolCalls(trace);
        return {
          draft: this.state.currentDraft,
          trace,
          promptPreview: `${promptTasks.continueBranchFromNode.system}\n\n${promptPreview}`,
        };
      }

      if (agentTurn.toolCalls && agentTurn.toolCalls.length > 0) {
        const calls = agentTurn.toolCalls.slice(0, this.config.maxToolCallsPerTurn);
        const results: { tool: string; args: Record<string, any>; result: string }[] = [];

        for (const call of calls) {
          if (AI_TOOLS.has(call.tool)) {
            this.aiCallCount += 1;
          }

          let result = await this.toolExecutor.execute(call);
          if (result.startsWith('[WRITE_BRANCH_NODE_SIGNAL]')) {
            const payload = JSON.parse(result.slice('[WRITE_BRANCH_NODE_SIGNAL]'.length)) as {
              scenePlan: string;
              writingNotes: string;
            };
            const draft = await this.executeWriteBranchNode(payload.scenePlan, payload.writingNotes);
            this.state.currentDraft = draft;
            this.toolExecutor.setCurrentDraft(draft);
            result = `Branch draft "${draft.title}" generated (${draft.content.length} chars).`;
          } else if (result.startsWith('[FINISH_SIGNAL]')) {
            turnRecord.durationMs = Date.now() - turnStartedAt;
            results.push({ tool: call.tool, args: call.args, result: '[FINISH_SIGNAL]' });
            turnRecord.toolCalls = results;
            trace.turns.push(turnRecord);
            trace.totalTurns = trace.turns.length;
            trace.totalDurationMs = Date.now() - startedAt;
            trace.totalToolCalls = this.countTotalToolCalls(trace);
            return {
              draft: this.state.currentDraft ?? {
                title: `${this.context.sourceNodeTitle} / Branch`,
                content: result.slice('[FINISH_SIGNAL]'.length),
              },
              trace,
              promptPreview: `${promptTasks.continueBranchFromNode.system}\n\n${promptPreview}`,
            };
          }

          results.push({ tool: call.tool, args: call.args, result });
        }

        turnRecord.toolCalls = results;
        const toolResultsText = results
          .map((entry) => `[Tool: ${entry.tool}]\n${entry.result}`)
          .join('\n\n');
        this.state.scratchpad += `\n\n--- Turn ${turn + 1} ---\nThought: ${agentTurn.thought}\n\n${toolResultsText}`;
      }

      turnRecord.durationMs = Date.now() - turnStartedAt;
      trace.turns.push(turnRecord);
    }

    trace.totalTurns = trace.turns.length;
    trace.totalDurationMs = Date.now() - startedAt;
    trace.totalToolCalls = this.countTotalToolCalls(trace);

    return {
      draft: this.state.currentDraft ?? {
        title: `${this.context.sourceNodeTitle} / Branch`,
        content: '',
      },
      trace,
      promptPreview: `${promptTasks.continueBranchFromNode.system}\n\n${promptPreview}`,
    };
  }

  private async getNextTurn(): Promise<AgentTurn> {
    const raw = await this.modelAdapter.generateTurn({
      userPrompt: this.buildTurnPrompt(),
      context: this.context,
      maxToolCallsPerTurn: this.config.maxToolCallsPerTurn,
    });

    return this.parseAgentResponse(raw);
  }

  private buildTurnPrompt(): string {
    const draftSection = this.state.currentDraft
      ? `\n\n[Current draft]\nTitle: ${this.state.currentDraft.title}\n\n${this.state.currentDraft.content}`
      : '';
    const budgetInfo = `\n[Budget] AI calls ${this.aiCallCount}/${this.config.maxAICalls}, turn ${this.state.turnCount + 1}/${this.config.maxTurns}`;
    return `${this.state.scratchpad}${draftSection}${budgetInfo}\n\nRespond with the next strict JSON action.`;
  }

  private parseAgentResponse(raw: string): AgentTurn {
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return { thought: raw.slice(0, 200) };
    }

    try {
      const parsed = JSON.parse(jsonMatch[0]) as {
        thought?: string;
        tool_calls?: ToolCall[];
        toolCalls?: ToolCall[];
        final_output?: string;
        finalOutput?: string;
        confidence?: number;
        phase?: string;
      };
      const normalized = AgentTurnOutputSchema.safeParse({
        thought: parsed.thought ?? 'No thought provided',
        tool_calls: parsed.tool_calls ?? parsed.toolCalls,
        final_output: parsed.final_output ?? parsed.finalOutput,
        confidence: parsed.confidence,
        phase: parsed.phase,
      });

      if (!normalized.success) {
        return { thought: parsed.thought ?? 'Schema validation failed' };
      }

      return {
        thought: normalized.data.thought,
        toolCalls: normalized.data.tool_calls,
        finalOutput: normalized.data.final_output,
        metadata: normalized.data.confidence != null
          ? {
              confidence: normalized.data.confidence,
              phase: normalized.data.phase ?? 'unknown',
            }
          : undefined,
      };
    } catch {
      return { thought: raw.slice(0, 200) };
    }
  }

  private async executeWriteBranchNode(scenePlan: string, writingNotes: string): Promise<BranchDraft> {
    return this.modelAdapter.generateBranchNode({
      context: this.context,
      scenePlan,
      writingNotes,
    });
  }

  private countTotalToolCalls(trace: AgentTrace): number {
    return trace.turns.reduce((sum, turn) => sum + turn.toolCalls.length, 0);
  }
}

