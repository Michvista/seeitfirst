// A whole visit in real browsers, in practice mode: book, pay, take, live check, report, payout.
//   TEST_DATABASE_URL=<empty database> npm run build && TEST_DATABASE_URL=<same> npm run e2e
// Needs Playwright on this computer.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright");
const url = process.env.TEST_DATABASE_URL;
if (!url) throw new Error("Set TEST_DATABASE_URL to an empty database");
const PORT = "4181";
const HOME = `http://127.0.0.1:${PORT}`;
const env = { ...process.env, DATABASE_URL: url, APP_SECRET: "e2e-only-".repeat(5), PI_MODE: "practice", CRON_SECRET: "e2e-cron" };
const run = (args) => spawn(process.execPath, args, { env, stdio: ["ignore", "ignore", "inherit"] });
await new Promise((done) => run(["scripts/migrate.mjs"]).on("exit", done));
const server = run(["node_modules/next/dist/bin/next", "start", "-p", PORT, "-H", "127.0.0.1"]);
const step = (text) => console.log(`ok  ${text}`);
const errors = [];
let browser;
try {
  for (let i = 0; i < 80; i += 1) if (await fetch(HOME).then((r) => r.ok, () => false)) break; else await new Promise((r) => setTimeout(r, 150));
  // A moving test picture stands in for the phone's camera.
  browser = await chromium.launch({ args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] });
  const shot = (page, name) => process.env.SHOTS && page.screenshot({ path: `${process.env.SHOTS}/${name}.png`, fullPage: true });
  async function person(name) {
    const context = await browser.newContext({ viewport: { width: 360, height: 780 }, hasTouch: true, permissions: ["camera"] });
    const page = await context.newPage();
    page.setDefaultTimeout(12_000);
    page.on("pageerror", (e) => errors.push(`${name}: ${e}`));
    await page.goto(`${HOME}/visits`);
    await page.getByRole("button", { name: "Sign in (practice)" }).click();
    await page.getByRole("button", { name: new RegExp(`^${name}`) }).click();
    await page.getByRole("heading", { name: "Open visits near campus" }).waitFor();
    return page;
  }
  const slim = async (page, where) => {
    const wide = await page.evaluate(() => document.documentElement.scrollWidth);
    assert.ok(wide <= 360, `${where} is ${wide} wide on a 360 phone`);
  };
  const [tolu, chidi, amaka] = await Promise.all(["Tolu", "Chidi", "Amaka"].map(person));
  const area = `Akoka ${Date.now()}`;
  const book = async (place, who = tolu) => {
    await who.goto(`${HOME}/book`);
    await who.getByLabel("Area").fill(place);
    await who.getByLabel("Exact address").fill("14 Example Street, Akoka");
    await who.getByRole("button", { name: "Does water run from the taps?" }).click();
    await who.getByRole("button", { name: "Is there a prepaid meter?" }).click();
    await slim(who, "Booking");
    await who.getByRole("button", { name: "Next: pay for the visit" }).click();
    await who.waitForURL(/\/visits\/[0-9a-f-]{36}/);
    return who.url();
  };
  const pay = async (who = tolu) => {
    await who.getByRole("button", { name: "Pay 2", exact: false }).first().click();
    await who.getByRole("dialog").getByRole("button", { name: /^Pay 2/ }).click();
    await who.getByRole("heading", { name: "Waiting for a student" }).waitFor();
  };

  const visit = await book(area);
  await chidi.goto(visit);
  await chidi.getByRole("heading", { level: 1 }).waitFor();
  assert.equal(await chidi.getByText("14 Example Street").count(), 0, "nobody else sees an unpaid visit's address");
  await tolu.getByRole("button", { name: "Pay 2", exact: false }).first().click();
  await tolu.getByRole("dialog").getByRole("button", { name: "Cancel" }).click();
  await tolu.getByRole("heading", { name: /to open the visit/ }).waitFor();
  step("booked, and backing out of the payment leaves it unpaid");
  await pay();
  await shot(tolu, "sif-paid");
  step("paid");

  await Promise.all([chidi, amaka].map(async (page) => {
    await page.goto(visit);
    await page.getByRole("checkbox").check();
    assert.equal(await page.getByText("14 Example Street").count(), 0, "the address is hidden until the visit is taken");
  }));
  await shot(chidi, "sif-take");
  await Promise.all([chidi, amaka].map((page) => page.getByRole("button", { name: "Take this visit" }).click()));
  await chidi.waitForTimeout(1500);
  const going = await Promise.all([chidi, amaka].map((page) => page.getByRole("button", { name: "I am at the flat" }).count()));
  assert.equal(going[0] + going[1], 1, "two people pressed Take at once and only one has it");
  const [viewer, loser] = going[0] ? [chidi, amaka] : [amaka, chidi];
  await viewer.getByText("14 Example Street, Akoka").waitFor();
  assert.equal(await loser.getByText("14 Example Street").count(), 0);
  step("two viewers pressed Take together: one got it, and only they see the address");
  await viewer.getByRole("button", { name: "I am at the flat" }).click();
  await viewer.getByText("No check waiting").waitFor();
  await tolu.reload();
  await tolu.locator("#request").fill("The inside of the wardrobe");
  await tolu.getByRole("button", { name: "Send this check" }).click();
  await tolu.getByText("Waiting for the photo").waitFor();
  await viewer.getByRole("heading", { name: /inside of the wardrobe/ }).waitFor();
  await shot(viewer, "sif-check");
  await viewer.getByRole("button", { name: "Take the photo" }).click();
  await viewer.locator(".camera__shutter:enabled").waitFor();
  await viewer.waitForTimeout(500);
  await shot(viewer, "sif-camera");
  await viewer.locator(".camera__shutter").click();
  await viewer.getByText("No check waiting").waitFor();
  await tolu.getByText(/Answered in 0:/).waitFor();
  const photo = tolu.locator(".check__photo img");
  assert.ok(await photo.evaluate((img) => img.decode().then(() => img.naturalWidth)) > 300, "the renter can see the photo");
  const link = new URL(await photo.getAttribute("src"), HOME);
  assert.equal((await fetch(link)).status, 200);
  link.search = "";
  assert.ok((await fetch(link)).status >= 400, "a photo needs its signed link");
  await shot(tolu, "sif-live");
  step("a live check was asked, photographed and seen, and the photo is private");

  await viewer.getByRole("button", { name: "Send the report" }).click();
  await viewer.getByRole("alert").filter({ hasText: "Say whether it matches" }).waitFor();
  await viewer.locator(".choice", { hasText: "Not sure" }).click();
  await viewer.locator(".choice", { hasText: "A caretaker" }).click();
  await viewer.locator("#answer0").fill("Yes, in the kitchen. The bathroom tap was dry.");
  await viewer.locator("#answer1").fill("Yes, by the door.");
  await viewer.reload();
  assert.equal(await viewer.locator("#answer1").inputValue(), "Yes, by the door.", "the draft survives a reload");
  await viewer.locator("#note-noise").fill("A generator next door");
  await slim(viewer, "Report form");
  await viewer.getByRole("button", { name: "Send the report" }).click();
  await viewer.getByText(/was sent to your Pi wallet/).waitFor();
  assert.equal(await viewer.getByText("14 Example Street").count(), 0, "the viewer can't see the address any more");
  await tolu.reload();
  await tolu.getByText("The bathroom tap was dry", { exact: false }).waitFor();
  await tolu.getByText("A generator next door").waitFor();
  await slim(tolu, "Report");
  await shot(tolu, "sif-report");
  await tolu.getByRole("button", { name: "Get a link" }).click();
  const shared = await tolu.getByLabel("Report link").inputValue();
  const mum = await (await browser.newContext({ viewport: { width: 360, height: 780 } })).newPage();
  await mum.goto(shared);
  await mum.getByText("The bathroom tap was dry", { exact: false }).waitFor();
  const all = await mum.content();
  for (const secret of ["14 Example Street", "@tolu", "@chidi"]) assert.ok(!all.includes(secret), `the shared report hides ${secret}`);
  assert.ok(await mum.locator(".check__photo img").evaluate((img) => img.decode().then(() => img.naturalWidth)) > 300);
  await slim(mum, "Shared report");
  await shot(mum, "sif-shared");
  step("someone with the link reads the report, without the address or names");
  await tolu.getByRole("button", { name: "Something in this report is wrong" }).click();
  await tolu.locator("#dispute").fill("The photo is not the wardrobe.");
  await tolu.getByRole("button", { name: "Send to See It First" }).click();
  await tolu.getByRole("heading", { name: "We are looking at this report" }).waitFor();
  await mum.reload();
  await mum.getByRole("heading", { name: "This link has stopped working" }).waitFor();
  step("reported, paid the viewer, and the renter disputed it");

  await book(`${area} B`);
  await pay();
  await tolu.getByRole("button", { name: /^Cancel and get/ }).click();
  await tolu.getByText(/was sent back to your Pi wallet/).waitFor();
  step("cancelled, and the fee went back");

  await book(`${area} C`, amaka);
  assert.equal(await amaka.getByText("booked a visit to this address").count(), 0, "nothing is said before paying");
  await pay(amaka);
  await amaka.getByRole("heading", { name: "1 other person booked a visit to this address" }).waitFor();
  await slim(amaka, "The same address note");
  await shot(amaka, "sif-same");
  step("a second renter is told that someone else booked this address");

  const outside = await browser.newPage();
  const id = visit.split("/").at(-1);
  assert.equal((await outside.request.get(`${HOME}/api/visits/${id}`)).status(), 401);
  assert.equal((await outside.request.get(`${HOME}/api/cron`)).status(), 401);
  assert.equal((await outside.request.get(`${HOME}/api/cron`, { headers: { authorization: "Bearer e2e-cron" } })).status(), 200);
  for (const path of ["/", "/book", "/visits", "/privacy", "/terms"]) {
    await amaka.goto(HOME + path);
    await slim(amaka, path);
    await shot(amaka, `sif-page${path.replace("/", "-")}`);
  }
  step("strangers are refused, the daily job runs, and pages fit a 360px phone");
  assert.deepEqual(errors, []);
  console.log("\nAll of it worked.");
} catch (error) {
  console.error(error, errors);
  process.exitCode = 1;
} finally {
  await browser?.close();
  server.kill();
}
