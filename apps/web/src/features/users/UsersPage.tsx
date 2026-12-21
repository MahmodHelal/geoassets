import {
  MAX_FULL_NAME_LENGTH,
  MAX_PASSWORD_LENGTH,
  MIN_PASSWORD_LENGTH,
  USERNAME_PATTERN,
  passwordDiffersFromUsername,
  type Role,
} from "@geoassets/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { api } from "../../app/api.ts";
import { meKey, useMe } from "../../app/auth.tsx";
import { Button } from "../../components/Button.tsx";
import { Alert, Skeleton } from "../../components/Feedback.tsx";
import { Field, Select, TextInput } from "../../components/Field.tsx";
import { useToast } from "../../components/Toast.tsx";
import { ApiError } from "../../shared/api.ts";
import { errorText } from "../../shared/errors.ts";
import s from "./users.module.css";

type User = {
  id: string;
  username: string;
  fullName: string;
  role: Role;
  isActive: boolean;
  version: number;
};
type FieldName = "username" | "fullName" | "password";
type Errors = Partial<Record<FieldName, string>>;
const ORDER: FieldName[] = ["username", "fullName", "password"];

/** D-11 — F-02 (AC-02.1–02.9, BRL-03–05, BRL-23). The server enforces every rule again. */
export function UsersPage() {
  const { t } = useTranslation();
  const toast = useToast();
  const queryClient = useQueryClient();
  const me = useMe().data!;
  const users = useQuery({ queryKey: ["users"], queryFn: () => api<User[]>("/api/users") });
  const [editing, setEditing] = useState<{ id: string; version: number } | null>(null);
  const [username, setUsername] = useState("");
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState<Role>("viewer");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [failure, setFailure] = useState("");
  const [conflict, setConflict] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toggling, setToggling] = useState("");
  const refs = {
    username: useRef<HTMLInputElement>(null),
    fullName: useRef<HTMLInputElement>(null),
    password: useRef<HTMLInputElement>(null),
  };

  const list = users.data ?? [];
  const activeAdmins = list.filter((u) => u.role === "admin" && u.isActive).length;
  /** BRL-03 / BRL-04: why the role and deactivation of this account are locked, if they are. */
  const guard = (u: User) =>
    u.id === me.id
      ? t("users.selfLock")
      : u.role === "admin" && u.isActive && activeAdmins <= 1
        ? t("users.lastAdmin")
        : "";
  const target = editing ? list.find((u) => u.id === editing.id) : undefined;
  const isSelf = editing?.id === me.id;
  const roleLock = target ? guard(target) : "";

  const reset = () => {
    setEditing(null);
    setUsername("");
    setFullName("");
    setRole("viewer");
    setPassword("");
    setErrors({});
    setFailure("");
    setConflict(false);
  };
  const focusFirst = (e: Errors) => {
    const first = ORDER.find((f) => e[f]);
    if (first) refs[first].current?.focus();
  };
  const startEdit = (u: User) => {
    reset();
    setEditing({ id: u.id, version: u.version });
    setUsername(u.username);
    setFullName(u.fullName);
    setRole(u.role);
    refs.fullName.current?.focus();
  };

  function validate(): Errors {
    const e: Errors = {};
    if (!editing && !USERNAME_PATTERN.test(username.trim())) e.username = t("users.usernameBad");
    const name = fullName.trim();
    if (!name) e.fullName = t("common.required");
    else if (name.length > MAX_FULL_NAME_LENGTH) e.fullName = t("users.fullNameMax");
    if (!isSelf && (!editing || password)) {
      const name = editing ? (target?.username ?? "") : username.trim();
      if (!password) e.password = t("common.required");
      else if (
        password.length < MIN_PASSWORD_LENGTH ||
        password.length > MAX_PASSWORD_LENGTH ||
        !passwordDiffersFromUsername(password, name)
      )
        e.password = t("users.passwordBad");
    }
    return e;
  }

  async function onSubmit(ev: FormEvent) {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    setFailure("");
    if (Object.keys(e).length) return focusFirst(e);
    setSaving(true);
    try {
      if (editing && target) {
        const changes: Record<string, unknown> = { version: editing.version };
        if (fullName.trim() !== target.fullName) changes.fullName = fullName.trim();
        if (!roleLock && role !== target.role) changes.role = role;
        if (Object.keys(changes).length > 1)
          await api(`/api/users/${editing.id}`, { method: "PATCH", json: changes });
        if (password && !isSelf) {
          await api(`/api/users/${editing.id}/password`, { method: "POST", json: { password } });
          toast(t("users.passwordSaved"));
        } else toast(t("users.saved"));
      } else {
        await api("/api/users", {
          method: "POST",
          json: { username: username.trim(), fullName: fullName.trim(), role, password },
        });
        toast(t("users.saved"));
      }
      reset();
      void queryClient.invalidateQueries({ queryKey: ["users"] });
      if (isSelf) void queryClient.invalidateQueries({ queryKey: meKey });
    } catch (err) {
      await onError(err);
    } finally {
      setSaving(false);
    }
  }

  async function onError(err: unknown) {
    if (!(err instanceof ApiError)) return setFailure(errorText(t, err));
    if (err.code === "username_taken") {
      const e = { username: t("errors.username_taken") };
      setErrors(e);
      return focusFirst(e);
    }
    if (err.status === 422) {
      const fields = (err.body.errors as { field: string }[] | undefined) ?? [];
      const e: Errors = {};
      for (const f of fields) {
        if (f.field === "username") e.username = t("users.usernameBad");
        if (f.field === "fullName") e.fullName = t("users.fullNameMax");
        if (f.field === "password") e.password = t("users.passwordBad");
      }
      if (Object.keys(e).length) {
        setErrors(e);
        return focusFirst(e);
      }
    }
    if (err.code === "version_conflict" && editing) {
      // DEC-80: the input stays; the table shows the current data; saving again applies the input.
      const fresh = await users.refetch();
      const current = fresh.data?.find((u) => u.id === editing.id);
      if (current) {
        setEditing({ id: current.id, version: current.version });
        setConflict(true);
        return;
      }
    }
    setFailure(errorText(t, err));
    void users.refetch();
  }

  async function toggleActive(u: User) {
    setToggling(u.id);
    setFailure("");
    try {
      await api(`/api/users/${u.id}`, {
        method: "PATCH",
        json: { isActive: !u.isActive, version: u.version },
      });
      toast(t("users.saved"));
    } catch (err) {
      setFailure(errorText(t, err));
    } finally {
      setToggling("");
      void queryClient.invalidateQueries({ queryKey: ["users"] });
    }
  }

  return (
    <div className={s.page}>
      <h1>{t("users.title")}</h1>
      <p className={s.sub}>{t("users.sub")}</p>

      <section className={s.sect} aria-labelledby="user-form">
        <h2 id="user-form">{editing ? t("users.editTitle") : t("users.add")}</h2>
        <form className={s.form} onSubmit={(e) => void onSubmit(e)} noValidate>
          {conflict && (
            <div className={s.formAlert}>
              <Alert kind="warn" title={t("users.conflictT")}>
                <p style={{ margin: 0 }}>{t("errors.version_conflict")}</p>
                <p style={{ margin: "6px 0 0" }}>{t("users.conflictHint")}</p>
              </Alert>
            </div>
          )}
          <Field
            label={`${t("users.username")} *`}
            error={errors.username}
            hint={editing ? t("users.usernameFixed") : t("users.usernameRule")}
          >
            {(p) => (
              <TextInput
                {...p}
                ref={refs.username}
                dir="ltr"
                autoComplete="off"
                disabled={!!editing}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            )}
          </Field>
          <Field label={`${t("users.fullName")} *`} error={errors.fullName}>
            {(p) => (
              <TextInput
                {...p}
                ref={refs.fullName}
                dir="auto"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            )}
          </Field>
          <Field label={`${t("users.role")} *`} hint={roleLock || undefined}>
            {(p) => (
              <Select
                {...p}
                disabled={!!roleLock}
                value={role}
                onChange={(e) => setRole(e.target.value as Role)}
              >
                <option value="viewer">{t("roles.viewer")}</option>
                <option value="admin">{t("roles.admin")}</option>
              </Select>
            )}
          </Field>
          {!isSelf && (
            <Field
              label={editing ? t("users.newPassword") : `${t("users.password")} *`}
              error={errors.password}
              hint={
                editing
                  ? `${t("users.newPasswordHint")} ${t("users.passwordRule")}`
                  : t("users.passwordRule")
              }
            >
              {(p) => (
                <TextInput
                  {...p}
                  ref={refs.password}
                  type="password"
                  dir="ltr"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              )}
            </Field>
          )}
          {failure && (
            <div className={s.formAlert}>
              <Alert kind="err">{failure}</Alert>
            </div>
          )}
          <div className={s.formActions}>
            <Button type="submit" variant="primary" loading={saving}>
              {saving ? t("common.saving") : t("common.save")}
            </Button>
            {editing && <Button onClick={reset}>{t("common.cancel")}</Button>}
          </div>
        </form>
      </section>

      <section className={s.sect} aria-label={t("users.title")}>
        {users.isPending && <Skeleton rows={3} label={t("common.loading")} />}
        {users.isError && (
          <Alert kind="err" title={t("states.loadFailed")}>
            <Button variant="text" onClick={() => void users.refetch()}>
              {t("common.retry")}
            </Button>
          </Alert>
        )}
        {list.length > 0 && (
          <div className={s.tableWrap}>
            <table className={s.table}>
              <thead>
                <tr>
                  <th scope="col">{t("users.username")}</th>
                  <th scope="col">{t("users.fullName")}</th>
                  <th scope="col">{t("users.role")}</th>
                  <th scope="col">{t("users.state")}</th>
                  <th scope="col">{t("users.actions")}</th>
                </tr>
              </thead>
              <tbody>
                {list.map((u) => {
                  const lock = u.isActive ? guard(u) : "";
                  const reasonId = `lock-${u.id}`;
                  return (
                    <tr key={u.id}>
                      <td data-label={t("users.username")}>
                        <bdi dir="ltr">{u.username}</bdi>
                      </td>
                      <td data-label={t("users.fullName")}>
                        <bdi>{u.fullName}</bdi>
                      </td>
                      <td data-label={t("users.role")}>{t(`roles.${u.role}`)}</td>
                      <td data-label={t("users.state")}>
                        <span className={`${s.tag} ${u.isActive ? s.on : s.off}`}>
                          {u.isActive ? t("users.active") : t("users.inactive")}
                        </span>
                      </td>
                      <td>
                        <div className={s.actions}>
                          <Button onClick={() => startEdit(u)}>{t("common.edit")}</Button>
                          <Button
                            disabled={!!lock}
                            loading={toggling === u.id}
                            aria-describedby={lock ? reasonId : undefined}
                            onClick={() => void toggleActive(u)}
                          >
                            {u.isActive ? t("users.deactivate") : t("users.activate")}
                          </Button>
                        </div>
                        {lock && (
                          <span id={reasonId} className={s.reason}>
                            {lock}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
