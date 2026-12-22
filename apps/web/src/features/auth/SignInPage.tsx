import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRef, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Navigate, useNavigate, useSearchParams } from "react-router";
import { api } from "../../app/api.ts";
import { meKey, useMe, type Me } from "../../app/auth.tsx";
import { tellOtherTabs } from "../../app/session.ts";
import { Brand } from "../../components/Brand.tsx";
import { Button } from "../../components/Button.tsx";
import { Alert } from "../../components/Feedback.tsx";
import { Field, TextInput } from "../../components/Field.tsx";
import { errorText } from "../../shared/errors.ts";
import { LangSwitch } from "../shell/LangSwitch.tsx";
import s from "./auth.module.css";

/** Only same-app paths are followed after sign-in (no open redirect). */
const safeNext = (next: string | null) =>
  next && next.startsWith("/") && !next.startsWith("//") ? next : "/assets";

/** D-01 — F-01 (AC-01.1–01.6), F-13. */
export function SignInPage() {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const next = safeNext(params.get("next"));
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const me = useMe();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [missing, setMissing] = useState<{ username?: boolean; password?: boolean }>({});
  const usernameRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const login = useMutation({
    mutationFn: async (body: { username: string; password: string }) => {
      // B-49: a late "not signed in" answer to the first check must not end the new session.
      await queryClient.cancelQueries({ queryKey: meKey });
      return api<{ user: Me }>("/api/auth/login", { method: "POST", json: body });
    },
    onSuccess: ({ user }) => {
      queryClient.setQueryData(meKey, user);
      tellOtherTabs(user.id);
      void navigate(next, { replace: true });
    },
    onError: () => setPassword(""),
  });

  if (me.data) return <Navigate to={next} replace />;

  function submit(e: FormEvent) {
    e.preventDefault();
    const empty = { username: !username.trim(), password: !password };
    setMissing(empty);
    if (empty.username) return usernameRef.current?.focus();
    if (empty.password) return passwordRef.current?.focus();
    login.mutate({ username: username.trim(), password });
  }

  return (
    <main className={s.page} data-ready="true">
      <div className={s.box}>
        <div className={s.top}>
          <Brand label={t("app.name")} />
          <LangSwitch />
        </div>
        <h1 className={s.title}>{t("auth.title")}</h1>
        <p className={s.sub}>{t("app.tagline")}</p>
        {params.get("ended") && !login.isError && (
          <Alert kind="info">{t("auth.sessionEnded")}</Alert>
        )}
        {login.isError && <Alert kind="err">{errorText(t, login.error)}</Alert>}
        <form onSubmit={submit} noValidate>
          <Field
            label={t("auth.username")}
            error={missing.username ? t("common.required") : undefined}
          >
            {(p) => (
              <TextInput
                {...p}
                ref={usernameRef}
                name="username"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                dir="ltr"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            )}
          </Field>
          <Field
            label={t("auth.password")}
            error={missing.password ? t("common.required") : undefined}
          >
            {(p) => (
              <TextInput
                {...p}
                ref={passwordRef}
                name="password"
                type="password"
                autoComplete="current-password"
                dir="ltr"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            )}
          </Field>
          <Button type="submit" variant="primary" className={s.submit} loading={login.isPending}>
            {login.isPending ? t("auth.signingIn") : t("auth.signIn")}
          </Button>
        </form>
      </div>
    </main>
  );
}
