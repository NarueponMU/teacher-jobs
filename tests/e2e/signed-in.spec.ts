import { test, expect, type Page } from '@playwright/test';
import { cta } from './for-schools-tools';
import { arrived, login, open } from './open';

const logo = (page: Page) => page.getByRole('banner').getByRole('link', { name: 'TeachMatch หน้าหลัก' });
const publicPages = ['/', '/for-schools', '/jobs', '/schools', '/about', '/privacy', '/terms'];

test('a school goes from the logo and the homepage to its own pages', async ({ page }) => {
    await login(page, 'school');
    await open(page, '/jobs');
    await logo(page).click();
    await expect(page).toHaveURL(/\/school$/);
    await open(page, '/');
    await page.locator('.recruit-banner').getByRole('link', { name: 'ไปที่พื้นที่โรงเรียน' }).click();
    await expect(page).toHaveURL(/\/school$/);
    await open(page, '/for-schools');
    await expect(cta(page)).toHaveText([/ไปที่พื้นที่โรงเรียน/, /ไปที่พื้นที่โรงเรียน/]);
    await cta(page).first().click();
    await expect(page).toHaveURL(/\/school$/);
});

test('the logo keeps leading a teacher and a visitor to the homepage', async ({ page }) => {
    await open(page, '/jobs');
    await expect(logo(page)).toHaveAttribute('href', '/');
    await login(page, 'teacher');
    await expect(logo(page)).toHaveAttribute('href', '/');
});

for (const who of ['teacher', 'school', 'admin'] as const) {
    test(`no public page asks a signed-in ${who} for an account they have`, async ({ page }) => {
        await login(page, who);
        for (const address of publicPages) {
            await open(page, address);
            const asking = await page.locator('a[href^="/register"], a[href^="/login"]').evaluateAll(links => links.map(link => link.textContent));
            expect(asking, address).toEqual([]);
        }
    });

    test(`sign-in and sign-up lead a signed-in ${who} on instead of asking again`, async ({ page }) => {
        await login(page, who);
        const own = new RegExp(`/${who}$`);
        for (const address of ['/login', '/register', '/register?role=SCHOOL', '/login?next=https://evil.example', '/register?next=//evil.example']) {
            await page.goto(address);
            await expect(page, address).toHaveURL(own);
        }
        // A tab left open on the way to a page goes on to that page.
        await page.goto('/login?next=' + encodeURIComponent('/jobs?sort=closing'));
        await expect(page).toHaveURL(/\/jobs\?sort=closing$/);
    });
}

test('going back after signing in does not show the form again', async ({ page }) => {
    await open(page, '/');
    await page.getByRole('banner').getByRole('link', { name: 'เข้าสู่ระบบ' }).click();
    await page.getByRole('button', { name: 'เจ้าของโรงเรียน', exact: true }).click();
    await page.getByRole('button', { name: 'เข้าสู่ระบบ', exact: true }).click();
    await expect(page).toHaveURL(/\/school$/);
    await arrived(page);
    await page.goBack();
    await expect(page).toHaveURL(/\/school$/);
    await expect(page.locator('input[name=password]')).toHaveCount(0);
});

test('a form left open in another tab cannot make a second account', async ({ page, context }) => {
    await open(page, '/');
    await page.goto('/register');
    const other = await context.newPage();
    await login(other, 'school');
    const email = `twice-${Date.now()}@example.test`;
    await page.locator('input[name=name]').fill('บัญชีที่สอง ทดสอบ');
    await page.locator('input[name=email]').fill(email);
    await page.locator('input[name=password]').fill('TeachMatch!2026');
    await page.locator('input[name=consent]').check();
    const answer = page.waitForResponse('**/api/auth/register');
    await page.getByRole('button', { name: 'สร้างบัญชีคุณครู' }).click();
    expect((await answer).status()).toBe(409);
    await expect(page.locator('.form-error')).toContainText('ออกจากระบบก่อน');
    // Still the same person, and the second account does not exist.
    expect((await (await page.request.get('/api/me')).json()).user.email).toBe('school@teachmatch.local');
    await context.clearCookies();
    const signIn = await page.request.post('/api/auth/login', { headers: { origin: 'http://localhost:3100' }, data: { email, password: 'TeachMatch!2026' } });
    expect(signIn.status()).toBe(401);
});

for (const [who, account] of [['teacher', 'บัญชีคุณครู'], ['admin', 'บัญชีผู้ดูแลระบบ']] as const) test(`/for-schools tells a ${who} how to register a school`, async ({ page }) => {
    await login(page, who);
    await open(page, '/for-schools');
    await expect(cta(page).first()).toHaveAttribute('href', '/' + who);
    await expect(page.locator('.fs-start')).toContainText(`ตอนนี้คุณใช้${account}อยู่`);
    await expect(page.locator('.fs-start')).toContainText('ออกจากระบบก่อน');
    // The homepage does not send them there either: it has nothing for them to start.
    await open(page, '/');
    await expect(page.locator('.recruit-banner')).toHaveCount(0);
});

test('only those who can save a job are offered to', async ({ page }) => {
    const save = page.getByRole('button', { name: 'บันทึกงาน' });
    for (const address of ['/', '/jobs']) {
        await open(page, address);
        await expect(save.first()).toBeVisible();
    }
    await login(page, 'school');
    for (const address of ['/', '/jobs', '/schools/school-1']) {
        await open(page, address);
        await expect(page.locator('.job-card, .job-note').first()).toBeVisible();
        await expect(save, address).toHaveCount(0);
    }
});

const password = 'TeachMatch!2026', origin = 'http://localhost:3100';
/** Signs in on the page a visitor was sent to, as somebody who follows a link would. */
async function signInHere(page: Page, email: string) {
    await page.locator('input[name=email]').fill(email);
    await page.locator('input[name=password]').fill(password);
    await page.getByRole('button', { name: 'เข้าสู่ระบบ', exact: true }).click();
}
const at = (address: string) => (url: URL) => url.pathname + url.search === address;

test('a link to an application, or to any page of a teacher, is still there after signing in', async ({ page }) => {
    for (const address of ['/jobs/job-4/apply', '/teacher/profile?part=contact&next=%2Fjobs%2Fjob-4%2Fapply', '/teacher/applications/application-1', '/teacher/applications', '/teacher/saved', '/teacher']) {
        await page.context().clearCookies();
        await page.goto(address);
        await expect(page).toHaveURL(url => url.pathname === '/login' && url.searchParams.get('next') === address);
        await signInHere(page, 'teacher@teachmatch.local');
        await expect(page).toHaveURL(at(address));
    }
    // A school that follows it goes to its own first page.
    await page.context().clearCookies();
    await page.goto('/jobs/job-4/apply');
    await signInHere(page, 'school@teachmatch.local');
    await expect(page).toHaveURL(at('/school'));
});

test('a visitor who makes a profile from a job comes back to that job', async ({ page }) => {
    const email = `from-a-job-${Date.now()}@example.test`;
    expect((await page.request.post('/api/auth/register', { headers: { origin }, data: { role: 'TEACHER', name: 'ครูจากหน้างาน', email, password, consent: true } })).ok()).toBe(true);
    await page.context().clearCookies();
    await open(page, '/jobs/job-4');
    await page.getByRole('link', { name: 'สร้างโปรไฟล์ของคุณ' }).click();
    await expect(page).toHaveURL(url => url.pathname === '/login');
    const next = '/teacher/profile?next=%2Fjobs%2Fjob-4%2Fapply';
    // Whoever has no account yet keeps the way back too.
    await expect(page.getByRole('link', { name: 'สร้างบัญชีได้ที่นี่' })).toHaveAttribute('href', '/register?' + new URLSearchParams({ next }));
    await signInHere(page, email);
    await expect(page).toHaveURL(at(next));
    await expect(page.locator('main')).toContainText('เตรียมข้อมูลเพื่อสมัครงาน');
});
