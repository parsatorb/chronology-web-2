/**
 * Unit tests for the BaseTool
 */
const BaseTool = require('../../../server/tools/base').default;

describe('BaseTool', () => {
  let baseTool;

  beforeEach(() => {
    // Create a new instance of BaseTool before each test
    baseTool = new BaseTool({});
    baseTool.description = 'Test tool for unit tests';
  });

  describe('constructor', () => {
    it('should initialize with the correct properties', () => {
      expect(baseTool.name).toBe('BaseTool');
      expect(baseTool.description).toBe('Test tool for unit tests');
    });

    it('should use default values when options are not provided', () => {
      const tool = new BaseTool();
      expect(tool.name).toBe('BaseTool');
      expect(tool.description).toBe('Base tool');
    });
  });

  describe('initialize', () => {
    it('should resolve without errors', async () => {
      await expect(baseTool.initialize()).resolves.not.toThrow();
    });
  });

  describe('execute', () => {
    it('should throw an error when called directly on BaseTool', async () => {
      await expect(baseTool.execute({})).rejects.toThrow('execute() must be implemented by subclass');
    });
  });

  describe('getMetadata', () => {
    it('should return tool metadata', () => {
      const metadata = baseTool.getMetadata();

      expect(metadata).toEqual({
        name: 'BaseTool',
        description: 'Test tool for unit tests',
        parameters: {}
      });
    });
  });

  describe('getParameterSchema', () => {
    it('should return an empty object by default', () => {
      const schema = baseTool.getParameterSchema();

      expect(schema).toEqual({});
    });
  });
});
