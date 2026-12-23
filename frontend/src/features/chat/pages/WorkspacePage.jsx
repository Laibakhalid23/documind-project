
import { useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Bot,
  FileText,
  Send,
  Sparkles,
  User,
  AlertCircle,
  LoaderCircle,
} from "lucide-react";

import PdfViewer from "../../pdf-viewer/components/PdfViewer";

import {
  getDocumentFileUrl,
  locateEvidence,
} from "../../documents/services/documentService";

import useDocuments from "../../documents/hooks/useDocuments";
import useAskQuestion from "../hooks/useAskQuestion";


const SUGGESTED_QUESTIONS = [
  "What is this document about?",
  "Summarize the key findings.",
  "What are the main conclusions?",
];


function WorkspacePage() {
  const { documentId } = useParams();

  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [requestError, setRequestError] = useState(null);

  const [currentPage, setCurrentPage] = useState(1);
  const [highlightBoxes, setHighlightBoxes] = useState([]);
  const [highlightError, setHighlightError] = useState("");
  const [isLocatingEvidence, setIsLocatingEvidence] = useState(false);

  const pdfViewerRef = useRef(null);
  const citationRequestIdRef = useRef(0);

  const {
    documents,
    isLoading: isDocumentsLoading,
  } = useDocuments();

  const { askQuestion, isAsking } = useAskQuestion();


  const document = documents.find(
    (item) => item.document_id === documentId
  );

  const pdfFileUrl = getDocumentFileUrl(documentId);


  // --------------------------------------------------
  // Submit Question
  // --------------------------------------------------

  async function handleSubmit(event) {
    event.preventDefault();

    const trimmedQuestion = question.trim();

    if (!trimmedQuestion || isAsking) return;

    const userMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: trimmedQuestion,
    };

    setMessages((previousMessages) => [
      ...previousMessages,
      userMessage,
    ]);

    setQuestion("");
    setRequestError(null);

    try {
      const result = await askQuestion({
        question: trimmedQuestion,
        documentId,
      });

      setMessages((previousMessages) => [
        ...previousMessages,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: result.answer,
          citations: result.citations ?? [],
        },
      ]);

    } catch (error) {
      setRequestError(error.message);
    }
  }


  // --------------------------------------------------
  // Suggested Questions
  // --------------------------------------------------

  function handleSuggestedQuestion(suggestedQuestion) {
    setQuestion(suggestedQuestion);
  }


  // --------------------------------------------------
  // Citation Evidence Navigation
  // --------------------------------------------------

  async function handleCitationClick(citation) {
    const targetPage = Number(citation.page);
    const evidencePassages = citation.highlight_texts;

    // Ignore invalid page numbers.
    if (!Number.isInteger(targetPage) || targetPage < 1) {
      return;
    }

    // Create a unique ID for this citation request.
    // This prevents older API responses from replacing newer highlights.
    const requestId = ++citationRequestIdRef.current;

    // Clear previous highlights and errors.
    setHighlightBoxes([]);
    setHighlightError("");
    setIsLocatingEvidence(true);

    // Navigate to the cited PDF page.
    setCurrentPage(targetPage);

    pdfViewerRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });

    // Validate the evidence passages.
    if (
      !Array.isArray(evidencePassages) ||
      evidencePassages.length === 0 ||
      evidencePassages.some(
        (passage) =>
          typeof passage !== "string" || !passage.trim()
      )
    ) {
      setHighlightError(
        "No valid evidence passages are available for this citation."
      );

      setIsLocatingEvidence(false);
      return;
    }

    try {
      const result = await locateEvidence(
        documentId,
        targetPage,
        evidencePassages
      );

      // Ignore an outdated response.
      if (requestId !== citationRequestIdRef.current) {
        return;
      }

      if (result.found && result.boxes?.length > 0) {
        setHighlightBoxes(result.boxes);
      } else {
        setHighlightError(
          "The cited passages could not be located on this PDF page."
        );
      }

    } catch (error) {

      // Only update the UI if this is still the latest request.
      if (requestId === citationRequestIdRef.current) {
        setHighlightError(
          error.message || "Unable to locate the cited passages."
        );
      }

    } finally {

      // Only the latest request controls the loading state.
      if (requestId === citationRequestIdRef.current) {
        setIsLocatingEvidence(false);
      }
    }
  }


  // --------------------------------------------------
  // PDF Page Change
  // --------------------------------------------------

  function handlePdfPageChange(page) {
    // Invalidate any pending citation request.
    citationRequestIdRef.current += 1;

    setCurrentPage(page);
    setHighlightBoxes([]);
    setHighlightError("");
    setIsLocatingEvidence(false);
  }


  // --------------------------------------------------
  // Render
  // --------------------------------------------------

  return (
    <div className="flex w-full min-w-0 max-w-full flex-col">

      {/* Workspace Header */}
      <header className="mb-5 flex min-w-0 flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

        <div className="flex min-w-0 items-center gap-3">

          <Link
            to="/documents"
            aria-label="Back to documents"
            className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50"
          >
            <ArrowLeft size={19} />
          </Link>

          <div className="min-w-0">

            <p className="text-xs font-medium uppercase tracking-wide text-indigo-600">
              Document workspace
            </p>

            <h1
              className="truncate text-lg font-bold text-slate-900 sm:text-xl"
              title={document?.filename || documentId}
            >
              {isDocumentsLoading
                ? "Loading document..."
                : document?.filename || "Document workspace"}
            </h1>

          </div>
        </div>

        <div className="flex w-fit max-w-full items-center gap-2 self-start rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 sm:self-auto">

          <FileText
            size={15}
            className="shrink-0 text-indigo-600"
          />

          {document
            ? `${document.total_pages} pages`
            : "PDF document"}

        </div>
      </header>


      {/* Responsive Workspace Layout */}
      <div className="grid w-full min-w-0 grid-cols-1 items-stretch gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-5">


        {/* PDF Viewer */}
        <section
          ref={pdfViewerRef}
          className="flex min-h-[350px] min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white xl:min-h-[600px]"
        >

          {document ? (

            <PdfViewer
              fileUrl={pdfFileUrl}
              pageNumber={currentPage}
              onPageChange={handlePdfPageChange}
              highlightBoxes={highlightBoxes}
            />

          ) : (

            <div className="flex flex-1 items-center justify-center bg-slate-50 p-6 text-center">

              <div>

                <FileText
                  size={32}
                  className="mx-auto text-slate-400"
                />

                <h3 className="mt-3 font-semibold text-slate-800">
                  {isDocumentsLoading
                    ? "Loading document..."
                    : "Document not found"}
                </h3>

                <p className="mt-2 text-sm text-slate-500">
                  {isDocumentsLoading
                    ? "Please wait while we load your document."
                    : "This document may have been deleted or is unavailable."}
                </p>

              </div>
            </div>
          )}


          {/* Evidence Location Status */}
          {isLocatingEvidence && (
            <div
              role="status"
              className="flex items-center gap-2 border-t border-indigo-100 bg-indigo-50 px-4 py-2 text-xs text-indigo-700"
            >
              <LoaderCircle
                size={14}
                className="animate-spin"
              />

              Locating cited passages...
            </div>
          )}


          {/* Evidence Location Error */}
          {highlightError && (
            <p
              role="status"
              className="border-t border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-700"
            >
              {highlightError}
            </p>
          )}

        </section>


        {/* Chat Panel */}
        <section className="flex min-h-[500px] min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white xl:min-h-[600px]">


          {/* Chat Header */}
          <div className="flex min-w-0 items-center gap-3 border-b border-slate-200 px-4 py-3">

            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600">
              <Sparkles size={20} />
            </div>

            <div className="min-w-0">

              <h2 className="truncate text-sm font-semibold text-slate-900">
                Chat with your document
              </h2>

              <p className="text-xs text-slate-500">
                Ask questions grounded in your PDF
              </p>

            </div>
          </div>


          {/* Messages */}
          <div
            className="min-h-[300px] flex-1 space-y-5 overflow-y-auto overflow-x-hidden bg-slate-50/60 p-3 sm:p-5"
            aria-live="polite"
          >

            {/* Initial Empty State */}
            {messages.length === 0 && (

              <div className="flex min-h-[300px] flex-col items-center justify-center text-center">

                <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-600">
                  <Bot size={28} />
                </div>

                <h3 className="mt-5 font-semibold text-slate-900">
                  Let's explore your document
                </h3>

                <p className="mt-2 max-w-xs text-sm leading-6 text-slate-500">
                  Ask a question about the document and DocuMind
                  will find relevant information for you.
                </p>

                <div className="mt-6 flex w-full flex-col gap-2">

                  {SUGGESTED_QUESTIONS.map((item) => (

                    <button
                      key={item}
                      type="button"
                      onClick={() => handleSuggestedQuestion(item)}
                      className="break-words rounded-xl border border-slate-200 bg-white px-3 py-3 text-left text-sm text-slate-600 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                    >
                      {item}
                    </button>

                  ))}

                </div>
              </div>
            )}


            {/* Conversation Messages */}
            {messages.map((message) => (

              <div
                key={message.id}
                className={`flex min-w-0 items-start gap-2.5 ${
                  message.role === "user"
                    ? "flex-row-reverse"
                    : "flex-row"
                }`}
              >

                {/* Message Avatar */}
                <div
                  className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${
                    message.role === "user"
                      ? "bg-indigo-600 text-white"
                      : "bg-indigo-100 text-indigo-600"
                  }`}
                >

                  {message.role === "user" ? (
                    <User size={17} />
                  ) : (
                    <Bot size={17} />
                  )}

                </div>


                {/* Message Content */}
                <div
                  className={`min-w-0 max-w-[85%] break-words rounded-2xl px-3 py-3 text-sm leading-6 sm:px-4 ${
                    message.role === "user"
                      ? "rounded-tr-sm bg-indigo-600 text-white"
                      : "rounded-tl-sm border border-slate-200 bg-white text-slate-700"
                  }`}
                >

                  {/* Answer or Question */}
                  <p className="whitespace-pre-wrap break-words">
                    {message.content}
                  </p>


                  {/* Verified Citations */}
                  {message.role === "assistant" &&
                    message.citations?.length > 0 && (

                      <div className="mt-4 border-t border-slate-100 pt-3">

                        <div className="mb-3 flex items-center gap-2">

                          <FileText
                            size={15}
                            className="shrink-0 text-indigo-600"
                          />

                          <p className="text-xs font-semibold text-slate-700">
                            Verified Sources ({message.citations.length})
                          </p>

                        </div>


                        <div className="space-y-2">

                          {message.citations.map((citation, index) => {

                            const page = Number(citation.page);

                            const isValidPage =
                              Number.isInteger(page) && page >= 1;

                            return (

                              <div
                                key={`${citation.chunk_id}-${index}`}
                                className="rounded-lg border border-slate-200 bg-slate-50 p-3"
                              >

                                <p className="break-words text-xs leading-5 text-slate-700">
                                  {citation.claim}
                                </p>

                                <button
                                  type="button"
                                  onClick={() => handleCitationClick(citation)}
                                  disabled={!isValidPage}
                                  className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-white px-3 py-1.5 text-xs font-medium text-indigo-700 transition hover:border-indigo-300 hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-40"
                                >

                                  <FileText size={13} />

                                  View Page {citation.page}

                                </button>

                              </div>
                            );
                          })}

                        </div>
                      </div>
                    )}

                </div>
              </div>
            ))}


            {/* Thinking Indicator */}
            {isAsking && (

              <div className="flex items-center gap-2.5">

                <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-indigo-100 text-indigo-600">
                  <Bot size={17} />
                </div>

                <div className="flex min-w-0 items-center gap-2 rounded-2xl rounded-tl-sm border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500">

                  <LoaderCircle
                    size={16}
                    className="shrink-0 animate-spin"
                  />

                  Analyzing your document...

                </div>
              </div>
            )}


            {/* Request Error */}
            {requestError && (

              <div
                role="alert"
                className="flex min-w-0 items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
              >

                <AlertCircle
                  size={17}
                  className="mt-0.5 shrink-0"
                />

                <p className="min-w-0 break-words">
                  {requestError}
                </p>

              </div>
            )}

          </div>


          {/* Message Composer */}
          <form
            onSubmit={handleSubmit}
            className="min-w-0 border-t border-slate-200 bg-white p-3 sm:p-4"
          >

            <label
              htmlFor="chat-question"
              className="sr-only"
            >
              Ask a question about this document
            </label>

            <div className="flex min-w-0 items-end gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2 transition focus-within:border-indigo-400 focus-within:ring-2 focus-within:ring-indigo-100">

              <textarea
                id="chat-question"
                rows={2}
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                placeholder="Ask anything about this document..."
                disabled={isAsking}
                maxLength={2000}
                className="max-h-32 min-h-12 min-w-0 flex-1 resize-y bg-transparent px-2 py-2 text-sm text-slate-800 outline-none placeholder:text-slate-400 disabled:opacity-60"
              />

              <button
                type="submit"
                disabled={!question.trim() || isAsking}
                aria-label="Send question"
                className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
              >

                {isAsking ? (
                  <LoaderCircle
                    size={18}
                    className="animate-spin"
                  />
                ) : (
                  <Send size={17} />
                )}

              </button>
            </div>

            <p className="mt-2 text-center text-xs text-slate-400">
              DocuMind can make mistakes. Verify important information against the source.
            </p>

          </form>

        </section>

      </div>
    </div>
  );
}

export default WorkspacePage;
