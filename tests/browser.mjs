import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';

const browser=await chromium.launch({channel:'chrome'});
try{
  const page=await browser.newPage({viewport:{width:1440,height:940}});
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
  assert.equal(await page.locator('#library button').count(),30);
  await write(()=>page.locator('#editor button[type=submit]').click());
  await click('statsTab');
  await get('m0').fill('80');
  await write(()=>page.locator('#form button').click());
  await click('dash');
  await write(()=>click('go'));
  await get('amount').fill('10');
  await write(()=>click('action'));
  await page.reload();
  await get('action').waitFor();
  assert.match(await get('action').innerText(),/Zakończ serię/);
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
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),tab);
  }
  await click('dash');
  assert.match(await page.locator('#variant option:checked').innerText(),/B/);
} finally {
  await browser.close();
}
