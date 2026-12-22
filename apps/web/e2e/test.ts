import { test as base, type BrowserContext } from "@playwright/test";

/**
 * The installed Firefox (PW_CHANNEL=moz-firefox) is driven over WebDriver BiDi, where locator.fill()
 * sets the value and sends a synthetic input event that React ignores, because its value tracker
 * already holds the new value. Real typing works. Only there, the tracker is cleared before React
 * sees such an event; the app itself is not changed.
 */
const letReactSeeFill = (context: BrowserContext) =>
  context.addInitScript(() => {
    window.addEventListener(
      "input",
      (e) => {
        const el = e.target as { _valueTracker?: { setValue(v: string): void } } | null;
        if (!e.isTrusted) el?._valueTracker?.setValue("\u0000");
      },
      true,
    );
  });

export const test = base.extend<object, object>({
  browser: [
    async ({ browser }, provide) => {
      if (process.env.PW_CHANNEL === "moz-firefox") {
        const newContext = browser.newContext.bind(browser);
        browser.newContext = async (options) => {
          const context = await newContext(options);
          await letReactSeeFill(context);
          return context;
        };
      }
      await provide(browser);
    },
    { scope: "worker" },
  ],
});

/** Checks the BiDi driver cannot carry out; the reason is shown in the report as a skip. */
export const skipOnFirefox = (reason: string) =>
  test.skip(process.env.PW_CHANNEL === "moz-firefox", reason);
