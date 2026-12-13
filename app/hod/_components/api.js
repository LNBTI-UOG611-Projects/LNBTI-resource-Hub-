"use client";
import { useCallback, useEffect, useState } from "react";

export async function hodApi(path, body) {
  const response = await fetch(`/api/hod/${path}`, {
    method: body ? "POST" : "GET",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  if (response.status === 401) window.location.href = "/";
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error ?? "Request failed.");
  return data;
}

export function useRequests(view) {
  const [result, setResult] = useState({ view });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let active = true;
    hodApi(`requests?view=${view}`)
      .then((data) => active && setResult({ view, data }))
      .catch((error) => active && setResult({ view, error: error.message }));
    return () => {
      active = false;
    };
  }, [view, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const current = result.view === view ? result : {};
  return { data: current.data, error: current.error, reload };
}
