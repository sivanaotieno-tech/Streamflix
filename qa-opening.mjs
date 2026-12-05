export default async function run(page, ui) {
  const before = await ui.snapshot();
  await ui.click('@e3');
  await page.waitForTimeout(500);
  const result = await page.evaluate(() => ({
    openingExists: Boolean(document.querySelector('.streamivio-opening')),
    welcomeTextVisible: document.body.innerText.includes('Welcome') === false,
    logoRect: (() => { const el = document.querySelector('[aria-label="Streamivio"]'); if (!el) return null; const r = el.getBoundingClientRect(); return {x:r.x,y:r.y,width:r.width,height:r.height,font:getComputedStyle(el).fontSize,letterSpacing:getComputedStyle(el).letterSpacing}; })(),
  }));
  return { before, result };
}
