import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import LoginPage from '../../Pages/LoginPage.js';

let loginpage ;

const loginData = JSON.parse(readFileSync(resolve('data', 'myhr-profile-test.json'), 'utf8'));

test.beforeEach(async({page})=>{
  loginpage = new LoginPage(page); 
  await loginpage.navigateLoginPage(loginData.url);
  //await loginpage.navigateLoginPage(loginData.produUrl);
})

test('verify that login page is displayed', async({page})=>{
 
  const pageTitle = await loginpage.getPageTitle();
  const pageUrl = await loginpage.getPageUrl();
  console.log('Page Title:', pageTitle);
  console.log('Page URL:', pageUrl);

  await expect(loginpage.employeeCodeField).toBeVisible();
  await expect(loginpage.passwordInput).toBeVisible();
  await expect(loginpage.signInButton).toBeVisible();
  await expect(loginpage.passwordVisibilityButton).toBeVisible();

})

test('verify that user is able to login with valid credentials', async({page})=>{
   const Starttime = performance.now();
  await loginpage.Login(loginData.employeeCode,loginData.password);
   //await loginPage.Login(profileTestData.prodEmpCode, profileTestData.prodEmpPassword);

  const Endtime = performance.now();

  console.log('Time Taken To Login: ' ,(Endtime - Starttime).toFixed(2) , 'milliseconds');

});

test('Verify that user is not able to login with invalid password', async({page})=>{
  await loginpage.Login(loginData.employeeCode,loginData.invalidPassword);
  await expect(loginpage.passwordValidatorMsg).toBeVisible();

});

test('Verify that user is not able to login with inactive employee code', async({page})=>{
  await loginpage.Login(loginData.inactiveEmployeeCode,loginData.password);
  await expect(loginpage.inactiveEmployeeCodeValidatorMsg).toBeVisible();
})

test('Verify that user is not able to login with empty employee code', async({page})=>{
  await loginpage.Login("",loginData.password);
  await expect(loginpage.emptyEmployeeCodeValidatorMsg).toBeVisible();
});

test('Verify that user is not able to login with empty password', async({page})=>{
  await loginpage.Login(loginData.employeeCode,'');
  await expect(loginpage.emptyPasswordValidatorMsg).toBeVisible();
});

test('Verify that user is not able to login with empty employee code and password', async({page})=>{
  await loginpage.Login('','');
  await expect(loginpage.emptyEmployeeCodeValidatorMsg).toBeVisible();
  await expect(loginpage.emptyPasswordValidatorMsg).toBeVisible();
});

test('Verify that user is able to see the password when click on password visibility button', async({page})=>{
  await loginpage.fillpassword(loginData.password);
  await loginpage.clickPasswordVisibilityButton();  
  await expect(loginpage.passwordInput).toHaveAttribute('type','text');
});

test('Verify that user is able to see the password when click on password visibility button and able to hide the password when click again', async({page})=>{
  await loginpage.fillpassword(loginData.password);
  await loginpage.clickPasswordVisibilityButton();
  await loginpage.clickPasswordVisibilityButton();
  await expect(loginpage.passwordInput).toHaveAttribute('type','password');
});


test('Verify that user is able to login with valid credentials and able to logout successfully', async({page})=>{
  await loginpage.Login(loginData.employeeCode,loginData.password);
  await page.locator('//div[@class=\'dropdown\']').click();
  await page.getByText('Log Out').click();
  await expect(loginpage.signInButton).toBeVisible();
});

test.only('Verify that user is able to login with valid credentials and able to change the password successfully', async({page})=>{
  await loginpage.Login(loginData.employeeCode,loginData.password);
  await page.locator('//div[@class=\'dropdown\']').click(); )
  page.getByText('Change Password').click();
  await expect(page.locator('//h4[@class=\'modal-title\']')).toHaveText('Change Password');
  await page.locator('#oldPassword').fill(loginData.password);
  await page.locator('#newPassword').fill('Shub@2002');
  await page.locator('#confirmPassword').fill('Shub@2002');
  await page.getByRole('button', { name: 'Change Password' }).click();
  await expect(page.locator('//div[@class=\'alert alert-success\']')).toHaveText('Password changed successfully');




  


