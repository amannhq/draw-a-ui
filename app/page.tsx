"use client";

import dynamic from "next/dynamic";
import "@tldraw/tldraw/tldraw.css";
import { useEditor } from "@tldraw/tldraw";
import { getSvgAsImage } from "@/lib/getSvgAsImage";
import { blobToBase64 } from "@/lib/blobToBase64";
import { extractHtml } from "@/lib/extractHtml";
import React, { useEffect, useState } from "react";
import ReactDOM from "react-dom";
import { PreviewModal } from "@/components/PreviewModal";

const Tldraw = dynamic(async () => (await import("@tldraw/tldraw")).Tldraw, {
  ssr: false,
});

export default function Home() {
  const [html, setHtml] = useState<null | string>(null);

  useEffect(() => {
    const listener = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setHtml(null);
      }
    };
    window.addEventListener("keydown", listener);

    return () => {
      window.removeEventListener("keydown", listener);
    };
  });

  return (
    <>
      <div className={`w-screen h-screen`}>
        <Tldraw persistenceKey="tldraw">
          <ExportButton setHtml={setHtml} />
        </Tldraw>
      </div>
      {html &&
        ReactDOM.createPortal(
          <div
            className="fixed top-0 left-0 right-0 bottom-0 flex justify-center items-center"
            style={{ zIndex: 2000, backgroundColor: "rgba(0,0,0,0.5)" }}
            onClick={() => setHtml(null)}
          >
            <PreviewModal html={html} setHtml={setHtml} />
          </div>,
          document.body
        )}
    </>
  );
}

function ExportButton({ setHtml }: { setHtml: (html: string) => void }) {
  const editor = useEditor();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<null | string>(null);
  // A tailwind styled button that is pinned to the bottom right of the screen
  return (
    <>
      {error && (
        <div
          role="alert"
          className="fixed bottom-16 right-4 max-w-sm bg-red-100 text-red-800 py-2 px-4 rounded"
          style={{ zIndex: 1000 }}
        >
          {error}
        </div>
      )}
      <button
        onClick={async (e) => {
          setLoading(true);
          setError(null);
          try {
            e.preventDefault();
            const svg = await editor.getSvg(
              Array.from(editor.currentPageShapeIds)
            );
            if (!svg) {
              return;
            }
            const png = await getSvgAsImage(svg, {
              type: "png",
              quality: 1,
              scale: 1,
            });
            const dataUrl = await blobToBase64(png!);
            const resp = await fetch("/api/toHtml", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({ image: dataUrl }),
            });

            const json = await resp.json().catch(() => null);

            if (!resp.ok || json?.error) {
              const detail = json?.error?.message ?? json?.error;
              setError(
                typeof detail === "string"
                  ? detail
                  : `Request failed with status ${resp.status}.`,
              );
              return;
            }

            const html = extractHtml(json?.choices?.[0]?.message?.content);
            if (!html) {
              setError(
                "The model reply did not contain a complete HTML document. Please try again.",
              );
              return;
            }
            setHtml(html);
          } catch (err) {
            setError(
              err instanceof Error ? err.message : "Something went wrong.",
            );
          } finally {
            setLoading(false);
          }
        }}
        className="fixed bottom-4 right-4 bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded ="
        style={{ zIndex: 1000 }}
        disabled={loading}
      >
        {loading ? (
          <div className="flex justify-center items-center ">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
          </div>
        ) : (
          "Make Real"
        )}
      </button>
    </>
  );
}
