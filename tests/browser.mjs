import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';

const browser=await chromium.launch({channel:'chrome'});
try{
  const page=await browser.newPage({viewport:{width:1440,height:940},hasTouch:true});
  page.setDefaultTimeout(7000);
  page.on('pageerror',err=>console.error(err.message));
  page.on('response',r=>{if(r.status()>=400)console.error(r.status(),r.url())});
  const get=id=>page.locator('#'+id);
  const click=id=>get(id).click();
  const write=async fn=>{
    const response=page.waitForResponse(r=>r.request().method()==='PUT');
    await fn();
    assert.equal((await response).status(),200);
    await page.locator('main:not([inert])').waitFor();
  };
  await page.goto('http://127.0.0.1:8085');
  await get('editor').waitFor();
  const menu = page.getByRole('navigation');
  await page.waitForFunction(() => {
    const icons = document.querySelectorAll('nav svg.icon');
    return icons.length === 4 && [...icons].every(icon => icon.getBBox().width > 0);
  });
  assert.ok(await menu.evaluate(nav =>
    Math.abs(nav.getBoundingClientRect().right - nav.parentElement.getBoundingClientRect().right) < 1));
  const footer = page.getByRole('contentinfo');
  assert.equal(await footer.innerText(), 'kCn & Codex');
  const icon = await page.locator('link[rel="icon"]').getAttribute('href');
  assert.equal(icon, '/favicon.svg');
  const favicon = await page.request.get(new URL(icon, page.url()).href);
  assert.equal(favicon.status(), 200);
  assert.match(favicon.headers()['content-type'], /image\/svg\+xml/);
  assert.ok(await get('error').isHidden(), 'Empty alert must be hidden on first load');
  assert.equal(await page.locator('#library .exercise').count(),30);
  const headings=page.locator('#library h3');
  const groups=await headings.allTextContents();
  assert.equal(groups[0],'Barki');
  assert.deepEqual(await page.locator('#routine select').first().locator('optgroup')
    .evaluateAll(nodes=>nodes.map(node=>node.label)),groups);
  await get('search').fill('klatka piersiowa');
  assert.deepEqual(await headings.allTextContents(),['Klatka piersiowa']);
  assert.equal(await page.locator('#library .exercise').count(),6);
  await get('search').fill('');
  const rows = page.locator('#routine select');
  const savePlan = () => write(()=>page.locator('#editor button[type=submit]').click());
  const confirmClick = async (id, value) => {
    page.once('dialog', dialog=>dialog.accept(value));
    await click(id);
  };
  await click('create');
  assert.equal(await rows.count(),1);
  assert.equal(await rows.first().inputValue(),'');
  await get('name').fill('FBW');
  await confirmClick('deleteVariant');
  assert.equal(await rows.count(),0);
  await confirmClick('addVariant','A');
  await rows.first().selectOption('squat');
  for(const id of ['press','row','curl','push','hammer','plank']){
    await click('addExercise');
    await rows.last().selectOption(id);
  }
  // Drag the second exercise down with the mouse, then move it back by touch.
  const handles = page.locator('#routine .drag-handle');
  await handles.nth(1).evaluate(node=>node.scrollIntoView({block:'center'}));
  await handles.nth(1).dragTo(handles.nth(2));
  assert.equal(await rows.nth(1).inputValue(),'row');
  assert.equal(await rows.nth(2).inputValue(),'press');
  const cdp = await page.context().newCDPSession(page);
  const touch = async (type,index) => {
    const box = await handles.nth(index).boundingBox();
    const point = {x:box.x+box.width/2, y:box.y+box.height/2};
    await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[point]});
  };
  await touch('touchStart',2);
  await touch('touchMove',1);
  await touch('touchEnd',1);
  assert.equal(await rows.nth(1).inputValue(),'press');
  await handles.nth(1).dragTo(handles.nth(2));
  await confirmClick('addVariant','B');
  const push=page.locator('#library [data-exercise="push"]');
  await push.locator('.exercise').click();
  await get('preview').waitFor();
  assert.equal(await get('previewName').innerText(),'Pompki klasyczne');
  async function assertMoving(selector) {
    await page.waitForFunction(selector=>{
      const c=document.querySelector(selector);
      return c?.getContext('2d').getImageData(0,0,c.width,c.height).data.some(Boolean);
    },selector);
    const frame=await page.locator(selector).evaluate(c=>c.toDataURL());
    await page.waitForFunction(({selector,frame})=>document.querySelector(selector).toDataURL()!==frame,
      {selector,frame});
  }
  await assertMoving('#previewFigure canvas');
  await click('previewToggle');
  const previewCanvas=page.locator('#previewFigure canvas');
  const paused=await previewCanvas.evaluate(c=>c.toDataURL());
  await page.waitForTimeout(180);
  assert.ok(await previewCanvas.evaluate(c=>c.toDataURL())===paused);
  await click('previewToggle');
  await assertMoving('#previewFigure canvas');
  await page.keyboard.press('Escape');
  assert.equal(await rows.first().inputValue(),'');
  await push.locator('.add-to-routine').click();
  assert.ok(await get('preview').isHidden());
  assert.equal(await rows.first().inputValue(),'push');
  assert.equal(await rows.count(),1);
  await savePlan();
  await page.reload();
  await get('week').waitFor();
  assert.equal(await page.locator('#list .exercise').count(),7);
  const second = page.locator('#list .exercise').nth(1);
  assert.match(await second.innerText(), /Wiosłowanie/);
  await second.click();
  await get('preview').waitFor();
  await page.getByRole('button',{name:'Zamknij podgląd'}).click();
  await get('variant').selectOption('1');
  assert.equal(await page.locator('#list .exercise').count(),1);
  await get('variant').selectOption('0');
  await click('statsTab');
  assert.deepEqual(await page.locator('#pick optgroup').evaluateAll(nodes=>nodes.map(node=>node.label)),groups);
  await get('m0').fill('80');
  await write(()=>page.locator('#form button').click());
  await click('dash');
  await write(()=>click('go'));
  const cards = page.locator('#items .drag-handle');
  await cards.first().evaluate(node=>node.scrollIntoView({block:'center'}));
  await write(()=>cards.nth(1).dragTo(cards.nth(2)));
  assert.match(await page.locator('#items .session-card').nth(1).innerText(),/Wyciskanie/);
  assert.match(await get('title').innerText(),/Przysiad/);
  await get('amount').fill('10');
  await write(()=>click('action'));
  await page.reload();
  await get('action').waitFor();
  assert.match(await get('action').innerText(),/Zakończ serię/);
  await assertMoving('#figure canvas');
  await write(()=>click('action'));
  await get('amount').fill('12');
  await write(()=>click('action'));
  await write(()=>page.locator('#items button').last().click());
  assert.equal(await get('title').innerText(),'Plank');
  await write(()=>click('action'));
  await write(()=>click('action'));
  page.once('dialog',dialog=>dialog.accept());
  await write(()=>click('finish'));
  await get('archive').waitFor();
  assert.match(await get('archive').innerText(),/240 kg/);
  await page.setViewportSize({width:390,height:844});
  for(const tab of ['dash','plansTab','statsTab']){
    await click(tab);
    assert.ok(await footer.isVisible());
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),tab);
  }
  await click('dash');
  assert.match(await page.locator('#variant option:checked').innerText(),/B/);

  await click('plansTab');
  await click('create');
  assert.equal(await rows.count(),1);
  assert.equal(await rows.first().inputValue(),'');
  await get('planPick').selectOption({label:'FBW'});
  await confirmClick('deleteVariant');
  await savePlan();
  assert.equal(await page.locator('#variant option').count(),1);
  assert.equal(await page.locator('#list .exercise').count(),1);
  await click('plansTab');
  await write(()=>confirmClick('deletePlan'));
  await page.reload();
  await get('editor').waitFor();
  assert.equal(await get('deletePlan').isHidden(),true);
  assert.equal(await rows.count(),1);
  assert.equal(await rows.first().inputValue(),'');
  await click('statsTab');
  assert.deepEqual(await page.locator('#pick optgroup').evaluateAll(nodes=>nodes.map(node=>node.label)),groups);
  assert.match(await get('archive').innerText(),/240 kg/);

  // Simulate a failed read without modifying the persisted workout.
  await page.route('**/api/v1/journal', route => route.fulfill({status: 503}));
  await page.reload();
  await get('error').waitFor({state: 'visible'});
  assert.match(await get('error').innerText(), /Nie udało się otworzyć dziennika/);
  await page.unroute('**/api/v1/journal');
  await page.reload();
  await get('editor').waitFor();
  assert.ok(await get('error').isHidden(), 'Alert must disappear on a healthy reload');
} finally {
  await browser.close();
}
