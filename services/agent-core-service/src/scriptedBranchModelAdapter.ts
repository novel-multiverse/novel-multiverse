import type { BranchDraft } from './branchTools.js';
import type { BranchModelAdapter, DraftRequest, TurnRequest } from './branchModelAdapter.js';

function extractCurrentDraft(prompt: string): string {
  const marker = '[Current draft]';
  const start = prompt.indexOf(marker);
  if (start === -1) {
    return '';
  }
  return prompt.slice(start + marker.length).trim();
}

function normalizeBranchTitle(title: string): string {
  return title.replace(/(?:\s*\/\s*Branch)+$/i, '').trim();
}

export class ScriptedBranchModelAdapter implements BranchModelAdapter {
  async generateTurn(request: TurnRequest): Promise<string> {
    const { userPrompt, context, maxToolCallsPerTurn } = request;

    if (!userPrompt.includes('[Tool: inspect_source_node_snapshot]')) {
      return JSON.stringify({
        thought: 'Inspect inherited state before continuing the branch.',
        tool_calls: [
          { tool: 'inspect_source_node_snapshot', args: {} },
          { tool: 'query_character_state', args: { character_name: 'all' } },
          { tool: 'query_open_loops', args: {} },
        ].slice(0, maxToolCallsPerTurn),
        confidence: 0.62,
        phase: 'research',
      });
    }

    if (!userPrompt.includes('[Tool: design_scene_sequence]')) {
      return JSON.stringify({
        thought: 'Plan the next branch beat against continuity constraints.',
        tool_calls: [
          { tool: 'query_timeline', args: { scope: 'current' } },
          {
            tool: 'design_scene_sequence',
            args: {
              goal: context.branchIntent,
              constraints: context.continuityNotes.join('; ') || 'Keep continuity with the source node.',
            },
          },
        ].slice(0, maxToolCallsPerTurn),
        confidence: 0.71,
        phase: 'design',
      });
    }

    if (!userPrompt.includes('[Current draft]')) {
      return JSON.stringify({
        thought: 'The branch plan is ready; write the next node now.',
        tool_calls: [
          {
            tool: 'write_branch_node',
            args: {
              scene_plan: 'Use the latest design_scene_sequence result as the structural guide.',
              writing_notes: context.continuityNotes.join('; ') || 'Preserve unresolved pressure and leave a fresh hook.',
            },
          },
        ],
        confidence: 0.8,
        phase: 'writing',
      });
    }

    return JSON.stringify({
      thought: 'The generated branch node is coherent enough to submit.',
      tool_calls: [
        {
          tool: 'finish',
          args: {
            branch_text: extractCurrentDraft(userPrompt),
          },
        },
      ],
      confidence: 0.88,
      phase: 'final',
    });
  }

  async generateBranchNode(request: DraftRequest): Promise<BranchDraft> {
    const { context, writingNotes } = request;
    const title = `${normalizeBranchTitle(context.sourceNodeTitle)} / Branch`;
    const firstLoop = context.openLoops[0] ?? 'the unresolved threat';
    const secondLoop = context.openLoops[1] ?? 'the second unresolved thread';
    const continuity = writingNotes || 'Keep the branch tense and forward-driving.';
    const protagonistKey = Object.keys(context.characterStateSnapshot)[0] ?? 'protagonist';
    const protagonist = protagonistKey === 'hero' || protagonistKey === 'protagonist'
      ? 'The protagonist'
      : protagonistKey;
    const mood = typeof context.characterStateSnapshot[protagonistKey]?.mood === 'string'
      ? context.characterStateSnapshot[protagonistKey].mood
      : 'strained';

    const paragraphs = [
      `${context.sourceNodeContent} But in this branch, ${protagonist.toLowerCase()} does not yield to the pressure. Instead, the decision hardens into action: ${context.branchIntent.toLowerCase()}.`,
      `${protagonist} moves while still carrying a ${mood} edge, and the first consequence is immediate. Every step toward the truth drags ${firstLoop} closer, turning inherited doubt into open risk.`,
      `The branch widens when the next clue points toward ${secondLoop}. What looked like a private choice now bends the whole situation around the source node, forcing a faster and more dangerous line of investigation.`,
      `By the end of the node, the branch has momentum but not relief. ${continuity} The hook lands on ${firstLoop}, now sharper than before and impossible to ignore.`,
    ];

    return {
      title,
      content: paragraphs.join('\n\n'),
    };
  }
}
