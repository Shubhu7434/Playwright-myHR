import BasePage from './BasePage.js';

export default class LeaveRequestPage extends BasePage {
  constructor(page) {
    super(page);
    this.menuSearch = page.getByPlaceholder('Search menu ...');
    this.leaveRequestLink = page.getByRole('link', { name: 'Leave Request', exact: true });
    this.leaveRequestTab = page.locator('#tab-LeaveRequest');
    this.leaveDetailsTable = page.locator('table').filter({ hasText: /Allocated/i }).first();
    this.leaveTypeDropdown = page.locator('ng-select input[role="combobox"]').first();
    this.selectedLeaveType = page.locator('ng-select .ng-value-label');
    this.balanceField = page.locator('#balance');
    this.fromDateField = page.locator('#fromDate');
    this.fromHalfDayCheckbox = page.locator('#fromHalfDay');
    this.firstHalfDayCheckbox = page.locator('#rbt_firstday_firsthalf');
    this.toDateField = page.locator('#toDate');
    this.toHalfDayCheckbox = page.locator('#toHalfDay');
    this.numberOfLeavesField = page.locator('#txtNumberOfDays');
    this.reasonField = page.locator('#reason');
    this.submitButton = page.locator('#btnSendRequest');
    this.clearButton = page.locator('#btnClear');
    this.ConfirmYesButton = page.locator('#confirmBtn');
    this.notificationToast = page.locator('.notification-body');
  }

  async openFromHome() {
    await this.menuSearch.fill('Leave Request');
    await this.leaveRequestLink.waitFor({ state: 'visible' });
    await this.leaveRequestLink.click();
    await this.leaveRequestTab.waitFor({ state: 'visible' });
  }

  async getLeaveTypeOptions() {
    await this.leaveTypeDropdown.click();

    const options = this.page.getByRole('option');
    await options.first().waitFor({ state: 'visible' });
    const optionTexts = (await options.allInnerTexts())
      .map((option) => option.trim())
      .filter(Boolean);

    await this.page.keyboard.press('Escape');
    return optionTexts;
  }

  async selectLeaveType(optionText) {
    await this.leaveTypeDropdown.click();

    const options = this.page.getByRole('option');
    const option = optionText
      ? this.page.getByRole('option', { name: optionText, exact: true })
      : options.first();

    await option.waitFor({ state: 'visible' });
    const selectedOption = (await option.innerText()).trim();
    await option.click();
    return selectedOption;
  }

  async clearForm() {   
    await this.clearButton.click();
    await this.ConfirmYesButton.click();
  }
  async submitForm() {
    await this.submitButton.click();
    await this.ConfirmYesButton.click();
    if(await this.page.getByText('Policy Violation', { exact: true }).isVisible()) {
      await this.ConfirmYesButton.click();
    } else {
      await this.notificationToast.waitFor({ state: 'visible' });
    }
  }
}
