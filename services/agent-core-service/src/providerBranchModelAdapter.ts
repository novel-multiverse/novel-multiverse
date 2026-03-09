import {
  AICallTracer,
  generateTextWithRetry,
  readPrimaryAIConfigFromEnv,
  type AIConfig,
} from '@novel-multiverse/provider-adapters';
import type { BranchDraft } from './branchTools.js';
import type { BranchModelAdapter, DraftRequest, TurnRequest } from './branchModelAdapter.js';
import { ScriptedBranchModelAdapter } from './scriptedBranchModelAdapter.js';

export class ProviderBranchModelAdapter implements BranchModelAdapter {
  constructor(
    private readonly config: AIConfig,
    private readonly tracer: AICallTracer = new AICallTracer(),
  ) {}

  getTracer(): AICallTracer {
    return this.tracer;
  }

  async generateTurn(request: TurnRequest): Promise<string> {
    const response = await generateTextWithRetry(this.config, {
      system: [
        'You are a branch continuation agent for a forkable narrative platform.',
        'Respond with strict JSON only.',
        'Use tool_calls to inspect state, plan scenes, write the branch node, and finish when the draft is ready.',
        `Do not call more than ${request.maxToolCallsPerTurn} tools in one turn.`,
      ].join(' '),
      prompt: request.userPrompt,
      temperature: 0.4,
      maxTokens: 900,
    }, 2, {
      tracer: this.tracer,
      phase: 'drafting',
      timeoutMs: 60_000,
    });

    return response.text;
  }

  async generateBranchNode(request: DraftRequest): Promise<BranchDraft> {
    const response = await generateTextWithRetry(this.config, {
      system: [
        'You write the next node in a branched story graph.',
        'Preserve continuity with the source node and branch intent.',
        'Output only JSON with keys "title" and "content".',
      ].join(' '),
      prompt: [
        `Branch intent: ${request.context.branchIntent}`,
        `Source node title: ${request.context.sourceNodeTitle}`,
        '',
        '[Source content]',
        request.context.sourceNodeContent,
        '',
        '[Scene plan]',
        request.scenePlan,
        '',
        '[Writing notes]',
        request.writingNotes,
        '',
        '[Open loops]',
        request.context.openLoops.join('\n') || '(none)',
        '',
        '[Continuity notes]',
        request.context.continuityNotes.join('\n') || '(none)',
      ].join('\n'),
      temperature: 0.7,
      maxTokens: 1600,
    }, 2, {
      tracer: this.tracer,
      phase: 'drafting',
      timeoutMs: 120_000,
    });

    const match = response.text.match(/\{[\s\S]*\}/);
    if (!match) {
      return {
        title: `${request.context.sourceNodeTitle} / Branch`,
        content: response.text.trim(),
      };
    }

    try {
      const parsed = JSON.parse(match[0]) as { title?: string; content?: string };
      return {
        title: parsed.title?.trim() || `${request.context.sourceNodeTitle} / Branch`,
        content: parsed.content?.trim() || response.text.trim(),
      };
    } catch {
      return {
        title: `${request.context.sourceNodeTitle} / Branch`,
        content: response.text.trim(),
      };
    }
  }
}

export function createBranchModelAdapter(): BranchModelAdapter {
  const config = readPrimaryAIConfigFromEnv();
  if (!config) {
    return new ScriptedBranchModelAdapter();
  }
  return new ProviderBranchModelAdapter(config);
}
