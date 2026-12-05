import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';
const browser = await chromium.launch();
const viewport={width:1440,height:1000};
const scratch = await mkdtemp(join(tmpdir(),'engineering-capture-'));
const server=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:'4187',ENGINEERING_DATA_DIR:scratch},stdio:['ignore','pipe','inherit']});
try {
  await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw new Error('Capture server failed');})]);
  const output = process.argv.includes('--verify') ? scratch : 'media';
  await mkdir(output,{recursive:true});
  const run = async page => {
      await page.getByRole('button',{name:'Run design workflow'}).click();
      await page.getByText('Audit events',{exact:true}).waitFor();
      assert.equal(await page.locator('tbody tr').count(),12);
      await page.waitForTimeout(1750);
      await page.getByText('View audit trail').click();
      await page.waitForTimeout(1900);
      const downloaded=page.waitForEvent('download');
      await page.getByRole('button',{name:'Download audit JSONL'}).click();
      assert.match((await downloaded).suggestedFilename(),/^workflow-.*\.jsonl$/);
      await page.getByText('View audit trail').click();
    };
  const context=await browser.newContext({viewport,recordVideo:{dir:scratch,size:viewport}});
  const page=await context.newPage();
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('http://127.0.0.1:4187/');
  await page.waitForTimeout(900);
  await run(page);
  await page.waitForTimeout(650);
  await page.screenshot({path:join(output,'workflow.png'),fullPage:true});
  await page.waitForTimeout(1800);
  await context.close();
  await page.video().saveAs(join(output,'workflow.webm'));
  assert.deepEqual(errors,[]);
  console.log('Verified and captured the browser workflow');
} finally {
  await browser.close();
  server.kill();
  await once(server,'close');
  await rm(scratch,{recursive:true,force:true});
}
