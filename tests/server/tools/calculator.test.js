/**
 * Unit tests for the Calculator Tool
 */
const CalculatorTool = require('../../../server/tools/calculator').default;

describe('CalculatorTool', () => {
  let calculator;

  beforeEach(() => {
    calculator = new CalculatorTool();
  });

  describe('constructor', () => {
    it('should initialize with the correct name and description', () => {
      expect(calculator.name).toBe('calculator');
      expect(calculator.description).toBe('Perform basic arithmetic calculations');
    });

    it('should initialize with the provided configuration', () => {
      const config = { testConfig: true };
      const customCalculator = new CalculatorTool(config);
      expect(customCalculator.config).toEqual(config);
    });
  });

  describe('getParameterSchema', () => {
    it('should return the correct parameter schema', () => {
      const schema = calculator.getParameterSchema();
      expect(schema).toHaveProperty('expression');
      expect(schema.expression).toHaveProperty('type', 'string');
      expect(schema.expression).toHaveProperty('required', true);
    });
  });

  describe('sanitizeExpression', () => {
    it('should remove non-allowed characters from expressions', () => {
      expect(calculator.sanitizeExpression('2 + 2')).toBe('2 + 2');
      expect(calculator.sanitizeExpression('5 * 10')).toBe('5 * 10');
      expect(calculator.sanitizeExpression('(10 - 5) / 2.5')).toBe('(10 - 5) / 2.5');
      // The sanitization keeps parentheses and dots
      expect(calculator.sanitizeExpression('console.log("hack")')).toBe('.()')
      expect(calculator.sanitizeExpression('2 + 2; alert("hack")')).toBe('2 + 2 ()')
    });
  });

  describe('execute', () => {
    it('should correctly evaluate basic arithmetic expressions', async () => {
      const result1 = await calculator.execute({ expression: '2 + 2' });
      expect(result1).toEqual({
        expression: '2 + 2',
        result: 4
      });

      const result2 = await calculator.execute({ expression: '5 * 10' });
      expect(result2).toEqual({
        expression: '5 * 10',
        result: 50
      });

      const result3 = await calculator.execute({ expression: '(10 - 5) / 2.5' });
      expect(result3).toEqual({
        expression: '(10 - 5) / 2.5',
        result: 2
      });
    });

    it('should handle expressions with whitespace', async () => {
      const result = await calculator.execute({ expression: ' 2 +  2 ' });
      expect(result).toEqual({
        expression: ' 2 +  2 ',
        result: 4
      });
    });

    it('should throw an error if expression is not provided', async () => {
      await expect(calculator.execute({})).rejects.toThrow('Expression is required');
      await expect(calculator.execute({ expression: '' })).rejects.toThrow('Expression is required');
    });

    it('should throw an error for invalid expressions', async () => {
      await expect(calculator.execute({ expression: '2 + * 2' })).rejects.toThrow('Calculator error:');
      await expect(calculator.execute({ expression: '/' })).rejects.toThrow('Calculator error:');
    });

    it('should sanitize expressions before evaluation', async () => {
      // Mock the sanitizeExpression method to verify it's called
      const spy = jest.spyOn(calculator, 'sanitizeExpression');

      await calculator.execute({ expression: '2 + 2' });

      expect(spy).toHaveBeenCalledWith('2 + 2');

      spy.mockRestore();
    });

    it('should prevent code injection attempts', async () => {
      // This should be sanitized but still cause an error due to invalid syntax
      await expect(calculator.execute({
        expression: 'console.log("hack")'
      })).rejects.toThrow('Calculator error:');

      // This should be sanitized to "2 + 2 ()" which will cause an error
      await expect(calculator.execute({
        expression: '2 + 2; alert("hack")'
      })).rejects.toThrow('Calculator error:');
    });
  });
});
