export interface ChatCompletionMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string;
  name?: string;
}

export interface ChatCompletionTool {
  type: 'function';
  function: {
    name: string;
    description?: string;
    parameters: Record<string, unknown>;
  };
}

export interface ChatCompletionResponseUsage {
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
}

export interface ChatCompletionChoiceDelta {
  role?: 'assistant';
  content?: string;
}

export interface ChatCompletionStreamChoice {
  index: number;
  delta: ChatCompletionChoiceDelta;
  finish_reason?: string | null;
}

export interface ChatCompletionStreamEvent {
  id?: string;
  object?: string;
  created?: number;
  model?: string;
  choices: ChatCompletionStreamChoice[];
}

export interface ChatCompletionResponseChoice {
  index: number;
  message: {
    role: 'assistant';
    content: string;
  };
  finish_reason: string | null;
}

export interface ChatCompletionResponse {
  id: string;
  object: string;
  created: number;
  model: string;
  choices: ChatCompletionResponseChoice[];
  usage?: ChatCompletionResponseUsage;
}

export interface ChatCompletionRequest {
  model: string;
  messages: ChatCompletionMessage[];
  stream?: boolean;
  max_tokens?: number;
  temperature?: number;
  tools?: ChatCompletionTool[];
}

export interface VultrModel {
  id: string;
  object: string;
  created?: number;
  owned_by?: string;
  description?: string;
}

export interface ModelsResponse {
  object: string;
  data: VultrModel[];
}