
import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Upload,
  FileText,
  X,
  AlertCircle,
  AlertTriangle,
  RefreshCw,
  FileSearch,
  CalendarDays,
  Layers3,
  ArrowUpRight,
  Trash2,
  LoaderCircle,
  ShieldAlert,
} from "lucide-react";

import useDocumentUpload from "../hooks/useDocumentUpload";
import useDocuments from "../hooks/useDocuments";
import useDeleteDocument from "../hooks/useDeleteDocument";
import { validatePdfFile } from "../../../utils/fileValidation";


function formatDate(dateString) {
  const date = new Date(dateString);

  if (Number.isNaN(date.getTime())) {
    return "Unknown date";
  }

  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}


function DocumentsPage() {
  const [searchParams] = useSearchParams();
  const searchTerm = searchParams.get("search")?.trim() || "";

  const [selectedFile, setSelectedFile] = useState(null);
  const [validationError, setValidationError] = useState(null);
  const [documentToDelete, setDocumentToDelete] = useState(null);
  const [deleteSuccessMessage, setDeleteSuccessMessage] = useState(null);

  const dialogRef = useRef(null);
  const cancelButtonRef = useRef(null);

  const {
    uploadDocument,
    isUploading,
    isSuccess,
    isError,
    error,
    data,
    reset,
  } = useDocumentUpload();

  const {
    documents,
    totalDocuments,
    isLoading,
    isError: isDocumentsError,
    error: documentsError,
    refetch,
  } = useDocuments(searchTerm);

  const {
    deleteDocument,
    isDeleting,
    isError: isDeleteError,
    error: deleteError,
    isSuccess: isDeleteSuccess,
    reset: resetDelete,
  } = useDeleteDocument();

  const isDuplicate = error?.status === 409;


  // Close the confirmation dialog after successful deletion.
  useEffect(() => {
    if (isDeleteSuccess && documentToDelete) {
      setDeleteSuccessMessage(
        `"${documentToDelete.filename}" was deleted successfully.`
      );

      setDocumentToDelete(null);
    }
  }, [isDeleteSuccess, documentToDelete]);


  // Keep keyboard interaction accessible while the dialog is open.
  useEffect(() => {
    if (!documentToDelete) return;

    cancelButtonRef.current?.focus();

    function handleKeyDown(event) {
      if (event.key === "Escape" && !isDeleting) {
        setDocumentToDelete(null);
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [documentToDelete, isDeleting]);


  function handleFileChange(event) {
    const file = event.target.files[0];

    if (!file) return;

    reset();
    setValidationError(null);

    const validationMessage = validatePdfFile(file);

    if (validationMessage) {
      setSelectedFile(null);
      setValidationError(validationMessage);
      event.target.value = "";
      return;
    }

    setSelectedFile(file);
  }


  function handleSubmit(event) {
    event.preventDefault();

    if (isUploading) return;

    const validationMessage = validatePdfFile(selectedFile);

    if (validationMessage) {
      setValidationError(validationMessage);
      return;
    }

    setValidationError(null);
    uploadDocument(selectedFile);
  }


  function handleRemoveFile() {
    setSelectedFile(null);
    setValidationError(null);
    reset();

    const input = document.getElementById("pdf-upload");

    if (input) {
      input.value = "";
    }
  }


  function handleOpenDeleteDialog(document) {
    if (isDeleting) return;

    resetDelete();
    setDeleteSuccessMessage(null);
    setDocumentToDelete(document);
  }


  function handleCancelDelete() {
    if (isDeleting) return;

    setDocumentToDelete(null);
  }


  function handleConfirmDelete() {
    if (!documentToDelete || isDeleting) return;

    deleteDocument(documentToDelete.document_id);
  }


  return (
    <div className="mx-auto max-w-7xl space-y-10">

      {/* Page Heading */}
      <section>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-medium text-indigo-600">
              Your workspace
            </p>

            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              My Documents
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Upload, organize and explore your research documents.
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5">
            <FileText size={18} className="text-indigo-600" />

            <span className="text-sm font-semibold text-slate-800">
              {totalDocuments}{" "}
              {totalDocuments === 1 ? "Document" : "Documents"}
            </span>
          </div>
        </div>
      </section>


      {/* Upload Section */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="mb-5">
          <h2 className="text-lg font-semibold text-slate-900">
            Upload a document
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Add a PDF to start asking questions and exploring its contents.
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <label
            htmlFor="pdf-upload"
            className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-5 py-10 text-center transition hover:border-indigo-400 hover:bg-indigo-50/50"
          >
            <div className="mb-4 flex size-12 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600">
              <Upload size={23} />
            </div>

            <span className="font-semibold text-slate-800">
              Click to select a PDF
            </span>

            <span className="mt-2 text-sm text-slate-500">
              PDF files only · Maximum 20 MB
            </span>

            <input
              id="pdf-upload"
              type="file"
              accept=".pdf,application/pdf"
              onChange={handleFileChange}
              className="hidden"
              disabled={isUploading}
            />
          </label>


          {/* Selected File */}
          {selectedFile && (
            <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                  <FileText size={20} />
                </div>

                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-800">
                    {selectedFile.name}
                  </p>

                  <p className="text-xs text-slate-500">
                    {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleRemoveFile}
                disabled={isUploading}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed"
                aria-label="Remove selected file"
              >
                <X size={19} />
              </button>
            </div>
          )}


          {/* Validation Error */}
          {validationError && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
            >
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              <p>{validationError}</p>
            </div>
          )}


          {/* Duplicate Warning */}
          {isError && isDuplicate && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800"
            >
              <AlertTriangle size={19} className="mt-0.5 shrink-0" />

              <div>
                <p className="font-semibold">
                  Duplicate document detected
                </p>

                <p className="mt-1">
                  {error.message}
                </p>

                <p className="mt-1">
                  This PDF is already in your document library.
                </p>
              </div>
            </div>
          )}


          {/* Other Upload Errors */}
          {isError && !isDuplicate && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
            >
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              <p>Upload failed: {error.message}</p>
            </div>
          )}


          {/* Upload Success */}
          {isSuccess && (
            <div
              role="status"
              className="mt-4 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700"
            >
              <p className="font-semibold">
                PDF uploaded successfully!
              </p>

              <p className="mt-1">
                {data.filename}
              </p>

              <p className="mt-1">
                {data.total_pages} pages · {data.stored_chunks} chunks processed
              </p>
            </div>
          )}


          {/* Upload Button */}
          <button
            type="submit"
            disabled={!selectedFile || isUploading}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300 sm:w-auto"
          >
            {isUploading ? (
              <>
                <RefreshCw size={18} className="animate-spin" />
                Processing PDF...
              </>
            ) : (
              <>
                <Upload size={18} />
                Upload Document
              </>
            )}
          </button>
        </form>
      </section>


      {/* Document Library */}
      <section>
        <div className="mb-5">
          <h2 className="text-xl font-bold text-slate-900">
            Your Library
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            {searchTerm
              ? `Showing documents matching "${searchTerm}".`
              : "Access and continue working with your uploaded documents."}
          </p>
        </div>


        {/* Delete Success */}
        {deleteSuccessMessage && (
          <div
            role="status"
            className="mb-5 flex items-start gap-2 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700"
          >
            <FileText size={18} className="mt-0.5 shrink-0" />
            <p>{deleteSuccessMessage}</p>

            <button
              type="button"
              onClick={() => setDeleteSuccessMessage(null)}
              className="ml-auto rounded-md p-1 text-green-700 transition hover:bg-green-100"
              aria-label="Dismiss deletion success message"
            >
              <X size={16} />
            </button>
          </div>
        )}


        {/* Loading State */}
        {isLoading && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="animate-pulse rounded-xl border border-slate-200 bg-white p-5"
              >
                <div className="size-11 rounded-lg bg-slate-200" />
                <div className="mt-5 h-4 w-3/4 rounded bg-slate-200" />
                <div className="mt-3 h-3 w-1/2 rounded bg-slate-100" />
                <div className="mt-6 h-3 w-full rounded bg-slate-100" />
              </div>
            ))}
          </div>
        )}


        {/* Library Error */}
        {isDocumentsError && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 p-5"
          >
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 shrink-0 text-red-600" />

              <div>
                <p className="font-semibold text-red-800">
                  Unable to load your documents
                </p>

                <p className="mt-1 text-sm text-red-700">
                  {documentsError?.message || "Something went wrong."}
                </p>

                <button
                  type="button"
                  onClick={() => refetch()}
                  className="mt-3 text-sm font-semibold text-red-800 underline"
                >
                  Try again
                </button>
              </div>
            </div>
          </div>
        )}


        {/* Empty Library */}
        {!isLoading &&
          !isDocumentsError &&
          !searchTerm &&
          documents.length === 0 && (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center">
              <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                <FileSearch size={27} />
              </div>

              <h3 className="mt-5 text-lg font-semibold text-slate-900">
                Your library is empty
              </h3>

              <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
                Upload your first PDF to start building your research workspace.
              </p>
            </div>
          )}


        {/* No Search Results */}
        {!isLoading &&
          !isDocumentsError &&
          searchTerm &&
          documents.length === 0 && (
            <div className="rounded-xl border border-slate-200 bg-white px-5 py-12 text-center">
              <FileSearch size={25} className="mx-auto text-slate-400" />

              <h3 className="mt-3 font-semibold text-slate-800">
                No documents found
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                No filenames matched "{searchTerm}". Try another search term.
              </p>
            </div>
          )}


        {/* Document Cards */}
        {!isLoading &&
          !isDocumentsError &&
          documents.length > 0 && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {documents.map((document) => (
                <article
                  key={document.document_id}
                  className="group flex flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                      <FileText size={22} />
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700">
                        Processed
                      </span>

                      <button
                        type="button"
                        onClick={() => handleOpenDeleteDialog(document)}
                        disabled={isDeleting}
                        aria-label={`Delete ${document.filename}`}
                        title="Delete document"
                        className="flex size-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-300 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </div>

                  <h3
                    className="mt-5 truncate font-semibold text-slate-900"
                    title={document.filename}
                  >
                    {document.filename}
                  </h3>

                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
                    <span className="flex items-center gap-1.5">
                      <CalendarDays size={14} />
                      {formatDate(document.uploaded_at)}
                    </span>

                    <span className="flex items-center gap-1.5">
                      <Layers3 size={14} />
                      {document.total_pages} pages
                    </span>
                  </div>

                  <div className="mt-3 text-xs text-slate-500">
                    {document.total_chunks} searchable chunks
                  </div>

                  <div className="mt-5 border-t border-slate-100 pt-4">
                    <Link
                      to={`/workspace/${document.document_id}`}
                      className="flex items-center justify-between text-sm font-semibold text-indigo-600 transition group-hover:text-indigo-700"
                    >
                      Open workspace
                      <ArrowUpRight size={17} />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
      </section>


      {/* Delete Confirmation Dialog */}
      {documentToDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget &&
              !isDeleting
            ) {
              handleCancelDelete();
            }
          }}
        >
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-dialog-title"
            aria-describedby="delete-dialog-description"
            className="my-auto w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            <div className="p-5 sm:p-6">
              <div className="flex size-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
                <ShieldAlert size={25} />
              </div>

              <h2
                id="delete-dialog-title"
                className="mt-5 text-lg font-bold text-slate-900"
              >
                Delete this document?
              </h2>

              <p
                id="delete-dialog-description"
                className="mt-2 text-sm leading-6 text-slate-500"
              >
                Are you sure you want to permanently delete this document?
                Its original PDF and searchable indexed data will also be removed.
              </p>

              <div className="mt-4 flex min-w-0 items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-white text-indigo-600">
                  <FileText size={20} />
                </div>

                <p
                  className="min-w-0 break-all text-sm font-semibold text-slate-800"
                  title={documentToDelete.filename}
                >
                  {documentToDelete.filename}
                </p>
              </div>

              <div className="mt-4 flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-800">
                <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                <p>
                  This action cannot be undone. You will need to upload
                  the PDF again if you want to use it later.
                </p>
              </div>


              {/* Delete Error */}
              {isDeleteError && (
                <div
                  role="alert"
                  className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                >
                  <AlertCircle size={17} className="mt-0.5 shrink-0" />
                  <p className="min-w-0 break-words">
                    {deleteError?.message ||
                      "The document could not be deleted. Please try again."}
                  </p>
                </div>
              )}
            </div>


            {/* Dialog Actions */}
            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 bg-slate-50/70 p-5 sm:flex-row sm:justify-end sm:px-6">
              <button
                ref={cancelButtonRef}
                type="button"
                onClick={handleCancelDelete}
                disabled={isDeleting}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-300 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-red-300"
              >
                {isDeleting ? (
                  <>
                    <LoaderCircle size={17} className="animate-spin" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 size={17} />
                    Delete permanently
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default DocumentsPage;
