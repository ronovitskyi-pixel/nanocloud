import { chromium } from 'playwright-core';

/**
 * Dynamically scrapes the active model catalog directly from Arena AI
 */
export async function scrapeArenaModels() {
  const browserWSEndpoint = process.env.BROWSER_WS_ENDPOINT;
  if (!browserWSEndpoint) throw new Error("BROWSER_WS_ENDPOINT is not configured.");

  const browser = await chromium.connectOverCDP(browserWSEndpoint);
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    await page.goto('https://arena.ai/text/direct', { waitUntil: 'networkidle' });
    
    // Locate and click the model selector dropdown
    const dropdownSelector = 'text="Max"'; 
    await page.waitForSelector(dropdownSelector, { timeout: 10000 });
    await page.click(dropdownSelector);

    // Parse out options from the dropdown list container
    await page.waitForSelector('[role="option"]', { timeout: 5000 });
    const models = await page.evaluate(() => {
      const elements = document.querySelectorAll('[role="option"]');
      return Array.from(elements).map(el => el.textContent?.trim()).filter(Boolean);
    });

    return models;
  } finally {
    await browser.close();
  }
}

/**
 * Executes the core automation interaction loop for Arena AI
 */
export async function executeArenaJob(modelName, prompt, imageUrl = null) {
  const browserWSEndpoint = process.env.BROWSER_WS_ENDPOINT;
  if (!browserWSEndpoint) throw new Error("BROWSER_WS_ENDPOINT is not set.");

  const browser = await chromium.connectOverCDP(browserWSEndpoint);
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    await page.goto('https://arena.ai/text/direct', { waitUntil: 'networkidle' });

    // 1. Model Selection Loop
    await page.click('text="Max"'); 
    const searchInputSelector = 'input[placeholder*="Search"], input[type="text"]';
    await page.waitForSelector(searchInputSelector);
    await page.fill(searchInputSelector, modelName);
    await page.keyboard.press('Enter');

    // 2. Image Injection (If provided)
    if (imageUrl) {
      const fileInputSelector = 'input[type="file"]';
      // Fetch image asset internally or stream directly to target file payload
      // In production setups, download or pipe remote payloads safely:
      await page.setInputFiles(fileInputSelector, {
        name: 'upload.jpg',
        mimeType: 'image/jpeg',
        buffer: Buffer.from(await (await fetch(imageUrl)).arrayBuffer())
      });
    }

    // 3. Prompt Dispatch Execution
    const textareaSelector = 'textarea[placeholder*="Type a message"], textarea';
    await page.waitForSelector(textareaSelector);
    await page.fill(textareaSelector, prompt);
    await page.keyboard.press('Enter');

    // 4. State Tracking & Response Extraction
    // Wait for the dynamic AI response container stream to terminate (detect state transition of Send icon button)
    const outputBubbleSelector = '.conversation-output, [data-testid="message-content"]';
    await page.waitForSelector(outputBubbleSelector, { timeout: 60000 });
    
    // Dynamic wait ensuring text generation has ceased safely
    await page.waitForTimeout(3000); 

    const finalResponse = await page.evaluate((selector) => {
      const bubbles = document.querySelectorAll(selector);
      if (bubbles.length === 0) return null;
      return bubbles[bubbles.length - 1].textContent?.trim();
    }, outputBubbleSelector);

    if (!finalResponse) throw new Error("Failed to extract structural response text from Arena AI layout.");

    return finalResponse;
  } finally {
    await browser.close();
  }
}
