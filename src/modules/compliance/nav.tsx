/**
 * Small adapter that gives the migrated screens the navigation helpers they were written with
 * (Link, NavLink, Navigate, useNavigate, ...) on top of TanStack Router.
 */
import { useEffect, type CSSProperties, type MouseEventHandler, type ReactNode } from "react";
import {
  Link as TLink,
  Outlet,
  useLocation as useTLocation,
  useNavigate as useTNavigate,
  useParams as useTParams,
  useRouter,
} from "@tanstack/react-router";

export { Outlet };

type To = string;
type NavOpts = { replace?: boolean; state?: Record<string, unknown> };

function split(to: To): { to: string; search: Record<string, string> } {
  const [path = "/", qs = ""] = to.split("?");
  return { to: path, search: Object.fromEntries(new URLSearchParams(qs)) };
}

export function useNavigate() {
  const navigate = useTNavigate();
  const router = useRouter();
  return (to: To | number, opts: NavOpts = {}) => {
    if (typeof to === "number") {
      router.history.go(to);
      return;
    }
    const s = split(to);
    void navigate({
      to: s.to as never,
      search: s.search as never,
      replace: opts.replace ?? false,
      ...(opts.state ? { state: opts.state as never } : {}),
    });
  };
}

export function Navigate({ to, replace, state }: { to: To } & NavOpts) {
  const nav = useNavigate();
  useEffect(() => {
    nav(to, { replace: replace ?? false, ...(state ? { state } : {}) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [to]);
  return null;
}

type LinkProps = {
  to: To;
  replace?: boolean;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
  onClick?: MouseEventHandler<HTMLAnchorElement>;
  title?: string;
  "aria-label"?: string;
  target?: string;
};

export function Link({ to, replace, ...rest }: LinkProps) {
  const s = split(to);
  return <TLink to={s.to as never} search={s.search as never} replace={replace ?? false} {...rest} />;
}

export function NavLink({ to, end, className, ...rest }: LinkProps & { end?: boolean }) {
  const s = split(to);
  return (
    <TLink
      to={s.to as never}
      search={s.search as never}
      activeOptions={{ exact: end ?? false }}
      activeProps={{ className: [className, "active"].filter(Boolean).join(" ") }}
      {...(className ? { className } : {})}
      {...rest}
    />
  );
}

export function useLocation() {
  const loc = useTLocation();
  return { pathname: loc.pathname, search: loc.searchStr, hash: loc.hash, state: loc.state as { from?: string } | undefined };
}

export function useParams<T extends Record<string, string> = Record<string, string>>(): Partial<T> {
  return (useTParams as (o: { strict: false }) => unknown)({ strict: false }) as Partial<T>;
}

export function useSearchParams(): [URLSearchParams] {
  const loc = useTLocation();
  return [new URLSearchParams(loc.searchStr)];
}
