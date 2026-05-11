"use client";

import { useEffect, useState } from "react";

export function useReadonlyMode() {
  const [readonly, setReadonly] = useState(false);

  useEffect(() => {
    setReadonly(new URLSearchParams(window.location.search).get("view") === "readonly");
  }, []);

  return readonly;
}
