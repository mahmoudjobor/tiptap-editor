import { saveAs } from "file-saver";
import {
  Document,
  Packer,
  Paragraph,
  Table,
  TableRow,
  TableCell,
  TextRun,
  HeadingLevel,
  AlignmentType,
  UnderlineType,
  ExternalHyperlink,
  ImageRun,
  TabStopPosition,
  TabStopType,
  BorderStyle,
  WidthType,
  TableAnchorType,
  VerticalAlign,
  ShadingType,
  LevelFormat,
  convertInchesToTwip,
} from "docx";

export async function exportToDocx(editorRef, filename = "document.docx") {
  // Accept either an editorRef (with current.getHTML) or an editor instance (with getHTML)
  let getHTMLFn = null;
  try {
    if (editorRef && editorRef.current && typeof editorRef.current.getHTML === 'function') {
      getHTMLFn = () => editorRef.current.getHTML();
    } else if (editorRef && typeof editorRef.getHTML === 'function') {
      getHTMLFn = () => editorRef.getHTML();
    }
  } catch (e) {
    console.warn('exportToDocx: error accessing editor getHTML', e);
  }

  if (!getHTMLFn) {
    console.error('exportToDocx: editor/getHTML not found. Make sure you pass the editorRef (with current.getHTML) or the editor instance.');
    return;
  }

  const html = (() => { try { return getHTMLFn(); } catch (e) { console.error('exportToDocx: getHTML threw', e); return ''; } })() || "";

  if (!html || html.trim() === "<p></p>" || html.trim() === "") {
    console.warn("No content to export");
    return;
  }

  const tempDiv = document.createElement("div");
  try {
    tempDiv.innerHTML = html;
  } catch (e) {
    console.error('exportToDocx: failed to parse editor HTML', e);
    return;
  }

  const children = [];

  // Function to parse text formatting and create TextRuns
  const parseFormattedText = (element) => {
    const runs = [];

    const processNode = (node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const text = node.textContent;
        if (text && text.trim()) {
          runs.push(
            new TextRun({
              text: text,
              bold: false,
              italics: false,
              underline: undefined,
            })
          );
        }
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        const tagName = node.tagName.toLowerCase();
        const text = node.textContent;

        if (!text || !text.trim()) return;

        let runOptions = {
          text: text,
          bold: false,
          italics: false,
          underline: undefined,
          color: undefined,
          highlight: undefined,
        };

        // Check for formatting
        let currentElement = node;
        let parentElement = node.parentElement;

        // Walk up the tree to collect all formatting
        while (parentElement && parentElement !== tempDiv) {
          const parentTag = parentElement.tagName.toLowerCase();

          if (parentTag === "strong" || parentTag === "b") {
            runOptions.bold = true;
          }
          if (parentTag === "em" || parentTag === "i") {
            runOptions.italics = true;
          }
          if (parentTag === "u") {
            runOptions.underline = { type: UnderlineType.SINGLE };
          }
          if (parentTag === "mark") {
            runOptions.highlight = "yellow";
          }

          parentElement = parentElement.parentElement;
        }

        // Check current element formatting
        if (tagName === "strong" || tagName === "b") {
          runOptions.bold = true;
        }
        if (tagName === "em" || tagName === "i") {
          runOptions.italics = true;
        }
        if (tagName === "u") {
          runOptions.underline = { type: UnderlineType.SINGLE };
        }
        if (tagName === "mark") {
          runOptions.highlight = "yellow";
        }

        // Handle links
        if (tagName === "a" && node.hasAttribute("href")) {
          const href = node.getAttribute("href");
          runs.push(
            new ExternalHyperlink({
              children: [
                new TextRun({
                  ...runOptions,
                  color: "0066CC",
                  underline: { type: UnderlineType.SINGLE },
                }),
              ],
              link: href,
            })
          );
          return;
        }

        // Handle nested formatting
        if (node.children && node.children.length > 0) {
          for (let child of node.children) {
            processNode(child);
          }
        } else {
          runs.push(new TextRun(runOptions));
        }
      }
    };

    if (element.childNodes && element.childNodes.length > 0) {
      element.childNodes.forEach(processNode);
    } else {
      const text = element.textContent || element.innerText || "";
      if (text.trim()) {
        runs.push(new TextRun({ text: text }));
      }
    }

    return runs.length > 0 ? runs : [new TextRun({ text: " " })];
  };

  // Function to determine text alignment
  const getAlignment = (element) => {
    const style = element.getAttribute("style") || "";
    const textAlign = element.getAttribute("data-text-align") || "";

    if (style.includes("text-align: center") || textAlign === "center") {
      return AlignmentType.CENTER;
    } else if (style.includes("text-align: right") || textAlign === "right") {
      return AlignmentType.RIGHT;
    } else if (
      style.includes("text-align: justify") ||
      textAlign === "justify"
    ) {
      return AlignmentType.JUSTIFIED;
    }
    return AlignmentType.LEFT;
  };

  // Helper: fetch image data (data URI or remote URL) and return Uint8Array or null
  const fetchImageData = async (src) => {
    try {
      if (!src) return null;
      if (src.startsWith('data:')) {
        // data:[<mediatype>][;base64],<data>
        const parts = src.split(',');
        if (parts.length < 2) return null;
        const isBase64 = parts[0].includes(';base64');
        const meta = parts[0];
        const dataPart = parts[1];
        // extract mime type
        let mediaType = '';
        try { mediaType = (meta.split(':')[1] || '').split(';')[0]; } catch (e) { mediaType = ''; }
        if (isBase64) {
          // atob
          const binary = atob(dataPart);
          const len = binary.length;
          const bytes = new Uint8Array(len);
          for (let i = 0; i < len; i++) bytes[i] = binary.charCodeAt(i);
          return { data: bytes, contentType: mediaType || 'application/octet-stream', length: bytes.length };
        } else {
          // percent-encoded
          const decoded = decodeURIComponent(dataPart);
          const len = decoded.length;
          const bytes = new Uint8Array(len);
          for (let i = 0; i < len; i++) bytes[i] = decoded.charCodeAt(i);
          return { data: bytes, contentType: mediaType || 'application/octet-stream', length: bytes.length };
        }
      } else {
        // remote URL - try fetch
        const res = await fetch(src);
        if (!res.ok) {
          console.warn('fetchImageData: fetch failed', src, res.status, res.statusText);
          return null;
        }
        const contentType = res.headers.get('content-type') || '';
        const ab = await res.arrayBuffer();
        const bytes = new Uint8Array(ab);
        return { data: bytes, contentType, length: ab.byteLength };
      }
    } catch (e) {
      console.warn('fetchImageData error for', src, e && e.message ? e.message : e);
      return null;
    }
  };

  // Function to convert HTML element to DOCX elements (async to support images)
  const convertElement = async (element) => {
    const tagName = element.tagName?.toLowerCase();
    const textContent = element.textContent?.trim();

    if (
      !textContent &&
      tagName !== "table" &&
      tagName !== "br" &&
      tagName !== "img"
    ) {
      return null;
    }

    const alignment = getAlignment(element);

    switch (tagName) {
      case "h1":
        return new Paragraph({
          children: parseFormattedText(element),
          heading: HeadingLevel.HEADING_1,
          alignment: alignment,
        });
      case "h2":
        return new Paragraph({
          children: parseFormattedText(element),
          heading: HeadingLevel.HEADING_2,
          alignment: alignment,
        });
      case "h3":
        return new Paragraph({
          children: parseFormattedText(element),
          heading: HeadingLevel.HEADING_3,
          alignment: alignment,
        });
      case "h4":
        return new Paragraph({
          children: parseFormattedText(element),
          heading: HeadingLevel.HEADING_4,
          alignment: alignment,
        });
      case "h5":
        return new Paragraph({
          children: parseFormattedText(element),
          heading: HeadingLevel.HEADING_5,
          alignment: alignment,
        });
      case "h6":
        return new Paragraph({
          children: parseFormattedText(element),
          heading: HeadingLevel.HEADING_6,
          alignment: alignment,
        });

      case "p": {
        if (!textContent) return null;
        return new Paragraph({
          children: parseFormattedText(element),
          alignment: alignment,
        });
      }

      case "blockquote": {
        return new Paragraph({
          children: parseFormattedText(element),
          alignment: alignment,
          indent: {
            left: convertInchesToTwip(0.5),
          },
          border: {
            left: {
              color: "CCCCCC",
              space: 1,
              style: BorderStyle.SINGLE,
              size: 4,
            },
          },
        });
      }

      case "ul":
      case "ol": {
        const listItems = [];
        const listElements = element.querySelectorAll("li");

        listElements.forEach((li, index) => {
          if (li.textContent.trim()) {
            listItems.push(
              new Paragraph({
                children: parseFormattedText(li),
                bullet: tagName === "ul" ? { level: 0 } : undefined,
                numbering:
                  tagName === "ol"
                    ? {
                        reference: "default-numbering",
                        level: 0,
                      }
                    : undefined,
                alignment: alignment,
              })
            );
          }
        });
        return listItems;
      }

      case "table": {
        const rows = [];
        const tableRows = element.querySelectorAll("tr");

        tableRows.forEach((tr) => {
          const cells = [];
          const tableCells = tr.querySelectorAll("td, th");

          tableCells.forEach((cell) => {
            const isHeader = cell.tagName.toLowerCase() === "th";
            const cellText = cell.textContent.trim() || " ";

            cells.push(
              new TableCell({
                children: [
                  new Paragraph({
                    children: [
                      new TextRun({
                        text: cellText,
                        bold: isHeader,
                      }),
                    ],
                    alignment: AlignmentType.LEFT,
                  }),
                ],
                verticalAlign: VerticalAlign.CENTER,
                shading: isHeader
                  ? {
                      fill: "F8FAFC",
                      type: ShadingType.SOLID,
                    }
                  : undefined,
                margins: {
                  top: convertInchesToTwip(0.1),
                  bottom: convertInchesToTwip(0.1),
                  left: convertInchesToTwip(0.1),
                  right: convertInchesToTwip(0.1),
                },
              })
            );
          });

          if (cells.length > 0) {
            rows.push(new TableRow({ children: cells }));
          }
        });

        if (rows.length > 0) {
          return new Table({
            rows: rows,
            width: {
              size: 100,
              type: WidthType.PERCENTAGE,
            },
            borders: {
              top: { style: BorderStyle.SINGLE, size: 1, color: "E2E8F0" },
              bottom: { style: BorderStyle.SINGLE, size: 1, color: "E2E8F0" },
              left: { style: BorderStyle.SINGLE, size: 1, color: "E2E8F0" },
              right: { style: BorderStyle.SINGLE, size: 1, color: "E2E8F0" },
              insideHorizontal: {
                style: BorderStyle.SINGLE,
                size: 1,
                color: "E2E8F0",
              },
              insideVertical: {
                style: BorderStyle.SINGLE,
                size: 1,
                color: "E2E8F0",
              },
            },
          });
        }
        return null;
      }

      case "br":
        return new Paragraph({
          children: [new TextRun({ text: "" })],
        });

        case "img": {
          const src = element.getAttribute('src');
          if (!src) return null;
          try {
            const imageInfo = await fetchImageData(src);
            if (!imageInfo || !imageInfo.data) {
              console.warn('exportToDocx: image fetch returned no data for', src);
              // fallback to placeholder text
              return new Paragraph({
                children: [
                  new TextRun({
                    text: `[Image: ${element.getAttribute('alt') || 'Untitled'}]`,
                    italics: true,
                    color: '666666',
                  }),
                ],
              });
            }

            console.log('exportToDocx: fetched image', src, { contentType: imageInfo.contentType, length: imageInfo.length });

            // Determine transformation size if available (width/height attributes or inline style px)
            let width = null;
            let height = null;
            const wAttr = element.getAttribute('width');
            const hAttr = element.getAttribute('height');
            if (wAttr) width = parseInt(wAttr, 10) || null;
            if (hAttr) height = parseInt(hAttr, 10) || null;
            const style = element.getAttribute('style') || '';
            const matchW = style.match(/width:\s*([0-9\.]+)px/);
            const matchH = style.match(/height:\s*([0-9\.]+)px/);
            if (!width && matchW) width = Math.round(parseFloat(matchW[1]));
            if (!height && matchH) height = Math.round(parseFloat(matchH[1]));

            const imageRunOptions = {
              data: imageInfo.data,
              transformation: {},
            };
            if (width) imageRunOptions.transformation.width = width;
            if (height) imageRunOptions.transformation.height = height;

            // If transformation is empty, delete it (ImageRun accepts empty object but fine either way)
            if (!imageRunOptions.transformation || Object.keys(imageRunOptions.transformation).length === 0) delete imageRunOptions.transformation;

            try {
              return new Paragraph({
                children: [new ImageRun(imageRunOptions)],
              });
            } catch (imgErr) {
              console.error('exportToDocx: ImageRun creation failed for', src, imgErr);
              // fallback to placeholder
              return new Paragraph({
                children: [
                  new TextRun({
                    text: `[Image: ${element.getAttribute('alt') || 'Untitled'}]`,
                    italics: true,
                    color: '666666',
                  }),
                ],
              });
            }
          } catch (error) {
            console.warn('Error processing image:', error);
            return new Paragraph({
              children: [
                new TextRun({
                  text: `[Image: ${element.getAttribute('alt') || 'Untitled'}]`,
                  italics: true,
                  color: '666666',
                }),
              ],
            });
          }
        }

      case "div": {
        // Handle page breaks
        if (
          element.hasAttribute("data-type") &&
          element.getAttribute("data-type") === "page-break"
        ) {
          return new Paragraph({
            children: [new TextRun({ text: "" })],
            pageBreakBefore: true,
          });
        }

        // Handle other divs as paragraphs
        if (textContent) {
          return new Paragraph({
            children: parseFormattedText(element),
            alignment: alignment,
          });
        }
        return null;
      }

      default:
        if (textContent) {
          return new Paragraph({
            children: parseFormattedText(element),
            alignment: alignment,
          });
        }
        return null;
    }
  };

  // Process all child elements (async because convertElement may fetch images)
  const processChildren = async (container) => {
    const elements = container.children || container.childNodes;
    for (let element of elements) {
      if (element.nodeType === Node.ELEMENT_NODE) {
        const converted = await convertElement(element);
        if (converted) {
          if (Array.isArray(converted)) {
            children.push(...converted);
          } else {
            children.push(converted);
          }
        }
      }
    }
  };

  await processChildren(tempDiv);

  // If no content was processed, add a default paragraph
  if (children.length === 0) {
    children.push(
      new Paragraph({
        children: [new TextRun({ text: "Document content" })],
      })
    );
  }

  // Create the document
  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: convertInchesToTwip(1), // 1 inch margins
              right: convertInchesToTwip(1),
              bottom: convertInchesToTwip(1),
              left: convertInchesToTwip(1),
            },
            size: {
              width: convertInchesToTwip(8.5), // Letter size
              height: convertInchesToTwip(11),
            },
          },
        },
        children: children,
      },
    ],
    numbering: {
      config: [
        {
          reference: "default-numbering",
          levels: [
            {
              level: 0,
              format: LevelFormat.DECIMAL,
              text: "%1.",
              alignment: AlignmentType.LEFT,
              style: {
                paragraph: {
                  indent: { left: convertInchesToTwip(0.5) },
                },
              },
            },
          ],
        },
      ],
    },
  });

  try {
    const blob = await Packer.toBlob(doc);
    saveAs(blob, filename);
    console.log(`Document exported as: ${filename}`);
  } catch (error) {
    console.error("Error creating DOCX file:", error);
    throw new Error(`Failed to export document: ${error.message}`);
  }
}