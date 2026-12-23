function getDateParts(date) {
    if (date instanceof Date) {
        if (Number.isNaN(date.getTime())) {
            throw new RangeError('The date picker requires a valid date.');
        }

        return {
            year: date.getFullYear(),
            month: date.getMonth(),
            day: date.getDate(),
        };
    }

    if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        throw new TypeError('Provide a Date or a date string in YYYY-MM-DD format.');
    }

    const [year, month, day] = date.split('-').map(Number);
    const parsedDate = new Date(year, month - 1, day);
    if (
        parsedDate.getFullYear() !== year ||
        parsedDate.getMonth() !== month - 1 ||
        parsedDate.getDate() !== day
    ) {
        throw new RangeError('The date picker requires a valid date.');
    }

    return { year, month: month - 1, day };
}

function toISODate({ year, month, day }) {
    return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export default class BasePage{

    constructor (page){
        this.page = page ;
    }

    async navigateTo(url){
        await this.page.goto(url);
    }

    async getPageTitle(){
        return await this.page.title();
    }   

    async getPageUrl(){
        return await this.page.url();
    }

    async waitForElementToBeVisible(locator, timeout = 5000){
        await locator.waitFor({ state: 'visible', timeout: timeout });
    }

    async waitForElementToBeHidden(locator, timeout = 5000){
        await locator.waitFor({ state: 'hidden', timeout: timeout });
    }
      
     async waitForElementToBeEnabled(locator, timeout = 5000){
        await locator.waitFor({ state: 'enabled', timeout: timeout });
    }

    async waitForElementToBeDisabled(locator, timeout = 5000){
        await locator.waitFor({ state: 'disabled', timeout: timeout });
    }

    async clickElement(locator){
        await locator.click();
    }

    async fillInputField(locator, value){
        await locator.fill(value);
    }

    async check(  locator){
        await locator.check();
    }

    async uncheck(locator){
        await locator.uncheck();
    }

    async selectOption(locator, value){
        await locator.selectOption(value);
    }

    async selectDateFromPicker(locator, date) {
        const dateParts = getDateParts(date);
        const isoDate = toISODate(dateParts);

        if (await locator.getAttribute('type') === 'date') {
            await locator.fill(isoDate);
            return await locator.inputValue();
        }

        await locator.click();
        const calendar = this.page.locator('.flatpickr-calendar.open').first();
        await calendar.waitFor({ state: 'visible' });

        const targetMonth = dateParts.month;
        const targetYear = dateParts.year;
        let currentMonth;
        let currentYear;

        for (let attempt = 0; attempt < 120; attempt += 1) {
            const monthDropdown = calendar.locator(
                '.flatpickr-current-month .flatpickr-monthDropdown-months'
            );
            const yearText = await calendar.locator('.flatpickr-current-month .cur-year').inputValue();
            if (await monthDropdown.count()) {
                currentMonth = Number(await monthDropdown.inputValue());
            } else {
                const monthText = await calendar
                    .locator('.flatpickr-current-month .cur-month')
                    .innerText();
                currentMonth = new Date(`${monthText} 1, ${yearText}`).getMonth();
            }
            currentYear = Number(yearText);

            if (currentMonth === targetMonth && currentYear === targetYear) {
                break;
            }

            const targetIsLater =
                currentYear < targetYear ||
                (currentYear === targetYear && currentMonth < targetMonth);
            await calendar
                .locator(targetIsLater ? '.flatpickr-next-month' : '.flatpickr-prev-month')
                .click();
        }

        if (currentMonth !== targetMonth || currentYear !== targetYear) {
            throw new Error(`Could not navigate the date picker to ${isoDate}.`);
        }

        const monthName = new Intl.DateTimeFormat('en-US', { month: 'long' }).format(
            new Date(targetYear, targetMonth, 1)
        );
        const dateLabel = `${monthName} ${dateParts.day}, ${targetYear}`;
        const day = calendar.locator(
            `.flatpickr-day[aria-label="${dateLabel}"]:not(.prevMonthDay):not(.nextMonthDay)`
        );

        await day.waitFor({ state: 'visible' });
        const dayClasses = (await day.getAttribute('class')) || '';
        if (dayClasses.split(/\s+/).includes('flatpickr-disabled')) {
            throw new Error(`The date ${isoDate} is disabled in the date picker.`);
        }

        await day.click();
        return await locator.inputValue();
    }

    async selectDateRange(fromDateLocator, toDateLocator, fromDate, toDate) {
        const fromISODate = toISODate(getDateParts(fromDate));
        const toISODateValue = toISODate(getDateParts(toDate));

        if (fromISODate > toISODateValue) {
            throw new RangeError('The start date must be on or before the end date.');
        }

        await this.selectDateFromPicker(fromDateLocator, fromDate);
        await this.selectDateFromPicker(toDateLocator, toDate);
    }

    async gettext(locator){
        return await locator.textContent();
    }

    async isvisible(locator){
        return await locator.isVisible();
    }

}