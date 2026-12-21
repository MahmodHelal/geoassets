import { renderToStaticMarkup } from "react-dom/server";
import { I18nextProvider } from "react-i18next";
import { expect, test } from "vitest";
import { Field } from "../../src/components/Field.tsx";
import { StatusBadge, StatusIcon } from "../../src/components/Status.tsx";
import { createI18n } from "../../src/shared/i18n/index.ts";

/** T-15 — DS §2.2, §7 (DEC-37, DEC-45). */
test("DS §7 a field error is linked to its input and the input is marked invalid", () => {
  const html = renderToStaticMarkup(
    <Field label="Asset name" error="This field is required.">
      {(p) => <input {...p} />}
    </Field>,
  );
  const inputId = /<input[^>]*\sid="([^"]+)"/.exec(html)![1];
  const describedBy = /<input[^>]*aria-describedby="([^"]+)"/.exec(html)![1];
  expect(html).toMatch(new RegExp(`<label[^>]*for="${inputId}"`));
  expect(html).toMatch(/aria-invalid="true"/);
  expect(html).toMatch(new RegExp(`\\sid="${describedBy}"[^>]*>This field is required.<`));
});

test("a field without error is not marked invalid and has no describedby", () => {
  const html = renderToStaticMarkup(<Field label="Notes">{(p) => <input {...p} />}</Field>);
  expect(html).not.toMatch(/aria-invalid|aria-describedby/);
});

test("DS §2.2 status shapes: good = circle, needs maintenance = triangle, out of service = square", () => {
  expect(renderToStaticMarkup(<StatusIcon status="good" />)).toMatch(/<circle/);
  expect(renderToStaticMarkup(<StatusIcon status="needs_maintenance" />)).toMatch(
    /<path[^>]*data-shape="triangle"/,
  );
  expect(renderToStaticMarkup(<StatusIcon status="out_of_service" />)).toMatch(/<rect/);
});

test("DS §2.2 the badge always carries the text label, never colour alone", () => {
  const i18n = createI18n("ar");
  const html = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <StatusBadge status="needs_maintenance" />
    </I18nextProvider>,
  );
  expect(html).toContain("يحتاج إلى صيانة");
});
