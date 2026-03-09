export const promptTasks = {
  continueBranchFromNode: {
    system: 'You continue a story branch from a stable source node while preserving state continuity.',
    instruction: 'Respect the source node snapshot, branch intent, and unresolved loops.',
  },
  repairBranchConsistency: {
    system: 'You repair continuity issues inside a story branch.',
    instruction: 'Keep branch intent intact while fixing state and logic drift.',
  },
} as const;

export function buildContinueBranchPrompt(input: {
  branchIntent: string;
  sourceNodeTitle: string;
  sourceNodeContent: string;
  openLoops: string[];
  continuityNotes: string[];
  promptContextDigest: string;
}): string {
  const openLoops = input.openLoops.length > 0 ? input.openLoops.map((item, index) => `${index + 1}. ${item}`).join('\n') : '(none)';
  const continuityNotes = input.continuityNotes.length > 0
    ? input.continuityNotes.map((item, index) => `${index + 1}. ${item}`).join('\n')
    : '(none)';

  return [
    `Branch intent: ${input.branchIntent}`,
    `Source node: ${input.sourceNodeTitle}`,
    '',
    '[Source content]',
    input.sourceNodeContent,
    '',
    '[Open loops]',
    openLoops,
    '',
    '[Continuity notes]',
    continuityNotes,
    '',
    '[Context digest]',
    input.promptContextDigest || '(empty)',
  ].join('\n');
}
