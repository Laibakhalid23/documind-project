
import { useEffect, useMemo, useRef, useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";

import {
  ChevronLeft,
  ChevronRight,
  FileText,
  ZoomIn,
  ZoomOut,
} from "lucide-react";

import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";

import { getAccessToken } from "../../../services/api/apiClient";

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/legacy/build/pdf.worker.min.mjs",
  import.meta.url
).toString();

function PdfViewer({
  fileUrl,
  pageNumber,
  onPageChange,
  highlightBoxes = [],
}) {
  const containerRef = useRef(null);

  const [containerWidth, setContainerWidth] = useState(0);
  const [numPages, setNumPages] = useState(null);
  const [scale, setScale] = useState(1);
  const [error, setError] = useState("");

  // Attach JWT token to the PDF request.
  const accessToken = getAccessToken();

  const pdfFile = useMemo(
    () => ({
      url: fileUrl,
      httpHeaders: accessToken
        ? {
            Authorization: `Bearer ${accessToken}`,
          }
        : {},
    }),
    [fileUrl, accessToken]
  );

  // Observe PDF container width.
  useEffect(() => {
    const container = containerRef.current;

    if (!container) return;

    const resizeObserver = new ResizeObserver((entries) => {
      setContainerWidth(entries[0].contentRect.width);
    });

    resizeObserver.observe(container);

    return () => resizeObserver.disconnect();
  }, []);

  // PDF loading success.
  function handleLoadSuccess(pdf) {
    console.log("PDF loaded successfully:", pdf.numPages);

    setNumPages(pdf.numPages);
    setError("");

    if (pageNumber > pdf.numPages || pageNumber < 1) {
      onPageChange(1);
    }
  }

  // PDF loading error.
  function handleLoadError(error) {
    console.error("PDF LOAD ERROR:", error);

    setNumPages(null);
    setError(
      error.message || "Unable to load this PDF. Please try again."
    );
  }

  // PDF source error.
  function handleSourceError(error) {
    console.error("PDF SOURCE ERROR:", error);
  }

  // Zoom controls.
  function handleZoomIn() {
    setScale((current) => Math.min(current + 0.1, 2));
  }

  function handleZoomOut() {
    setScale((current) => Math.max(current - 0.1, 0.6));
  }

  // Responsive page width.
  const basePageWidth = Math.max(
    0,
    Math.min(containerWidth - 32, 900)
  );

  const pageWidth = Math.round(basePageWidth * scale);

  return (
    <div className="flex h-full min-w-0 flex-col overflow-hidden rounded-xl bg-white">

      {/* PDF Header */}
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <FileText
            size={18}
            className="shrink-0 text-indigo-600"
          />

          <h2 className="truncate text-sm font-semibold text-slate-800">
            PDF Preview
          </h2>
        </div>

        {numPages !== null && (
          <span className="shrink-0 text-xs text-slate-500">
            Page {pageNumber} of {numPages}
          </span>
        )}
      </div>

      {/* PDF Content */}
      <div
        ref={containerRef}
        className="min-h-[300px] flex-1 overflow-auto bg-slate-100 p-4"
      >
        <div className="flex min-w-0 justify-center">
          {error ? (
            <p className="text-sm text-red-600">
              {error}
            </p>
          ) : (
            <Document
              key={fileUrl}
              file={pdfFile}
              onLoadSuccess={handleLoadSuccess}
              onLoadError={handleLoadError}
              onSourceError={handleSourceError}
              loading={
                <p className="py-8 text-sm text-slate-500">
                  Loading PDF...
                </p>
              }
              error={
                <p className="py-8 text-sm text-red-600">
                  Unable to display this PDF.
                </p>
              }
            >
              {pageWidth > 0 && (
                <div className="relative inline-block">
                  <Page
                    pageNumber={pageNumber}
                    width={pageWidth}
                    renderTextLayer
                    renderAnnotationLayer
                  />

                  {/* Evidence Highlight Overlays */}
                  {highlightBoxes.map((box, index) => {
                    const isValidBox = [
                      box.x,
                      box.y,
                      box.width,
                      box.height,
                    ].every(
                      (value) =>
                        typeof value === "number" &&
                        Number.isFinite(value)
                    );

                    if (!isValidBox) return null;

                    return (
                      <div
                        key={`${pageNumber}-${box.passage_index ?? "passage"}-${index}`}
                        aria-hidden="true"
                        className="pointer-events-none absolute rounded-sm border-2 border-amber-500 bg-amber-300/40"
                        style={{
                          left: `${box.x * 100}%`,
                          top: `${box.y * 100}%`,
                          width: `${box.width * 100}%`,
                          height: `${box.height * 100}%`,
                        }}
                      />
                    );
                  })}
                </div>
              )}
            </Document>
          )}
        </div>
      </div>

      {/* PDF Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-3 py-3 sm:px-4">

        {/* Page Navigation */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!numPages || pageNumber <= 1}
            onClick={() => onPageChange(pageNumber - 1)}
            aria-label="Previous page"
            className="flex items-center gap-1 rounded-lg border border-slate-300 px-2 py-2 text-xs text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 sm:px-3 sm:text-sm"
          >
            <ChevronLeft size={16} />
            Previous
          </button>

          <button
            type="button"
            disabled={!numPages || pageNumber >= numPages}
            onClick={() => onPageChange(pageNumber + 1)}
            aria-label="Next page"
            className="flex items-center gap-1 rounded-lg border border-slate-300 px-2 py-2 text-xs text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 sm:px-3 sm:text-sm"
          >
            Next
            <ChevronRight size={16} />
          </button>
        </div>

        {/* Zoom Controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleZoomOut}
            disabled={scale <= 0.6}
            aria-label="Zoom out"
            title="Zoom out"
            className="flex size-9 items-center justify-center rounded-lg border border-slate-300 text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ZoomOut size={17} />
          </button>

          <span className="w-12 text-center text-xs font-medium text-slate-600">
            {Math.round(scale * 100)}%
          </span>

          <button
            type="button"
            onClick={handleZoomIn}
            disabled={scale >= 2}
            aria-label="Zoom in"
            title="Zoom in"
            className="flex size-9 items-center justify-center rounded-lg border border-slate-300 text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ZoomIn size={17} />
          </button>
        </div>
      </div>
    </div>
  );
}

export default PdfViewer;
