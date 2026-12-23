import BasePage from './BasePage';

export default  class LoginPage extends BasePage{
   constructor(page){
    super(page);
    this.employeeCodeField = page.locator('#emailOrUsername');
    this.passwordInput = page.locator('#password');
    this.passwordVisibilityButton = page.locator('button.input-icon-button');
    this.signInButton = page.getByRole('button', { name: 'Sign In' });
    this.passwordValidatorMsg = page.getByText('Please enter a valid password.');
    this.inactiveEmployeeCodeValidatorMsg = page.getByText('Invalid Employee Code');
    this.emptyEmployeeCodeValidatorMsg = page.getByText(' Employee code is required ');
    this.emptyPasswordValidatorMsg = page.getByText('Password is required');

  }

  async navigateLoginPage(url = 'http://192.168.21.6:8003/login'){
    await this.navigateTo(url);
  }

  async fillEmployeeCode(employeecode){
    await this.fillInputField(this.employeeCodeField,employeecode);
  }

  async fillpassword(password){
    await this.fillInputField(this.passwordInput , password);
  };

  async clickPasswordVisibilityButton(){
    await this.clickElement(this.passwordVisibilityButton);
  }

  async clickSignInButton(){
    await this.clickElement(this.signInButton);
  }


  //Business Methods 

  async Login(employeecode,password){
    await this.fillEmployeeCode(employeecode);
    await this.fillpassword(password);
    await this.clickSignInButton();
  }
}