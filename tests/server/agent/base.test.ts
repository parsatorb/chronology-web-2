/**
 * Unit tests for the BaseAgent
 */
import { describe, it, expect, jest, beforeEach } from '@jest/globals';
import { BaseAgent } from '@server/agent/base';
import type { BaseLLMProvider } from '@server/llm/base';
import type BaseTool from '@server/tools/base';

interface MockTool extends BaseTool {
  execute: jest.MockedFunction<() => Promise<{ result: string }>>;
  getMetadata: jest.MockedFunction<() => {
    name: string;
    description: string;
    parameters: Record<string, any>;
  }>;
}

describe('BaseAgent', () => {
  let baseAgent: BaseAgent;
  let mockLLMProvider: jest.Mocked<BaseLLMProvider>;
  let mockTools: Record<string, MockTool>;

  beforeEach(() => {
    // Create mock LLM provider
    mockLLMProvider = {
      generateCompletion: jest.fn().mockResolvedValue('Test response'),
      generateChatCompletion: jest.fn(),
      initialize: jest.fn()
    } as unknown as jest.Mocked<BaseLLMProvider>;

    // Create mock tools
    mockTools = {
      test_tool: {
        name: 'test_tool',
        description: 'Test tool',
        execute: jest.fn().mockResolvedValue({ result: 'Test result' }),
        getMetadata: jest.fn().mockReturnValue({
          name: 'test_tool',
          description: 'Test tool',
          parameters: {}
        }),
        initialize: jest.fn(),
        getParameterSchema: jest.fn()
      } as unknown as MockTool
    };

    // Create a new instance of BaseAgent before each test
    baseAgent = new BaseAgent({}, mockLLMProvider, mockTools);
    baseAgent.description = 'Test agent for unit tests';
  });

  describe('constructor', () => {
    it('should initialize with the correct properties', () => {
      expect(baseAgent.name).toBe('BaseAgent');
      expect(baseAgent.description).toBe('Test agent for unit tests');
      expect(baseAgent.memory).toEqual([]);
      expect(baseAgent.config.maxMemorySize).toBeUndefined();
      expect(baseAgent.llmProvider).toBe(mockLLMProvider);
      expect(baseAgent.tools).toBe(mockTools);
    });

    it('should use default values when options are not provided', () => {
      const agent = new BaseAgent();
      expect(agent.name).toBe('BaseAgent');
      expect(agent.description).toBe('Base agent');
      expect(agent.memory).toEqual([]);
      expect(agent.config.maxMemorySize).toBeUndefined();
      expect(agent.llmProvider).toBeNull();
      expect(agent.tools).toEqual({});
    });
  });

  describe('initialize', () => {
    it('should resolve without errors', async () => {
      await expect(baseAgent.initialize()).resolves.not.toThrow();
    });
  });

  describe('addMemory', () => {
    it('should add an item to memory', () => {
      const entry = { question: 'test question', answer: 'test answer' };
      baseAgent.addMemory(entry);
      expect(baseAgent.memory).toHaveLength(1);
      expect(baseAgent.memory[0]).toEqual({
        ...entry,
        timestamp: expect.any(String)
      });
    });

    it('should limit memory size if configured', () => {
      baseAgent.config.maxMemorySize = 3;

      // Add more items than the memory limit
      for (let i = 0; i < 5; i++) {
        baseAgent.addMemory({ index: i });
      }

      // Memory should be limited to 3 items (the most recent ones)
      expect(baseAgent.memory).toHaveLength(3);
      expect(baseAgent.memory[0].index).toBe(2);
      expect(baseAgent.memory[2].index).toBe(4);
    });
  });

  describe('getMemory', () => {
    it('should return all memory entries when no limit is provided', () => {
      baseAgent.addMemory({ index: 0 });
      baseAgent.addMemory({ index: 1 });
      baseAgent.addMemory({ index: 2 });

      const memory = baseAgent.getMemory();
      expect(memory).toHaveLength(3);
      expect(memory[0].index).toBe(0);
      expect(memory[2].index).toBe(2);
    });

    it('should return limited memory entries when limit is provided', () => {
      baseAgent.addMemory({ index: 0 });
      baseAgent.addMemory({ index: 1 });
      baseAgent.addMemory({ index: 2 });

      const memory = baseAgent.getMemory(2);
      expect(memory).toHaveLength(2);
      expect(memory[0].index).toBe(1);
      expect(memory[1].index).toBe(2);
    });
  });

  describe('clearMemory', () => {
    it('should clear all memory entries', () => {
      baseAgent.addMemory({ index: 0 });
      baseAgent.addMemory({ index: 1 });

      baseAgent.clearMemory();
      expect(baseAgent.memory).toHaveLength(0);
    });
  });

  describe('getMetadata', () => {
    it('should return agent metadata', () => {
      const metadata = baseAgent.getMetadata();

      expect(metadata).toEqual({
        name: 'BaseAgent',
        description: 'Test agent for unit tests',
        tools: expect.any(Array)
      });
    });
  });

  describe('executeTool', () => {
    it('should execute a tool with parameters', async () => {
      const result = await baseAgent.executeTool('test_tool', { param: 'value' });

      expect(result).toEqual({ result: 'Test result' });
      expect(mockTools.test_tool.execute).toHaveBeenCalledWith({ param: 'value' });
    });

    it('should throw an error if the tool does not exist', async () => {
      await expect(baseAgent.executeTool('non_existent_tool', {})).rejects.toThrow('Tool not found: non_existent_tool');
    });
  });

  describe('process', () => {
    it('should throw an error when called directly on BaseAgent', async () => {
      await expect(baseAgent.process('test question')).rejects.toThrow('process() must be implemented by subclass');
    });
  });
});
