import { test, expect, type Page } from '@playwright/test';
import { demoPdf } from '../../scripts/pdf-fixture';
import { open } from './open';
async function login(page: Page, email: string) { await page.goto('/login'); await page.locator('input[name=email]').fill(email); await page.locator('input[name=password]').fill('TeachMatch!2026'); await page.getByRole('button', { name: 'เข้าสู่ระบบ', exact: true }).click(); await expect(page).toHaveURL(/\/(teacher|school|admin)$/); }
async function register(page: Page, role: 'TEACHER' | 'SCHOOL', email: string, name: string, school?: { name: string; province: string; type: string }) { await page.goto('/register?role=' + role); if (school) { await page.getByLabel('ชื่อโรงเรียน').fill(school.name); await page.getByRole('combobox', { name: 'จังหวัด' }).fill(school.province); await page.getByRole('option', { name: school.province, exact: true }).click(); await page.getByRole('combobox', { name: 'ประเภทโรงเรียน' }).fill(school.type); await page.getByRole('option', { name: school.type, exact: true }).click(); } await page.locator('input[name=name]').fill(name); await page.locator('input[name=email]').fill(email); await page.locator('input[name=password]').fill('TeachMatch!2026'); await page.locator('input[name=consent]').check(); await page.getByRole('button', { name: role === 'TEACHER' ? 'สร้างบัญชีคุณครู' : 'ลงทะเบียนโรงเรียน', exact: true }).click(); await expect(page).toHaveURL(role === 'TEACHER' ? /\/teacher$/ : /\/school$/); }
/** Presses the tile a person sees. Its radio is hidden, and a forced click on that does not wait for the page to stop scrolling to a new step. */
const choose = (page: Page, radio: string) => page.locator('label', { has: page.locator(radio) }).check();
test('guest search and school details require no login', async ({ page }) => { await page.goto('/'); await expect(page.getByRole('heading', { level: 1 })).toContainText('หางานสอนที่ใช่'); await page.locator('#search-q').fill('คณิตศาสตร์'); await page.locator('#search-q').press('Enter'); await expect(page).toHaveURL(/\/jobs\?/); await expect(page.locator('.job-card').first()).toContainText('คณิตศาสตร์'); await page.locator('.job-title-link').first().click(); await expect(page.getByRole('link', { name: 'สมัครตำแหน่งนี้' })).toBeVisible(); });
test('teacher registration, profile and application journey', async ({ page }) => {
    const stamp = Date.now();
    await register(page, 'TEACHER', `teacher-${stamp}@example.test`, 'คุณครูทดสอบระบบ');
    await open(page, '/teacher/profile');
    await page.locator('input[name=phone]').fill('0800000000');
    await page.locator('input[name=province]').fill('กรุงเทพ');
    await page.getByRole('option', { name: 'กรุงเทพมหานคร', exact: true }).click();
    await page.getByRole('button', { name: 'ไปต่อ', exact: true }).click();
    await choose(page, 'input[name=subject_id][value=math]');
    await choose(page, 'input[name=level][value=ประถมศึกษา]');
    await page.getByRole('button', { name: 'ไปต่อ', exact: true }).click();
    await choose(page, 'input[name=degree][value=ปริญญาตรี]');
    await page.locator('input[name=university]').fill('มหาวิทยาลัยทดสอบ');
    await page.locator('input[name=major]').fill('คณิตศาสตร์ศึกษา');
    await Promise.all([page.waitForResponse(r => r.url().endsWith('/api/profile') && r.request().method() === 'POST' && r.ok()), page.getByRole('button', { name: 'บันทึกและไปต่อ' }).click()]);
    await open(page, '/jobs/job-2/apply');
    await page.getByRole('button', { name: 'ข้อมูลถูกต้อง ไปต่อ' }).click();
    await page.locator('#motivation').fill('อยากพัฒนานักเรียนและเรียนรู้ร่วมกับทีมโรงเรียน');
    await choose(page, 'input[name=start][value="ภายใน 30 วัน"]');
    await page.getByRole('button', { name: 'ตรวจใบสมัคร', exact: true }).click();
    await page.locator('input[name=consent]').check();
    await page.getByRole('button', { name: 'ส่งใบสมัคร', exact: true }).click();
    await page.getByRole('link', { name: 'ติดตามใบสมัคร' }).click();
    await expect(page).toHaveURL(/\/teacher\/applications\/.+/);
    await expect(page.getByText('ส่งใบสมัครแล้ว', { exact: true }).first()).toBeVisible();
    await page.goto('/jobs/job-2/apply');
    await expect(page).toHaveURL(/\/teacher\/applications\/.+/);
});
test('school onboarding, administrator verification and job publication', async ({ browser }) => {
    const owner = await browser.newContext();
    const admin = await browser.newContext();
    const page = await owner.newPage();
    const adminPage = await admin.newPage();
    const stamp = Date.now();
    const schoolName = 'โรงเรียนสมมติทดสอบ ' + stamp;
    try {
        await register(page, 'SCHOOL', `school-${stamp}@example.test`, 'เจ้าของโรงเรียนทดสอบ', { name: schoolName, province: 'นครปฐม', type: 'โรงเรียนเอกชน' });
        await expect(page.getByRole('heading', { level: 1 })).toHaveText(schoolName);
        await page.goto('/school/profile');
        await expect(page.locator('select[name=province]')).toHaveValue('นครปฐม');
        await page.locator('input[name=district]').fill('พุทธมณฑล');
        await page.locator('textarea[name=about]').fill('โรงเรียนสมมติสำหรับทดสอบการลงทะเบียนและรับสมัครคุณครู ไม่มีการรับสมัครจริง');
        await Promise.all([page.waitForResponse(r => r.url().endsWith('/api/schools') && r.ok()), page.getByRole('button', { name: 'บันทึกและไปยืนยันโรงเรียน' }).click()]);
        await expect(page).toHaveURL(/\/school\/verification$/);
        await page.locator('input[type=file]').setInputFiles({ name: 'fictional-evidence.pdf', mimeType: 'application/pdf', buffer: demoPdf() });
        await expect(page.getByText('fictional-evidence.pdf', { exact: true })).toBeVisible();
        await page.getByRole('button', { name: 'ส่งตรวจสอบโรงเรียน' }).click();
        await expect(page.getByText('สถานะปัจจุบัน: รอตรวจสอบ')).toBeVisible();
        // The dev server makes pages that are open at the same time reload each other, which can cut a navigation short.
        await page.goto('about:blank');
        await login(adminPage, 'admin@teachmatch.local');
        await adminPage.goto('/admin/schools');
        await Promise.all([adminPage.waitForResponse(r => r.url().endsWith('/api/admin') && r.ok()), adminPage.locator('.school-verification-card').filter({ hasText: schoolName }).getByRole('button', { name: 'อนุมัติโรงเรียน' }).click()]);
        await adminPage.close();
        await page.goto('/school/verification');
        await expect(page.getByText('สถานะปัจจุบัน: ยืนยันแล้ว')).toBeVisible();
        await page.goto('/school/jobs/new');
        await page.locator('input[name=title]').fill('ครูคณิตศาสตร์ทดสอบ ' + stamp);
        await page.locator('select[name=subject_id]').selectOption('math');
        await page.locator('select[name=level]').selectOption({ label: 'ประถมศึกษา' });
        await page.getByRole('button', { name: 'ถัดไป' }).click();
        await page.getByRole('button', { name: 'ถัดไป' }).click();
        await page.locator('textarea[name=description]').fill('วางแผนการเรียนรู้และจัดกิจกรรมในชั้นเรียนที่สนับสนุนพัฒนาการนักเรียน');
        await page.getByRole('button', { name: 'ถัดไป' }).click();
        await page.getByRole('button', { name: 'ถัดไป' }).click();
        await page.getByRole('button', { name: 'บันทึกฉบับร่าง' }).click();
        await expect(page).toHaveURL(/\/school\/jobs$/);
        const row = page.getByRole('row').filter({ hasText: 'ครูคณิตศาสตร์ทดสอบ ' + stamp });
        await row.getByRole('button', { name: 'เผยแพร่', exact: true }).click();
        await expect(row.getByText('เปิดรับสมัคร', { exact: true })).toBeVisible();
    }
    finally {
        await owner.close();
        await admin.close();
    }
});
test('mobile layouts avoid page overflow and provide navigation', async ({ page }) => {
    for (const width of [390, 768, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        await open(page, '/');
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
        expect(overflow).toBe(false);
        await expect(page.locator('#search-q')).toBeVisible();
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload();
    await page.getByRole('button', { name: 'เปิดเมนู' }).click();
    await expect(page.locator('#phone-menu')).toBeVisible();
    await page.goto('/jobs?province=' + encodeURIComponent('กรุงเทพมหานคร'));
    const filterButton = page.getByRole('button', { name: /^ตัวกรอง/ });
    const dialog = page.getByRole('dialog', { name: 'ตัวกรอง' });
    await filterButton.click();
    await expect(dialog.getByRole('button', { name: 'ปิดตัวกรอง' })).toBeFocused();
    const showResults = dialog.getByRole('button', { name: /^ดู \d+ ตำแหน่ง$/ });
    await expect(showResults).toBeInViewport();
    await page.keyboard.press('Escape');
    await expect(dialog).not.toBeVisible();
    await expect(filterButton).toBeFocused();
    await filterButton.click();
    // Filters apply as soon as they change; the dialog's button only closes it.
    await dialog.locator('.filter-option', { hasText: 'สัญญาจ้าง' }).click();
    await expect(page).toHaveURL(url => url.searchParams.get('type') === 'สัญญาจ้าง');
    await showResults.click();
    await expect(dialog).not.toBeVisible();
    await page.locator('.subject-tab', { hasText: 'คณิตศาสตร์' }).click();
    await expect(page).toHaveURL(/subject=math/);
    const activeFilters = page.getByRole('list', { name: 'ตัวกรองที่ใช้อยู่' });
    await expect(activeFilters).toBeVisible();
    // The search runs as the teacher types; there is no search button to press.
    await expect(page.getByRole('button', { name: 'ค้นหางาน', exact: true })).toHaveCount(0);
    await page.locator('#search-q').fill('คณิตศาสตร์');
    await expect(page).toHaveURL(url => url.searchParams.get('q') === 'คณิตศาสตร์');
    await expect(page.locator('.job-card mark').first()).toHaveText('คณิตศาสตร์');
    await expect(page).toHaveURL(/subject=math/);
    await expect(page.locator('#search-province')).toHaveValue('กรุงเทพมหานคร');
    await activeFilters.getByRole('link', { name: 'นำตัวกรอง คณิตศาสตร์ ออก' }).click();
    await activeFilters.getByRole('link', { name: 'นำตัวกรอง กรุงเทพมหานคร ออก' }).click();
    await activeFilters.getByRole('link', { name: 'นำตัวกรอง สัญญาจ้าง ออก' }).click();
    await expect(activeFilters).toHaveCount(0);
    await expect(page.locator('#search-q')).toHaveValue('คณิตศาสตร์');
    await expect(page.locator('#search-province')).toHaveValue('');
});
