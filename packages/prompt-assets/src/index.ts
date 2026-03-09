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

