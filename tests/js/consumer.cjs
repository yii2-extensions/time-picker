const assert = require("node:assert/strict");
const { selectedBrowsers } = require("./browser.cjs");

async function verifyDropdownPosition(page) {
  const picker = page.locator(
    ".field-dynamicmodel-start [data-timepicker-popup]",
  );
  for (const width of [375, 1024]) {
    await page.setViewportSize({ width, height: 720 });
    const { groupBottom, popupTop } = await picker.evaluate((popup) => ({
      groupBottom: popup.parentElement.getBoundingClientRect().bottom,
      popupTop: popup.getBoundingClientRect().top,
    }));
    assert.ok(
      popupTop >= groupBottom - 1,
      `The dropdown overlaps its input group at ${width}px (${popupTop} < ${groupBottom}).`,
    );
  }
}

async function openAppointment(page, url) {
  const response = await page.goto(url);
  assert.equal(response.status(), 200);
  await page.waitForFunction(
    () =>
      jQuery("#dynamicmodel-start").data("timepicker") &&
      jQuery("#appointment").data("yiiActiveForm"),
  );
}

async function submitAppointment(
  page,
  submit = () => page.getByRole("button", { name: "Save" }).click(),
) {
  const [response] = await Promise.all([
    page.waitForResponse((item) => item.request().method() === "POST"),
    page.waitForEvent("framenavigated", (frame) => frame === page.mainFrame()),
    submit(),
  ]);
  await page.waitForLoadState();
  return response.json();
}

async function verifyTimeLimits(page) {
  const start = page.locator("#dynamicmodel-start");
  const minute = page.getByRole("textbox", { name: "Minute" });
  await start.fill("08:01");
  await start.press("F4");
  await minute.press("ArrowDown");
  await page.getByRole("button", { name: "Decrease hour" }).click();
  assert.equal(await start.inputValue(), "08:00 AM");
  assert.deepEqual(
    await start.evaluate((field) =>
      new FormData(field.form).getAll("DynamicModel[start]"),
    ),
    ["08:00:00"],
  );
  await minute.press("Escape");

  await start.fill("17:59");
  await start.press("F4");
  await page.getByRole("button", { name: "Increase minute" }).click();
  await page.getByRole("button", { name: "Increase hour" }).click();
  await minute.press("ArrowUp");
  assert.equal(await minute.inputValue(), "00");
  assert.equal(await start.inputValue(), "06:00 PM");
  await minute.press("Escape");
  assert.deepEqual(await submitAppointment(page), {
    start: "18:00:00",
    valid: true,
  });
}

async function verifyFocusedSubmission(page) {
  const start = page.locator("#dynamicmodel-start");
  await start.fill("18:01");
  const posted = await submitAppointment(page, async () => {
    const result = await start.evaluate((field) => {
      const events = [];
      jQuery(field).on("changeTime.timepicker change", (event) => {
        events.push([
          event.type,
          document.activeElement === field,
          field.value,
          event.type === "changeTime"
            ? event.time.canonicalValue
            : new FormData(field.form).get("DynamicModel[start]"),
        ]);
      });
      field.form.requestSubmit();
      return { events, callbacks: window.timeChanges };
    });
    assert.deepEqual(result, {
      events: [
        ["changeTime", true, "06:00 PM", "18:00:00"],
        ["change", true, "06:00 PM", "18:00:00"],
      ],
      callbacks: ["initial"],
    });
  });
  assert.deepEqual(posted, { start: "18:00:00", valid: true });
}

async function verifyPjaxHistory(page, initialReference, refreshedReference) {
  await page.evaluate(() => {
    window.cachedAppointments = 0;
    jQuery("#appointment-pjax").on("pjax:end", (_, xhr) => {
      if (xhr === null) window.cachedAppointments++;
    });
  });

  for (const [index, expected] of [
    {
      navigate: "goBack",
      display: "02:45 PM",
      submitted: "14:49:30",
      reference: initialReference,
    },
    {
      navigate: "goForward",
      display: "09:10 AM",
      submitted: "09:11:20",
      reference: refreshedReference,
    },
  ].entries()) {
    await page[expected.navigate]();
    await page.waitForFunction(
      (count) => window.cachedAppointments === count,
      index + 1,
    );
    const input = page.locator("#dynamicmodel-start");
    assert.equal(await input.inputValue(), expected.display);
    assert.equal(
      await input.getAttribute("data-krajee-timepicker"),
      expected.reference,
    );
    const opener = page.getByRole("button", { name: "Choose a time" });
    const popup = page.locator(
      ".field-dynamicmodel-start [data-timepicker-popup]",
    );
    assert.equal(await popup.count(), 1);
    const popupId = await opener.getAttribute("aria-controls");
    assert.ok(popupId, "The restored opener references its popup.");
    assert.equal(await popup.getAttribute("id"), popupId);
    assert.equal(
      await page.locator("[data-timepicker-popup]").count(),
      2,
      "Each restored field owns one popup, including the field without an addon.",
    );
    await opener.click();
    assert.equal(await opener.getAttribute("aria-expanded"), "true");
    await page.getByRole("button", { name: "Increase minute" }).click();
    assert.deepEqual(
      await input.evaluate((field) =>
        new FormData(field.form).getAll("DynamicModel[start]"),
      ),
      [expected.submitted],
    );
    const fallback = page.locator("#fallback");
    const fallbackPopup = page.locator("#fallback ~ [data-timepicker-popup]");
    await fallback.press("F4");
    assert.equal(await fallbackPopup.getAttribute("hidden"), null);
    await fallback.press("Escape");
  }
}

async function verify(browser, origin, debug) {
  const page = await browser.newPage();
  try {
    await page.route("**/*", (route) =>
      new URL(route.request().url()).origin === origin
        ? route.continue()
        : route.abort(),
    );
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const url = `${origin}/?debug=${debug}`;
    await openAppointment(page, url);
    const jqueryVersion = await page.evaluate(() => jQuery.fn.jquery);
    assert.equal(
      await page.locator("#dynamicmodel-start").inputValue(),
      "01:45 PM",
    );
    assert.equal(await page.locator("#fallback").inputValue(), "06:00 PM");
    assert.deepEqual(
      await page.locator("#appointment").evaluate((form) => {
        const data = new FormData(form);
        return [data.get("DynamicModel[start]"), data.get("fallback")];
      }),
      ["13:45:30", "18:00:00"],
    );
    const published = await page
      .locator('script[src*="bootstrap-timepicker"]')
      .getAttribute("src");
    assert.match(
      published,
      debug === 1
        ? /bootstrap-timepicker\.js$/
        : /bootstrap-timepicker\.min\.js$/,
    );
    const notice = await page.request.get(
      new URL("../LICENSE", `${origin}${published}`).href,
    );
    assert.equal(notice.status(), 200);
    assert.match(await notice.text(), /Joris de Wit/);

    await page.getByRole("button", { name: "Choose a time" }).click();
    await verifyDropdownPosition(page);
    await page.getByRole("button", { name: "Increase hour" }).click();
    assert.deepEqual(await page.evaluate(() => window.timeChanges), [
      "initial",
    ]);
    const input = page.locator("#dynamicmodel-start");
    const initialReference = await input.getAttribute("data-krajee-timepicker");
    await page.getByRole("link", { name: "Refresh appointment" }).click();
    await page.waitForFunction(
      () => document.querySelector("#dynamicmodel-start").value === "09:10 AM",
    );
    assert.equal(await page.locator("[data-timepicker-popup]").count(), 2);
    const refreshedReference = await input.getAttribute(
      "data-krajee-timepicker",
    );
    assert.ok(initialReference && refreshedReference);
    assert.notEqual(initialReference, refreshedReference);
    await verifyPjaxHistory(page, initialReference, refreshedReference);
    assert.deepEqual(await page.evaluate(() => window.timeChanges), [
      "initial",
      "initial",
      "refreshed",
    ]);
    await page.getByRole("button", { name: "Increase hour" }).click();

    const minute = page.getByRole("textbox", { name: "Minute" });
    await minute.fill("27");
    await minute.press("Enter");
    assert.equal(
      await page.locator("#dynamicmodel-start").inputValue(),
      "10:27 AM",
    );
    assert.deepEqual(await page.evaluate(() => window.timeChanges), [
      "initial",
      "initial",
      "refreshed",
      "refreshed",
      "refreshed",
    ]);

    assert.deepEqual(await submitAppointment(page), {
      start: "10:27:20",
      valid: true,
    });

    await openAppointment(page, url);
    await verifyTimeLimits(page);
    await openAppointment(page, url);
    await verifyFocusedSubmission(page);
    for (const start of ["07:59:59", "18:00:01"]) {
      const response = await page.request.post(url, {
        form: { "DynamicModel[start]": start },
      });
      assert.deepEqual(await response.json(), { start, valid: false });
    }

    await openAppointment(page, url);
    await page.locator("#dynamicmodel-start").fill("25:00");
    assert.deepEqual(await submitAppointment(page), {
      start: "25:00",
      valid: false,
    });
    assert.deepEqual(errors, []);
    process.stdout.write(
      `Consumer ${origin}, ${browser.browserType().name()}, debug=${debug}, jQuery ${jqueryVersion}: publication, PJAX and history, popup placement and editing, time limits, ActiveForm and POST passed\n`,
    );
  } finally {
    await page.close();
  }
}

async function main() {
  const origin = process.argv[2];
  assert.ok(origin, "Provide the local consumer origin.");
  for (const browserType of selectedBrowsers()) {
    const browser = await browserType.launch();
    try {
      for (const debug of [1, 0]) {
        await verify(browser, origin, debug);
      }
    } finally {
      await browser.close();
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
