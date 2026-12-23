export default class MyProfilePage {
  constructor(page) {
    this.page = page;
    this.homeProfileLink = page.locator('p').filter({ hasText: 'My Profile' });
    this.basicDetailsTab = page.getByRole('button', { name: 'Basic Details', exact: true });
    this.profileDetailsTab = page.getByRole('button', { name: 'Profile Details', exact: true });
    this.paySlipTab = page.getByRole('button', { name: 'Pay Slip', exact: true });
    this.paySlipHeading = page.getByRole('heading', { name: 'Pay Slip', exact: true });
    this.employeeCodeLabel = page.getByText(/^Employee Code:/);
    this.monthLabel = page.getByText('Month *', { exact: true });
    this.yearLabel = page.getByText('Year *', { exact: true });
    this.monthDropdown = page.getByRole('combobox').nth(0);
    this.yearDropdown = page.getByRole('combobox').nth(1);
  }

  async openFromHome() {
    const startedAt = performance.now();
    await this.homeProfileLink.click();
    await this.basicDetailsTab.waitFor({ state: 'visible' });
    return performance.now() - startedAt;
  }

  async selectTab(tab) {
    await tab.click();
  }

  async selectPaySlipDropdownOption(dropdown, optionText) {
    await dropdown.click();

    const options = this.page.getByRole('option');
    let option;
    if (optionText) {
      option = this.page.getByRole('option', { name: optionText, exact: true });
    } else {
      const optionCount = await options.count();
      option = options.nth(optionCount > 1 ? 1 : 0);
    }

    await option.waitFor({ state: 'visible' });
    const selectedOption = (await option.innerText()).trim();
    await option.click();
    return selectedOption;
  }

  async selectPaySlipMonth(month) {
    return this.selectPaySlipDropdownOption(this.monthDropdown, month);
  }

  async selectPaySlipYear(year) {
    return this.selectPaySlipDropdownOption(this.yearDropdown, year);
  }
}
