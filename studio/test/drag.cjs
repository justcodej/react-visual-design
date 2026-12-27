const { chromium } = require('playwright-core');
const es = require('esbuild');
const fs = require('fs'),
  path = require('path'),
  assert = require('assert/strict');
const root =
  process.env.PREVIEW_DIST ||
  path.resolve(__dirname, '../../../uniapp-components-preview/dist/build/h5');
const dir = path.resolve(__dirname, '..');
const bundle = es.buildSync({
  stdin: {
    contents: `
import React from 'react'
import {createRoot} from 'react-dom/client'
import {VisualDesign} from '.'
const config = ${JSON.stringify(require('./carousel.json'))}
const widgets = [{en:config.type, name:config.name, schema:config.fields,
  data:Object.fromEntries(config.fields.map(f=>[f.key,f.default]))}]
function Host(){
  const [title,setTitle]=React.useState('')
  return <VisualDesign open title={title} onTitleChange={setTitle} initialWidgets={widgets}
    template={[]} previewUrl="/preview/?live=1" onCancel={()=>{}}
    onOk={items=>{window.saved={title,blocks:items.map(({name,data})=>({type:name,props:data}))}}}/>
}
createRoot(document.querySelector('main')).render(<Host/>)
`,
    resolveDir: dir,
    loader: 'jsx',
  },
  bundle: true,
  write: false,
  minify: true,
  define: { 'process.env.NODE_ENV': '"production"' },
}).outputFiles[0].contents;
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1500, height: 938 } });
  page.setDefaultTimeout(7000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text().slice(0, 150));
  });
  await page.route('**/*', (r) => {
    const url = new URL(r.request().url());
    if (['/one.png', '/two.png'].includes(url.pathname))
      return r.fulfill({
        contentType: 'image/svg+xml',
        body: '<svg xmlns="http://www.w3.org/2000/svg" width="375" height="180"><rect width="100%" height="100%" fill="#185f54"/></svg>',
      });
    if (url.hostname !== 'studio.invalid') {
      console.log('blocked', url.hostname, url.pathname);
      return r.abort();
    }
    if (url.pathname === '/')
      return r.fulfill({
        contentType: 'text/html',
        body: '<meta charset="utf-8"><style>body{margin:0}</style><main></main><script src="/bundle.js"></script>',
      });
    if (url.pathname === '/bundle.js')
      return r.fulfill({ body: Buffer.from(bundle), contentType: 'text/javascript' });
    const file = path.join(root, url.pathname.replace(/^\/preview\//, '') || 'index.html');
    if (!fs.existsSync(file)) return r.fulfill({ status: 404 });
    return r.fulfill({ path: file });
  });
  try {
    await page.goto('https://studio.invalid/');
    await page.getByPlaceholder('请输入模版名称').fill('轮播测试');
    const frame = page.frameLocator('iframe');
    const tile = page.locator('.drag-box').first();
    const canvas = frame.locator('#design-canvas');
    const items = frame.locator('.design-item');
    async function drag(from, to, y) {
      const a = await from.boundingBox(),
        b = await to.boundingBox();
      await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
      await page.mouse.down();
      await page.mouse.move(a.x + a.width / 2 + 18, a.y + a.height / 2, { steps: 6 });
      await page.mouse.move(b.x + 145, b.y + y, { steps: 16 });
      await page.mouse.move(b.x + 145, b.y + y + 1);
      await page.mouse.up();
      await page.waitForTimeout(230);
    }
    await canvas.waitFor();
    await page.waitForTimeout(500);
    await drag(tile, canvas, 90);
    console.log('first drop', await items.count());
    assert.equal(await items.count(), 1);
    const field = page.getByPlaceholder('每行一个图片地址');
    const save = page.locator('button:has(.anticon-cloud-upload)');
    const error = page.locator('form').getByText('请至少选择1张轮播图片');
    const elementTab = page.getByRole('tab', { name: '元素配置' });
    await elementTab.click();
    const width = page.getByRole('spinbutton', { name: '宽度', exact: true });
    await width.fill('600');
    await width.blur();
    await page.waitForTimeout(260);
    assert.equal(
      await frame
        .locator('uni-swiper')
        .first()
        .evaluate((el) => el.clientWidth),
      300,
    );
    await save.click();
    await error.waitFor();
    await drag(tile, items.first(), 25);
    assert.equal(await items.count(), 1);
    assert.equal(await page.evaluate(() => window.saved), undefined);
    await page.getByRole('button', { name: '关闭属性面板' }).click();
    await field.waitFor({ state: 'detached' });
    await save.click();
    await error.waitFor();
    assert.equal(await page.evaluate(() => window.saved), undefined);
    if (process.env.CHECK) await page.screenshot({ path: process.env.CHECK });
    await field.fill('/one.png\n/two.png');
    const handles = page.locator('.design-sort-grid .design-sort-handle');
    await handles.nth(1).waitFor();
    const first = await handles.first().boundingBox(),
      second = await handles.nth(1).boundingBox();
    await page.mouse.move(first.x + 6, first.y + 6);
    await page.mouse.down();
    await page.mouse.move(first.x + 14, first.y + 6, { steps: 2 });
    await page.mouse.move(second.x + 6, second.y + 6, { steps: 10 });
    await page.waitForTimeout(80);
    assert.match(
      await handles.nth(1).evaluate((el) => el.closest('.design-sort-row').style.transition),
      /220ms/,
    );
    await page.mouse.up();
    await page.waitForTimeout(300);
    assert.equal(await field.inputValue(), '/two.png\n/one.png');
    await field.fill('/one.png');
    await page.getByRole('spinbutton').first().fill('90');
    await save.click();
    await page.locator('form').getByText('高度 (rpx)不能小于120').waitFor();
    assert.equal(await page.evaluate(() => window.saved), undefined);
    console.log('invalid save + drop OK');
    await page.getByRole('spinbutton').first().fill('400');
    await page.getByRole('spinbutton').first().blur();
    await page.waitForTimeout(250);
    assert.equal(
      await frame
        .locator('uni-swiper')
        .first()
        .evaluate((el) => el.clientHeight),
      200,
    );
    await drag(tile, items.first(), 35);
    assert.equal(await items.count(), 2);
    assert.equal(await field.inputValue(), '');
    await items.last().locator('.hit-area').click();
    await error.waitFor();
    assert.equal(await field.inputValue(), '');
    await field.fill('/two.png');
    await items.last().locator('.hit-area').click();
    await page.waitForTimeout(120);
    assert.equal(await field.inputValue(), '/one.png');
    console.log('insert + select OK');
    await drag(items.last().locator('.hit-area'), items.first(), 25);
    assert.equal(
      await items
        .first()
        .locator('uni-swiper')
        .evaluate((el) => el.clientHeight),
      200,
    );
    console.log('sort OK');
    await drag(tile, items.last(), 120);
    assert.equal(await items.count(), 3);
    await frame.locator('.selected .remove').click();
    await frame.getByText('取消', { exact: true }).click();
    assert.equal(await items.count(), 3);
    await frame.locator('.selected .remove').click();
    await frame.getByText('确定', { exact: true }).click();
    await page.waitForTimeout(150);
    assert.equal(await items.count(), 2);
    await page.getByRole('button', { name: '在线预览' }).click();
    await frame.locator('.hit-area').first().waitFor({ state: 'detached' });
    await page.getByRole('button', { name: '返回编辑' }).click();
    await save.click();
    await page.waitForTimeout(200);
    const data = await page.evaluate(() => window.saved);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify(data));
    assert.deepEqual(data.blocks[0].props.elementStyle, { width: '600rpx' });
    assert.equal(data.blocks[1].props.elementStyle, undefined);
    assert.deepEqual(
      data.blocks.map((x) => x.props.images),
      [['/one.png'], ['/two.png']],
    );
  } catch (e) {
    console.log('body', await page.locator('body').innerText());
    console.log(
      'iframe',
      await page
        .frames()[1]
        ?.locator('body')
        .innerText()
        .catch(() => null),
    );
    console.log(e);
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
})();
