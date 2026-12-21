import { Page, Locator } from '@playwright/test';
import { BasePage } from '../pages/base/BasePage';

export class FilterDrawer {
  readonly page: Page;
  readonly triggerButton: Locator;
  readonly container: Locator;
  readonly heading: Locator;
  readonly closeButton: Locator;
  readonly clearButton: Locator;
  readonly showResultsButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.triggerButton = BasePage.createToolbarButton(page, /filter/i, 2);

    this.container = page.locator('[role="dialog"], [role="region"], div.filter-drawer')
      .filter({ hasText: 'Filter by' })
      .first();
    this.heading = this.container.getByRole('heading', { name: 'Filter by' });
    this.closeButton = this.container
      .getByRole('button', { name: /close|✕/i })
      .or(this.container.locator('h3:text-is("Filter by") ~ button'))
      .first();

    this.clearButton = this.container.getByRole('button', { name: 'Clear', exact: true });
    this.showResultsButton = this.container.getByRole('button', { name: 'Show Results', exact: true });
  }

  async open() {
    if (!(await this.heading.isVisible())) {
      await this.triggerButton.click();
      await this.heading.waitFor({ state: 'visible' });
    }
  }

  async close() {
    if (await this.heading.isVisible()) {
      await this.closeButton.click();
      await this.container.waitFor({ state: 'hidden' });
    }
  }

  /** Returns the scoped accordion category button locator inside the filter drawer. */
  getCategoryButton(categoryName: string): Locator {
    return this.container.getByRole('button', { name: categoryName }).first();
  }

  /** Returns the scoped option checkbox/label locator inside the filter drawer. */
  getOptionControl(optionName: string): Locator {
    return this.container
      .getByRole('checkbox', { name: optionName })
      .or(this.container.getByText(optionName, { exact: true }))
      .first();
  }

  async expandCategory(categoryName: string) {
    await this.open();
    await this.getCategoryButton(categoryName).click();
  }

  async selectOption(categoryName: string, optionName: string) {
    await this.open();
    const optionControl = this.getOptionControl(optionName);
    if (!(await optionControl.isVisible().catch(() => false))) {
      await this.expandCategory(categoryName);
    }
    await optionControl.click();
  }

  async apply() {
    await this.showResultsButton.click();
    await this.container.waitFor({ state: 'hidden' });
  }

  async clear() {
    await this.clearButton.click();
    await this.container.waitFor({ state: 'hidden' });
  }
}
