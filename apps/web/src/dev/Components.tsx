import { assetStatuses } from "@geoassets/shared";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useLang } from "../app/lang.tsx";
import { Button } from "../components/Button.tsx";
import { Dialog } from "../components/Dialog.tsx";
import { Alert, EmptyState, Skeleton } from "../components/Feedback.tsx";
import { Field, Select, TextArea, TextInput } from "../components/Field.tsx";
import { StatusBadge } from "../components/Status.tsx";
import { useToast } from "../components/Toast.tsx";
import { formatDate, formatNumber } from "../shared/format.ts";

/** T-15: development-only gallery (`/dev/components`), not part of the production build. */
export function DevComponents() {
  const { t } = useTranslation();
  const { lang, setLang } = useLang();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const section = {
    background: "var(--surface)",
    border: "1px solid var(--line)",
    borderRadius: 12,
    padding: 20,
    marginBlockEnd: 16,
  };
  const row = { display: "flex", flexWrap: "wrap" as const, gap: 8, alignItems: "center" };
  return (
    <main style={{ maxInlineSize: 960, margin: "0 auto", padding: "24px 16px 40px" }}>
      <div style={{ ...row, justifyContent: "space-between" }}>
        <h1 style={{ fontSize: 22 }}>{t("dev.title")}</h1>
        <Button
          variant="text"
          onClick={() => setLang(lang === "ar" ? "en" : "ar")}
          aria-label={t("lang.label")}
        >
          {t("lang.switchTo")}
        </Button>
      </div>
      <section style={section}>
        <h2>{t("dev.buttons")}</h2>
        <div style={row}>
          <Button variant="primary">{t("common.save")}</Button>
          <Button>{t("common.cancel")}</Button>
          <Button variant="danger">{t("common.delete")}</Button>
          <Button variant="text">{t("common.edit")}</Button>
          <Button variant="primary" loading>
            {t("common.saving")}
          </Button>
          <Button disabled>{t("common.save")}</Button>
        </div>
      </section>
      <section style={section}>
        <h2>{t("dev.fields")}</h2>
        <Field label={t("dev.sampleName")}>
          {(p) => <TextInput {...p} defaultValue="حديقة الملز — Al Malaz" dir="auto" />}
        </Field>
        <Field label={t("dev.sampleName")} error={t("dev.sampleError")}>
          {(p) => <TextInput {...p} />}
        </Field>
        <Field label={t("status.legend")}>
          {(p) => (
            <Select {...p} defaultValue="">
              <option value="">{t("common.choose")}</option>
              {assetStatuses.map((s) => (
                <option key={s} value={s}>
                  {t(`status.${s}`)}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label={t("dev.sampleName")} hint={t("dev.sampleHint")}>
          {(p) => <TextArea {...p} />}
        </Field>
        <p className="num">
          {formatDate("2026-12-14T22:30:00Z")} · {formatNumber(12345)}
        </p>
      </section>
      <section style={section}>
        <h2>{t("dev.statuses")}</h2>
        <div style={{ ...row, gap: 20 }}>
          {assetStatuses.map((s) => (
            <StatusBadge key={s} status={s} />
          ))}
        </div>
      </section>
      <section style={section}>
        <h2>{t("dev.alerts")}</h2>
        <Alert kind="info" title={t("dev.alertInfo")} />
        <Alert kind="warn" title={t("dev.alertWarn")}>
          {t("errors.nearby_assets")}
        </Alert>
        <Alert kind="err" title={t("dev.alertErr")}>
          {t("errors.network")}
        </Alert>
        <Alert kind="ok" title={t("dev.alertOk")} />
      </section>
      <section style={section}>
        <h2>{t("dev.states")}</h2>
        <Skeleton rows={2} label={t("common.loading")} />
        <EmptyState title={t("dev.emptyTitle")} hint={t("dev.emptyHint")} />
        <div style={row}>
          <Button onClick={() => setOpen(true)}>{t("dev.openDialog")}</Button>
          <Button onClick={() => toast(t("dev.toastText"))}>{t("dev.toast")}</Button>
        </div>
      </section>
      <Dialog
        open={open}
        title={t("dev.dialog")}
        onClose={() => setOpen(false)}
        actions={
          <>
            <Button onClick={() => setOpen(false)}>{t("common.cancel")}</Button>
            <Button variant="danger" onClick={() => setOpen(false)}>
              {t("common.delete")}
            </Button>
          </>
        }
      >
        {t("dev.dialogBody")}
      </Dialog>
    </main>
  );
}
