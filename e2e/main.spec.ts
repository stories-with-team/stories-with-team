import { test, expect, type Download } from '@playwright/test';

async function readDownload(download: Download) {
  const stream = await download.createReadStream()
  if (!stream) {
    throw new Error('Download stream is unavailable')
  }

  let content = ''
  for await (const chunk of stream) {
    content += Buffer.from(chunk).toString('utf8')
  }
  return content
}

test.describe('Main UI', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('should display storyboard title', async ({ page }) => {
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Another Story Map Tool/);
  });

  test('should switch to markdown editor and show content', async ({ page }) => {
    await page.getByRole('tab', { name: 'Markdown' }).click();
    await expect(page.getByText('Markdown editor')).toBeVisible();
    // テキストエリアに初期値が入っている
    await expect(page.locator('textarea')).toHaveValue(/Another Story Map Tool/);
  });

  test('should show error on invalid markdown', async ({ page }) => {
    await page.getByRole('tab', { name: 'Markdown' }).click();
    const textarea = page.locator('textarea');
    await textarea.fill('### detail without story');
    // エラー表示
    await expect(page.getByRole('alert').filter({ hasText: 'Markdown is invalid' })).toContainText('Markdown is invalid');
    await expect(page.getByRole('tab', { name: 'Storyboard' })).toBeDisabled();
  });

  test('should download the current story map as Markdown', async ({ page }) => {
    const downloadPromise = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Export Markdown' }).click()
    const download = await downloadPromise

    expect(download.suggestedFilename()).toBe('Another-Story-Map-Tool.md')
    const content = await readDownload(download)
    expect(content).toContain('# Another Story Map Tool')
    expect(content).toContain('### You can write a story map by a story board')
  })

  test('should download the current story map as standalone HTML', async ({ page }) => {
    const downloadPromise = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Export HTML' }).click()
    const download = await downloadPromise

    expect(download.suggestedFilename()).toBe('Another-Story-Map-Tool.html')
    const content = await readDownload(download)
    expect(content).toContain('<title>Another Story Map Tool</title>')
    expect(content).toContain('<h2 class="activity">Create a story map</h2>')
    expect(content).toContain('<li class="detail">You can write a story map by a story board</li>')
  })
});
