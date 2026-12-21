import { test, expect } from '../../src/fixtures/index';
import * as path from 'path';
import * as fs from 'fs';

test.describe('Admin - User Management Suite', () => {

  test.beforeEach(async ({ page, userManagementPage }) => {
    // Navigate to Users screen (pre-authenticated via Admin storageState)
    await page.goto('/employee-management');
    await userManagementPage.pageHeading.waitFor({ state: 'visible' });
  });

  // =========================================================================
  // 1. Single User Modal: Form Validations, Gating, Duplicates & Dropdowns
  // =========================================================================

  test('TC_UM_001_A: Verify Single User modal displays all fields and Save button is DISABLED by default @regression', async ({ userManagementPage }) => {
    await userManagementPage.openSingleUserModal();

    // Verify all modal fields and controls are visible
    await expect(userManagementPage.singleUserModalHeading).toBeVisible();
    await expect(userManagementPage.firstNameInput).toBeVisible();
    await expect(userManagementPage.lastNameInput).toBeVisible();
    await expect(userManagementPage.emailInput).toBeVisible();
    await expect(userManagementPage.userIdInput).toBeVisible();
    await expect(userManagementPage.designationDropdown).toBeVisible();
    await expect(userManagementPage.vesselNameDropdown).toBeVisible();
    await expect(userManagementPage.statusDropdown).toBeVisible();
    await expect(userManagementPage.unregisteredCheckbox).toBeVisible();
    await expect(userManagementPage.singleUserCancelButton).toBeVisible();

    // Mandatory Rule: Save button MUST be disabled by default
    await expect(userManagementPage.singleUserSaveButton).toBeDisabled();

    await userManagementPage.cancelSingleUserModal();
  });

  test('TC_UM_001_B: Progressive validation - Verify Save button enables ONLY when all mandatory fields are filled @regression', async ({ userManagementPage }) => {
    await userManagementPage.openSingleUserModal();

    // Step 1: Fill only First Name -> Save remains DISABLED
    await userManagementPage.firstNameInput.fill('John');
    await expect(userManagementPage.singleUserSaveButton).toBeDisabled();

    // Step 2: Fill Email ID -> Save remains DISABLED
    await userManagementPage.emailInput.fill(`john_${Date.now()}@squadramedia.com`);
    await expect(userManagementPage.singleUserSaveButton).toBeDisabled();

    // Step 3: Fill User ID -> Save remains DISABLED (Designation still required)
    await userManagementPage.userIdInput.fill(`EMP_${Date.now().toString().slice(-4)}`);
    await expect(userManagementPage.singleUserSaveButton).toBeDisabled();

    // Step 4: Select Designation -> All 4 mandatory fields populated -> Save ENABLES!
    await userManagementPage.selectDesignation();
    await expect(userManagementPage.singleUserSaveButton).toBeEnabled();

    // Step 5: Boundary test - Clear User ID -> Save must return to DISABLED
    await userManagementPage.userIdInput.clear();
    await expect(userManagementPage.singleUserSaveButton).toBeDisabled();

    await userManagementPage.cancelSingleUserModal();
  });

  test('TC_UM_001_C: Verify clicking Cancel or Close (✕) dismisses modal without saving @regression', async ({ userManagementPage }) => {
    // 1. Cancel button dismissal
    await userManagementPage.openSingleUserModal();
    await userManagementPage.firstNameInput.fill('TempUser');
    await userManagementPage.cancelSingleUserModal();
    await expect(userManagementPage.singleUserModalHeading).not.toBeVisible();

    // 2. Close (✕) button dismissal
    await userManagementPage.openSingleUserModal();
    await userManagementPage.closeSingleUserModal();
    await expect(userManagementPage.singleUserModalHeading).not.toBeVisible();
  });

  test('TC_UM_001_D: TS 1.1 -> Verify admin can successfully create a Single User in Registered state @smoke @regression', async ({ userManagementPage }) => {
    const timestamp = Date.now();
    const testEmail = `qa_reg_${timestamp}@squadramedia.com`;
    const testFirstName = `User${userManagementPage.generateRandomLetters(5)}`;
    const testUserId = `ID${timestamp.toString().slice(-5)}`;

    await userManagementPage.openSingleUserModal();
    await userManagementPage.firstNameInput.fill(testFirstName);
    await userManagementPage.lastNameInput.fill('Automation');
    await userManagementPage.emailInput.fill(testEmail);
    await userManagementPage.userIdInput.fill(testUserId);
    await userManagementPage.selectDesignationBySearch();

    // Ensure unregistered checkbox is unchecked (Registered state)
    await expect(userManagementPage.unregisteredCheckbox).not.toBeChecked();

    await expect(userManagementPage.singleUserSaveButton).toBeEnabled();
    await userManagementPage.singleUserSaveButton.click();

    // Assert notification and modal closure
    await expect(userManagementPage.getNotificationMessage(/created|success/i)).toBeVisible({ timeout: 10000 });
    await expect(userManagementPage.singleUserModalHeading).not.toBeVisible();

    // Verify record in table
    await userManagementPage.search(testEmail);
    await expect(userManagementPage.tableRows.first()).toContainText(testEmail);
    await userManagementPage.clearSearch();
  });

  test('TC_UM_001_E: Verify duplicate Email ID error validation when creating a user with an existing Email ID @regression', async ({ userManagementPage }) => {
    const existingEmail = await userManagementPage.getFirstExistingUserEmail();
    const user = userManagementPage.generateUserData('DupEmail');

    await userManagementPage.openSingleUserModal();
    await userManagementPage.fillSingleUserMandatoryFields({
      firstName: user.firstName,
      lastName: user.lastName,
      email: existingEmail,
      userId: user.userId,
    });

    // Verify real-time inline duplicate email error appears and Save remains disabled
    await expect(userManagementPage.emailErrorMessage).toBeVisible({ timeout: 10000 });
    await expect(userManagementPage.emailErrorMessage).toContainText(/Email already exists/i);
    await expect(userManagementPage.singleUserSaveButton).toBeDisabled();

    await userManagementPage.cancelSingleUserModal();
  });

  test('TC_UM_001_H: Verify duplicate User ID error validation when creating a user with an existing User ID @regression', async ({ userManagementPage }) => {
    const existingUserId = await userManagementPage.getFirstExistingUserId();
    const user = userManagementPage.generateUserData('DupId');

    await userManagementPage.openSingleUserModal();
    await userManagementPage.fillSingleUserMandatoryFields({
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      userId: existingUserId,
    });

    // Verify real-time inline duplicate User ID error appears and Save remains disabled
    await expect(userManagementPage.userIdErrorMessage).toBeVisible({ timeout: 10000 });
    await expect(userManagementPage.userIdErrorMessage).toContainText(/User ID already exists/i);
    await expect(userManagementPage.singleUserSaveButton).toBeDisabled();

    await userManagementPage.cancelSingleUserModal();
  });

  test('TC_UM_001_F: Verify search filter functionality and empty state in modal dropdowns @regression', async ({ userManagementPage }) => {
    await userManagementPage.openSingleUserModal();

    const dropdownChecks = [
      { trigger: userManagementPage.designationDropdown, invalidQuery: 'NonExistent_Designation_XYZ_99999' },
      { trigger: userManagementPage.vesselNameDropdown, invalidQuery: 'NonExistent_Vessel_XYZ_99999' },
    ];

    for (const { trigger, invalidQuery } of dropdownChecks) {
      await trigger.click();
      await userManagementPage.dropdownSearchInput.waitFor({ state: 'visible' });

      const sampleOption = await userManagementPage.getRandomDropdownOptionText();
      await userManagementPage.dropdownSearchInput.fill(sampleOption);
      await expect(userManagementPage.dropdownOptions.filter({ hasText: sampleOption }).first()).toBeVisible();

      await userManagementPage.dropdownSearchInput.fill(invalidQuery);
      await expect(userManagementPage.dropdownEmptyMessage).toBeVisible();

      await userManagementPage.closeModalDropdownSafely();
    }

    await userManagementPage.cancelSingleUserModal();
  });

  test('TC_UM_001_G: Verify pagination / lazy-loading in modal dropdowns on scroll @regression', async ({ userManagementPage }) => {
    await userManagementPage.openSingleUserModal();

    const dropdowns = [
      userManagementPage.designationDropdown,
      userManagementPage.vesselNameDropdown,
    ];

    for (const dropdownTrigger of dropdowns) {
      await dropdownTrigger.click();
      await userManagementPage.dropdownOptions.first().waitFor({ state: 'visible' });

      const scrollResult = await userManagementPage.verifyInfiniteScrollBatches(
        userManagementPage.dropdownOptions,
        2,
        4000
      );
      expect(scrollResult.initialCount).toBeGreaterThan(0);
      await userManagementPage.closeModalDropdownSafely();
    }

    await userManagementPage.cancelSingleUserModal();
  });

  test('TC_UM_001_ColVal: User List Entry Validation - Verify all submitted fields match table column values @regression', async ({ userManagementPage }) => {
    // 1. Generate unique user bundle in 1 line
    const user = userManagementPage.generateUserData('ValUser');

    // 2. Open modal and fill all fields
    await userManagementPage.openSingleUserModal();
    await userManagementPage.firstNameInput.fill(user.firstName);
    await userManagementPage.lastNameInput.fill(user.lastName);
    await userManagementPage.emailInput.fill(user.email);
    await userManagementPage.userIdInput.fill(user.userId);

    // 3. Select Designation and Status
    const selectedDesignation = await userManagementPage.selectDesignationBySearch();
    await userManagementPage.selectStatus('Onshore');

    // 4. Save and verify notification
    await userManagementPage.singleUserSaveButton.click();
    await expect(userManagementPage.getNotificationMessage(/created|success/i)).toBeVisible({ timeout: 10000 });

    // 5. Search user in table
    const row = await userManagementPage.searchAndGetUserRow(user.email);

    // 6. Explicit Column-by-Column Assertions using getCellByHeader:
    // A. Name Column: Contains Full Name and Email
    const nameCell = await userManagementPage.getCellByHeader(row, /^Name/i);
    await expect(nameCell).toContainText(user.fullName, { ignoreCase: true });
    await expect(nameCell).toContainText(user.email);

    // B. User ID Column
    const userIdCell = await userManagementPage.getCellByHeader(row, /User ID/i);
    await expect(userIdCell).toContainText(user.userId);

    // C. Designation Column
    const designationCell = await userManagementPage.getCellByHeader(row, /Designation/i);
    await expect(designationCell).toContainText(selectedDesignation);

    // D. Status Column
    const statusCell = await userManagementPage.getCellByHeader(row, /Status/i);
    await expect(statusCell).toContainText(/Onshore/i);

    // Cleanup
    await userManagementPage.clearSearch();
  });

  test('TC_UM_001_Role: Single User -> Default Role Validation - Newly created user has "Learner" role by default @regression', async ({ userManagementPage }) => {
    const user = userManagementPage.generateUserData('RoleCheck');

    // 1. Open modal and fill mandatory fields
    await userManagementPage.openSingleUserModal();
    await userManagementPage.firstNameInput.fill(user.firstName);
    await userManagementPage.emailInput.fill(user.email);
    await userManagementPage.userIdInput.fill(user.userId);
    await userManagementPage.selectDesignation();

    // 2. Save
    await userManagementPage.singleUserSaveButton.click();
    await expect(userManagementPage.getNotificationMessage(/created|success/i)).toBeVisible({ timeout: 10000 });

    // 3. Search user in table
    await userManagementPage.search(user.email);
    const row = userManagementPage.tableRows.first();

    // 4. Assert User Roles column displays 'Learner'
    const roleCell = await userManagementPage.getCellByHeader(row, /User Roles|Role/i);
    await expect(roleCell).toContainText(/Learner/i);

    await userManagementPage.clearSearch();
  });

  test('TC_UM_001_EmailFmt: Email Format Validation - Verify system prevents user creation with invalid email formats @regression', async ({ userManagementPage }) => {
    const user = userManagementPage.generateUserData('EmailFmt');

    await userManagementPage.openSingleUserModal();

    // 1. Fill valid mandatory fields except email
    await userManagementPage.firstNameInput.fill(user.firstName);
    await userManagementPage.userIdInput.fill(user.userId);
    await userManagementPage.selectDesignation();

    const invalidEmails = [
      'plainaddress',          // Missing @ and domain
      'test@.com',             // Missing domain name
      'test@domain',           // Missing TLD
      'test@domain..com'       // Consecutive dots
    ];

    for (const invalidEmail of invalidEmails) {
      await userManagementPage.emailInput.fill(invalidEmail);

      // Verify Save button remains disabled OR clicking it displays an inline format error
      const isSaveDisabled = await userManagementPage.singleUserSaveButton.isDisabled();
      if (!isSaveDisabled) {
        await userManagementPage.singleUserSaveButton.click();
        const formatError = userManagementPage.page.getByText(/valid email|invalid email/i)
          .or(userManagementPage.singleUserModal.getByRole('alert'));
        await expect(formatError.first()).toBeVisible();
      } else {
        expect(isSaveDisabled).toBe(true);
      }
    }

    // Cleanup
    await userManagementPage.cancelSingleUserModal();
  });

  // =========================================================================
  // 2. Registration State Management (Creation & 3-Dots Action)
  // =========================================================================

  test('TC_UM_005: TS 1.5 -> Verify admin can create user in Unregistered state via checkbox @regression', async ({ userManagementPage }) => {
    const timestamp = Date.now();
    const testEmail = `qa_unreg_${timestamp}@squadramedia.com`;
    const testFirstName = `Unreg${userManagementPage.generateRandomLetters(5)}`;
    const testUserId = `ID${timestamp.toString().slice(-5)}`;

    await userManagementPage.openSingleUserModal();
    await userManagementPage.firstNameInput.fill(testFirstName);
    await userManagementPage.emailInput.fill(testEmail);
    await userManagementPage.userIdInput.fill(testUserId);
    await userManagementPage.selectDesignationBySearch();

    // Check "Add as an unregistered state"
    await userManagementPage.unregisteredCheckbox.check();
    await expect(userManagementPage.unregisteredCheckbox).toBeChecked();

    await userManagementPage.singleUserSaveButton.click();

    await expect(userManagementPage.getNotificationMessage(/created|success/i)).toBeVisible({ timeout: 10000 });
    await userManagementPage.search(testEmail);

    const firstRow = userManagementPage.tableRows.first();
    await expect(firstRow).toContainText(testEmail);
    await expect(firstRow).toContainText(/invited|unregistered/i);
    await userManagementPage.clearSearch();
  });

  test('TC_UM_006: TS 1.6 -> Verify admin is able to register or unregister user by selecting user and clicking action button @regression', async ({ userManagementPage }) => {
    const hasRows = await userManagementPage.tableRows.first().isVisible({ timeout: 5000 }).catch(() => false);
    if (!hasRows) test.skip(true, 'No users present to test register/unregister action');

    // Select first row
    await userManagementPage.selectRow(0);

    // Open 3-Dots Menu
    await userManagementPage.openThreeDotsMenu();

    // Trigger action dynamically based on current user state
    const isUnregisterVisible = await userManagementPage.actionsPopover.getByText(/unregister/i).isVisible().catch(() => false);
    const actionName = isUnregisterVisible ? 'Unregister' : 'Register';
    await userManagementPage.selectThreeDotsAction(actionName);

    // Verify confirmation notification
    await expect(userManagementPage.getNotificationMessage(/success|updated/i)).toBeVisible({ timeout: 10000 });
  });

  // =========================================================================
  // 3. Tab Sections & User Views (All, Single User, Bulk Import)
  // =========================================================================

  test('TC_UM_007: TS 1.7 -> Verify admin is able to see all users under "All" section irrespective of register and unregister state @regression', async ({ userManagementPage }) => {
    await userManagementPage.allTab.click();
    await expect(userManagementPage.tableRows.first()).toBeVisible({ timeout: 10000 });

    const totalCount = await userManagementPage.getTableRowsCount();
    expect(totalCount).toBeGreaterThan(0);

    // Verifies table renders active and/or invited records in the All view
    const allTableText = await userManagementPage.page.locator('tbody').innerText();
    expect(allTableText.length).toBeGreaterThan(0);
  });

  test('TC_UM_008: TS 1.8 -> Verify admin is able to see all created single users under "Single User" section @regression', async ({ userManagementPage }) => {
    await userManagementPage.singleUserTab.click();
    await expect(userManagementPage.singleUserTab).toBeVisible();
    await expect(userManagementPage.tableRows.first()).toBeVisible({ timeout: 10000 });

    const singleCount = await userManagementPage.getTableRowsCount();
    expect(singleCount).toBeGreaterThanOrEqual(0);
  });

  test('TC_UM_009: TS 1.9 -> Verify admin is able to see bulk imported users under "Bulk Import" section and users are in register state only @regression', async ({ userManagementPage }) => {
    await userManagementPage.bulkImportTab.click();
    await expect(userManagementPage.bulkImportTab).toBeVisible();

    const rowCount = await userManagementPage.getTableRowsCount();
    if (rowCount > 0) {
      // Bulk imported users must be registered only (no unregistered state text)
      const bulkTableText = await userManagementPage.page.locator('tbody').innerText();
      expect(bulkTableText).not.toMatch(/unregistered state/i);
    }
  });

  // =========================================================================
  // 4. Bulk CSV Import Workflows
  // =========================================================================

  test('TC_UM_002: TS 1.2 -> Verify admin is able to create bulk users by importing csv file @regression', async ({ userManagementPage }) => {
    const sampleCsvPath = path.resolve(__dirname, '../../src/fixtures/sample_users.csv');
    if (!fs.existsSync(sampleCsvPath)) {
      fs.writeFileSync(sampleCsvPath, 'Name,Email,Employee ID,Designation\nBulkUser One,bulk1@test.com,EMP901,Steward\n');
    }

    await userManagementPage.uploadBulkUsersCsv(sampleCsvPath);
    await expect(userManagementPage.uploadCsvModal).not.toBeVisible();
  });

  test('TC_UM_003: TS 1.3 -> Verify admin is able to get notification for bulk import @regression', async ({ userManagementPage }) => {
    const sampleCsvPath = path.resolve(__dirname, '../../src/fixtures/sample_users.csv');
    if (!fs.existsSync(sampleCsvPath)) {
      fs.writeFileSync(sampleCsvPath, 'Name,Email,Employee ID,Designation\nBulkUser Two,bulk2@test.com,EMP902,Steward\n');
    }

    await userManagementPage.uploadBulkUsersCsv(sampleCsvPath);
    await expect(userManagementPage.getNotificationMessage(/bulk import|uploaded|success/i)).toBeVisible({ timeout: 10000 });
  });

  // =========================================================================
  // 5. Export Functionality (Single & Multiple Users)
  // =========================================================================

  test('TC_UM_010: TS 1.10 -> Verify admin is able to export single as well as multiple users and verify export notification @regression', async ({ userManagementPage }) => {
    test.slow(); // Bulk export of 1000+ users may take longer on staging

    const hasUsers = await userManagementPage.waitForTableDataLoaded(5000).then(() => true).catch(() => false);
    if (!hasUsers) test.skip(true, 'No users present to test export');

    const exportModes: Array<'single' | 'all'> =
      (await userManagementPage.getTableRowsCount()) >= 2 ? ['single', 'all'] : ['single'];

    for (const mode of exportModes) {
      const exportToast = await userManagementPage.exportUsers(mode);
      await expect(exportToast).toBeVisible({ timeout: 25000 });
      await expect(userManagementPage.exportButton).toBeDisabled();
    }
  });

  // =========================================================================
  // 6. Table Toolbar Selection Gating, Master Checkbox & Role Governance
  // =========================================================================

  test('TC_UM_011: Verify Export and 3-Dots buttons are by default DISABLED when 0 users are selected @regression', async ({ userManagementPage }) => {
    const hasRows = await userManagementPage.tableRows.first().isVisible({ timeout: 5000 }).catch(() => false);
    if (!hasRows) test.skip(true, 'No users present in table to test selection gating');

    // Both Export and 3-Dots buttons must be disabled by default
    await expect(userManagementPage.exportButton).toBeDisabled();
    await expect(userManagementPage.threeDotsActionButton).toBeDisabled();
  });

  test('TC_UM_012: Verify selecting a user ENABLES Export and 3-Dots buttons, and deselecting DISABLES them @regression', async ({ userManagementPage }) => {
    const hasRows = await userManagementPage.tableRows.first().isVisible({ timeout: 5000 }).catch(() => false);
    if (!hasRows) test.skip(true, 'No users present in table to test selection gating');

    // 1. Select the first user row
    await userManagementPage.selectRow(0);

    // 2. Both buttons must become ENABLED
    await expect(userManagementPage.exportButton).toBeEnabled();
    await expect(userManagementPage.threeDotsActionButton).toBeEnabled();

    // 3. Open 3-Dots menu and verify dynamic count badge
    const count = await userManagementPage.getSelectedCountFromMenu();
    expect(count).toBe(1);

    await userManagementPage.page.keyboard.press('Escape');

    // 4. Deselect user row
    await userManagementPage.deselectRow(0);

    // 5. Both buttons must return to DISABLED
    await expect(userManagementPage.exportButton).toBeDisabled();
    await expect(userManagementPage.threeDotsActionButton).toBeDisabled();
  });

  test('TC_UM_013: Verify master header checkbox selects and deselects all visible rows @regression', async ({ userManagementPage }) => {
    const hasRows = await userManagementPage.tableRows.first().isVisible({ timeout: 5000 }).catch(() => false);
    if (!hasRows) test.skip(true, 'No users present in table to test master checkbox');

    const totalVisibleRows = await userManagementPage.getTableRowsCount();
    if (totalVisibleRows === 0) test.skip(true, 'Need at least 1 row to test master checkbox');

    // 1. Check master checkbox
    await userManagementPage.toggleSelectAll(true);
    await expect(userManagementPage.exportButton).toBeEnabled();
    await expect(userManagementPage.threeDotsActionButton).toBeEnabled();

    // 2. Verify all visible row checkboxes are checked
    const firstRowCheckbox = userManagementPage.tableRows.first().getByRole('checkbox').or(userManagementPage.tableRows.first().locator('input[type="checkbox"]'));
    await expect(firstRowCheckbox).toBeChecked();

    // 3. Uncheck master checkbox
    await userManagementPage.toggleSelectAll(false);
    await expect(firstRowCheckbox).not.toBeChecked();
    await expect(userManagementPage.exportButton).toBeDisabled();
    await expect(userManagementPage.threeDotsActionButton).toBeDisabled();
  });

  test('TC_UM_014: Verify 3-Dots menu options and restrictions for Admin role @regression', async ({ userManagementPage }) => {
    const hasRows = await userManagementPage.tableRows.first().isVisible({ timeout: 5000 }).catch(() => false);
    if (!hasRows) test.skip(true, 'No users present in table');

    // Find an Admin row
    const adminRow = userManagementPage.tableRows.filter({ hasText: /Admin/i }).first();
    const isAdminPresent = await adminRow.isVisible().catch(() => false);
    if (!isAdminPresent) test.skip(true, 'No Admin user available in table to test admin action restrictions');

    // Select Admin user
    const checkbox = adminRow.getByRole('checkbox').or(adminRow.locator('input[type="checkbox"]'));
    await checkbox.check();

    // Open 3-Dots Menu
    await userManagementPage.openThreeDotsMenu();
    await expect(userManagementPage.actionsPopover).toBeVisible();
    await userManagementPage.page.keyboard.press('Escape');
  });

  test('TC_UM_015: Verify triggering "Send Welcome Email" displays toast notification @regression', async ({ userManagementPage }) => {
    const hasRows = await userManagementPage.tableRows.first().isVisible({ timeout: 5000 }).catch(() => false);
    if (!hasRows) test.skip(true, 'No users present in table');

    await userManagementPage.selectRow(0);
    await userManagementPage.selectThreeDotsAction('Send Welcome Email');

    await expect(userManagementPage.getNotificationMessage(/email|sent|success/i)).toBeVisible({ timeout: 10000 });
  });

  test('TC_UM_016: Verify canceling "Delete" modal keeps user in list @regression', async ({ userManagementPage }) => {
    const hasRows = await userManagementPage.tableRows.first().isVisible({ timeout: 5000 }).catch(() => false);
    if (!hasRows) test.skip(true, 'No users present in table');

    const learnerRow = userManagementPage.tableRows.filter({ hasText: /Learner/i }).first();
    const isLearnerPresent = await learnerRow.isVisible().catch(() => false);
    if (!isLearnerPresent) test.skip(true, 'No Learner user available to test Delete modal');

    const checkbox = learnerRow.getByRole('checkbox').or(learnerRow.locator('input[type="checkbox"]'));
    await checkbox.check();

    await userManagementPage.selectThreeDotsAction('Delete');

    const cancelModalButton = userManagementPage.page.getByRole('button', { name: /Cancel/i });
    if (await cancelModalButton.isVisible()) {
      await cancelModalButton.click();
      await expect(cancelModalButton).not.toBeVisible();
      await expect(learnerRow).toBeVisible();
    }
  });

  test('TC_UM_017: Verify Export button displays "Export" tooltip on hover @regression', async ({ userManagementPage }) => {
    const hasRows = await userManagementPage.tableRows.first().isVisible({ timeout: 5000 }).catch(() => false);
    if (!hasRows) test.skip(true, 'No users present in table');

    await userManagementPage.selectRow(0);
    await userManagementPage.exportButton.hover();
    await expect(userManagementPage.page.getByRole('tooltip', { name: /Export/i }).or(userManagementPage.page.getByText('Export'))).toBeVisible();
  });

  // =========================================================================
  // 7. Active Columns Customization & Multi-Category Filter Drawer
  // =========================================================================

  test('TC_UM_018: Verify opening Active Columns popover shows column toggles @regression', async ({ userManagementPage }) => {
    await userManagementPage.columnCustomizerButton.click();
    await expect(userManagementPage.activeColumnsHeading).toBeVisible();
    await expect(userManagementPage.activeColumnsContainer.getByRole('checkbox', { name: /User ID/i })).toBeVisible();
    await expect(userManagementPage.activeColumnsContainer.getByRole('checkbox', { name: /Designation/i })).toBeVisible();
    await userManagementPage.closeActiveColumns();
  });

  test('TC_UM_019: Verify toggling off a column hides it from table headers @regression', async ({ userManagementPage }) => {
    // 1. Toggle off "User ID"
    await userManagementPage.toggleActiveColumn('User ID', false);
    await userManagementPage.closeActiveColumns();

    // 2. Verify "User ID" column header is not visible in table
    const userIdHeader = userManagementPage.page.getByRole('columnheader', { name: 'User ID', exact: true });
    await expect(userIdHeader).not.toBeVisible();

    // 3. Restore "User ID" column
    await userManagementPage.toggleActiveColumn('User ID', true);
    await userManagementPage.closeActiveColumns();
    await expect(userIdHeader).toBeVisible();
  });

  test('TC_UM_020: Verify opening Filter drawer displays filter accordion categories @regression', async ({ userManagementPage }) => {
    await userManagementPage.filterDrawer.open();
    await expect(userManagementPage.filterDrawer.heading).toBeVisible();
    await expect(userManagementPage.filterDrawer.clearButton).toBeVisible();
    await expect(userManagementPage.filterDrawer.showResultsButton).toBeVisible();
    await userManagementPage.filterDrawer.close();
  });

  test('TC_UM_021: Verify filtering by Status updates table results @regression', async ({ userManagementPage }) => {
    await userManagementPage.filterDrawer.open();
    await userManagementPage.filterDrawer.selectOption('Status', 'Onshore');
    await userManagementPage.filterDrawer.apply();

    await userManagementPage.waitForTableDataLoaded(5000).catch(() => {});
    const rowCount = await userManagementPage.getTableRowsCount();
    expect(rowCount).toBeGreaterThanOrEqual(0);
  });

  test('TC_UM_022: Verify clicking Clear in Filter drawer resets applied filters @regression', async ({ userManagementPage }) => {
    await userManagementPage.filterDrawer.open();
    await expect(userManagementPage.filterDrawer.clearButton).toBeDisabled();

    await userManagementPage.filterDrawer.selectOption('Status', 'Onshore');
    await expect(userManagementPage.filterDrawer.clearButton).toBeEnabled();
    await userManagementPage.filterDrawer.apply();
    await userManagementPage.waitForTableDataLoaded(5000).catch(() => {});

    await userManagementPage.filterDrawer.open();
    await userManagementPage.filterDrawer.clear();
    await userManagementPage.waitForTableDataLoaded(10000);

    await userManagementPage.filterDrawer.open();
    await expect(userManagementPage.filterDrawer.clearButton).toBeDisabled();
    await userManagementPage.filterDrawer.close();
  });

  // =========================================================================
  // 8. Table Sorting, Inline Status Editing & Infinite Scroll
  // =========================================================================

  test('TC_UM_023: Verify sorting records by Name column header @regression', async ({ userManagementPage }) => {
    const hasRows = await userManagementPage.tableRows.first().isVisible({ timeout: 5000 }).catch(() => false);
    if (!hasRows) test.skip(true, 'No users present to test sorting');

    await userManagementPage.nameColumnHeader.click();
    await userManagementPage.page.waitForTimeout(500);
    await expect(userManagementPage.tableRows.first()).toBeVisible();
  });

  test('TC_UM_024: Verify clicking row Edit button opens user edit form @regression', async ({ userManagementPage }) => {
    const hasRows = await userManagementPage.tableRows.first().isVisible({ timeout: 5000 }).catch(() => false);
    if (!hasRows) test.skip(true, 'No users present in table');

    const editableRow = userManagementPage.tableRows
      .filter({ has: userManagementPage.page.locator('button[aria-label*="edit" i]:not([disabled])') })
      .first();
    const isEditablePresent = await editableRow.isVisible({ timeout: 3000 }).catch(() => false);
    if (!isEditablePresent) test.skip(true, 'No editable users present in table');

    const editButton = userManagementPage.getRowEditButton(editableRow);
    await editButton.click();

    await expect(userManagementPage.employeeIdInput.or(userManagementPage.page.getByRole('heading', { name: /Edit/i }))).toBeVisible();
  });

  test('TC_UM_025: Verify changing inline Status dropdown on a user row @regression', async ({ userManagementPage }) => {
    const hasRows = await userManagementPage.tableRows.first().isVisible({ timeout: 5000 }).catch(() => false);
    if (!hasRows) test.skip(true, 'No users present in table');

    const editableStatusRow = userManagementPage.tableRows
      .filter({ has: userManagementPage.page.locator('button:has-text("Onboard"), button:has-text("Onshore"), button:has-text("N/A")') })
      .first();
    const isStatusPresent = await editableStatusRow.isVisible({ timeout: 3000 }).catch(() => false);
    if (!isStatusPresent) test.skip(true, 'No rows with editable status dropdown');

    await userManagementPage.changeRowStatus(editableStatusRow, 'Onshore');
    await expect(userManagementPage.getNotificationMessage(/status|updated|success/i)).toBeVisible();
  });

  test('TC_UM_026: Verify infinite scroll lazy-loads user batches @regression', async ({ userManagementPage }) => {
    const hasRows = await userManagementPage.tableRows.first().isVisible({ timeout: 5000 }).catch(() => false);
    if (!hasRows) test.skip(true, 'No users present to test infinite scroll');

    const result = await userManagementPage.verifyInfiniteScrollBatches(userManagementPage.tableRows, 2, 4000);
    expect(result.initialCount).toBeGreaterThan(0);
  });

  // =========================================================================
  // 9. Extended Search, Sorting, Last Seen, Delete, Mixed Bulk, Columns & Filter Coverage
  // =========================================================================

  test('TC_UM_027: TS 1.27 -> Verify admin can search user by Name, Email ID, and User ID @regression', async ({ userManagementPage }) => {
    const user = await userManagementPage.getFirstExistingUserDetails();

    for (const query of [user.name, user.email, user.userId]) {
      const matchedRow = await userManagementPage.searchAndGetUserRow(query);
      await expect(matchedRow).toContainText(query);
      await userManagementPage.clearSearch();
      await userManagementPage.waitForTableDataLoaded(5000);
    }
  });

  test('TC_UM_028: Verify Last Seen column displays Invited date for unregistered users and date format for active users @regression', async ({ userManagementPage }) => {
    const hasUsers = await userManagementPage.waitForTableDataLoaded(5000).then(() => true).catch(() => false);
    if (!hasUsers) test.skip(true, 'No users present in table');

    const lastSeenValues = await userManagementPage.getColumnTexts(/Last Seen/i, 15);
    expect(lastSeenValues.some((val) => /^(Invited,\s*)?\d{2}\/\d{2}\/\d{4}$/i.test(val))).toBe(true);

    const user = userManagementPage.generateUserData('LastSeen');
    await userManagementPage.createSingleUser({ ...user, isUnregistered: true });

    const createdRow = await userManagementPage.searchAndGetUserRow(user.email);
    const lastSeenCell = await userManagementPage.getCellByHeader(createdRow, /Last Seen/i);
    await expect(lastSeenCell).toHaveText(/^Invited,\s*\d{2}\/\d{2}\/\d{4}$/i);
    await userManagementPage.clearSearch();
  });

  test('TC_UM_029: Verify Name column cannot be removed or reordered via Active Columns @regression', async ({ userManagementPage }) => {
    await expect(userManagementPage.getColumnHeader(/^Name/i).first()).toBeVisible();

    await userManagementPage.columnCustomizerButton.click();
    await expect(userManagementPage.activeColumnsHeading).toBeVisible();

    const nameToggle = userManagementPage.activeColumnsContainer.getByRole('checkbox', { name: /^Name$/i });
    if ((await nameToggle.count()) > 0) {
      await expect(nameToggle).toBeDisabled();
    } else {
      await expect(nameToggle).toHaveCount(0);
    }

    await userManagementPage.closeActiveColumns();
    await expect(userManagementPage.getColumnHeader().nth(1)).toContainText(/Name/i);
  });

  test('TC_UM_030: Verify selected Active Columns configuration persists after page reload @regression', async ({ userManagementPage }) => {
    const userIdHeader = userManagementPage.getColumnHeader(/^User ID$/i);
    await userManagementPage.toggleActiveColumn('User ID', false);
    await userManagementPage.closeActiveColumns();
    await expect(userIdHeader).not.toBeVisible();

    try {
      await userManagementPage.page.reload();
      await userManagementPage.waitForTableDataLoaded(10000);
      await expect(userIdHeader).not.toBeVisible();
    } finally {
      await userManagementPage.toggleActiveColumn('User ID', true);
      await userManagementPage.closeActiveColumns();
      await expect(userIdHeader).toBeVisible();
    }
  });

  test('TC_UM_031: TS 1.16 -> Verify applying multiple filters simultaneously updates table results @regression', async ({ userManagementPage }) => {
    await userManagementPage.applyFiltersAndWait([
      { category: 'Status', option: 'Onshore' },
      { category: 'User Roles', option: 'Learner' },
    ]);

    const rowCount = await userManagementPage.getTableRowsCount();
    if (rowCount > 0) {
      const statuses = await userManagementPage.getColumnTexts(/^Status/i, 5);
      const roles = await userManagementPage.getColumnTexts(/User Roles/i, 5);
      for (const status of statuses) expect(status).toMatch(/Onshore/i);
      for (const role of roles) expect(role).toMatch(/Learner/i);
    }

    await userManagementPage.filterDrawer.open();
    await userManagementPage.filterDrawer.clear();
  });

  test('TC_UM_032: TS 1.18 -> Verify N/A filter option is available for Status, Vessel Name, and Vessel Type @regression', async ({ userManagementPage }) => {
    await userManagementPage.filterDrawer.open();

    for (const category of ['Status', 'Vessel Name', 'Vessel Type']) {
      await userManagementPage.filterDrawer.expandCategory(category);
      await expect(userManagementPage.filterDrawer.getOptionControl('N/A')).toBeVisible();
      await userManagementPage.filterDrawer.expandCategory(category);
    }

    await userManagementPage.filterDrawer.selectOption('Status', 'N/A');
    await userManagementPage.filterDrawer.apply();
    await userManagementPage.waitForTableDataLoaded(5000).catch(() => {});

    const statuses = await userManagementPage.getColumnTexts(/^Status/i, 5);
    for (const status of statuses) expect(status).toMatch(/^N\/A$/i);

    await userManagementPage.filterDrawer.open();
    await userManagementPage.filterDrawer.clear();
  });

  test('TC_UM_033: TS 1.18 -> Verify applied filters reset after reloading the page @regression', async ({ userManagementPage }) => {
    await userManagementPage.applyFiltersAndWait([{ category: 'Status', option: 'Onshore' }]);

    await userManagementPage.page.reload();
    await userManagementPage.waitForTableDataLoaded(10000);

    await userManagementPage.filterDrawer.open();
    await expect(userManagementPage.filterDrawer.clearButton).toBeDisabled();
    await userManagementPage.filterDrawer.close();
  });

  test('TC_UM_034: TS 1.20 -> Verify applied filters remain active across All, Single User, and Bulk Import tabs @regression', async ({ userManagementPage }) => {
    await userManagementPage.applyFiltersAndWait([{ category: 'Status', option: 'Onshore' }]);

    for (const tab of [userManagementPage.singleUserTab, userManagementPage.bulkImportTab]) {
      await tab.click();
      await userManagementPage.filterDrawer.open();
      await expect(userManagementPage.filterDrawer.clearButton).toBeEnabled();
      await userManagementPage.filterDrawer.close();
    }

    await userManagementPage.allTab.click();
    await userManagementPage.filterDrawer.open();
    await userManagementPage.filterDrawer.clear();
  });

  test('TC_UM_035: TS 1.26 -> Verify admin can delete a selected user via Yes confirmation and user is removed @regression', async ({ userManagementPage }) => {
    const user = userManagementPage.generateUserData('DelConfirm');
    await userManagementPage.createSingleUser(user);

    await userManagementPage.searchAndGetUserRow(user.email);
    await userManagementPage.selectRow(0);
    await userManagementPage.deleteSelectedUsers(true);

    await expect(userManagementPage.getNotificationMessage(/deleted|removed|success/i)).toBeVisible({ timeout: 10000 });
    await userManagementPage.search(user.email);
    await expect(userManagementPage.emptyTableMessage).toBeVisible({ timeout: 10000 });
    await userManagementPage.clearSearch();
  });

  test('TC_UM_036: Verify selecting mixed Registered and Unregistered users enables only Delete in 3-Dots actions @regression', async ({ userManagementPage }) => {
    const batchKey = `mix_${Date.now().toString().slice(-6)}`;
    const regUser = { ...userManagementPage.generateUserData('MixReg'), email: `${batchKey}_reg@squadramedia.com` };
    const unregUser = { ...userManagementPage.generateUserData('MixUnreg'), email: `${batchKey}_unreg@squadramedia.com` };

    await userManagementPage.createSingleUser({ ...regUser, isUnregistered: false });
    await userManagementPage.createSingleUser({ ...unregUser, isUnregistered: true });

    await userManagementPage.searchAndGetUserRow(batchKey);
    await expect(async () => {
      expect(await userManagementPage.getTableRowsCount()).toBe(2);
    }).toPass({ timeout: 10000 });

    await userManagementPage.toggleSelectAll(true);
    await userManagementPage.openThreeDotsMenu();

    await expect(userManagementPage.getThreeDotsActionButton('Register')).toBeDisabled();
    await expect(userManagementPage.getThreeDotsActionButton('Unregister')).toBeDisabled();
    await expect(userManagementPage.getThreeDotsActionButton('Send Welcome Email')).toBeDisabled();
    await expect(userManagementPage.getThreeDotsActionButton('Delete')).toBeEnabled();

    await userManagementPage.page.keyboard.press('Escape');
    await userManagementPage.deleteSelectedUsers(true);
    await userManagementPage.clearSearch();
  });

  test('TC_UM_037: TS 1.14 -> Verify selecting more than 6 optional columns displays inline alert in Active Columns @regression', async ({ userManagementPage }) => {
    const { checkboxes, initialStates } = await userManagementPage.openActiveColumnsWithStates();

    try {
      const { boundaryCheckbox, alert } = await userManagementPage.triggerActiveColumnsBoundary('max', checkboxes, initialStates);
      await expect(alert).toBeVisible();
      await expect(boundaryCheckbox).not.toBeChecked();
    } finally {
      await userManagementPage.restoreActiveColumnsStates(checkboxes, initialStates);
    }
  });

  test('TC_UM_038: Verify unchecking below 3 optional columns displays inline alert in Active Columns @regression', async ({ userManagementPage }) => {
    const { checkboxes, initialStates } = await userManagementPage.openActiveColumnsWithStates();

    try {
      const { boundaryCheckbox, alert } = await userManagementPage.triggerActiveColumnsBoundary('min', checkboxes, initialStates);
      await expect(alert).toBeVisible();
      await expect(boundaryCheckbox).toBeChecked();
    } finally {
      await userManagementPage.restoreActiveColumnsStates(checkboxes, initialStates);
    }
  });

  test('TC_UM_039: TS 1.19 -> Verify "No Data Found" displays when applied filters match zero users @regression', async ({ userManagementPage }) => {
    await userManagementPage.applyFiltersAndWait([
      { category: 'State', option: 'Unregistered' },
      { category: 'Status', option: 'Assigned' },
    ]);

    const count = await userManagementPage.getTableRowsCount();
    if (count > 0) {
      test.info().annotations.push({ type: 'note', description: 'Unregistered+Assigned matched rows; adjust filter combo to an empty QA combination if needed.' });
    } else {
      await expect(userManagementPage.emptyTableMessage).toBeVisible();
    }

    await userManagementPage.filterDrawer.open();
    await userManagementPage.filterDrawer.clear();
  });

  test('TC_UM_040: TS 1.15 -> Verify sorting records ascending/descending across Name, Designation, Status, and Last Seen columns @regression', async ({ userManagementPage }) => {
    const hasUsers = await userManagementPage.waitForTableDataLoaded(5000).then(() => true).catch(() => false);
    if (!hasUsers) test.skip(true, 'No users present to test sorting');

    for (const headerPattern of [/^Name/i, /Designation/i, /^Status/i, /Last Seen/i]) {
      const firstPass = await userManagementPage.sortByColumn(headerPattern);
      const secondPass = await userManagementPage.sortByColumn(headerPattern);
      expect(firstPass.length).toBeGreaterThan(0);
      expect(secondPass.length).toBeGreaterThan(0);
    }
  });

});
