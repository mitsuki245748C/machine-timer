export function machineCheckInPath(machineId: number | string): string {
  return `/machines/${machineId}/check-in`;
}

// ログインをまたいだ器具リンクを復元する。更新前の Cookie には旧URLが入っている。
export function getCheckInReturnPath(path: string | undefined): string | null {
  if (!path) return null;
  const match =
    /^\/machines\/([^/\\?#]+)\/check-in$/.exec(path) ??
    /^\/m\/([^/\\?#]+)$/.exec(path);
  return match ? machineCheckInPath(match[1]) : null;
}
