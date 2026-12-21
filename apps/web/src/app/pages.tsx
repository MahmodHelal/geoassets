import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { EmptyState } from "../components/Feedback.tsx";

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
