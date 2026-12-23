import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test } from '@playwright/test';
import LeaveRequestPage from '../../Pages/LeaveRequestPage.js';
import LoginPage from '../../Pages/LoginPage.js';

const leaveRequestTestData = JSON.parse(
  readFileSync(resolve('data', 'myhr-profile-test.json'), 'utf8')
);

async function selectLeaveTypeWithBalance(leaveRequestPage) {
  const leaveTypes = await leaveRequestPage.getLeaveTypeOptions();

  for (const leaveType of leaveTypes) {
    await leaveRequestPage.selectLeaveType(leaveType);
    const balance = Number.parseFloat(await leaveRequestPage.balanceField.inputValue());
    if (Number.isFinite(balance) && balance > 0) {
      return true;
    }
  }

  return false;
}

async function selectSpecificLeaveType(leaveRequestPage, leaveType) {
  if (typeof leaveType !== 'string' || !leaveType.trim()) {
    throw new TypeError('Provide the exact leave type to select.');
  }

  return leaveRequestPage.selectLeaveType(leaveType.trim());
}

function getFutureDateRange() {
  const fromDate = new Date();
  fromDate.setDate(fromDate.getDate() + 1);
  const toDate = new Date(fromDate);
  toDate.setDate(toDate.getDate() + 1);

  return { fromDate, toDate };
}

test.describe('Leave Request', () => {
  test.setTimeout(60000);

  test.beforeEach(async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.navigateLoginPage(leaveRequestTestData.url);
    await loginPage.Login(leaveRequestTestData.employeeCode, leaveRequestTestData.password);
    await page.waitForURL(/\/myhr(?:\/|$)/, { timeout: 30000 });

    const leaveRequestPage = new LeaveRequestPage(page);
    await leaveRequestPage.openFromHome();
  });

  test('shows the leave request form and its required controls', async ({ page }) => {
    const leaveRequestPage = new LeaveRequestPage(page);

    await expect(leaveRequestPage.leaveRequestTab).toBeVisible();
    await expect(leaveRequestPage.leaveTypeDropdown).toBeVisible();
    await expect(leaveRequestPage.fromDateField).toBeVisible();
    await expect(leaveRequestPage.toDateField).toBeVisible();
    await expect(leaveRequestPage.reasonField).toBeVisible();
    await expect(leaveRequestPage.submitButton).toBeVisible();
    await expect(leaveRequestPage.clearButton).toBeVisible();
  });

  test('loads leave types dynamically and selects the requested option', async ({ page }) => {
    const leaveRequestPage = new LeaveRequestPage(page);
    const leaveTypes = await leaveRequestPage.getLeaveTypeOptions();

    expect(leaveTypes.length).toBeGreaterThan(0);
    const requestedLeaveType = leaveTypes[0];
    const selectedLeaveType = await selectSpecificLeaveType(
      leaveRequestPage,
      requestedLeaveType
    );

    expect(selectedLeaveType).toBe(requestedLeaveType);
    await expect(leaveRequestPage.selectedLeaveType).toHaveText(requestedLeaveType);
  });

  test('shows required-field validation without creating a request', async ({ page }) => {
    const leaveRequestPage = new LeaveRequestPage(page);

    await leaveRequestPage.submitButton.click();

    await expect(page.getByText('Please select a Leave Type.', { exact: true })).toBeVisible();
    await expect(page.getByText('Please select From Date.', { exact: true })).toBeVisible();
    await expect(page.getByText('Please select a To Date.', { exact: true })).toBeVisible();
    await expect(page.getByText('Please enter reason.', { exact: true })).toBeVisible();
  });

  test('selects a date range and supports half-day options', async ({ page }) => {
    const leaveRequestPage = new LeaveRequestPage(page);
    const hasLeaveBalance = await selectLeaveTypeWithBalance(leaveRequestPage);
    test.skip(!hasLeaveBalance, 'The test account has no leave type with a positive balance.');

    const { fromDate, toDate } = getFutureDateRange();
    await leaveRequestPage.selectDateRange(
      leaveRequestPage.fromDateField,
      leaveRequestPage.toDateField,
      fromDate,
      toDate
    );

    await expect(leaveRequestPage.fromDateField).not.toHaveValue('');
    await expect(leaveRequestPage.toDateField).not.toHaveValue('');

    await leaveRequestPage.fromHalfDayCheckbox.check();
    await expect(leaveRequestPage.fromHalfDayCheckbox).toBeChecked();
    await leaveRequestPage.toHalfDayCheckbox.check();
    await expect(leaveRequestPage.toHalfDayCheckbox).toBeChecked();

    await leaveRequestPage.fromHalfDayCheckbox.uncheck();
    await leaveRequestPage.toHalfDayCheckbox.uncheck();
    await expect(leaveRequestPage.fromHalfDayCheckbox).not.toBeChecked();
    await expect(leaveRequestPage.toHalfDayCheckbox).not.toBeChecked();
  });

  test('enforces the reason character limit and updates its counter', async ({ page }) => {
    const leaveRequestPage = new LeaveRequestPage(page);
    const reason = 'R'.repeat(200);

    await expect(leaveRequestPage.reasonField).toHaveAttribute('maxlength', '200');
    await leaveRequestPage.reasonField.fill(reason);

    await expect(leaveRequestPage.reasonField).toHaveValue(reason);
    await expect(page.getByText('200/200', { exact: true })).toBeVisible();
  });

  test('clears selected dates and half-day flags', async ({ page }) => {
    const leaveRequestPage = new LeaveRequestPage(page);
    const hasLeaveBalance = await selectLeaveTypeWithBalance(leaveRequestPage);
    test.skip(!hasLeaveBalance, 'The test account has no leave type with a positive balance.');

    const { fromDate, toDate } = getFutureDateRange();
    await leaveRequestPage.selectDateRange(
      leaveRequestPage.fromDateField,
      leaveRequestPage.toDateField,
      fromDate,
      toDate
    );
    await leaveRequestPage.fromHalfDayCheckbox.check();
    await leaveRequestPage.firstHalfDayCheckbox.check();
    await leaveRequestPage.reasonField.fill('Personal leave');
    await leaveRequestPage.clearForm();

    await expect(leaveRequestPage.fromDateField).toHaveValue('');
    await expect(leaveRequestPage.toDateField).toHaveValue('');
    await expect(leaveRequestPage.fromHalfDayCheckbox).not.toBeChecked();
    await expect(leaveRequestPage.firstHalfDayCheckbox).not.toBeChecked();
  });

  test.only('submits a leave request and shows a success notification', async ({ page }) => {
    const leaveRequestPage = new LeaveRequestPage(page);
    const hasLeaveBalance = await selectSpecificLeaveType(leaveRequestPage, 'Privilege Leave');
    test.skip(!hasLeaveBalance, 'The test account has no leave type with a positive balance.');
    const { fromDate, toDate } = getFutureDateRange();
    await leaveRequestPage.selectDateRange(
      leaveRequestPage.fromDateField,
      leaveRequestPage.toDateField,
      fromDate,
      toDate
    );
    await leaveRequestPage.fromHalfDayCheckbox.check();
    await leaveRequestPage.firstHalfDayCheckbox.check();
    await leaveRequestPage.reasonField.fill('Personal leave');
    await leaveRequestPage.submitForm();
    
    await expect(leaveRequestPage.notificationToast).toBeVisible();
    await expect(leaveRequestPage.notificationToast).toHaveText(
  /Employee Leave created successfully\.|Employee Leave already exists on same date\./
);
});
});
