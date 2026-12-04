import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import type { SocialPosts } from "../../types";

const URL = "/api/social-posts";

async function post<T>(route: string, body: unknown): Promise<T> {
  const res = await fetch(`${URL}/${route}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error((await res.text()) || `${res.status}`);
  return res.json();
}

/** The snapshots and the plan, read again after every write and when the tab is back in front. */
export function useSocialPosts() {
  const [data, setData] = useState<SocialPosts | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch(URL);
      if (!res.ok) throw new Error((await res.text()) || `${res.status}`);
      setData(await res.json());
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    }
  }, []);

  useEffect(() => {
    load();
    window.addEventListener("focus", load);
    return () => window.removeEventListener("focus", load);
  }, [load]);

  const save = useCallback(
    async (key: string, patch: { drive?: string; blocker?: string; accept?: boolean }) => {
      try {
        await post("plan", { key, ...patch });
        await load();
        return true;
      } catch (err) {
        toast.error(`Couldn't save: ${(err as Error).message}`);
        return false;
      }
    },
    [load],
  );

  const importSheet = useCallback(
    async (file: File) => {
      try {
        const { writer, rows } = await post<{ writer: string; rows: number }>("sheet", { csv: await file.text() });
        await load();
        toast.success(`${writer}'s sheet updated: ${rows} posts`);
      } catch (err) {
        toast.error(`${file.name} wasn't imported. ${(err as Error).message}`);
      }
    },
    [load],
  );

  return { data, error, save, importSheet };
}
