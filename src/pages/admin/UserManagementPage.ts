import { Page, Locator } from '@playwright/test';
import { BasePage } from '../base/BasePage';
import { FilterDrawer } from '../../components/FilterDrawer';

export class UserManagementPage extends BasePage {
  // Composed Reusable Component
  readonly filterDrawer: FilterDrawer;

  // Tabs
  readonly allTab: Locator;
  readonly singleUserTab: Locator;
  readonly bulkImportTab: Locator;

  // Header & Sidebar Locators
  readonly pageHeading: Locator;
  readonly usersSidebarLink: Locator;

  // Table & Checkboxes
  readonly selectAllCheckbox: Locator;
  readonly tableRows: Locator;

  // Single User Modal Locators
  readonly singleUserModal: Locator;
  readonly singleUserModalHeading: Locator;
  readonly singleUserCloseButton: Locator;

  readonly firstNameInput: Locator;
  readonly lastNameInput: Locator;
  readonly emailInput: Locator;
  readonly userIdInput: Locator;
  readonly emailErrorMessage: Locator;
  readonly userIdErrorMessage: Locator;
  readonly unregisteredCheckbox: Locator;

  readonly singleUserSaveButton: Locator;
  readonly singleUserCancelButton: Locator;

  // Bulk Import Modal Locators
  readonly uploadCsvModal: Locator;
  readonly fileInput: Locator;
  readonly downloadSampleFileLink: Locator;
  readonly uploadSubmitButton: Locator;

  // Delete Confirmation & Empty Table Locators
  readonly deleteConfirmModal: Locator;
  readonly deleteConfirmYesButton: Locator;
  readonly deleteConfirmNoButton: Locator;
  readonly emptyTableMessage: Locator;

  // Dropdown Button & Options
  readonly manageUsersDropdownButton: Locator;
  readonly signUpRequestsOption: Locator;
  readonly signUpRequestsBadge: Locator;
  readonly singleUserOption: Locator;
  readonly uploadCsvOption: Locator;
  readonly deleteRequestsOption: Locator;
  readonly deleteRequestsBadge: Locator;

  // Reusable User Profile Form Locators (Used across Single User & Sign-Up Approvals)
  readonly employeeIdInput: Locator;
  readonly designationDropdown: Locator;
  readonly vesselNameDropdown: Locator;
  readonly statusDropdown: Locator;
  readonly dropdownOptions: Locator;
  readonly registeredRadio: Locator;
  readonly unregisteredRadio: Locator;

  // Dropdown Search & Options Controls
  readonly dropdownSearchInput: Locator;
  readonly dropdownEmptyMessage: Locator;

  constructor(page: Page) {
    super(page);

    // Initialize FilterDrawer Component
    this.filterDrawer = new FilterDrawer(page);

    // Main table search for User Management
    this.searchInput = page.getByPlaceholder('Search Name, Email Id or User Id');

    // Header & Navigation
    this.pageHeading = page.getByRole('heading', { name: 'Users' });
    this.usersSidebarLink = page.getByRole('link', { name: 'Users' }).or(page.locator('text=Users'));

    // Tabs (Support both tab and button roles)
    this.allTab = page.getByRole('tab', { name: 'All' })
      .or(page.getByRole('button', { name: 'All', exact: true }));
    this.singleUserTab = page.getByRole('tab', { name: 'Single User' })
      .or(page.getByRole('button', { name: 'Single User', exact: true }));
    this.bulkImportTab = page.getByRole('tab', { name: 'Bulk Import' })
      .or(page.getByRole('button', { name: 'Bulk Import', exact: true }));

    // Table & Checkboxes (Pure role & semantic standard)
    this.selectAllCheckbox = page.getByRole('columnheader').first().getByRole('checkbox')
      .or(page.locator('thead input[type="checkbox"]'));
    this.tableRows = page.locator('tbody tr:not(:has-text("No records found")):not(:has-text("No Data Found"))');

    // Dropdown Trigger Button
    this.manageUsersDropdownButton = page.getByRole('button', { name: 'Manage Users' });

    // Dropdown Menu Options (Pure role + semantic text for badges, zero CSS classes!)
    this.signUpRequestsOption = page.getByRole('menuitem', { name: /Sign-Up Requests/i });
    this.signUpRequestsBadge = this.signUpRequestsOption.getByText(/\d+/);

    this.deleteRequestsOption = page.getByRole('menuitem', { name: /Delete Requests/i });
    this.deleteRequestsBadge = this.deleteRequestsOption.getByText(/\d+/);

    this.singleUserOption = page.getByRole('menuitem', { name: 'Single User' });
    this.uploadCsvOption = page.getByRole('menuitem', { name: /Bulk Import|Upload.*CSV/i });

    // Single User Modal Controls (Dialog-scoped, semantic role-based)
    this.singleUserModal = page.getByRole('dialog').filter({ hasText: 'Single User' });
    this.singleUserModalHeading = this.singleUserModal.getByRole('heading', { name: 'Single User' });
    this.singleUserCloseButton = this.singleUserModal.getByRole('button', { name: /close|✕/i });

    this.firstNameInput = this.singleUserModal.getByPlaceholder('Enter First Name');
    this.lastNameInput = this.singleUserModal.getByPlaceholder('Enter Last Name');
    this.emailInput = this.singleUserModal.getByPlaceholder('Enter Email ID');
    this.userIdInput = this.singleUserModal.getByPlaceholder('Enter User ID')
      .or(this.singleUserModal.getByPlaceholder('Enter the Employee ID'));

    // Inline Field Validation Error Locators (Semantic attributes, zero CSS classes or .. traversal)
    this.emailErrorMessage = this.getModalFieldError('email');
    this.userIdErrorMessage = this.getModalFieldError('employeeId');

    this.unregisteredCheckbox = this.singleUserModal.getByLabel(/Add as an unregistered state/i)
      .or(this.singleUserModal.getByRole('checkbox', { name: /unregistered/i }));

    this.singleUserSaveButton = this.singleUserModal.getByRole('button', { name: 'Save', exact: true });
    this.singleUserCancelButton = this.singleUserModal.getByRole('button', { name: 'Cancel', exact: true });

    // Bulk Import Modal Controls (Dialog-scoped, semantic role-based)
    this.uploadCsvModal = page.getByRole('dialog').filter({ hasText: /upload|bulk import/i });
    this.fileInput = page.locator('input[type="file"]');
    this.downloadSampleFileLink = page.getByRole('button', { name: /sample/i })
      .or(page.getByText(/download sample/i));
    this.uploadSubmitButton = this.uploadCsvModal.getByRole('button', { name: /upload|import/i, exact: true });

    // Profile Form Locators (Label-adjacent semantic locators with accessible name fallbacks)
    this.employeeIdInput = page.getByPlaceholder('Enter the Employee ID');
    this.designationDropdown = page
      .locator('label:has-text("Designation") + button[role="combobox"]')
      .or(page.locator('label[for="designationId"] + button[role="combobox"]'))
      .or(page.getByRole('combobox', { name: /Designation/i }));
    this.vesselNameDropdown = page
      .locator('label:has-text("Vessel Name") + button[role="combobox"]')
      .or(page.getByRole('combobox', { name: /Vessel Name/i }));
    this.statusDropdown = page
      .locator('label:has-text("Status") + button[role="combobox"]')
      .or(page.getByRole('combobox', { name: /Status/i }));
    this.dropdownOptions = page.getByRole('option');
    this.registeredRadio = page.getByRole('radio', { name: 'Registered' });
    this.unregisteredRadio = page.getByRole('radio', { name: 'Unregistered' });

    // Dropdown Search & Options Controls (Scoped to popover/dialog to avoid table search collision)
    this.dropdownSearchInput = page
      .locator('[role="dialog"], [role="listbox"], [data-radix-popper-content-wrapper]')
      .locator('input[placeholder*="Search" i]')
      .or(page.getByPlaceholder(/Search (designation|vessel|status)/i));
    this.dropdownEmptyMessage = page.getByText(/No .* found/i)
      .or(page.getByText(/No records found/i))
      .or(page.getByText(/No options found/i));

    // Delete Confirmation & Empty Table Controls
    this.deleteConfirmModal = page
      .getByRole('dialog')
      .or(page.getByRole('alertdialog'))
      .filter({ has: page.getByRole('button', { name: /^Yes$/i }) })
      .first();
    this.deleteConfirmYesButton = this.deleteConfirmModal.getByRole('button', { name: /^Yes$/i });
    this.deleteConfirmNoButton = this.deleteConfirmModal.getByRole('button', { name: /^No$/i });
    this.emptyTableMessage = page.getByText(/No Data Found|No records found/i).first();
  }

  // --- Badge Count Extractors ---
  async getDropdownPendingCount(timeoutMs = 3000): Promise<number> {
    return await this.getSignUpRequestsPendingCount(timeoutMs);
  }

  async getSignUpRequestsPendingCount(timeoutMs = 3000): Promise<number> {
    const isVisible = await this.signUpRequestsBadge.isVisible({ timeout: timeoutMs }).catch(() => false);
    if (!isVisible) {
      return 0; // Badge not rendered = 0 requests (resolves in <=3s!)
    }
    const countText = await this.signUpRequestsBadge.innerText();
    return parseInt(countText.trim(), 10);
  }

  async getDeleteRequestsPendingCount(timeoutMs = 3000): Promise<number> {
    const isVisible = await this.deleteRequestsBadge.isVisible({ timeout: timeoutMs }).catch(() => false);
    if (!isVisible) {
      return 0; // Badge not rendered = 0 requests (resolves in <=3s!)
    }
    const countText = await this.deleteRequestsBadge.innerText();
    return parseInt(countText.trim(), 10);
  }

  // --- Page Actions ---
  async navigateToUsers() {
    await this.usersSidebarLink.click();
    await this.pageHeading.waitFor({ state: 'visible' });
  }

  async openManageUsersMenu() {
    await this.manageUsersDropdownButton.click();
    await this.signUpRequestsOption.waitFor({ state: 'visible' });
  }

  async navigateToSignUpRequests() {
    await this.openManageUsersMenu();
    await this.signUpRequestsOption.click();
    await this.page.waitForURL(/.*signup-request/i);
  }

  async navigateToDeleteRequests() {
    await this.openManageUsersMenu();
    await this.deleteRequestsOption.click();
    await this.page.waitForURL(/.*delete-request/i);
  }

  // --- Reusable User Profile Form Actions ---
  async fillEmployeeId(id?: string): Promise<string> {
    const empId = id || `EMP${Date.now().toString().slice(-6)}`;
    await this.employeeIdInput.fill(empId);
    return empId;
  }

  async clearEmployeeId() {
    await this.employeeIdInput.clear();
  }

  async selectDesignation(name?: string) {
    await this.designationDropdown.click();
    if (name) {
      await this.dropdownOptions.filter({ hasText: name }).click();
    } else {
      await this.dropdownOptions.nth(0).click();
    }
  }

  async selectVesselName(name?: string) {
    await this.vesselNameDropdown.click();
    if (name) {
      await this.dropdownOptions.filter({ hasText: name }).click();
    } else {
      await this.dropdownOptions.nth(0).click();
    }
  }

  async selectStatus(status?: string) {
    await this.statusDropdown.click();
    if (status) {
      await this.dropdownOptions.filter({ hasText: status }).click();
    } else {
      await this.dropdownOptions.nth(0).click();
    }
  }

  async selectRegistration(type: 'Registered' | 'Unregistered') {
    if (type === 'Registered') {
      await this.registeredRadio.check();
    } else {
      await this.unregisteredRadio.check();
    }
  }

  // --- High-Performance Dynamic Dropdown Methods ---
  async getRandomDropdownOptionText(): Promise<string> {
    await this.dropdownOptions.first().waitFor({ state: 'visible' });
    const totalOptions = await this.dropdownOptions.count();
    if (totalOptions === 0) {
      throw new Error('No options available in the dropdown.');
    }
    const poolSize = Math.min(totalOptions, 20);
    const randomIndex = Math.floor(Math.random() * poolSize);
    const randomText = await this.dropdownOptions.nth(randomIndex).innerText();
    return randomText.trim();
  }

  async searchAndSelectOption(dropdownTrigger: Locator, optionName?: string): Promise<string> {
    await dropdownTrigger.click();
    const targetOptionName = optionName || (await this.getRandomDropdownOptionText());

    await this.dropdownSearchInput.waitFor({ state: 'visible' });
    await this.dropdownSearchInput.fill(targetOptionName);

    const matchedOption = this.dropdownOptions.filter({ hasText: targetOptionName }).first();
    await matchedOption.waitFor({ state: 'visible' });
    await matchedOption.click();

    return targetOptionName;
  }

  async selectDesignationBySearch(name?: string): Promise<string> {
    return await this.searchAndSelectOption(this.designationDropdown, name);
  }

  async selectVesselNameBySearch(name?: string): Promise<string> {
    return await this.searchAndSelectOption(this.vesselNameDropdown, name);
  }

  async scrollDropdownToLoadMore() {
    await this.dropdownOptions.last().scrollIntoViewIfNeeded();
    await this.page.waitForTimeout(500);
  }

  /** Closes an open modal dropdown natively by selecting an option so Escape never dismisses the parent modal. */
  async closeModalDropdownSafely() {
    if (await this.dropdownSearchInput.isVisible().catch(() => false)) {
      const searchValue = await this.dropdownSearchInput.inputValue();
      if (searchValue) {
        await this.dropdownSearchInput.clear();
      }
    }
    await this.dropdownOptions.first().waitFor({ state: 'visible' });
    await this.dropdownOptions.first().click();
    await this.dropdownOptions.first().waitFor({ state: 'hidden' });
  }

  // --- Table Row Selection Helpers ---
  async selectRow(index = 0) {
    const row = this.tableRows.nth(index);
    const checkbox = row.getByRole('checkbox').or(row.locator('input[type="checkbox"]'));
    if (!(await checkbox.isChecked())) {
      await checkbox.check();
    }
  }

  async deselectRow(index = 0) {
    const row = this.tableRows.nth(index);
    const checkbox = row.getByRole('checkbox').or(row.locator('input[type="checkbox"]'));
    if (await checkbox.isChecked()) {
      await checkbox.uncheck();
    }
  }

  async toggleSelectAll(check: boolean) {
    if (check) {
      await this.selectAllCheckbox.check();
    } else {
      await this.selectAllCheckbox.uncheck();
    }
  }

  async getTableRowsCount(): Promise<number> {
    return await this.tableRows.count();
  }

  // --- Row Action Helpers (Edit & Status) ---
  getRowEditButton(row: Locator): Locator {
    return row.getByRole('button', { name: /edit/i })
      .or(row.getByTitle(/edit/i))
      .or(row.locator('button[aria-label*="edit" i]'));
  }

  async changeRowStatus(row: Locator, newStatus: string) {
    const statusCell = await this.getCellByHeader(row, /Status/i);
    await statusCell.getByRole('combobox').or(statusCell.getByRole('button')).click();
    await this.page.getByRole('option', { name: newStatus }).click();
  }

  // --- Single User Modal Actions ---

  /** Returns the inline validation error locator scoped to a Single User modal input field. */
  getModalFieldError(fieldName: 'email' | 'employeeId'): Locator {
    return this.singleUserModal
      .locator(`input#${fieldName} + p, input[name="${fieldName}"] + p`)
      .or(this.singleUserModal.locator(`label[for="${fieldName}"] ~ p`))
      .first();
  }

  /** Searches by user identifier and waits for the matching row in the Users table (prevents stale pre-search row reads). */
  async searchAndGetUserRow(identifier: string, timeoutMs = 10000): Promise<Locator> {
    await this.search(identifier);
    const matchingRow = this.tableRows.filter({ hasText: identifier }).first();
    await matchingRow.waitFor({ state: 'visible', timeout: timeoutMs });
    return matchingRow;
  }

  /** Waits until at least one populated user row (non-skeleton) is visible in the table. */
  async waitForTableDataLoaded(timeoutMs?: number): Promise<Locator> {
    const populatedRow = this.tableRows.filter({ hasText: '@' }).first();
    await populatedRow.waitFor({ state: 'visible', timeout: timeoutMs });
    return populatedRow;
  }

  /** Selects target user scope ('single' or 'all'), clicks Export, and returns its confirmation toast locator. */
  async exportUsers(mode: 'single' | 'all'): Promise<Locator> {
    const isSingle = mode === 'single';
    if (isSingle) {
      await this.selectRow(0);
    } else {
      await this.toggleSelectAll(true);
    }

    await this.exportButton.click();
    const countPattern = isSingle ? '1' : '(?:[2-9]|[1-9]\\d+)';
    return this.getNotificationMessage(new RegExp(`^Successfully exported ${countPattern} user\\(s\\)\\.$`, 'i'));
  }

  /** Extracts an existing user's email from the first visible row using header-aligned cell resolution. */
  async getFirstExistingUserEmail(): Promise<string> {
    const firstRow = await this.waitForTableDataLoaded();
    const nameCell = await this.getCellByHeader(firstRow, /^Name/i);
    const cellText = await nameCell.innerText();
    const match = cellText.match(/[\w.+-]+@[\w.-]+\.\w+/);
    if (!match) {
      throw new Error(`No existing email found in first table row: "${cellText}"`);
    }
    return match[0];
  }

  /** Extracts the first non-placeholder existing User ID from visible table rows using header-aligned cell resolution. */
  async getFirstExistingUserId(): Promise<string> {
    await this.waitForTableDataLoaded();
    const populatedRows = this.tableRows.filter({ hasText: '@' });
    const count = Math.min(await populatedRows.count(), 10);
    for (let i = 0; i < count; i++) {
      const userIdCell = await this.getCellByHeader(populatedRows.nth(i), /User ID/i);
      const text = (await userIdCell.innerText()).trim();
      if (text && !/^(N\/A|-)$/i.test(text)) {
        return text;
      }
    }
    throw new Error('No existing valid User ID found in the visible table rows.');
  }

  /** Fills mandatory Single User modal fields and blurs email/userId to trigger real-time validation. */
  async fillSingleUserMandatoryFields(details: {
    firstName: string;
    lastName?: string;
    email: string;
    userId: string;
    designation?: string;
  }) {
    await this.firstNameInput.fill(details.firstName);
    if (details.lastName) {
      await this.lastNameInput.fill(details.lastName);
    }
    await this.emailInput.fill(details.email);
    await this.emailInput.blur();
    await this.userIdInput.fill(details.userId);
    await this.userIdInput.blur();
    await this.selectDesignation(details.designation);
  }

  async openSingleUserModal() {
    await this.openManageUsersMenu();
    await this.singleUserOption.click();
    await this.singleUserModalHeading.waitFor({ state: 'visible' });
  }

  async closeSingleUserModal() {
    await this.singleUserCloseButton.click();
    await this.singleUserModalHeading.waitFor({ state: 'hidden' });
  }

  async cancelSingleUserModal() {
    await this.singleUserCancelButton.click();
    await this.singleUserModalHeading.waitFor({ state: 'hidden' });
  }

  // --- Bulk CSV Upload Actions ---
  async uploadBulkUsersCsv(filePath: string) {
    await this.openManageUsersMenu();
    await this.uploadCsvOption.click();
    await this.fileInput.waitFor({ state: 'attached' });
    await this.fileInput.setInputFiles(filePath);
    await this.uploadSubmitButton.click();
  }

  // --- Parameterized Table, Sorting, Filtering & Action Helpers ---

  /** Returns columnheader locators, optionally filtered by accessible header text or pattern. */
  getColumnHeader(headerPattern?: string | RegExp): Locator {
    return headerPattern
      ? this.page.getByRole('columnheader', { name: headerPattern })
      : this.page.getByRole('columnheader');
  }

  /** Returns the inline validation alert locator scoped inside the Active Columns popover. */
  getActiveColumnsAlert(expectedText?: RegExp): Locator {
    const pattern = expectedText || /between 3 and 6|more than 6|maximum.*6|at least 3|minimum.*3|less than 3|columns?/i;
    return this.activeColumnsContainer
      .getByRole('alert')
      .or(this.activeColumnsContainer.getByText(pattern))
      .first();
  }

  /** Returns a specific action button locator inside the open 3-Dots actions popover. */
  getThreeDotsActionButton(actionName: string): Locator {
    return this.actionsPopover
      .getByRole('button', { name: actionName, exact: true })
      .or(this.actionsPopover.getByRole('menuitem', { name: actionName, exact: true }));
  }

  /** Extracts trimmed cell values for a column across visible populated rows (up to limit). */
  async getColumnTexts(headerPattern: string | RegExp, limit = 10): Promise<string[]> {
    const populatedRows = this.tableRows.filter({ hasText: '@' });
    const count = Math.min(await populatedRows.count(), limit);
    const values: string[] = [];
    for (let i = 0; i < count; i++) {
      const cell = await this.getCellByHeader(populatedRows.nth(i), headerPattern);
      values.push((await cell.innerText()).trim());
    }
    return values;
  }

  /** Clicks a sortable column header, waits for table settle, and returns visible column values. */
  async sortByColumn(headerPattern: string | RegExp): Promise<string[]> {
    await this.getColumnHeader(headerPattern).click();
    await this.waitForTableDataLoaded(5000).catch(() => {});
    return await this.getColumnTexts(headerPattern);
  }

  /** Extracts existing user Name, Email, and User ID reusing existing column/row helpers. */
  async getFirstExistingUserDetails(): Promise<{ name: string; email: string; userId: string }> {
    const firstRow = await this.waitForTableDataLoaded();
    const nameCell = await this.getCellByHeader(firstRow, /^Name/i);
    const name = (await nameCell.getByRole('button').first().innerText()).trim();
    const email = await this.getFirstExistingUserEmail();
    const userId = await this.getFirstExistingUserId();
    return { name, email, userId };
  }

  /** Creates a single user via modal, confirms toast & modal close, and returns to the table. */
  async createSingleUser(details: {
    firstName: string;
    lastName?: string;
    email: string;
    userId: string;
    designation?: string;
    isUnregistered?: boolean;
  }): Promise<void> {
    await this.openSingleUserModal();
    await this.fillSingleUserMandatoryFields(details);
    if (details.isUnregistered) {
      await this.unregisteredCheckbox.check();
    }
    await this.singleUserSaveButton.click();
    await this.getNotificationMessage(/created|success/i).waitFor({ state: 'visible', timeout: 10000 });
    await this.singleUserModalHeading.waitFor({ state: 'hidden' });
  }

  /** Triggers 3-Dots Delete on selected user(s) and clicks Yes or No in the confirmation modal. */
  async deleteSelectedUsers(confirm = true): Promise<void> {
    await this.selectThreeDotsAction('Delete');
    await this.deleteConfirmYesButton.waitFor({ state: 'visible' });
    await (confirm ? this.deleteConfirmYesButton : this.deleteConfirmNoButton).click();
    await this.deleteConfirmModal.waitFor({ state: 'hidden' });
  }

  /** Opens FilterDrawer, applies multiple category/option filters, and waits for table load. */
  async applyFiltersAndWait(filters: Array<{ category: string; option: string }>): Promise<void> {
    await this.filterDrawer.open();
    for (const { category, option } of filters) {
      await this.filterDrawer.selectOption(category, option);
    }
    await this.filterDrawer.apply();
    await this.waitForTableDataLoaded(5000).catch(() => {});
  }

  /** Opens Active Columns popover and snapshots checked states for all optional column checkboxes. */
  async openActiveColumnsWithStates(): Promise<{ checkboxes: Locator; initialStates: boolean[] }> {
    if (!(await this.activeColumnsHeading.isVisible())) {
      await this.columnCustomizerButton.click();
      await this.activeColumnsHeading.waitFor({ state: 'visible' });
    }
    const checkboxes = this.activeColumnsContainer.getByRole('checkbox');
    const count = await checkboxes.count();
    const initialStates: boolean[] = [];
    for (let i = 0; i < count; i++) {
      initialStates.push(await checkboxes.nth(i).isChecked());
    }
    return { checkboxes, initialStates };
  }

  /** Moves Active Columns to the max (6) or min (3) limit, attempts one extra toggle, and returns that checkbox & alert. */
  async triggerActiveColumnsBoundary(
    mode: 'max' | 'min',
    checkboxes: Locator,
    initialStates: boolean[]
  ): Promise<{ boundaryCheckbox: Locator; alert: Locator }> {
    const isMax = mode === 'max';
    const limit = isMax ? 6 : 3;
    const alertPattern = isMax ? /more than 6|maximum.*6|6 column/i : /at least 3|minimum.*3|less than 3|3 column/i;
    let checkedCount = initialStates.filter(Boolean).length;

    for (let i = 0; i < initialStates.length && (isMax ? checkedCount < limit : checkedCount > limit); i++) {
      if ((await checkboxes.nth(i).isChecked()) !== isMax) {
        await checkboxes.nth(i).click();
        checkedCount += isMax ? 1 : -1;
      }
    }

    for (let i = 0; i < initialStates.length; i++) {
      if ((await checkboxes.nth(i).isChecked()) !== isMax) {
        const boundaryCheckbox = checkboxes.nth(i);
        await boundaryCheckbox.click();
        return { boundaryCheckbox, alert: this.getActiveColumnsAlert(alertPattern) };
      }
    }

    throw new Error(`No toggleable optional column left to trigger ${mode} (${limit}) Active Columns limit.`);
  }

  /** Restores Active Columns checkboxes back to initialStates cleanly inside cleanup blocks. */
  async restoreActiveColumnsStates(checkboxes: Locator, initialStates: boolean[]): Promise<void> {
    if (!(await this.activeColumnsHeading.isVisible())) {
      await this.columnCustomizerButton.click();
      await this.activeColumnsHeading.waitFor({ state: 'visible' });
    }
    for (let i = 0; i < initialStates.length; i++) {
      const current = await checkboxes.nth(i).isChecked();
      if (current !== initialStates[i]) {
        await checkboxes.nth(i).click();
      }
    }
    await this.closeActiveColumns();
  }
}
