export type ModelProvider = 'openai' | 'gemini' | 'deepseek' | 'custom';

export type ProviderConfig = {
  provider: ModelProvider;
  model: string;
  apiKeyEnv?: string;
};

export type TextGenerationRequest = {
  system?: string;
  prompt: string;
  temperature?: number;
  maxTokens?: number;
};

export type TextGenerationResult = {
  text: string;
  provider: ModelProvider;
  model: string;
};

export interface TextGenerationAdapter {
  generateText(request: TextGenerationRequest): Promise<TextGenerationResult>;
}

