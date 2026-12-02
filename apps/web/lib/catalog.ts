export type Category = "Convert" | "Organize" | "Edit" | "Secure" | "Read";
export type Tool = {
  slug: string;
  title: string;
  category: Category;
  description: string;
};
const groups: [Category, string, string, string][] = [
  [
    "Convert",
    "image-to-pdf",
    "Image to PDF",
    "Arrange photos and scans into a single document.",
  ],
  [
    "Organize",
    "merge",
    "Merge PDF",
    "Combine documents in the order you choose.",
  ],
  [
    "Organize",
    "split",
    "Split PDF",
    "Save each page as a separate PDF in a ZIP.",
  ],
  [
    "Organize",
    "extract",
    "Extract pages",
    "Build a PDF from selected pages and ranges.",
  ],
  [
    "Organize",
    "remove",
    "Remove pages",
    "Delete selected pages from a document.",
  ],
  ["Organize", "reorder", "Reorder pages", "Set a new sequence for all pages."],
  [
    "Organize",
    "rotate",
    "Rotate pages",
    "Turn selected pages in quarter turns.",
  ],
  ["Organize", "reverse", "Reverse pages", "Reverse the whole document."],
  [
    "Organize",
    "duplicate",
    "Duplicate pages",
    "Repeat selected pages in place.",
  ],
  [
    "Organize",
    "insert",
    "Insert pages",
    "Insert another document after a page.",
  ],
  [
    "Organize",
    "alternate",
    "Alternate merge",
    "Interleave pages from two documents.",
  ],
  [
    "Organize",
    "crop",
    "Crop pages",
    "Inset each page’s visible boundary. Hidden content stays in the file.",
  ],
  [
    "Organize",
    "resize",
    "Resize pages",
    "Scale page content to fit an A4 or Letter sheet.",
  ],
  ["Edit", "text", "Add text", "Place a text overlay at a chosen position."],
  ["Edit", "numbers", "Page numbers", "Number each page in the footer."],
  [
    "Edit",
    "watermark",
    "Text watermark",
    "Stamp a translucent text overlay on selected pages.",
  ],
  [
    "Edit",
    "header",
    "Headers and footers",
    "Add repeating text to page margins.",
  ],
  ["Edit", "shape", "Add shapes", "Place a rectangle on selected pages."],
  ["Edit", "image", "Add an image", "Place a PNG or JPEG on a PDF."],
  [
    "Edit",
    "image-watermark",
    "Image watermark",
    "Add a translucent image to selected pages.",
  ],
  [
    "Edit",
    "signature",
    "Image signature",
    "Place a signature image as a visual mark.",
  ],
  [
    "Secure",
    "metadata",
    "Clear document info",
    "Remove standard Info entries and catalogue XMP.",
  ],
  [
    "Secure",
    "properties",
    "Document properties",
    "Inspect page sizes, rotation and document information.",
  ],
  [
    "Convert",
    "pdf-to-png",
    "PDF to PNG",
    "Render each page as a PNG image in a ZIP.",
  ],
  [
    "Convert",
    "pdf-to-jpg",
    "PDF to JPG",
    "Render each page as a JPEG image in a ZIP.",
  ],
  [
    "Convert",
    "pdf-to-webp",
    "PDF to WebP",
    "Render each page as a WebP image in a ZIP.",
  ],
  [
    "Edit",
    "draw",
    "Draw on PDF",
    "Place a freehand drawing on selected pages.",
  ],
  [
    "Secure",
    "draw-signature",
    "Draw signature",
    "Place a handwritten visual signature on selected pages.",
  ],
  [
    "Edit",
    "highlight",
    "Highlight a region",
    "Add a translucent yellow highlight over a text region.",
  ],
  [
    "Edit",
    "underline",
    "Underline a region",
    "Draw an underline at a chosen text position.",
  ],
  ["Edit", "note", "Add a note", "Attach a text note to a selected page."],
  [
    "Edit",
    "fill",
    "Fill PDF forms",
    "Fill named text boxes and checkboxes in a standard AcroForm.",
  ],
  [
    "Edit",
    "flatten",
    "Flatten PDF",
    "Rebuild visible pages as images, including rendered annotations.",
  ],
  [
    "Secure",
    "redact",
    "Redact a region",
    "Erase a region of selected pages and rebuild the entire PDF from pixels.",
  ],
  [
    "Edit",
    "target-compress",
    "Target-size compression",
    "Downsample pages to an image-only PDF and compare the actual result to your target.",
  ],
  [
    "Organize",
    "batch",
    "Batch processing",
    "Apply the same sequence to multiple PDFs and download a ZIP.",
  ],
  [
    "Organize",
    "workflow",
    "Document workflow",
    "Chain rotation, page numbers, reversal and Info removal.",
  ],
  [
    "Read",
    "reader",
    "PDF reader",
    "Read a document locally with zoom and page navigation.",
  ],
  ["Read", "slideshow", "PDF slideshow", "Present a document page by page."],
  [
    "Convert",
    "txt-to-pdf",
    "Text to PDF",
    "Typeset UTF-8 plain text into a PDF.",
  ],
  [
    "Read",
    "pdf-to-text",
    "PDF to text",
    "Extract the selectable text from each page.",
  ],
  [
    "Convert",
    "pdf-to-markdown",
    "PDF text to Markdown",
    "Export extracted text under per-page Markdown headings.",
  ],
  [
    "Secure",
    "remove-active",
    "Remove active content",
    "Rebuild pages as images and discard scripts, attachments and interactive fields.",
  ],
];
export const tools: Tool[] = groups.map(
  ([category, slug, title, description]) => ({
    category,
    slug,
    title,
    description,
  }),
);
export const findTool = (slug: string) => tools.find((t) => t.slug === slug);
export const categories: Category[] = [
  "Convert",
  "Organize",
  "Edit",
  "Secure",
  "Read",
];
