
"use client";

import { useCallback, useEffect, useState } from "react";

export async function api(path, body) {
  const response = await fetch(`/api/registrar/${path}`, {
    method: body ? "POST" : "GET",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });

  if (response.status === 401) window.location.href = "/";

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error ?? "Request failed.");
  }

  return data;
}

export function useApi(path, { refreshInterval = 0 } = {}) {
  const [result, setResult] = useState({ path });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let active = true;

    async function load() {
      if (document.visibilityState === "hidden") return;

      try {
        const data = await api(path);

        if (active) {
          setResult({ path, data });
        }
      } catch (error) {
        if (active) {
          setResult({ path, error: error.message });
        }
      }
    }

    load();

    let interval;

    if (refreshInterval > 0) {
      interval = setInterval(load, refreshInterval);

      document.addEventListener("visibilitychange", load);
    }

    return () => {
      active = false;
      clearInterval(interval);
      document.removeEventListener("visibilitychange", load);
    };
  }, [path, version, refreshInterval]);

  const reload = useCallback(() => {
    setVersion((v) => v + 1);
  }, []);

  const current = result.path === path ? result : {};

  return {
    data: current.data,
    error: current.error,
    reload,
  };
}
