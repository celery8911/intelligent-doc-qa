/**
 * Mastra 框架集成（简化版）
 *
 * 由于 @mastra/core 的 API 可能变化，此处提供一个工厂函数，
 * 根据 Config_Manager 返回的 ProviderConfig 构建 OpenAI 兼容客户端。
 * 实际 AI 调用在 qaEngine.ts 中通过 OpenAI SDK 完成。
 *
 * 需求：5.1, 5.4
 */

import OpenAI from 'openai';
import type { ProviderConfig } from '../modules/configManager.js';

export interface MastraInstance {
  /** 已配置好的 OpenAI 兼容客户端 */
  aiClient: OpenAI;
  /** 当前使用的模型名称 */
  modelName: string;
  /** provider 类型 */
  providerType: ProviderConfig['providerType'];
}

/**
 * 根据 ProviderConfig 构建 AI 客户端实例。
 * 所有 provider 均通过 OpenAI SDK 的兼容模式调用，只是 baseURL 不同：
 *   - openai:      使用默认 baseURL（https://api.openai.com/v1）
 *   - claude:      使用 config.apiBase（Anthropic 提供 OpenAI 兼容端点）
 *   - deepseek:    baseURL = https://api.deepseek.com
 *   - compatible:  使用 config.apiBase（本地或第三方兼容接口）
 */
export function getMastraInstance(providerConfig: ProviderConfig): MastraInstance {
  let baseURL: string | undefined;

  switch (providerConfig.providerType) {
    case 'openai':
      baseURL = undefined; // 使用 OpenAI SDK 默认值
      break;
    case 'deepseek':
      baseURL = 'https://api.deepseek.com';
      break;
    case 'claude':
    case 'compatible':
      baseURL = providerConfig.apiBase || undefined;
      break;
  }

  const aiClient = new OpenAI({
    apiKey: providerConfig.apiKey,
    baseURL,
  });

  return {
    aiClient,
    modelName: providerConfig.modelName,
    providerType: providerConfig.providerType,
  };
}
