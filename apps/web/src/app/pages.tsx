import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { EmptyState } from "../components/Feedback.tsx";

/** Placeholder until the screen's own task (T-16–T-22) replaces it. */
export function Pending({ titleKey }: { titleKey: string }) {
  const { t } = useTranslation();
  return <EmptyState title={t(titleKey)} hint={t("common.comingSoon")} />;
}

export function NotFound() {
  const { t } = useTranslation();
  return (
    <EmptyState
      title={t("states.notFound")}
      hint={t("states.notFoundHint")}
      action={<Link to="/assets">{t("states.goHome")}</Link>}
    />
  );
}
