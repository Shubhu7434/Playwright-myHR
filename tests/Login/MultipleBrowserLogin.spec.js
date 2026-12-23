import { chromium, expect, firefox, test, webkit } from '@playwright/test';
import LoginPage from '../../Pages/LoginPage.js';

const browserTypes = { chromium, firefox, webkit };
const accountMenuSelector = "//div[@class='dropdown']";
const signInButtonName = 'Sign In';
const logoutText = 'Log Out';

function getCredentials(employee) {
  const prefix = `MYHR_EMPLOYEE_${employee}`;
  const employeeCode = process.env[`${prefix}_CODE`];
  const password = process.env[`${prefix}_PASSWORD`];

  if (!employeeCode || !password) {
    throw new Error(
      `Set ${prefix}_CODE and ${prefix}_PASSWORD in the environment before running this spec.`
    );
  }

  return { employeeCode, password };
}

async function openSession(browserName, employee) {
  const credentials = getCredentials(employee);
  const browser = await browserTypes[browserName].launch({
    headless: false,
  });

  try {
    const context = await browser.newContext();
    const page = await context.newPage();
    const loginPage = new LoginPage(page);
    const session = {
      browser,
      context,
      page,
      accountMenu: page.locator(accountMenuSelector),
    };

    await loginPage.navigateLoginPage();
    await loginPage.fillEmployeeCode(credentials.employeeCode);
    await loginPage.fillpassword(credentials.password);
    await page.getByRole('button', { name: signInButtonName }).click();
    await expectAuthenticated(session, false);

    return session;
  } catch (error) {
    await browser.close();
    throw error;
  }
}

async function openSessions(requests, simultaneous) {
  if (!simultaneous) {
    const sessions = [];
    try {
      for (const request of requests) {
        sessions.push(await openSession(request.browserName, request.employee));
      }
      return sessions;
    } catch (error) {
      await closeSessions(sessions);
      throw error;
    }
  }

  const results = await Promise.allSettled(
    requests.map(({ browserName, employee }) => openSession(browserName, employee))
  );
  const sessions = results
    .filter((result) => result.status === 'fulfilled')
    .map((result) => result.value);
  const failure = results.find((result) => result.status === 'rejected');

  if (failure) {
    await closeSessions(sessions);
    throw failure.reason;
  }

  return sessions;
}

async function closeSessions(sessions) {
  for (const session of sessions) {
    if (session.browser.isConnected()) {
      await session.browser.close();
    }
  }
}

async function expectAuthenticated(session, reload = true) {
  if (reload) {
    await session.page.reload();
  }

  await expect(session.accountMenu).toBeVisible();
  const logoutOption = session.page.getByText(logoutText, { exact: true });

  if (!(await logoutOption.isVisible())) {
    await session.accountMenu.click();
  }

  await expect(logoutOption).toBeVisible();
}

async function logout(session) {
  await expectAuthenticated(session, false);
  await session.page.getByText(logoutText, { exact: true }).click();
  await expect(
    session.page.getByRole('button', { name: signInButtonName })
  ).toBeVisible();
}

async function runWithSessions(requests, simultaneous, scenario) {
  const sessions = await openSessions(requests, simultaneous);

  try {
    await scenario(sessions);
  } finally {
    await closeSessions(sessions);
  }
}

test.describe('Multiple browser login and session behavior', () => {
  test.describe.configure({ mode: 'serial' });

  test.beforeEach(async ({}, testInfo) => {
    test.skip(
      testInfo.project.name !== 'chromium',
      'This spec launches the required browser types directly; run it once under the Chromium project.'
    );
  });

  for (const browserName of ['chromium', 'firefox', 'webkit']) {
    test(`independent login succeeds in ${browserName}`, async () => {
      await runWithSessions(
        [{ browserName, employee: 'A' }],
        false,
        async ([session]) => {
          await expectAuthenticated(session);
        }
      );
    });
  }

  test('the same employee can log in to Chromium and Firefox simultaneously', async () => {
    await runWithSessions(
      [
        { browserName: 'chromium', employee: 'A' },
        { browserName: 'firefox', employee: 'A' },
      ],
      true,
      async (sessions) => {
        for (const session of sessions) {
          await expectAuthenticated(session);
        }
      }
    );
  });

  test('the same employee can log in to Chromium and WebKit simultaneously', async () => {
    await runWithSessions(
      [
        { browserName: 'chromium', employee: 'A' },
        { browserName: 'webkit', employee: 'A' },
      ],
      true,
      async (sessions) => {
        for (const session of sessions) {
          await expectAuthenticated(session);
        }
      }
    );
  });

  test('the same employee can log in to Firefox and WebKit simultaneously', async () => {
    await runWithSessions(
      [
        { browserName: 'firefox', employee: 'A' },
        { browserName: 'webkit', employee: 'A' },
      ],
      true,
      async (sessions) => {
        for (const session of sessions) {
          await expectAuthenticated(session);
        }
      }
    );
  });

  test('the same employee can log in to all three browsers simultaneously', async () => {
    await runWithSessions(
      [
        { browserName: 'chromium', employee: 'A' },
        { browserName: 'firefox', employee: 'A' },
        { browserName: 'webkit', employee: 'A' },
      ],
      true,
      async (sessions) => {
        for (const session of sessions) {
          await expectAuthenticated(session);
        }
      }
    );
  });

  test('logging out of Chromium leaves the Firefox session active', async () => {
    await runWithSessions(
      [
        { browserName: 'chromium', employee: 'A' },
        { browserName: 'firefox', employee: 'A' },
      ],
      false,
      async ([chromiumSession, firefoxSession]) => {
        await logout(chromiumSession);
        await expectAuthenticated(firefoxSession);
      }
    );
  });

  test('logging out of Firefox leaves the Chromium session active', async () => {
    await runWithSessions(
      [
        { browserName: 'firefox', employee: 'A' },
        { browserName: 'chromium', employee: 'A' },
      ],
      false,
      async ([firefoxSession, chromiumSession]) => {
        await logout(firefoxSession);
        await expectAuthenticated(chromiumSession);
      }
    );
  });

  test('closing Chromium without logging out leaves the Firefox session active', async () => {
    await runWithSessions(
      [
        { browserName: 'chromium', employee: 'A' },
        { browserName: 'firefox', employee: 'A' },
      ],
      false,
      async ([chromiumSession, firefoxSession]) => {
        await chromiumSession.browser.close();
        await expectAuthenticated(firefoxSession);
      }
    );
  });

  test('Employee A in Chromium and Employee B in Firefox have active sessions', async () => {
    await runWithSessions(
      [
        { browserName: 'chromium', employee: 'A' },
        { browserName: 'firefox', employee: 'B' },
      ],
      false,
      async ([chromiumSession, firefoxSession]) => {
        await expectAuthenticated(chromiumSession);
        await expectAuthenticated(firefoxSession);
      }
    );
  });

  test('logging out Employee A leaves Employee B session active', async () => {
    await runWithSessions(
      [
        { browserName: 'chromium', employee: 'A' },
        { browserName: 'firefox', employee: 'B' },
      ],
      false,
      async ([employeeASession, employeeBSession]) => {
        await logout(employeeASession);
        await expectAuthenticated(employeeBSession);
      }
    );
  });
});
