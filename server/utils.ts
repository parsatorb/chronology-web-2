export const parseErrorMessage = (error: unknown): string => {
    if (error instanceof Error) {
        return error.message;
    }
    return 'An unknown error occurred';
}


/**
 * Parse date parameters from input
 * @param {string} rawInput - The raw input string
 * @param {number} daysAgo - Number of days ago for default start date
 * @returns {Object} - Object containing parsed dates and question
 */
export function parseDateParameters(rawInput:string, daysAgo = 20) {
  // Get today's date and X days ago for default date range
  const today = new Date();
  const pastDate = new Date();
  pastDate.setDate(today.getDate() - daysAgo);

  // Format dates as YYYY-MM-DD
  const formatDate = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const defaultEndDate = formatDate(today);
  const defaultStartDate = formatDate(pastDate);

  // Check if the input contains date parameters (look for YYYY-MM-DD pattern)
  const dateRegex = /\d{4}-\d{2}-\d{2}/g;
  const dates = rawInput.match(dateRegex);

  let startDate, endDate, question;

  if (dates && dates.length >= 2) {
    // Extract the dates from the input
    startDate = dates[0];
    endDate = dates[1];

    // Remove the dates from the query
    question = rawInput.replace(startDate, '').replace(endDate, '').trim();
    // Clean up any extra spaces
    question = question.replace(/\s+/g, ' ');

    return { startDate, endDate, question, usingDefaultDates: false };
  } else {
    // Use default dates
    question = rawInput;
    startDate = defaultStartDate;
    endDate = defaultEndDate;

    return { startDate, endDate, question, usingDefaultDates: true };
  }
}

export function sanitizeAndSortJSON(value: any): any {
  if (Array.isArray(value)) {
    return value
      .map(sanitizeAndSortJSON)
      .filter((v) => v !== undefined);
  }

  if (value && typeof value === 'object' && !(value instanceof Date)) {
    const entries = Object.entries(value)
      .filter(([key, val]) => (
        val !== undefined && !key.toUpperCase().includes("API_KEY")
      ))
      .map(([key, val]) => [key, sanitizeAndSortJSON(val)]);

    return Object.fromEntries(entries.sort(([a], [b]) => a.localeCompare(b)));
  }

  return value;
}

// Helper to parse "Yes: XX%, No: YY%" string to a number (assuming Yes percentage)
export const parseForecastString = (forecastStr: string): number | undefined => {
  if (!forecastStr || typeof forecastStr !== 'string') return undefined;
  const match = forecastStr.match(/Yes: (\d+(\.\d+)?)%/);
  if (match && match[1]) {
    return parseFloat(match[1]) / 100;
  }
  const directMatch = forecastStr.match(/(\d+(\.\d+)?)/);
  if (directMatch && directMatch[1]) {
    // Check if it's already a decimal (0-1) or a percentage (1-100)
    const val = parseFloat(directMatch[1]);
    if (val >= 0 && val <= 1) return val;
    if (val > 1 && val <= 100) return val / 100;
  }
  
  const numericValue = parseFloat(forecastStr);
  if (!isNaN(numericValue) && numericValue >= 0 && numericValue <= 1) {
    return numericValue;
  }
  if (!isNaN(numericValue) && numericValue > 1 && numericValue <=100) {
    return numericValue / 100;
  }

  console.warn(`Could not parse forecast string: "${forecastStr}"`);
  return undefined;
};