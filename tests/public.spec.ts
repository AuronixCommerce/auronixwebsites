import {test,expect} from "@playwright/test";
import {industries,services,projects} from "../src/lib/content";
const pages=["/","/brand","/services","/work","/industries","/demos","/free-demo","/planner","/brief","/pricing","/about","/contact","/aio","/search","/track","/privacy","/terms",...services.map(x=>"/services/"+x.slug),...projects.map(x=>"/work/"+x.slug),...industries.flatMap(x=>["/industries/"+x.slug,"/demos/"+x.slug])];
test("all public routes render",async({request})=>{const results=await Promise.all(pages.map(async path=>[path,(await request.get(path)).status()]));expect(results.filter(([,status])=>status!==200)).toEqual([]);});
test("homepage fits all requested widths",async({page})=>{for(const width of [320,375,390,430,768,1024,1440,1920]){await page.setViewportSize({width,height:880});await page.goto("/");await expect(page.getByRole("heading",{name:/Your business deserves/})).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth),String(width)).toBeLessThanOrEqual(1);if(width===390||width===1440)await page.screenshot({path:"test-results/home-"+width+".png",animations:"disabled"});}});
test("mobile navigation, theme, and demo cart",async({page})=>{await page.setViewportSize({width:390,height:844});await page.goto("/");await page.getByRole("button",{name:"Open navigation"}).click();await expect(page.getByRole("navigation",{name:"Mobile navigation"})).toBeVisible();const theme=page.getByRole("button",{name:/Switch to .* mode/});const before=await theme.getAttribute("aria-label");await theme.click();expect(await theme.getAttribute("aria-label")).not.toEqual(before);await page.goto("/demos/retail");await page.getByRole("button",{name:"Mobile",exact:true}).click();await page.getByRole("button",{name:"Add Stoneware vessel"}).click();await expect(page.getByRole("heading",{name:"Demo shopping bag (1)"})).toBeVisible();});
test("planner generates a real attachment",async({page})=>{await page.goto("/planner");await page.getByLabel("Business name").fill("Example Workshop");await page.getByLabel("Industry").selectOption("Retail shops");await page.getByRole("button",{name:"Continue"}).click();await page.getByLabel("Website objectives").fill("Grow local enquiries");for(let i=0;i<7;i++)await page.getByRole("button",{name:"Continue"}).click();const file=page.waitForEvent("download");await page.getByRole("button",{name:"Download brief"}).click();expect((await file).suggestedFilename()).toBe("Auronix-Website-Brief.txt");});
test("admin and preview reject unauthenticated access",async({page,request})=>{await page.goto("/admin/leads");await expect(page).toHaveURL(/\/admin\/login$/);expect((await request.get("/api/admin/export")).status()).toBe(403);expect((await request.get("/preview/invalid-token")).status()).toBe(404);});
test("AIO shows honest configuration state",async({page})=>{await page.goto("/aio");await page.getByRole("textbox",{name:"Message AIO"}).fill("What is included in the free concept?");await page.getByRole("button",{name:"Send message"}).click();await expect(page.getByRole("alert").filter({hasText:"requires an Auronix developer key"})).toBeVisible();});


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
 await page.getByLabel("Industry").selectOption("Retail shops");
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
 await expect(page.getByLabel("Industry")).toHaveValue("Salons");
 await page.getByLabel("Contact name").fill("Test Owner");
 await page.getByLabel("Email *").fill("test@example.com");
 await page.getByRole("button",{name:"Continue"}).click();
 await page.getByLabel("Describe your business").fill("An independent hair salon.");
 await page.getByRole("button",{name:"Continue"}).click();
 await expect(page.getByLabel("Design preferences")).toHaveValue(/Serein Studio · Classic/);
});
