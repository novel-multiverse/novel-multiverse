export const copilotExtractionManifest = {
  providerLayer: [
    '../novel-copilot/src/services/aiClient.ts',
    '../novel-copilot/src/services/configManager.ts',
  ],
  agentLayer: [
    '../novel-copilot/src/agent/orchestrator.ts',
    '../novel-copilot/src/agent/toolExecutor.ts',
    '../novel-copilot/src/agent/tools.ts',
    '../novel-copilot/src/agent/types.ts',
  ],
  contextAndQualityLayer: [
    '../novel-copilot/src/contextOptimizer.ts',
    '../novel-copilot/src/narrative/pacingController.ts',
    '../novel-copilot/src/qc/multiDimensionalQC.ts',
  ],
} as const;

