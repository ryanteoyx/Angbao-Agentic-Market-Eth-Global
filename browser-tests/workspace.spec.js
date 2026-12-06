import{test,expect}from'@playwright/test';
test('research threshold, signal, immutable history and persistence',async({page})=>{
 await page.goto('/');await expect(page.getByRole('button',{name:'Independent',exact:true})).toHaveAttribute('aria-pressed','true');await expect(page.getByRole('heading',{name:'Fund liquidity assessment'})).toBeVisible();
 await page.getByRole('button',{name:'Edit inputs'}).click();await page.getByLabel('Strategy B · buy USDC').fill('0');await page.getByRole('button',{name:'Save decision',exact:true}).click();await page.getByRole('button',{name:'Coordinated',exact:true}).click();await page.getByRole('button',{name:'Order details'}).click();await expect(page.locator('.verdict')).toHaveText('Sell');await page.getByRole('button',{name:'Save decision snapshot'}).click();await page.reload();await page.getByRole('button',{name:'Run history'}).click();await expect(page.locator('summary')).toContainText('Sell');
});
test('new decision, policy change and independent mandates',async({page})=>{await page.goto('/');await page.getByRole('button',{name:'Decisions',exact:true}).click();await page.getByRole('button',{name:'New decision'}).click();await page.getByLabel('Decision title').fill('Desk beta');await page.getByRole('button',{name:'Save decision',exact:true}).click();await expect(page.locator('h1')).toHaveText('Desk beta');await page.getByRole('button',{name:'Treasury mandate',exact:true}).click();await page.getByRole('checkbox').uncheck();await page.getByRole('button',{name:'Save mandate'}).click();await expect(page.getByText('The desks are reviewed separately. No orders are matched.',{exact:true})).toBeVisible()});
test('network UI handles unavailable provider honestly',async({page})=>{await page.route('**/api/uniswap-quote*',route=>route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({reason:'Live quotes unavailable.'})}));await page.goto('/');await page.getByRole('button',{name:'Partner connections'}).click();await page.getByRole('button',{name:'Uniswap',exact:true}).click();await page.getByRole('button',{name:'Request live quote'}).click();await expect(page.getByRole('alert')).toContainText('unavailable');await expect(page.getByText('Preferred tier')).toHaveCount(0)});
test('small screen opens navigation without horizontal scrolling',async({page})=>{await page.setViewportSize({width:390,height:844});await page.goto('/');await page.getByRole('button',{name:'Toggle navigation'}).click();await page.getByRole('button',{name:'Run history'}).click();await expect(page.locator('h1')).toHaveText('Run history');expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)});
test('agent evidence is inspectable without presenting the fork or hold as settlement',async({page})=>{await page.goto('/');await page.getByRole('button',{name:'Partner connections'}).click();await expect(page.getByRole('heading',{name:'Recorded AI decision'})).toBeVisible();await expect(page.getByText('None · agent chose hold')).toBeVisible();await page.getByText('Compare the three inventory choices').click();await expect(page.getByRole('cell',{name:'0.023900'})).toBeVisible();await page.getByRole('button',{name:'ParticleCS',exact:true}).click();await expect(page.getByText('Confirmed on testnet',{exact:true})).toBeVisible();await expect(page.getByRole('link',{name:'Inspect source record'})).toHaveAttribute('href',/base-sepolia-governance.json$/)});
test('research budget goes to a second agent and one shared report can displace its request',async({page})=>{await page.goto('/');await page.getByRole('button',{name:'Coordinated',exact:true}).click();const f=page.locator('.funding-room');await expect(f).toContainText('Fund → Skip');await expect(f).toContainText('Defer → Fund');await expect(f).toContainText('$0.05 left');await f.getByText('Valuation assumptions and shared evidence').click();await f.getByRole('button',{name:'Test $0.10 shared report'}).click();await expect(f).toContainText('One modeled acquisition serves both strategies');await expect(f).toContainText('$0.50 left')});
test('simulate an exact-receive invoice from a fixed balance without a wallet',async({page})=>{await page.route('**/api/currency-quotes*',route=>route.fulfill({json:{pay:'USDC',receive:'EURC',amount:'1000.000000',block:100,expiresAt:new Date(Date.now()+45000).toISOString(),velora:'quoted',routes:[{source:'Velora',route:'AMM',input:'1080',rate:'1.08'}]}}));await page.goto('/');await page.getByRole('button',{name:'Currency swaps'}).click();await page.getByRole('button',{name:'Compare currency quotes'}).click();await page.getByRole('button',{name:'Review quote'}).click();await expect(page.getByText('Invoice receives')).toBeVisible();await expect(page.getByText('Simulated trade · Velora')).toHaveCount(0);await page.getByRole('button',{name:'Simulate swap'}).click();await expect(page.getByRole('status')).toContainText('Remaining spendable balance 420 USDC')});
test('treasury lead can inspect and preserve a funded window signal',async({page})=>{
 await page.goto('/');await page.getByRole('button',{name:'Coordinated',exact:true}).click();await page.getByLabel('Simulated evidence').selectOption('Open');
 await expect(page.getByText('Use the current batch in this simulation.',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Save decision snapshot'}).click();
 await page.getByLabel('Simulated evidence').selectOption('Delayed');
 await page.getByRole('button',{name:'Run history'}).click();await page.locator('summary').first().click();
 await expect(page.getByText(/Shared budget used/)).toContainText('Use the current batch');
});
test('saved notice stays scoped to the funding task',async({page})=>{
 await page.goto('/');await page.getByRole('button',{name:'Save decision snapshot'}).click();
 await expect(page.getByRole('status')).toContainText('snapshot saved');
 await page.getByRole('button',{name:'Currency swaps'}).click();
 await expect(page.getByText('Decision snapshot saved. No transaction submitted.')).toHaveCount(0);
});
test('planner receipt links to the independently readable testnet result',async({page})=>{
 await page.goto('/');await page.getByRole('button',{name:'Partner connections'}).click();
 await expect(page.getByRole('link',{name:'View planner swap receipt'})).toHaveAttribute('href','https://testnet.mirrornode.hedera.com/api/v1/contracts/results/0xaac80942daa290738d1322f530dfaaaec824d4ff6d3a0764e7bd63eccc2be0f3');
});
test('Hedera evidence connects the AI size, settlement and distinct prior runs',async({page})=>{
 await page.goto('/');await page.getByRole('button',{name:'Partner connections'}).click();
 const card=page.locator('section').filter({has:page.getByRole('heading',{name:'Treasury reserve decision'})}).last();
 await expect(card).toContainText('AI selected 0.00500000 test HBAR');await expect(card).toContainText('0.035741');await expect(card).toContainText('0.25040862');
 await expect(card.getByRole('link',{name:'Verify AI-selected swap on Hedera'})).toHaveAttribute('href',/0xc8daded12408c28b71f9a234af380f539728d565b7428c996fbe958d9a6c211a$/);
 await expect(page.getByText('None · agent chose hold')).toBeVisible();await expect(page.getByRole('link',{name:'View planner swap receipt'})).toBeVisible();
});
test('local invoice and reserve endpoints reach the JSON handlers',async({request})=>{
 const bad=await request.get('/api/currency-quotes?receive=INVALID&amount=1000');
 expect(bad.status()).toBe(400);expect(await bad.json()).toHaveProperty('reason');
 const reserve=await request.post('/api/usdc-reserve');
 expect(reserve.status()).toBe(405);expect(await reserve.json()).toHaveProperty('reason');
});
test('a price comparison restores the actual custom price after reload',async({page})=>{
 await page.goto('/');await page.getByRole('button',{name:'Edit inputs'}).click();
 await page.getByLabel('Liquidity research price · modeled USD').fill('0.42');
 await page.getByRole('button',{name:'Save decision',exact:true}).click();
 await page.getByText('Valuation assumptions and shared evidence').click();
 await page.getByRole('button',{name:'Test $0.10 shared report'}).click();
 await page.reload();await page.getByText('Valuation assumptions and shared evidence').click();
 await page.getByRole('button',{name:'Restore $0.42 price'}).click();
 await expect(page.getByText('$0.42 acquisition + $0.10 delay.',{exact:false})).toBeVisible();
});
test('snapshot names the distinct economics of the losing and winning requests',async({page})=>{
 await page.goto('/');await page.getByRole('button',{name:'Coordinated',exact:true}).click();await page.getByRole('button',{name:'Save decision snapshot'}).click();
 await page.getByRole('button',{name:'Run history'}).click();await page.locator('summary').first().click();
 await expect(page.getByText(/Expected net value of that report/)).toContainText('-$0.20');
 await expect(page.getByText(/Expected net value of the funded allocation/)).toContainText('$0.23');
});
test('matching or reversing the sale explains the actual residual',async({page})=>{
 await page.goto('/');await page.getByRole('button',{name:'Coordinated',exact:true}).click();
 for(const [size,expected] of [['120000','The two requests match exactly.'],['180000','The residual external order is a purchase.']]){
  await page.getByRole('button',{name:'Edit inputs'}).click();await page.getByLabel('Strategy B · buy USDC').fill(size);
  await page.getByRole('button',{name:'Save decision',exact:true}).click();await expect(page.locator('.award-main')).toContainText(expected);
 }
});
test('a hypothetical window and the FX decision are visible together before saving',async({page})=>{
 await page.goto('/');await page.getByRole('button',{name:'Coordinated',exact:true}).click();await expect(page.getByText(/No external settlement check was run/)).toBeVisible();
 await page.getByLabel('Simulated evidence').selectOption('Open');
 await expect(page.locator('.batch-review')).toContainText('Use the current batch in this simulation.');
 await expect(page.locator('.batch-review')).toContainText('FX decision: Hold. No payment is scheduled.');
});
