import { Page, Locator } from '@playwright/test';
import { BaseRequestPage } from './base/BaseRequestPage';

export class DeleteRequestsPage extends BaseRequestPage {
  // Unique Delete Columns
  readonly reasonColumnHeader: Locator;
  readonly designationColumnHeader: Locator;

  // Approve Account Deletion Modal Locators
  readonly approveModalTitle: Locator;
  readonly approveModalCancelButton: Locator;
  readonly approveModalConfirmButton: Locator;

  // Reject User Confirmation Modal Locators
  readonly rejectModalTitle: Locator;
  readonly rejectModalCancelButton: Locator;
  readonly rejectModalConfirmButton: Locator;

  constructor(page: Page) {
    super(page, 'Delete Requests'); // Inherits shared tabs, search, counters, and table

    // Unique Column Headers
    this.reasonColumnHeader = page.getByRole('columnheader', { name: /Reason For Deletion/i });
    this.designationColumnHeader = page.getByRole('columnheader', { name: 'Designation', exact: true });

    // Approve Deletion Modal
    this.approveModalTitle = page.getByRole('heading', { name: 'Approve Account Deletion', exact: true });
    this.approveModalCancelButton = page.getByRole('button', { name: 'Cancel', exact: true });
    this.approveModalConfirmButton = page.getByRole('button', { name: 'Approve & Delete', exact: true });

    // Reject User Modal
    this.rejectModalTitle = page.getByRole('heading', { name: 'Reject User', exact: true });
    this.rejectModalCancelButton = page.getByRole('button', { name: 'Cancel', exact: true });
    this.rejectModalConfirmButton = page.getByRole('button', { name: 'Reject User', exact: true });
  }

  // --- Approve Modal Actions ---
  async openApproveModalForFirstRow() {
    await this.tableRows.first().getByRole('button', { name: 'Approve' }).click();
    await this.approveModalTitle.waitFor({ state: 'visible' });
    await this.approveModalConfirmButton.waitFor({ state: 'visible' });
  }

  async clickApproveModalCancel() {
    await this.approveModalCancelButton.click();
  }

  async clickApproveModalConfirm() {
    await this.approveModalConfirmButton.waitFor({ state: 'visible' });
    await this.approveModalConfirmButton.click({ force: true });
  }

  // --- Reject Modal Actions ---
  async openRejectModalForFirstRow() {
    await this.tableRows.first().getByRole('button', { name: 'Reject' }).click();
    await this.rejectModalTitle.waitFor({ state: 'visible' });
    await this.rejectModalConfirmButton.waitFor({ state: 'visible' });
  }

  async clickRejectModalCancel() {
    await this.rejectModalCancelButton.click();
  }

  async clickRejectModalConfirm() {
    await this.rejectModalConfirmButton.waitFor({ state: 'visible' });
    await this.rejectModalConfirmButton.click({ force: true });
  }

  // --- Clear All Approved Action ---
  async clickClearAll() {
    await this.clearAllButton.click();
  }

  // --- Dynamic Column Cell Getters (Reuses getCellByHeader from BaseRequestPage) ---
  async getReasonCell(row: Locator): Promise<Locator> {
    return await this.getCellByHeader(row, /Reason/i);
  }

  async getDesignationCell(row: Locator): Promise<Locator> {
    return await this.getCellByHeader(row, /Designation/i);
  }
}
