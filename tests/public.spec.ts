import {test,expect} from "@playwright/test";
import {industries,services,projects} from "../src/lib/content";
const pages=["/","/brand","/our-family","/services","/work","/industries","/demos","/free-demo","/planner","/brief","/pricing","/about","/contact","/aio","/search","/track","/privacy","/terms",...services.map(x=>"/services/"+x.slug),...projects.map(x=>"/work/"+x.slug),...industries.flatMap(x=>["/industries/"+x.slug,"/demos/"+x.slug])];
test("all public routes render",async({request})=>{const results=await Promise.all(pages.map(async path=>[path,(await request.get(path)).status()]));expect(results.filter(([,status])=>status!==200)).toEqual([]);});
test("homepage fits all requested widths",async({page})=>{for(const width of [320,375,390,430,768,1024,1440,1920]){await page.setViewportSize({width,height:880});await page.goto("/");await expect(page.getByRole("heading",{name:/Your business deserves/})).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth),String(width)).toBeLessThanOrEqual(1);if(width===390||width===1440)await page.screenshot({path:"test-results/home-"+width+".png",animations:"disabled"});}});
test("mobile navigation, theme, and demo cart",async({page})=>{await page.setViewportSize({width:390,height:844});await page.goto("/");await page.getByRole("button",{name:"Open navigation"}).click();await expect(page.getByRole("navigation",{name:"Mobile navigation"})).toBeVisible();const theme=page.getByRole("button",{name:/Switch to .* mode/});const before=await theme.getAttribute("aria-label");await theme.click();expect(await theme.getAttribute("aria-label")).not.toEqual(before);await page.goto("/demos/retail");await page.getByRole("button",{name:"Mobile",exact:true}).click();await page.getByRole("button",{name:"Add Stoneware vessel"}).click();await expect(page.getByRole("heading",{name:"Demo shopping bag (1)"})).toBeVisible();});
test("planner generates a real attachment",async({page})=>{await page.goto("/planner");await page.getByLabel("Business name").fill("Example Workshop");await page.locator(".aw-choice").click();await page.getByRole("button",{name:"Retail shops",exact:true}).click();await page.getByRole("button",{name:"Continue"}).click();await page.getByLabel("Website objectives").fill("Grow local enquiries");for(let i=0;i<7;i++)await page.getByRole("button",{name:"Continue"}).click();const file=page.waitForEvent("download");await page.getByRole("button",{name:"Download brief"}).click();expect((await file).suggestedFilename()).toBe("Auronix-Website-Brief.txt");});
test("admin and preview reject unauthenticated access",async({page,request})=>{await page.goto("/admin/leads");await expect(page).toHaveURL(/\/admin\/login$/);expect((await request.get("/api/admin/export")).status()).toBe(403);expect((await request.get("/preview/invalid-token")).status()).toBe(404);});
test("AIO lets the visitor stop, retry and continue in full chat",async({page,browser})=>{
 let attempts=0;
 let release!:()=>void;
 const hold=new Promise<void>(resolve=>{release=resolve;});
 await page.route("**/api/aio",async route=>{
  if(++attempts===1){await hold;await route.abort().catch(()=>{});return;}
  await route.fulfill({status:503,json:{error:"Service unavailable"}});
 });
 await page.goto("/");
 await page.getByRole("button",{name:"Open AIO assistant"}).click();
 const composer=page.getByLabel("Message AIO");
 await composer.fill("Plan a local furniture site");
 await page.getByRole("button",{name:"Send message"}).click();
 await expect.poll(()=>attempts).toBe(1);
 await page.getByRole("button",{name:"Stop generation"}).click();
 release();
 await expect(page.getByText(/Reply stopped/)).toBeVisible();
 await page.getByRole("button",{name:"Retry"}).click();
 await expect(page.getByText(/Service unavailable/)).toBeVisible();
 await composer.fill("A new draft");
 await page.getByLabel("Expand chat").click();
 await expect(page).toHaveURL(/\/aio$/);
 await expect(composer).toHaveValue("A new draft");
 await expect(page.locator(".message.user")).toHaveCount(1);
 const other=await browser.newPage();
 await other.goto(new URL("/aio",page.url()).href);
 await expect(other.getByLabel("Message AIO")).toHaveValue("");
 await expect(other.getByText("Plan a local furniture site")).toHaveCount(0);
 await other.close();
});
test("floating glass controls fit a small screen and open the right destinations",async({page})=>{
 await page.setViewportSize({width:320,height:650});
 await page.goto("/");
 await page.evaluate(()=>window.scrollTo({top:900,behavior:"instant"}));
 const demo=page.locator(".mobile-cta a"),aio=page.locator(".aio-launcher");
 await expect(demo).toBeVisible();
 await expect(aio).toBeVisible();
 await aio.click();
 await expect(demo).toBeHidden();
 await expect(page.getByLabel("Message AIO")).toBeVisible();
 await page.getByLabel("Close assistant",{exact:true}).click();
 await demo.click();
 await expect(page).toHaveURL(/\/free-demo$/);
});


test("homepage styles and responsive concept explorer",async({page})=>{
 await page.emulateMedia({reducedMotion:"reduce"});
 await page.goto("/");
 await page.getByRole("button",{name:"Desert sunset"}).click();
 await expect(page.getByRole("button",{name:"Desert sunset"})).toHaveAttribute("aria-pressed","true");
 await page.getByRole("button",{name:"Change typography"}).click();
 await expect(page.locator(".studio")).toHaveClass(/type-1/);
 await page.getByRole("button",{name:"Reset design"}).click();
 await expect(page.locator(".studio")).toHaveClass(/scene-0 type-0/);
 await page.getByRole("button",{name:"Next concept"}).click();
 await expect(page.getByRole("link",{name:"Try Folio Coffee"})).toBeVisible();
 await page.getByRole("button",{name:"Phone preview"}).click();
 await expect(page.locator(".sample-frame .phone-frame")).toBeVisible();
 await page.getByRole("button",{name:"Retail shops"}).click();
 await page.getByRole("link",{name:"Try Forma Goods"}).click();
 await expect(page).toHaveURL(/demos\/retail$/);
});
test("all five industry concepts and mobile demo layouts",async({page})=>{
 await page.setViewportSize({width:320,height:760});
 for(const item of industries){
  await page.goto("/demos/"+item.slug);
  await page.getByRole("button",{name:"Mobile",exact:true}).click();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth),item.slug).toBeLessThanOrEqual(1);
  if(item.index!==3){
   await page.getByRole("button",{name:item.action}).click();
   await expect(page.getByRole("button",{name:"Preview inquiry"})).toBeVisible();
  }
 }
});
test("keyboard comparison and mobile navigation into a demo request",async({page})=>{
 await page.setViewportSize({width:375,height:812});
 await page.goto("/");
 const divider=page.getByRole("slider",{name:"Compare before and after"});
 await divider.press("ArrowRight");
 await expect(divider).toHaveValue("44");
 await page.getByRole("button",{name:"Open navigation"}).click();
 await page.getByRole("navigation",{name:"Mobile navigation"}).getByText("Request free demo").click();
 await expect(page.getByLabel("Business name")).toBeVisible();
});

test("email-only intake has explicit review and download",async({page})=>{
 await page.goto("/free-demo");
 await expect(page.getByRole("link",{name:"business@auronixcommerce.com"}).first()).toHaveAttribute("href",/^mailto:/);
 await page.getByLabel("Business name").fill("Example Workshop");
 await page.locator(".aw-choice").click();await page.getByRole("button",{name:"Retail shops",exact:true}).click();
 await page.getByLabel("Contact name").fill("Example Owner");
 await page.getByLabel("Email *").fill("owner@example.com");
 await page.getByRole("button",{name:"Continue"}).click();
 await page.getByLabel("Describe your business").fill("Local furniture store in a city.");
 await page.getByRole("button",{name:"Continue"}).click();
 await page.getByRole("button",{name:"Continue"}).click();
 const draft=page.getByRole("button",{name:"Open email draft"});
 await expect(draft).toBeDisabled();
 await page.getByRole("checkbox").check();
 await expect(draft).toBeEnabled();
 const file=page.waitForEvent("download");
 await page.getByRole("button",{name:"Download brief"}).click();
 expect((await file).suggestedFilename()).toBe("Auronix-Website-Brief.txt");
});

test("brand assets stay downloadable on a phone",async({page,request})=>{
 await page.setViewportSize({width:320,height:790});
 await page.goto("/brand");
 await expect(page.getByRole("heading",{name:"Logo & brand assets."})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth)).toBeLessThanOrEqual(1);
 await expect(page.locator("a[download]")).toHaveCount(9);
 const links=await page.locator("a[download]").evaluateAll(els=>els.map(el=>el.getAttribute("href")||""));
 expect(links).toHaveLength(9);
 for(const url of links){
  const res=await request.get(url);
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toMatch(/^image\//);
 }
 const file=page.waitForEvent("download");
 await page.getByRole("link",{name:"Download Primary logo SVG"}).click();
 expect((await file).suggestedFilename()).toBe("Auronix-Websites-logo.svg");
});
test("a personal concept carries into the editable request",async({page})=>{
 await page.goto("/");
 await page.getByLabel("Business name").fill("Acorn Studio");
 await page.getByRole("button",{name:"Salons",exact:true}).click();
 await page.getByRole("button",{name:/Classic/}).click();
 await expect(page.locator(".sample-frame .demo-bar b")).toHaveText("Acorn Studio");
 await page.getByRole("link",{name:"Use this direction"}).click();
 await expect(page.getByLabel("Business name")).toHaveValue("Acorn Studio");
 await expect(page.locator(".aw-choice")).toHaveText("Salons");
 await page.getByLabel("Contact name").fill("Test Owner");
 await page.getByLabel("Email *").fill("test@example.com");
 await page.getByRole("button",{name:"Continue"}).click();
 await page.getByLabel("Describe your business").fill("An independent hair salon.");
 await page.getByRole("button",{name:"Continue"}).click();
 await expect(page.getByLabel("Design preferences")).toHaveValue(/Serein Studio · Classic/);
});

test("search morphs in place, matches accents, and supports keyboard selection",async({page})=>{
 await page.goto("/");
 const button=page.getByRole("button",{name:"Search",exact:true});
 await button.click();
 const input=page.getByRole("combobox",{name:"Search the website"});
 await expect(input).toBeFocused();
 await expect(page).toHaveURL(/\/$/);
 await input.fill("cafe");
 await expect(page.getByRole("option",{name:/Folio Coffee/})).toBeVisible();
 await input.press("Escape");
 await expect(button).toBeFocused();
 await page.keyboard.press("Control+k");
 await input.fill("shopify");
 await input.press("ArrowDown");
 await expect(page.getByRole("option",{selected:true})).toContainText("Shopify");
 await input.press("Enter");
 await expect(page).toHaveURL(/services\/ecommerce$/);
 await expect(page.locator(".find-overlay")).toHaveCount(0);
});
test("mobile navigation switches to search and dismisses without navigating",async({page})=>{
 await page.setViewportSize({width:320,height:700});
 await page.goto("/pricing");
 await page.getByLabel("Open navigation").click();
 await page.getByRole("button",{name:"Search",exact:true}).click();
 const input=page.getByRole("combobox");
 await input.fill("missing123456789");
 await expect(page.getByText("No matches found")).toBeVisible();
 await page.getByRole("button",{name:"Clear",exact:true}).click();
 await expect(input).toBeFocused();
 await expect(page.getByRole("option")).toHaveCount(5);
 await page.mouse.click(18,640);
 await expect(input).toBeHidden();
 await expect(page).toHaveURL(/pricing$/);
});
test("desktop menu provides industry pages and linked demo previews",async({page})=>{
 await page.goto("/");
 await page.getByRole("button",{name:"Industries"}).click();
 const menu=page.locator("#explore-panel");
 await menu.getByText("Salons").hover();
 await expect(menu.locator(".explore-feature")).toHaveAttribute("href","/demos/salons");
 await menu.getByText("Salons").click();
 await expect(page).toHaveURL(/industries\/salons$/);
});

test("midnight theme and AIO revision, message search and export",async({page})=>{
 await page.emulateMedia({colorScheme:"light",reducedMotion:"reduce"});
 await page.setViewportSize({width:390,height:844});
 await page.goto("/");
 await page.getByRole("button",{name:"Switch to dark mode"}).click();
 await expect(page.locator("html")).toHaveClass(/dark/);
 await page.reload();await expect(page.locator("html")).toHaveClass(/dark/);
 await page.route("**/api/aio",route=>route.fulfill({json:{content:"A bakery might include a seasonal menu."}}));
 await page.getByRole("button",{name:"Open AIO assistant"}).click();
 const input=page.getByLabel("Message AIO");
 await input.fill("Plan my website");await page.getByRole("button",{name:"Send message"}).click();
 await expect(page.getByText("A bakery might include a seasonal menu.")).toBeVisible();
 await input.fill("draft");
 await page.getByText("Edit question").click();
 await expect(input).toHaveValue("Plan my website");
 await input.fill("Choose three pages");await page.getByRole("button",{name:"Send message"}).click();
 await expect(input).toHaveValue("draft");
 await expect(page.locator(".message.user")).toHaveCount(1);
 await expect(page.locator(".message.user")).toContainText("Choose three pages");
 await page.getByRole("button",{name:"Conversation history"}).click();
 await page.getByLabel("Search chats").fill("seasonal");
 await expect(page.locator(".thread-list>div")).toHaveCount(1);
 const download=page.waitForEvent("download");await page.getByText("Download chat").click();
 expect((await download).suggestedFilename()).toBe("AIO-conversation.md");
});

test("animated AIO artwork remains above the title",async({page})=>{
 await page.emulateMedia({colorScheme:"dark",reducedMotion:"no-preference"});
 for(const width of [320,390,1280]){
  await page.setViewportSize({width,height:844});
  await page.goto(width===390?"/":"/aio");
  if(width===390)await page.getByRole("button",{name:"Open AIO assistant"}).click();
  const orb=page.locator(".chat-welcome .aio-orbit:visible");
  await expect(orb).toBeVisible();
  await orb.evaluate(node=>Promise.all(node.getAnimations().map(animation=>animation.finished)));
  const fits=await orb.evaluate(node=>{
   const frame=node.getBoundingClientRect();
   return Array.from(node.querySelectorAll("ellipse")).every(e=>{
    const box=e.getBoundingClientRect();
    return Math.abs(box.x+box.width/2-frame.x-frame.width/2)<1&&Math.abs(box.y+box.height/2-frame.y-frame.height/2)<1;
   });
  });
  expect(fits).toBe(true);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBe(0);
 }
});

test("family results settle on both routes and respect reduced motion",async({page})=>{
 for(const route of ["/our-family","/"]){
  await page.emulateMedia({reducedMotion:route==="/"?"reduce":"no-preference"});
  await page.goto(route);
  const numbers=page.locator("[data-digits]");
  await page.locator(".family-results").scrollIntoViewIfNeeded();
  await expect(numbers).toHaveText(["5,000+","96%","4.9/5","99%"]);
 }
});
test("industry picker supports keyboard selection and Escape",async({page})=>{
 await page.goto("/planner");
 const trigger=page.locator(".aw-choice");
 await trigger.click();
 await page.keyboard.press("End");
 await page.keyboard.press("Enter");
 await expect(trigger).toHaveText("Other");
 await trigger.click();
 await page.keyboard.press("Escape");
 await expect(trigger).toBeFocused();
});

test("Auronix directory switches lists and links to public developer tools",async({page})=>{
 for (const route of ["/demos","/our-family"]){
  await page.goto(route);
  const directory=page.getByRole("region",{name:"Auronix directory"});
  await expect(directory.getByRole("link",{name:/AIO for Developers/})).toHaveAttribute("href","https://www.auronixcommerce.com/aio/developers");
  await directory.getByRole("button",{name:"All",exact:true}).click();
  await expect(directory.locator(".ax-item")).toHaveCount(40);
  await directory.getByRole("button",{name:"Resources",exact:true}).click();
  await expect(directory.locator(".ax-item")).toHaveCount(9);
 }
});