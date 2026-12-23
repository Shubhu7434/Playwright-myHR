import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test } from '@playwright/test';
import LoginPage from '../../Pages/LoginPage.js';
import MyProfilePage from '../../Pages/MyProfilePage.js';

const profileTestData = JSON.parse(
  readFileSync(resolve('data', 'myhr-profile-test.json'), 'utf8')
);
const MAX_PROFILE_LOAD_TIME_MS = 3000;

test.describe('My Profile', () => {
  //test.describe.configure({ mode: 'serial' });
  test.setTimeout(60000);

  test.beforeEach(async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.navigateLoginPage(profileTestData.url);
    await loginPage.Login(profileTestData.employeeCode, profileTestData.password);
    //await loginPage.navigateLoginPage(profileTestData.prodUrl);
   // await loginPage.Login(profileTestData.prodEmpCode, profileTestData.prodEmpPassword);

    const myProfilePage = new MyProfilePage(page);
    await expect(myProfilePage.homeProfileLink).toBeVisible({ timeout: 30000 });
  });

  test('opens Basic Details within the performance limit', async ({ page }, testInfo) => {
    const myProfilePage = new MyProfilePage(page);
    const profileLoadTimeMs = await myProfilePage.openFromHome();

    console.log(`My Profile ready time: ${profileLoadTimeMs.toFixed(2)} ms`);
    testInfo.annotations.push({
      type: 'performance',
      description: `My Profile ready time: ${profileLoadTimeMs.toFixed(2)} ms`,
    });

    expect(profileLoadTimeMs).toBeGreaterThan(0);
    expect(
      profileLoadTimeMs,
      `My Profile should be ready within ${MAX_PROFILE_LOAD_TIME_MS} ms`
    ).toBeLessThanOrEqual(MAX_PROFILE_LOAD_TIME_MS);
  });

  test('shows employee information in Basic Details', async ({ page }) => {
    const myProfilePage = new MyProfilePage(page);
    await myProfilePage.openFromHome();
    await expect(myProfilePage.basicDetailsTab).toBeVisible();
    await expect(myProfilePage.employeeCodeLabel).toBeVisible();
  });

  test('allows selecting Profile Details', async ({ page }) => {
    const myProfilePage = new MyProfilePage(page);
    await myProfilePage.openFromHome();
    await myProfilePage.selectTab(myProfilePage.profileDetailsTab);

    await expect(myProfilePage.profileDetailsTab).toBeFocused();
  });

  test('shows month and year controls in Pay Slip', async ({ page }) => {
    const myProfilePage = new MyProfilePage(page);
    await myProfilePage.openFromHome();
    await myProfilePage.selectTab(myProfilePage.paySlipTab);

    await expect(myProfilePage.paySlipHeading).toBeVisible();
    await expect(myProfilePage.monthLabel).toBeVisible();
    await expect(myProfilePage.yearLabel).toBeVisible();
  });

  test('allows selecting a month and year in Pay Slip', async ({ page }) => {
    const myProfilePage = new MyProfilePage(page);
    await myProfilePage.openFromHome();
    await myProfilePage.selectTab(myProfilePage.paySlipTab);

    await expect(myProfilePage.monthDropdown).toBeVisible();
    await expect(myProfilePage.monthDropdown).toBeEnabled();
    const selectedMonth = await myProfilePage.selectPaySlipMonth('August');
    await expect(myProfilePage.monthDropdown.locator('xpath=../..')).toContainText(selectedMonth);

    await expect(myProfilePage.yearDropdown).toBeVisible();
    await expect(myProfilePage.yearDropdown).toBeEnabled();
    const selectedYear = await myProfilePage.selectPaySlipYear('2026');
    await expect(myProfilePage.yearDropdown.locator('xpath=../..')).toContainText(selectedYear);
  });
});
