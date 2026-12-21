import { Page, Locator, expect } from '@playwright/test';

export class BasePage {
  readonly page: Page;
  readonly backButton: Locator;
  searchInput: Locator;

  // --- Universal Table Toolbar Controls ---
  readonly exportButton: Locator;
  readonly columnCustomizerButton: Locator;
  readonly threeDotsActionButton: Locator;
  readonly nameColumnHeader: Locator;

  // --- Active Columns Popover Controls ---
  readonly activeColumnsContainer: Locator;
  readonly activeColumnsHeading: Locator;
  readonly activeColumnsCloseButton: Locator;

  // --- 3-Dots Actions Popover Controls ---
  readonly actionsPopover: Locator;
  readonly selectedCountBadge: Locator;

  constructor(page: Page, defaultSearchLocator?: Locator) {
    this.page = page;
    this.backButton = page.getByRole('button', { name: /Back/i }).or(page.getByText('Back'));
    this.searchInput = defaultSearchLocator || page.locator('input[type="search"], input[placeholder*="Search"]');

    // Toolbar Triggers (Scoped semantic role/title with button-group container fallbacks)
    this.exportButton = BasePage.createToolbarButton(page, /export/i, 0);
    this.columnCustomizerButton = BasePage.createToolbarButton(page, /column/i, 1);
    this.threeDotsActionButton = BasePage.createToolbarButton(
      page,
      /more|actions|\.\.\./i,
      'button[aria-haspopup="menu"]'
    );

    // Universal Table Column Header
    this.nameColumnHeader = page.getByRole('columnheader', { name: 'Name', exact: true });

    // Active Columns Popover Controls (Zero .. traversal)
    this.activeColumnsContainer = page.locator('[role="dialog"], [role="menu"], [role="region"]')
      .filter({ hasText: 'Active Columns' })
      .first();
    this.activeColumnsHeading = this.activeColumnsContainer
      .getByRole('heading', { name: 'Active Columns' })
      .or(this.activeColumnsContainer.getByText('Active Columns', { exact: true }))
      .first();
    this.activeColumnsCloseButton = this.activeColumnsContainer
      .getByRole('button', { name: /close|✕/i })
      .or(this.activeColumnsContainer.locator(':is(h1, h2, h3, h4, span):text-is("Active Columns") ~ button'))
      .first();

    // 3-Dots Actions Popover Controls (Zero .. traversal)
    this.actionsPopover = page.locator('[role="dialog"], [role="menu"], [role="region"]')
      .filter({ hasText: /Actions|Users?\s+selected|Send Welcome Email|\b(Un)?Register\b/i })
      .first();
    this.selectedCountBadge = page.getByText(/\d+\s+Users?\s+selected|\d+\s+items?\s+selected/i);
  }

  /** Returns the scoped toolbar button group adjacent to the table search input. */
  static getToolbarButtonGroup(page: Page): Locator {
    const toolbarContainer = page
      .locator('div:has(input[placeholder*="Search"]):has(button[aria-haspopup="menu"])')
      .filter({ hasNot: page.locator('table, h1') })
      .last();
    return toolbarContainer
      .locator('div:has(button[aria-haspopup="menu"]):not(:has(input))')
      .first();
  }

  /** Builds a scoped toolbar button locator using semantic ARIA role/title with a button-group fallback. */
  static createToolbarButton(
    page: Page,
    namePattern: RegExp,
    fallbackTarget: number | string
  ): Locator {
    const buttonGroup = BasePage.getToolbarButtonGroup(page);
    const fallback = typeof fallbackTarget === 'number'
      ? buttonGroup.locator('button').nth(fallbackTarget)
      : buttonGroup.locator(fallbackTarget);

    return buttonGroup.getByRole('button', { name: namePattern })
      .or(buttonGroup.getByTitle(namePattern))
      .or(fallback);
  }

  // --- Universal Back Button Navigation ---
  async clickBack(expectedUrlPattern?: RegExp) {
    await this.backButton.click();
    if (expectedUrlPattern) {
      await this.page.waitForURL(expectedUrlPattern);
    }
  }

  // --- Universal Main Table Search Actions ---
  async search(query: string) {
    await this.searchInput.fill(query);
    await this.page.keyboard.press('Enter');
  }

  async clearSearch() {
    await this.searchInput.clear();
    await this.page.keyboard.press('Enter');
  }

  // --- Universal Toast / Notification Helper ---
  getNotificationMessage(expectedText: string | RegExp): Locator {
    return this.page.locator('[data-rht-toaster]')
      .getByText(expectedText)
      .or(this.page.locator('[role="status"], [role="alert"], [data-sonner-toast]', { hasText: expectedText }))
      .or(this.page.getByText(expectedText))
      .first();
  }

  // --- Dynamic Header-Aligned Cell Resolution (Safe against column reordering/toggling) ---
  async getCellByHeader(row: Locator, headerPattern: string | RegExp): Promise<Locator> {
    const parentTable = this.page
      .locator('table, [role="table"], [role="grid"]')
      .filter({ has: row })
      .first();
    const headers = parentTable.getByRole('columnheader');
    await headers.first().waitFor({ state: 'visible', timeout: 5000 }).catch(() => {});
    const count = await headers.count();
    for (let i = 0; i < count; i++) {
      const text = (await headers.nth(i).innerText()).trim();
      if (typeof headerPattern === 'string' ? text.includes(headerPattern) : headerPattern.test(text)) {
        return row.getByRole('cell').nth(i);
      }
    }
    return row.getByRole('cell').first();
  }

  // --- Universal 3-Dots Actions Methods ---
  async openThreeDotsMenu() {
    if (!(await this.actionsPopover.isVisible())) {
      await this.threeDotsActionButton.click();
      await this.actionsPopover.waitFor({ state: 'visible' });
    }
  }

  async selectThreeDotsAction(actionName: string) {
    await this.openThreeDotsMenu();
    await this.actionsPopover.getByRole('button', { name: actionName, exact: true })
      .or(this.actionsPopover.getByRole('menuitem', { name: actionName, exact: true }))
      .or(this.actionsPopover.getByText(actionName, { exact: true }))
      .click();
  }

  async getSelectedCountFromMenu(): Promise<number> {
    await this.openThreeDotsMenu();
    const text = await this.selectedCountBadge.innerText();
    const match = text.match(/\d+/);
    return match ? parseInt(match[0], 10) : 0;
  }

  // --- Universal Active Columns Methods ---
  async toggleActiveColumn(columnName: string, enable?: boolean) {
    if (!(await this.activeColumnsHeading.isVisible())) {
      await this.columnCustomizerButton.click();
      await this.activeColumnsHeading.waitFor({ state: 'visible' });
    }
    const checkbox = this.activeColumnsContainer.getByRole('checkbox', { name: columnName, exact: false });
    if (enable !== undefined) {
      const isChecked = await checkbox.isChecked();
      if (isChecked !== enable) await checkbox.click();
    } else {
      await checkbox.click();
    }
  }

  async closeActiveColumns() {
    if (await this.activeColumnsHeading.isVisible()) {
      await this.activeColumnsCloseButton.click();
      await this.activeColumnsContainer.waitFor({ state: 'hidden' });
    }
  }

  // --- Universal Infinite Scroll / Lazy-Loading Validation Helper ---

  /**
   * Universal Infinite Scroll Batch Validator
   * 
   * Verifies that scrolling triggers lazy-loading and increments item count
   * for a controlled number of batches (default: 3 batches), preventing 
   * timeouts or memory crashes on massive datasets.
   *
   * @param itemsLocator - Locator matching repeating items (table rows, dropdown options, filter items)
   * @param maxBatches   - Number of batches to load and verify (default: 3)
   * @param waitTimeout  - Max time to wait for next batch to render (default: 5000ms)
   * @returns Object with initialCount, finalCount, and batchesLoaded
   */
  async verifyInfiniteScrollBatches(
    itemsLocator: Locator,
    maxBatches = 3,
    waitTimeout = 5000
  ): Promise<{ initialCount: number; finalCount: number; batchesLoaded: number }> {
    const initialCount = await itemsLocator.count();
    let previousCount = initialCount;
    let batchesLoaded = 0;

    for (let batch = 1; batch <= maxBatches; batch++) {
      if (previousCount === 0) break;

      // 1. Scroll the current last visible item into view to trigger lazy loading
      await itemsLocator.last().scrollIntoViewIfNeeded();

      // 2. Auto-wait for the count to increase via network response
      try {
        await expect(async () => {
          const currentCount = await itemsLocator.count();
          expect(currentCount).toBeGreaterThan(previousCount);
        }).toPass({ timeout: waitTimeout });

        previousCount = await itemsLocator.count();
        batchesLoaded++;
      } catch {
        // Reached end of available data in small lists
        break;
      }
    }

    return {
      initialCount,
      finalCount: previousCount,
      batchesLoaded,
    };
  }

  // --- Universal Test Data Generators ---

  generateRandomLetters(length = 5): string {
    const letters = 'abcdefghijklmnopqrstuvwxyz';
    let result = '';
    for (let i = 0; i < length; i++) {
      result += letters.charAt(Math.floor(Math.random() * letters.length));
    }
    return result;
  }

  generateRandomSuffix(length = 4): string {
    return Math.random().toString(36).substring(2, 2 + length);
  }

  generateEmail(prefix = 'qa_user'): string {
    return `${prefix}_${Date.now().toString().slice(-6)}_${this.generateRandomSuffix()}@squadramedia.com`;
  }

  generateUserId(prefix = 'EMP'): string {
    return `${prefix}_${Date.now().toString().slice(-5)}_${this.generateRandomSuffix(3).toUpperCase()}`;
  }

  generateUserData(prefix = 'User') {
    const cleanPrefix = prefix.replace(/[^a-zA-Z]/g, '') || 'User';
    const normalizedPrefix = cleanPrefix.charAt(0).toUpperCase() + cleanPrefix.slice(1).toLowerCase();
    const firstName = `${normalizedPrefix}${this.generateRandomLetters(5)}`;
    const lastName = 'Automation';
    return {
      firstName,
      lastName,
      fullName: `${firstName} ${lastName}`,
      email: this.generateEmail(cleanPrefix.toLowerCase()),
      userId: this.generateUserId(),
    };
  }
}
