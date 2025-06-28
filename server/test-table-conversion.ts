/**
 * Test script for the WebpageReaderTool's table conversion
 * This script tests the conversion of HTML tables to markdown format
 */
import * as cheerio from 'cheerio';
import WebpageReaderTool from './tools/webpageReader';
import { WebpageReaderConfig } from './config/default';

// Sample HTML with a table
const sampleHtml = `
<!DOCTYPE html>
<html>
<head>
  <title>Table Test</title>
</head>
<body>
  <h1>Test Table Conversion</h1>
  <p>This is a test of the table conversion functionality.</p>
  
  <table>
    <thead>
      <tr>
        <th>Header 1</th>
        <th>Header 2</th>
        <th>Header 3</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>Row 1, Cell 1</td>
        <td>Row 1, Cell 2</td>
        <td>Row 1, Cell 3</td>
      </tr>
      <tr>
        <td>Row 2, Cell 1</td>
        <td>Row 2, Cell 2</td>
        <td>Row 2, Cell 3</td>
      </tr>
      <tr>
        <td>Row 3, Cell 1</td>
        <td>Row 3, Cell 2</td>
        <td>Row 3, Cell 3</td>
      </tr>
    </tbody>
  </table>
  
  <p>Another table with empty cells:</p>
  
  <table>
    <thead>
      <tr>
        <th>Header A</th>
        <th>Header B</th>
        <th>Header C</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>Data A1</td>
        <td></td>
        <td>Data C1</td>
      </tr>
      <tr>
        <td></td>
        <td>Data B2</td>
        <td>Data C2</td>
      </tr>
    </tbody>
  </table>
</body>
</html>
`;

async function main() {
  try {
    console.log('Testing table conversion...');
    
    // Create a new instance of the WebpageReaderTool
    const config: WebpageReaderConfig = {
      enabled: true,
      userAgentRotation: true,
      browserHeaderSimulation: true,
      referrerSpoofing: true,
      retryOnFailure: true,
      maxRetries: 3,
      requestTimeout: 30000,
    };
    
    const webpageReader = new WebpageReaderTool(config);
    
    // Mock the fetchAndCleanContent method to use our sample HTML
    const originalFetchAndCleanContent = (webpageReader as any).fetchAndCleanContent;
    (webpageReader as any).fetchAndCleanContent = async (url: string) => {
      console.log(`Mocking fetch for URL: ${url}`);
      
      // Load the HTML with cheerio
      const $ = cheerio.load(sampleHtml);
      
      // Remove script and style elements
      $('script, style, iframe, nav, footer, header, aside').remove();
      
      // Get the body element
      const $body = $('body');
      
      // Convert HTML to markdown-like format
      let markdown = (webpageReader as any).convertHtmlToMarkdown($, $body);
      
      // Clean up any remaining HTML tags and other unwanted elements
      markdown = (webpageReader as any).cleanupHtml(markdown);
      
      return markdown;
    };
    
    // Execute the tool with a dummy URL
    console.log('Converting HTML tables to markdown...');
    const result = await webpageReader.execute({ url: 'https://example.com/test-table' });
    
    // Display the result
    console.log('\nConverted Markdown:');
    console.log('=================\n');
    console.log(result.content);
    
    // Restore the original method
    (webpageReader as any).fetchAndCleanContent = originalFetchAndCleanContent;
    
    console.log('\nDone!');
  } catch (error) {
    console.error('Error testing table conversion:', error);
  }
}

main();
