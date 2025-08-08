/**
 * Webpage Reader Tool
 * Fetches and cleans the content of a webpage
 * Includes anti-scraper protection measures
 */
import axios, { AxiosRequestConfig } from 'axios';
import * as cheerio from 'cheerio';
import BaseTool from './base';
import { ToolsConfig, WebpageReaderConfig } from '../config/default';

/**
 * Helper class to generate realistic browser fingerprints
 * This approach avoids hardcoding specific browser versions that would become outdated
 */
class BrowserFingerprintGenerator {
  // Browser types to simulate
  private browserTypes = ['Chrome', 'Firefox', 'Safari', 'Edge'];
  
  // Operating systems to simulate
  private osList = [
    { name: 'Windows', version: '10.0', platform: 'Win64; x64' },
    { name: 'Macintosh', version: 'Intel Mac OS X 10_15_7', platform: 'MacIntel' },
    { name: 'Macintosh', version: 'Intel Mac OS X 10.15', platform: 'MacIntel' },
    { name: 'Linux', version: 'x86_64', platform: 'Linux x86_64' },
  ];
  
  // Common referrers
  private referrers = [
    'https://www.google.com/',
    'https://www.bing.com/',
    'https://duckduckgo.com/',
    'https://www.reddit.com/',
    'https://www.facebook.com/',
    'https://www.twitter.com/',
    'https://www.linkedin.com/',
  ];
  
  // Common accept languages
  private acceptLanguages = [
    'en-US,en;q=0.9',
    'en-GB,en;q=0.9',
    'en-CA,en;q=0.9',
    'en,en-US;q=0.9,fr;q=0.8,de;q=0.7',
  ];
  
  /**
   * Get a random item from an array
   */
  private getRandomItem<T>(array: T[]): T {
    return array[Math.floor(Math.random() * array.length)];
  }
  
  /**
   * Generate a random version number for a browser
   */
  private getRandomVersion(min: number, max: number): string {
    const major = Math.floor(Math.random() * (max - min + 1)) + min;
    const minor = Math.floor(Math.random() * 10);
    const patch = Math.floor(Math.random() * 100);
    return `${major}.${minor}.${patch}`;
  }
  
  /**
   * Generate a random Chrome-like User-Agent
   */
  private getChromeUA(): string {
    const os = this.getRandomItem(this.osList);
    const chromeVersion = this.getRandomVersion(90, 120);
    const safariVersion = this.getRandomVersion(537, 537);
    
    return `Mozilla/5.0 (${os.name}; ${os.version}) AppleWebKit/${safariVersion}.36 (KHTML, like Gecko) Chrome/${chromeVersion} Safari/${safariVersion}.36`;
  }
  
  /**
   * Generate a random Firefox-like User-Agent
   */
  private getFirefoxUA(): string {
    const os = this.getRandomItem(this.osList);
    const firefoxVersion = this.getRandomVersion(90, 120);
    
    if (os.name === 'Windows') {
      return `Mozilla/5.0 (${os.name}; ${os.platform}; rv:${firefoxVersion}.0) Gecko/20100101 Firefox/${firefoxVersion}.0`;
    } else {
      return `Mozilla/5.0 (${os.name}; ${os.version}; rv:${firefoxVersion}.0) Gecko/20100101 Firefox/${firefoxVersion}.0`;
    }
  }
  
  /**
   * Generate a random Safari-like User-Agent
   */
  private getSafariUA(): string {
    const safariVersion = this.getRandomVersion(13, 17);
    const webkitVersion = this.getRandomVersion(605, 610);
    
    return `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/${webkitVersion}.1.15 (KHTML, like Gecko) Version/${safariVersion}.0 Safari/${webkitVersion}.1.15`;
  }
  
  /**
   * Generate a random Edge-like User-Agent
   */
  private getEdgeUA(): string {
    const os = this.getRandomItem(this.osList.filter(os => os.name === 'Windows'));
    const chromeVersion = this.getRandomVersion(90, 120);
    const edgeVersion = this.getRandomVersion(90, 120);
    const safariVersion = this.getRandomVersion(537, 537);
    
    return `Mozilla/5.0 (${os.name}; ${os.platform}) AppleWebKit/${safariVersion}.36 (KHTML, like Gecko) Chrome/${chromeVersion} Safari/${safariVersion}.36 Edg/${edgeVersion}.0.0.0`;
  }
  
  /**
   * Get a random User-Agent string
   */
  public getRandomUserAgent(): string {
    const browser = this.getRandomItem(this.browserTypes);
    
    switch (browser) {
      case 'Chrome':
        return this.getChromeUA();
      case 'Firefox':
        return this.getFirefoxUA();
      case 'Safari':
        return this.getSafariUA();
      case 'Edge':
        return this.getEdgeUA();
      default:
        return this.getChromeUA();
    }
  }
  
  /**
   * Get a random referrer
   */
  public getRandomReferrer(): string {
    return this.getRandomItem(this.referrers);
  }
  
  /**
   * Get a random accept language
   */
  public getRandomAcceptLanguage(): string {
    return this.getRandomItem(this.acceptLanguages);
  }
  
  /**
   * Generate a complete set of browser-like headers
   */
  public generateBrowserHeaders(url: string): Record<string, string> {
    const parsedUrl = new URL(url);
    const userAgent = this.getRandomUserAgent();
    const referrer = this.getRandomReferrer();
    const acceptLanguage = this.getRandomAcceptLanguage();
    
    // Determine browser type from user agent
    const isChromeUA = userAgent.includes('Chrome') && !userAgent.includes('Edg');
    const isFirefoxUA = userAgent.includes('Firefox');
    const isSafariUA = userAgent.includes('Safari') && !userAgent.includes('Chrome');
    const isEdgeUA = userAgent.includes('Edg');
    
    // Base headers that most browsers send
    const headers: Record<string, string> = {
      'User-Agent': userAgent,
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
      'Accept-Language': acceptLanguage,
      'Accept-Encoding': 'gzip, deflate, br',
      'Referer': referrer,
      'DNT': '1',
      'Upgrade-Insecure-Requests': '1',
      'Host': parsedUrl.hostname,
    };
    
    // Add browser-specific headers
    if (isChromeUA || isEdgeUA) {
      headers['sec-ch-ua'] = '"Not_A Brand";v="99", "Google Chrome";v="109", "Chromium";v="109"';
      headers['sec-ch-ua-mobile'] = '?0';
      headers['sec-ch-ua-platform'] = '"Windows"';
      headers['Sec-Fetch-Dest'] = 'document';
      headers['Sec-Fetch-Mode'] = 'navigate';
      headers['Sec-Fetch-Site'] = 'cross-site';
      headers['Sec-Fetch-User'] = '?1';
    }
    
    return headers;
  }
}

export default class WebpageReaderTool extends BaseTool {
  private fingerprintGenerator: BrowserFingerprintGenerator;
  
  constructor(config: WebpageReaderConfig = {} as WebpageReaderConfig) {
    super(config);
    this.name = 'webpage_reader';
    this.description = 'Fetch and clean the content of a webpage';
    
    // Initialize the fingerprint generator
    this.fingerprintGenerator = new BrowserFingerprintGenerator();
  }
  

  /**
   * Get the parameter schema for the tool
   * @returns The parameter schema
   */
  getParameterSchema(): Record<string, any> {
    return {
      url: {
        type: 'string',
        description: 'The URL of the webpage to read',
        required: true,
      },
    };
  }

  /**
   * Execute the webpage reader with the given parameters
   * @param params - Parameters for the webpage reader
   * @param params.url - The URL of the webpage to read
   * @returns The cleaned content of the webpage
   */
  async execute(params: { url: string }): Promise<any> {
    const { url } = params;

    if (!url) {
      throw new Error('URL is required');
    }

    console.log('Executing webpage reader with URL:', url);

    try {
      const content = await this.fetchAndCleanContent(url);
      
      return {
        url,
        content,
      };
    } catch (error: unknown) {
      console.error('Error reading webpage:', error);

      if (axios.isAxiosError(error) && error.response) {
        console.error(`Status: ${error.response.status}`);
        console.error(`Data: ${error.response.data}`);
        throw new Error(`Webpage reader error: ${error.response.status} - ${JSON.stringify(error.response.data)}`);
      } else if (error instanceof Error) {
        throw new Error(`Webpage reader error: ${error.message}`);
      }
      throw new Error('An unknown webpage reader error occurred');
    }
  }

  /**
   * Fetch and clean the content of a webpage
   * @param url - The URL of the webpage to fetch
   * @returns The cleaned content
   */
  /**
   * Fetch and clean the content of a webpage with anti-scraper protection
   * @param url - The URL of the webpage to fetch
   * @returns The cleaned content
   */
  private async fetchAndCleanContent(url: string): Promise<string> {
    // Get configuration with defaults
    const typedConfig = this.config as WebpageReaderConfig;
    
    // Maximum number of retries
    const maxRetries = typedConfig.maxRetries || 3;
    let retryCount = 0;
    let lastError: Error | null = null;

    while (retryCount < maxRetries) {
      try {
        // Add delay between retries to avoid triggering rate limits
        if (retryCount > 0) {
          // Exponential backoff: 2^retry * 1000ms (2s, 4s, 8s, etc.)
          const delay = Math.pow(2, retryCount) * 1000;
          await new Promise(resolve => setTimeout(resolve, delay));
          console.log(`Retry ${retryCount}/${maxRetries} for ${url} after ${delay}ms delay`);
        }

        // Request configuration
        const config: AxiosRequestConfig = {
          timeout: (this.config as WebpageReaderConfig).requestTimeout || 30000,
          maxRedirects: 5,
          validateStatus: (status) => status < 500, // Don't throw for 4xx errors, we'll handle them
        };
        
        const typedConfig = this.config as WebpageReaderConfig;
        
        // Add browser-like headers if enabled
        if (typedConfig.browserHeaderSimulation) {
          config.headers = this.fingerprintGenerator.generateBrowserHeaders(url);
        } else if (typedConfig.userAgentRotation) {
          // Just rotate User-Agent if full header simulation is disabled
          config.headers = {
            'User-Agent': this.fingerprintGenerator.getRandomUserAgent(),
          };
        } else {
          // Fallback to a standard User-Agent
          config.headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
          };
        }
        
        // Add referrer if enabled
        if (typedConfig.referrerSpoofing) {
          config.headers['Referer'] = this.fingerprintGenerator.getRandomReferrer();
        }

        const response = await axios.get(url, config);
        
        // Handle 4xx status codes
        if (response.status >= 400 && response.status < 500) {
          console.warn(`Received ${response.status} status code from ${url}`);
          
          // If we got a 403/401 and retries are enabled, we'll retry with different headers
          if ((response.status === 403 || response.status === 401) && 
              (this.config as WebpageReaderConfig).retryOnFailure && 
              retryCount < maxRetries - 1) {
            retryCount++;
            continue;
          }
          
          throw new Error(`HTTP Error: ${response.status}`);
        }

        const html = response.data;
      const $ = cheerio.load(html);

      // Remove script and style elements
      $('script, style, iframe, nav, footer, header, aside').remove();

      // Extract the main content
      // This is a more sophisticated approach that preserves HTML structure
      let $mainContent: any;

      // Try to find the main content container
      const possibleContentSelectors = [
        'article',
        'main',
        '.content',
        '#content',
        '.post',
        '.article',
        '.entry',
        '.post-content',
        '.article-content',
        '.entry-content',
      ];

      // Find the main content element
      let foundMainContent = false;
      for (const selector of possibleContentSelectors) {
        const element = $(selector);
        if (element.length > 0) {
          $mainContent = element;
          foundMainContent = true;
          break;
        }
      }

      // If no main content container is found, use the body
      if (!foundMainContent) {
        $mainContent = $('body');
      }

      // Convert HTML to markdown-like format
      let markdown = this.convertHtmlToMarkdown($, $mainContent);
      
      // Clean up any remaining HTML tags and other unwanted elements
      markdown = this.cleanupHtml(markdown);
      
      return markdown;
    } catch (error) {
      console.error(`Error fetching content from ${url}:`, error);
      
      // Store the error for potential retry
      lastError = error instanceof Error ? error : new Error(String(error));
      
      // If retries are enabled, try again
      if ((this.config as WebpageReaderConfig).retryOnFailure && retryCount < maxRetries - 1) {
        retryCount++;
        continue;
      } else {
        // If retries are disabled or we've reached the max retries, throw the error
        throw lastError;
      }
    }
  }
  
  // If we somehow exit the loop without returning or throwing, return an error message
  return 'Error fetching content';
  }

  /**
   * Clean text by removing extra whitespace while preserving line breaks
   * @param text - The text to clean
   * @returns The cleaned text
   */
  private cleanText(text: string): string {
    return text
      .replace(/[ \t]+/g, ' ') // Replace multiple spaces/tabs with a single space
      .trim();
  }
  
  /**
   * Clean up any remaining HTML tags and other unwanted elements
   * @param text - The text to clean
   * @returns The cleaned text
   */
  private cleanupHtml(text: string): string {
    return text
      // Remove image markdown syntax
      // .replace(/!\[.*?\]\(.*?\)/g, '')
      
      // Remove link markdown syntax but keep the link text
      // .replace(/\[(.*?)\]\(.*?\)/g, '$1')
      
      // Convert common HTML entities
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&nbsp;/g, ' ')
      .replace(/&copy;/g, '©')
      .replace(/&reg;/g, '®')
      .replace(/&trade;/g, '™')
      .replace(/&mdash;/g, '—')
      .replace(/&ndash;/g, '–')
      .replace(/&hellip;/g, '…')
      
      // Remove any remaining HTML tags
      .replace(/<[^>]*>/g, '')
      
      // Remove citation references like [1], [2], etc.
      // .replace(/\[\d+\]/g, '')
      
      // Remove edit links and other Wikipedia-specific elements
      .replace(/\[edit\]/g, '')
      .replace(/\[\[edit\]\]/g, '')
      .replace(/\[\(\/w\/.*?\)\]/g, '') // Remove Wikipedia edit section links
      .replace(/From Wikipedia, the free encyclopedia/g, '')
      
      // Remove any remaining URLs
      .replace(/https?:\/\/[^\s]+/g, '')
      
      // Clean up multiple spaces (but preserve newlines)
      .replace(/[ \t]+/g, ' ')
      
      // Ensure paragraphs have consistent spacing
      .replace(/\n{4,}/g, '\n\n\n')
      
      // Trim leading/trailing whitespace
      .trim();
  }

  /**
   * Convert HTML to a markdown-like format
   * @param $ - Cheerio instance
   * @param $element - Element to convert
   * @returns Markdown-like text
   */
  private convertHtmlToMarkdown($: cheerio.CheerioAPI, $element: any): string {
    let markdown = '';
    
      // Add a newline at the beginning to ensure proper spacing
      markdown += '\n';
      
      // Process the element and its children
      $element.contents().each((i: number, el: any) => {
      const $el = $(el);
      
      // Handle different node types
      if (el.type === 'text') {
        // Text node - add the text
        const text = $(el).text().trim();
        if (text) {
          markdown += text + ' ';
        }
      } else if (el.type === 'tag') {
        // Element node - handle based on tag name
        const tagName = el.name.toLowerCase();
        
        switch (tagName) {
          // Headings
          case 'h1':
            markdown += '\n\n# ' + $el.text().trim() + '\n\n';
            break;
          case 'h2':
            markdown += '\n\n## ' + $el.text().trim() + '\n\n';
            break;
          case 'h3':
            markdown += '\n\n### ' + $el.text().trim() + '\n\n';
            break;
          case 'h4':
            markdown += '\n\n#### ' + $el.text().trim() + '\n\n';
            break;
          case 'h5':
            markdown += '\n\n##### ' + $el.text().trim() + '\n\n';
            break;
          case 'h6':
            markdown += '\n\n###### ' + $el.text().trim() + '\n\n';
            break;
          
          // Paragraphs and line breaks
          case 'p':
            markdown += '\n\n' + this.convertHtmlToMarkdown($, $el) + '\n\n';
            break;
          case 'br':
            markdown += '\n';
            break;
          
          // Lists
          case 'ul':
            markdown += '\n\n';
            $el.children('li').each((i, li) => {
              markdown += '* ' + $(li).text().trim() + '\n';
            });
            markdown += '\n';
            break;
          case 'ol':
            markdown += '\n\n';
            $el.children('li').each((i, li) => {
              markdown += (i + 1) + '. ' + $(li).text().trim() + '\n';
            });
            markdown += '\n';
            break;
          
          // Links
          case 'a':
            const href = $el.attr('href');
            if (href) {
              markdown += '[' + $el.text().trim() + '](' + href + ')';
            } else {
              markdown += $el.text().trim();
            }
            break;
          
          // Emphasis
          case 'strong':
          case 'b':
            markdown += '**' + $el.text().trim() + '**';
            break;
          case 'em':
          case 'i':
            markdown += '*' + $el.text().trim() + '*';
            break;
          
          // Tables
          case 'table':
            markdown += '\n\n';
            
            // Process table headers
            const $headers = $el.find('th');
            if ($headers.length > 0) {
              // Start with a vertical line
              markdown += '|';
              
              $headers.each((_, th) => {
                // Get text and remove newlines
                const headerText = $(th).text().trim().replace(/\n/g, ' ');
                markdown += ' ' + headerText + ' |';
              });
              markdown += '\n|';
              
              // Add separator row
              $headers.each(() => {
                markdown += ' --- |';
              });
              markdown += '\n';
            }
            
            // Process table rows
            $el.find('tr').each((_, tr) => {
              const $cells = $(tr).find('td');
              if ($cells.length > 0) {
                // Start with a vertical line
                markdown += '|';
                
                $cells.each((_, td) => {
                  // Get text and remove newlines
                  const cellText = $(td).text().trim().replace(/\n/g, ' ');
                  markdown += ' ' + cellText + ' |';
                });
                markdown += '\n';
              }
            });
            
            markdown += '\n';
            break;
          
          // Blockquotes
          case 'blockquote':
            markdown += '\n\n> ' + $el.text().trim().replace(/\n/g, '\n> ') + '\n\n';
            break;
          
          // Code blocks
          case 'pre':
            markdown += '\n\n```\n' + $el.text().trim() + '\n```\n\n';
            break;
          case 'code':
            markdown += '`' + $el.text().trim() + '`';
            break;
          
          // Images - skip them entirely
          case 'img':
            // Don't add anything for images
            break;
          
          // Horizontal rule
          case 'hr':
            markdown += '\n\n---\n\n';
            break;
          
          // Divs and other container elements - recursively process their contents
          default:
            markdown += this.convertHtmlToMarkdown($, $el);
            break;
        }
      }
    });
    
    // Clean up the markdown
    return markdown
      .replace(/[ \t]+/g, ' ')     // Replace multiple spaces with a single space
      .trim();                     // Trim leading/trailing whitespace
  }
}
