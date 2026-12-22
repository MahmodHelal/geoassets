import type { AssetStatus } from "@geoassets/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "../../app/api.ts";
import { useMe } from "../../app/auth.tsx";
import { Button } from "../../components/Button.tsx";
import { Dialog } from "../../components/Dialog.tsx";
import { Alert, Skeleton } from "../../components/Feedback.tsx";
import { StatusBadge } from "../../components/Status.tsx";
import { useToast } from "../../components/Toast.tsx";
import { ApiError } from "../../shared/api.ts";
import { errorText } from "../../shared/errors.ts";
import { formatDate } from "../../shared/format.ts";
import s from "./assets.module.css";

export type AssetDetail = {
  id: string;
  number: number;
  name: string;
  categoryId: string;
  status: AssetStatus;
  latitude: number;
  longitude: number;
  notes: string | null;
  hasPhoto: boolean;
  registeredAt: string;
  version: number;
};

/** D-05 / D-08 — F-11 (AC-11.1–11.2), F-07 (AC-07.1). Side panel on desktop, bottom sheet on phone. */
export function AssetDetails({
  id,
  categoryName,
  onClose,
  onEdit,
}: {
  id: string;
  categoryName: (id: string) => string;
  onClose: () => void;
  onEdit: (asset: AssetDetail) => void;
}) {
  const { t } = useTranslation();
  const isAdmin = useMe().data?.role === "admin";
  const queryClient = useQueryClient();
  const toast = useToast();
  const [confirming, setConfirming] = useState(false);
  const detail = useQuery({
    queryKey: ["asset", id],
    queryFn: () => api<AssetDetail>(`/api/assets/${id}`),
    retry: false,
  });
  const remove = useMutation({
    mutationFn: () => api(`/api/assets/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      setConfirming(false);
      toast(t("details.deleted"));
      // The asset leaves the map, the list, the dashboard and the category counts (BRL-14).
      for (const key of ["assets", "dashboard", "categories"])
        void queryClient.invalidateQueries({ queryKey: [key] });
      queryClient.removeQueries({ queryKey: ["asset", id] });
      onClose();
    },
  });
  // AC-07.2 / B-35: once the server says the asset is gone, its cached data is not shown any more,
  // and the map and list are read again.
  const gone = detail.error instanceof ApiError && detail.error.status === 404;
  useEffect(() => {
    if (gone) void queryClient.invalidateQueries({ queryKey: ["assets"] });
  }, [gone, queryClient]);
  const a = gone ? undefined : detail.data;

  return (
    <section className={s.panel} aria-labelledby="details-title">
      <div className={s.panelHead}>
        <h2 id="details-title">{t("details.title")}</h2>
        <Button variant="text" onClick={onClose}>
          {t("common.close")}
        </Button>
      </div>
      <div className={s.panelBody}>
        {detail.isPending && <Skeleton rows={3} label={t("common.loading")} />}
        {detail.isError && <Alert kind="err">{errorText(t, detail.error)}</Alert>}
        {a && (
          <>
            <div className={s.photo}>
              {a.hasPhoto ? (
                <img
                  src={`/api/assets/${a.id}/photo?v=${a.version}`}
                  alt={t("details.photoAlt", { number: a.number })}
                />
              ) : (
                t("details.noPhoto")
              )}
            </div>
            <dl className={s.kv}>
              <dt>{t("details.number")}</dt>
              <dd className="num">{a.number}</dd>
              <dt>{t("details.name")}</dt>
              <dd dir="auto">{a.name}</dd>
              <dt>{t("details.category")}</dt>
              <dd>{categoryName(a.categoryId)}</dd>
              <dt>{t("details.status")}</dt>
              <dd>
                <StatusBadge status={a.status} />
              </dd>
              <dt>{t("details.location")}</dt>
              <dd
                className="num"
                dir="ltr"
                data-testid="coordinates"
                style={{ textAlign: "start" }}
              >
                {`${a.latitude.toFixed(6)}, ${a.longitude.toFixed(6)}`}
              </dd>
              <dt>{t("details.notes")}</dt>
              <dd dir="auto" style={{ whiteSpace: "pre-wrap" }}>
                {a.notes || "—"}
              </dd>
              <dt>{t("details.regDate")}</dt>
              <dd className="num">{formatDate(a.registeredAt)}</dd>
            </dl>
          </>
        )}
      </div>
      {isAdmin && a && (
        <div className={s.panelFoot}>
          <Button variant="primary" onClick={() => onEdit(a)}>
            {t("common.edit")}
          </Button>
          <Button
            variant="secondary"
            style={{ color: "var(--out)" }}
            onClick={() => setConfirming(true)}
          >
            {t("common.delete")}
          </Button>
        </div>
      )}
      {a && (
        <Dialog
          open={confirming}
          title={t("details.delTitle")}
          onClose={() => setConfirming(false)}
          actions={
            <>
              <Button onClick={() => setConfirming(false)} disabled={remove.isPending}>
                {t("common.cancel")}
              </Button>
              <Button variant="danger" loading={remove.isPending} onClick={() => remove.mutate()}>
                {t("common.delete")}
              </Button>
            </>
          }
        >
          {remove.isError && <Alert kind="err">{errorText(t, remove.error)}</Alert>}
          {t("details.delBody", { number: a.number, name: a.name })}
        </Dialog>
      )}
    </section>
  );
}
