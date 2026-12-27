import { chromium, devices } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';

const base = process.env.SITE_URL || 'http://127.0.0.1:4173';
const browser = await chromium.launch(process.env.CHROME_PATH
  ? { executablePath: process.env.CHROME_PATH, headless: true }
  : { channel: 'chrome', headless: true });
const errors = [];
await mkdir('.work', { recursive: true });

async function monitor(page) {
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`${message.text()} ${message.location().url}`);
  });
  page.on('response', (response) => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
  await page.goto(base, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
}

async function scenePosition(page, selector, fraction) {
  await page.locator(selector).evaluate((track, fraction) => {
    const header = document.querySelector('.site-header').offsetHeight;
    const stage = track.querySelector('.scene-stage').offsetHeight;
    const top = track.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top - header + (track.offsetHeight - stage) * fraction, behavior: 'instant' });
  }, fraction);
  await page.waitForTimeout(700);
  return page.locator(`${selector} .scene-progress > span`).textContent();
}

async function selectRadio(scope, name) {
  const radio = scope.getByRole('radio', { name });
  await radio.focus();
  await radio.press('Space');
  assert.equal(await radio.isChecked(), true);
}

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  await monitor(page);
  const initialFrames = await page.evaluate(() => performance.getEntriesByType('resource')
    .filter((entry) => /vehicles\/.*\/\d{3}(?:\.small)?\.webp/.test(entry.name)).length);
  assert.ok(initialFrames < 20, `Too many frames loaded initially: ${initialFrames}`);
  await page.screenshot({ path: '.work/desktop-hero.png' });
  assert.equal((await page.locator('h1').innerText()).toUpperCase(), 'ENGINEERED\nBEYOND LIMITS.');
  for (const name of ['Arctic White', 'Electric Blue', 'Titanium Silver', 'Racing Red']) {
    await selectRadio(page.locator('.hero-paint'), name);
    assert.match(await page.locator('.hero-paint [role="status"]').innerText(), /Preview unavailable/);
  }
  await page.getByRole('button', { name: 'Restore supplied setup' }).first().click();
  assert.equal(await page.locator('.hero-paint').getByRole('radio', { name: 'Phantom Black' }).isChecked(), true);
  const first = await scenePosition(page, '#experience', 0);
  const middle = await scenePosition(page, '#experience', .5);
  const end = await scenePosition(page, '#experience', 1);
  const reverse = await scenePosition(page, '#experience', .25);
  assert.match(first, /^001/);
  assert.match(middle, /^086/);
  assert.match(end, /^170/);
  assert.match(reverse, /^043/);
  assert.equal(await page.locator('#experience canvas.is-ready').count(), 1);
  assert.match(await scenePosition(page, '#interior', 1), /^060/);
  assert.match(await scenePosition(page, '#interior', 0), /^001/);
  await page.locator('#customize').scrollIntoViewIfNeeded();
  for (const paint of ['Phantom Black', 'Arctic White', 'Electric Blue', 'Titanium Silver', 'Racing Red']) {
    await selectRadio(page.locator('#customize'), paint);
    for (const art of ['Wolf Fury', 'Horror Claw', 'Carbon X']) {
      await selectRadio(page.locator('#customize'), art);
      const supported = paint === 'Phantom Black' && art === 'Wolf Fury';
      assert.equal(await page.locator('#customize [role="status"]').count(), supported ? 0 : 1);
    }
  }
  await selectRadio(page.locator('#customize'), 'Electric Blue');
  await selectRadio(page.locator('#customize'), 'Carbon X');
  assert.match(await page.locator('#customize [role="status"]').innerText(), /Showing Phantom Black/);
  await page.locator('#customize').getByRole('button', { name: 'Restore supplied setup' }).click();
  await page.screenshot({ path: '.work/desktop-customize.png' });
  await page.locator('#gallery').getByRole('button', { name: 'Interior', exact: true }).click();
  assert.equal(await page.locator('.gallery-card').count(), 1);
  await page.locator('.detail-button').nth(1).click();
  await page.getByRole('dialog', { name: 'Gallery image viewer' }).waitFor();
  assert.equal(await page.locator('.lightbox-bar h3').innerText(), 'Wolf Fury artwork');
  await page.getByRole('button', { name: 'Close viewer' }).click();
  await page.locator('#gallery').getByRole('button', { name: 'Interior', exact: true }).click();
  await page.locator('.gallery-card').first().click();
  await page.getByRole('dialog', { name: 'Gallery image viewer' }).waitFor();
  await page.getByRole('button', { name: 'Next image' }).click();
  await page.keyboard.press('Escape');
  assert.equal(await page.getByRole('dialog', { name: 'Gallery image viewer' }).count(), 0);
  await page.locator('#gallery').getByRole('button', { name: 'All', exact: true }).click();
  await page.locator('.gallery-card').nth(0).click();
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.locator('.lightbox-bar h3').innerText(), 'Side profile');
  await page.getByRole('button', { name: 'Close viewer' }).click();
  await page.getByRole('button', { name: 'Contact' }).click();
  await page.getByLabel('Your message').fill('A new automotive concept.');
  await page.getByRole('button', { name: 'Close contact' }).click();
  const memory = await page.evaluate(() => performance.memory?.usedJSHeapSize ?? null);
  console.log('Desktop interaction checks passed. JS heap bytes:', memory);
  await page.close();

  const mobile = await browser.newPage({ ...devices['Pixel 7'] });
  await monitor(mobile);
  await mobile.screenshot({ path: '.work/mobile-hero.png' });
  assert.equal(await mobile.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
  await mobile.getByRole('button', { name: 'Open navigation' }).click();
  await mobile.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Customize' }).click();
  assert.equal(await mobile.getByRole('button', { name: 'Open navigation' }).count(), 1);
  await selectRadio(mobile.locator('#customize'), 'Racing Red');
  assert.match(await mobile.locator('#customize [role="status"]').innerText(), /Preview unavailable/);
  assert.equal(await mobile.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
  console.log('Mobile interaction and overflow checks passed.');
  await mobile.close();

  const reduced = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  await monitor(reduced);
  assert.equal(await reduced.locator('#experience .scene-instruction').isVisible(), false);
  const trackHeight = await reduced.locator('#experience').evaluate((element) => element.offsetHeight);
  assert.ok(trackHeight <= 844);
  await reduced.close();

  const slow = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const client = await slow.context().newCDPSession(slow);
  await client.send('Network.enable');
  await client.send('Network.emulateNetworkConditions', {
    offline: false, latency: 150, downloadThroughput: 160000, uploadThroughput: 80000,
  });
  await monitor(slow);
  await slow.locator('#experience').scrollIntoViewIfNeeded();
  await slow.locator('#experience canvas.is-ready').waitFor({ timeout: 20000 });
  await slow.close();
  console.log('Reduced-motion and throttled mobile loading checks passed.');
  assert.deepEqual(errors, []);
  console.log('No browser console, page, or HTTP errors detected.');
} finally {
  await browser.close();
}
