/**
 * Calculator Tool
 * Performs basic arithmetic calculations
 */
import BaseTool from './base';
import { ToolsConfig } from '../config/default';

type CalculatorToolConfig = ToolsConfig['calculator'];

export default class CalculatorTool extends BaseTool {
  constructor(config: CalculatorToolConfig = {} as CalculatorToolConfig) {
    super(config);
    this.name = 'calculator';
    this.description = 'Perform basic arithmetic calculations';
  }

  /**
   * Get the parameter schema for the tool
   * @returns The parameter schema
   */
  getParameterSchema(): Record<string, any> {
    return {
      expression: {
        type: 'string',
        description: 'The arithmetic expression to evaluate (e.g., "2 + 2", "5 * 10", etc.)',
        required: true,
      },
    };
  }

  /**
   * Execute the calculator with the given parameters
   * @param params - Parameters for the calculator
   * @param params.expression - The arithmetic expression to evaluate
   * @returns The calculation result
   */
  async execute(params: { expression: string }): Promise<{ expression: string; result: number }> {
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
        result,
      };
    } catch (error: unknown) {
      console.error('Error evaluating expression:', error);
      if (error instanceof Error) {
        throw new Error(`Calculator error: ${error.message}`);
      }
      throw new Error('An unknown calculator error occurred');
    }
  }

  /**
   * Sanitize the expression to prevent code injection
   * @param expression - The expression to sanitize
   * @returns The sanitized expression
   */
  sanitizeExpression(expression: string): string {
    // Remove anything that's not a number, operator, or whitespace
    // This is a simple sanitization and might need to be improved
    return expression.replace(/[^0-9+\-*/(). ]/g, '');
  }
}
