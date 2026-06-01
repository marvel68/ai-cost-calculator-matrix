import openai from "../../data/providers/openai.json";
import anthropic from "../../data/providers/anthropic.json";

export type Pricing = {
  input_per_million: number;
  output_per_million: number;
  cached_input_per_million?: number;
  cache_write_5m_per_million?: number;
  cache_write_1h_per_million?: number;
};

export type ModelRule = {
  id: string;
  display_name: string;
  family?: string;
  context_window: number | null;
  pricing: Pricing;
  updated_at: string;
};

export type ProviderRule = {
  provider: string;
  display_name: string;
  source_url: string;
  currency: string;
  billing_unit: string;
  models: ModelRule[];
};

export const providers = [openai, anthropic] as ProviderRule[];

export function findModel(providerId: string, modelId: string): ModelRule {
  const provider = providers.find((item) => item.provider === providerId);
  const model = provider?.models.find((item) => item.id === modelId);

  if (!provider || !model) {
    throw new Error(`Missing pricing rule for ${providerId}/${modelId}`);
  }

  return model;
}

export function findProvider(providerId: string): ProviderRule {
  const provider = providers.find((item) => item.provider === providerId);

  if (!provider) {
    throw new Error(`Missing provider ${providerId}`);
  }

  return provider;
}

export function costForTokens(model: ModelRule, inputTokens: number, outputTokens: number, cachedInputTokens = 0) {
  const billableInput = Math.max(inputTokens - cachedInputTokens, 0);
  const input = (billableInput / 1_000_000) * model.pricing.input_per_million;
  const cached = (cachedInputTokens / 1_000_000) * (model.pricing.cached_input_per_million || 0);
  const output = (outputTokens / 1_000_000) * model.pricing.output_per_million;

  return {
    input,
    cached,
    output,
    total: input + cached + output
  };
}

export function formatUsd(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: value < 0.01 ? 6 : 4
  }).format(value);
}
