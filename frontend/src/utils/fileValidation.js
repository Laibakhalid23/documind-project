
const MAX_PDF_SIZE = 20 * 1024 * 1024; // 20 MB

const PDF_MIME_TYPES = [
  "application/pdf",
  "application/x-pdf",
];

export function validatePdfFile(file) {
  if (!file) {
    return "Please select a PDF file.";
  }

  if (!(file instanceof File)) {
    return "Invalid file selected.";
  }

  if (file.size === 0) {
    return "The selected file is empty.";
  }

  if (file.size > MAX_PDF_SIZE) {
    return "PDF must be 20 MB or smaller.";
  }

  const extension = file.name
    .split(".")
    .pop()
    .toLowerCase();

  if (extension !== "pdf") {
    return "Only PDF files are allowed.";
  }

  if (
    file.type &&
    !PDF_MIME_TYPES.includes(file.type)
  ) {
    return "The selected file does not appear to be a valid PDF.";
  }

  return null;
}
