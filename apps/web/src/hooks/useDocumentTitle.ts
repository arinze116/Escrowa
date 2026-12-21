import { useEffect } from "react";

export function useDocumentTitle(title: string): void {
  useEffect(() => {
    const previous = document.title;
    document.title = title ? `${title} · Escrowa` : "Escrowa — payment held safely";
    return () => {
      document.title = previous;
    };
  }, [title]);
}
