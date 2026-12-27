"use client";
import { useEffect, useRef, useState } from "react";

export function PDFPreview({ url }: { url: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [num, go] = useState(1),
    [count, pages] = useState(0),
    [error, report] = useState("");
  useEffect(() => {
    let gone = false;
    let task: import("pdfjs-dist").PDFDocumentLoadingTask | undefined;
    const path = "/pdf-viewer/pdf.min.mjs";
    (async () => {
      try {
        const lib: typeof import("pdfjs-dist") = await import(
          /* webpackIgnore: true */ path
        );
        lib.GlobalWorkerOptions.workerSrc = "/pdf-viewer/pdf.worker.min.mjs";
        if (gone) return;
        const bytes = new Uint8Array(await (await fetch(url)).arrayBuffer());
        if (gone) return;
        task = lib.getDocument({ data: bytes, isEvalSupported: false });
        const pdf = await task.promise;
        if (gone) return;
        pages(pdf.numPages);
        const page = await pdf.getPage(num);
        if (gone || !canvas.current) return;
        const view = page.getViewport({ scale: 2.2 });
        const offscreen = document.createElement("canvas");
        offscreen.width = Math.round(view.width);
        offscreen.height = Math.round(view.height);
        await page.render({ canvas: offscreen, viewport: view }).promise;
        if (!gone && canvas.current) {
          const el = canvas.current;
          el.width = offscreen.width;
          el.height = offscreen.height;
          el.getContext("2d")!.drawImage(offscreen, 0, 0);
          el.dataset.loaded = "true";
          el.parentElement?.scrollTo(0, 0);
        }
      } catch {
        if (!gone)
          report(
            "Preview could not load. Use the PDF button to open your copy.",
          );
      }
    })();
    return () => {
      gone = true;
      void task?.destroy().catch(() => {});
    };
  }, [url, num]);
  return (
    <div className="ds-render">
      {error ? (
        <p role="alert">{error}</p>
      ) : (
        <canvas
          ref={canvas}
          role="img"
          aria-label={"Document preview page " + num}
        />
      )}
      {count > 1 && (
        <footer>
          <button disabled={num <= 1} onClick={() => go(num - 1)}>
            Previous
          </button>
          Page {num} of {count}
          <button disabled={num >= count} onClick={() => go(num + 1)}>
            Next
          </button>
        </footer>
      )}
    </div>
  );
}
