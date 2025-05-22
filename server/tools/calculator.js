/**
 * Calculator Tool
 * Performs basic arithmetic calculations
 */
const BaseTool = require('./base');

class CalculatorTool extends BaseTool {
  constructor(config = {}) {
    super(config);
    this.name = 'calculator';
    this.description = 'Perform basic arithmetic calculations';
  }

  /**
   * Get the parameter schema for the tool
   * @returns {Object} - The parameter schema
   */
  getParameterSchema() {
    return {
      expression: {
        type: 'string',
        description: 'The arithmetic expression to evaluate (e.g., "2 + 2", "5 * 10", etc.)',
        required: true
      }
    };
  }

  /**
   * Execute the calculator with the given parameters
   * @param {Object} params - Parameters for the calculator
   * @param {string} params.expression - The arithmetic expression to evaluate
   * @returns {Promise<Object>} - The calculation result
   */
  async execute(params = {}) {
    const { expression } = params;

    if (!expression) {
      throw new Error('Expression is required');
    }

    console.log('Executing calculator with expression:', expression);

    try {
      // Use Function constructor to evaluate the expression
      // This is safer than eval() but still needs to be used carefully
      // In a production environment, you might want to use a proper math library
      const sanitizedExpression = this.sanitizeExpression(expression);

      // eslint-disable-next-line no-new-func
      const result = Function(`"use strict"; return (${sanitizedExpression})`)();

      return {
        expression,
        result
      };
    } catch (error) {
      console.error('Error evaluating expression:', error);
      throw new Error(`Calculator error: ${error.message}`);
    }
  }

  /**
   * Sanitize the expression to prevent code injection
   * @param {string} expression - The expression to sanitize
   * @returns {string} - The sanitized expression
   */
  sanitizeExpression(expression) {
    // Remove anything that's not a number, operator, or whitespace
    // This is a simple sanitization and might need to be improved
    return expression.replace(/[^0-9+\-*/(). ]/g, '');
  }
}

module.exports = CalculatorTool;
