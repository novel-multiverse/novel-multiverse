import type { BranchContinuationContext, ToolDefinition } from '@novel-multiverse/agent-protocol';

export type BranchToolContext = BranchContinuationContext & {
  branchId: string;
  branchIntent: string;
  maxNewNodes: number;
};

export type BranchDraft = {
  title: string;
  content: string;
};

export const AI_TOOLS = new Set([
  'design_scene_sequence',
  'write_branch_node',
]);

export const TOOL_DEFINITIONS: ToolDefinition[] = [
  {
    name: 'inspect_source_node_snapshot',
    description: 'Inspect the source node snapshot before continuing the branch.',
    parameters: {},
  },
  {
    name: 'query_character_state',
    description: 'Read the active character state snapshot from the source node.',
    parameters: {
      character_name: {
        type: 'string',
        description: 'Character name or "all"',
        required: false,
      },
    },
  },
  {
    name: 'query_timeline',
    description: 'Read the timeline snapshot anchored at the source node.',
    parameters: {
      scope: {
        type: 'string',
        description: 'Scope of timeline inspection',
        required: false,
      },
    },
  },
  {
    name: 'query_open_loops',
    description: 'Inspect unresolved threads inherited from the source node.',
    parameters: {},
  },
  {
    name: 'design_scene_sequence',
    description: 'Design the next branch beat sequence before writing.',
    parameters: {
      goal: {
        type: 'string',
        description: 'The immediate branch continuation goal',
        required: true,
      },
      constraints: {
        type: 'string',
        description: 'Extra continuity constraints',
        required: false,
      },
    },
  },
  {
    name: 'write_branch_node',
    description: 'Generate the next branch node content after planning.',
    parameters: {
      scene_plan: {
        type: 'string',
        description: 'Structured scene plan',
        required: true,
      },
      writing_notes: {
        type: 'string',
        description: 'Continuity and tone notes',
        required: true,
      },
    },
  },
  {
    name: 'finish',
    description: 'Submit the final generated branch node text.',
    parameters: {
      branch_text: {
        type: 'string',
        description: 'The final generated branch node content',
        required: true,
      },
    },
  },
];

