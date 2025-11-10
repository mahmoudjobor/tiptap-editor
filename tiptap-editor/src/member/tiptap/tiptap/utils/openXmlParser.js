// Enhanced OpenXML Parser with superior font detection and preservation
import PizZip from "pizzip";
import { DOMParser } from "xmldom";
import { XMLParser } from "fast-xml-parser";
import { fontLoader } from "./fontLoader";

export class EnhancedOpenXMLParser {
  constructor() {
    this.zip = null;
    this.styles = new Map();
    this.numbering = new Map();
    this.relationships = new Map();
    this.images = new Map();
    this.fonts = new Map();
    this.documentFonts = new Set();
    this.loadedFonts = new Set();
    this.xmlParser = new XMLParser({
      ignoreAttributes: false,
      attributeNamePrefix: "@_",
      parseAttributeValue: true,
      trimValues: true,
    });
    // Add counters for imported tables and figures
    this.tableCounter = 0;
    this.figureCounter = 0;
    this.importedTables = [];
    this.importedFigures = [];
  }

  async parseDocx(file) {
    try {
      console.log("🔧 Starting enhanced OpenXML parsing for:", file.name);

      const arrayBuffer = await file.arrayBuffer();
      this.zip = new PizZip(arrayBuffer);

      // Extract all document structure including fonts
      await this.extractDocumentStructure();

      const documentXml = this.zip.file("word/document.xml")?.asText();
      if (!documentXml) {
        throw new Error("Invalid DOCX: No document.xml found");
      }

      // Convert document to HTML first (don't wait for fonts)
      const html = await this.convertDocumentToHtml(documentXml);

      // Load fonts asynchronously in the background (don't await)
      this.loadAllDocumentFonts()
        .then(() => {
          console.log("✅ Font loading completed in background");
          console.log(
            `📚 Loaded ${this.documentFonts.size} unique fonts:`,
            Array.from(this.documentFonts)
          );
        })
        .catch((error) => {
          console.warn("⚠️ Background font loading failed:", error);
        });

      console.log("✅ Enhanced OpenXML parsing completed successfully");
      console.log(
        `📊 Imported ${this.importedTables.length} tables and ${this.importedFigures.length} figures`
      );

      return {
        html: html,
        importedTables: this.importedTables,
        importedFigures: this.importedFigures,
      };
    } catch (error) {
      console.error("❌ Enhanced OpenXML parsing failed:", error);
      throw new Error(`Enhanced OpenXML parsing failed: ${error.message}`);
    }
  }

  async extractDocumentStructure() {
    // Parse font table first to get all font definitions
    const fontTableXml = this.zip.file("word/fontTable.xml")?.asText();
    if (fontTableXml) {
      await this.parseFonts(fontTableXml);
    }

    const stylesXml = this.zip.file("word/styles.xml")?.asText();
    if (stylesXml) {
      this.parseStyles(stylesXml);
    }

    const numberingXml = this.zip.file("word/numbering.xml")?.asText();
    if (numberingXml) {
      this.parseNumbering(numberingXml);
    }

    const relsXml = this.zip.file("word/_rels/document.xml.rels")?.asText();
    if (relsXml) {
      this.parseRelationships(relsXml);
    }

    await this.extractImages();
  }

  async parseFonts(fontTableXml) {
    try {
      console.log("📝 Parsing font table...");
      const parser = new DOMParser();
      const doc = parser.parseFromString(fontTableXml, "text/xml");
      const fonts = doc.getElementsByTagName("w:font");

      for (let i = 0; i < fonts.length; i++) {
        const font = fonts[i];
        const name = font.getAttribute("w:name");

        if (name) {
          const fontInfo = {
            name: name,
            panose: font
              .getElementsByTagName("w:panose1")[0]
              ?.getAttribute("w:val"),
            charset: font
              .getElementsByTagName("w:charset")[0]
              ?.getAttribute("w:val"),
            family: font
              .getElementsByTagName("w:family")[0]
              ?.getAttribute("w:val"),
            pitch: font
              .getElementsByTagName("w:pitch")[0]
              ?.getAttribute("w:val"),
          };

          this.fonts.set(name, fontInfo);
          this.documentFonts.add(name);

          console.log(`🔤 Found font in table: ${name}`, fontInfo);
        }
      }
    } catch (error) {
      console.warn("Warning: Could not parse font table:", error);
    }
  }

  async loadAllDocumentFonts() {
    if (this.documentFonts.size === 0) {
      console.log("📚 No document fonts to load");
      return;
    }

    console.log(
      `📚 Loading ${this.documentFonts.size} document fonts in background...`
    );

    // Process fonts in smaller batches to avoid overwhelming the browser
    const fontArray = Array.from(this.documentFonts);
    const batchSize = 3; // Load 3 fonts at a time

    for (let i = 0; i < fontArray.length; i += batchSize) {
      const batch = fontArray.slice(i, i + batchSize);

      const fontLoadPromises = batch.map(async (fontName) => {
        try {
          // Add a short delay between font loads to prevent network congestion
          await new Promise((resolve) =>
            setTimeout(resolve, Math.random() * 100)
          );

          // Try to load the font, but don't let failures affect the original font name
          const loadedFont = await fontLoader.ensureFontAvailable(fontName);
          fontLoader.addDocumentFont(loadedFont);
          return loadedFont;
        } catch (error) {
          console.warn(
            `⚠️ Failed to load document font: ${fontName}`,
            error.message
          );
          // Return the original font name, not a fallback
          return fontName;
        }
      });

      // Wait for this batch to complete before starting the next
      await Promise.allSettled(fontLoadPromises);
    }

    console.log(
      `✅ Font loading complete. Document fonts:`,
      Array.from(this.documentFonts)
    );
  }

  parseStyles(stylesXml) {
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(stylesXml, "text/xml");
      const styles = doc.getElementsByTagName("w:style");

      for (let i = 0; i < styles.length; i++) {
        const style = styles[i];
        const styleId = style.getAttribute("w:styleId");

        if (styleId) {
          const styleData = this.parseStyleElement(style);
          this.styles.set(styleId, styleData);

          // Extract fonts from styles
          if (styleData.formatting && styleData.formatting.fontFamily) {
            this.documentFonts.add(styleData.formatting.fontFamily);
          }
        }
      }
    } catch (error) {
      console.warn("Warning: Could not parse styles.xml:", error);
    }
  }

  parseStyleElement(styleElement) {
    const style = {
      type: styleElement.getAttribute("w:type"),
      name: "",
      basedOn: "",
      formatting: {},
      isDefault: styleElement.getAttribute("w:default") === "1",
    };

    const nameElement = styleElement.getElementsByTagName("w:name")[0];
    if (nameElement) {
      style.name = nameElement.getAttribute("w:val");
    }

    const basedOnElement = styleElement.getElementsByTagName("w:basedOn")[0];
    if (basedOnElement) {
      style.basedOn = basedOnElement.getAttribute("w:val");
    }

    // Parse run properties
    const rPr = styleElement.getElementsByTagName("w:rPr")[0];
    if (rPr) {
      style.formatting = {
        ...style.formatting,
        ...this.parseRunProperties(rPr),
      };
    }

    // Parse paragraph properties
    const pPr = styleElement.getElementsByTagName("w:pPr")[0];
    if (pPr) {
      style.formatting = {
        ...style.formatting,
        ...this.parseParagraphProperties(pPr),
      };
    }

    return style;
  }

  parseRunProperties(rPr) {
    const formatting = {};

    // ENHANCED font family parsing with priority and fallback
    const fontElement = rPr.getElementsByTagName("w:rFonts")[0];
    if (fontElement) {
      // Priority: ascii -> hAnsi -> cs -> eastAsia
      const ascii = fontElement.getAttribute("w:ascii");
      const hAnsi = fontElement.getAttribute("w:hAnsi");
      const cs = fontElement.getAttribute("w:cs");
      const eastAsia = fontElement.getAttribute("w:eastAsia");

      console.log("🔤 Font element found:", { ascii, hAnsi, cs, eastAsia });

      const primaryFont = ascii || hAnsi || cs || eastAsia;

      if (primaryFont) {
        const cleanFontName = fontLoader.cleanFontName(primaryFont);
        formatting.fontFamily = cleanFontName;
        this.documentFonts.add(cleanFontName);

        console.log(
          `🔤 Font detected in run: ${primaryFont} -> ${cleanFontName}`
        );
      } else {
        console.log("⚠️ Font element found but no font attributes detected");
      }
    } else {
      console.log("⚠️ No w:rFonts element found in run properties");
    }

    // Font size with proper conversion
    const sizeElement = rPr.getElementsByTagName("w:sz")[0];
    const sizeCsElement = rPr.getElementsByTagName("w:szCs")[0];
    if (sizeElement || sizeCsElement) {
      const sizeVal = sizeElement ? sizeElement.getAttribute("w:val") : null;
      const sizeCsVal = sizeCsElement
        ? sizeCsElement.getAttribute("w:val")
        : null;
      const size = parseInt(sizeVal || sizeCsVal) / 2;

      if (size && size > 0) {
        formatting.fontSize = `${size}pt`;
      }
    }

    // ENHANCED Bold detection with proper boolean handling
    const boldElement = rPr.getElementsByTagName("w:b")[0];
    if (boldElement) {
      const boldVal = boldElement.getAttribute("w:val");
      // If no val attribute, presence of element means bold=true
      // If val exists: '1', 'true', 'on' = bold, '0', 'false', 'off' = not bold
      if (
        !boldVal ||
        boldVal === "1" ||
        boldVal === "true" ||
        boldVal === "on"
      ) {
        formatting.fontWeight = "bold";
        formatting.isBold = true;
      }
    }

    // Italic
    const italicElement = rPr.getElementsByTagName("w:i")[0];
    if (italicElement) {
      const italicVal = italicElement.getAttribute("w:val");
      if (
        !italicVal ||
        italicVal === "1" ||
        italicVal === "true" ||
        italicVal === "on"
      ) {
        formatting.fontStyle = "italic";
        formatting.isItalic = true;
      }
    }

    // Underline
    const underlineElement = rPr.getElementsByTagName("w:u")[0];
    if (underlineElement) {
      const underlineType = underlineElement.getAttribute("w:val");
      if (underlineType && underlineType !== "none") {
        formatting.textDecoration = "underline";
        formatting.isUnderline = true;
      }
    }

    // Color
    const colorElement = rPr.getElementsByTagName("w:color")[0];
    if (colorElement) {
      const color = colorElement.getAttribute("w:val");
      if (color && color !== "auto" && color !== "000000") {
        formatting.color = `#${color}`;
      }
    }

    // Highlight/Background
    const highlightElement = rPr.getElementsByTagName("w:highlight")[0];
    const shadingElement = rPr.getElementsByTagName("w:shd")[0];
    if (highlightElement) {
      const highlight = highlightElement.getAttribute("w:val");
      if (highlight && highlight !== "none") {
        formatting.backgroundColor = this.getHighlightColor(highlight);
      }
    } else if (shadingElement) {
      const fill = shadingElement.getAttribute("w:fill");
      if (fill && fill !== "auto" && fill !== "ffffff") {
        formatting.backgroundColor = `#${fill}`;
      }
    }

    return formatting;
  }

  parseParagraphProperties(pPr) {
    const formatting = {};

    // Text alignment
    const alignElement = pPr.getElementsByTagName("w:jc")[0];
    if (alignElement) {
      const align = alignElement.getAttribute("w:val");
      formatting.textAlign = this.convertAlignment(align);
    }

    // Spacing
    const spacingElement = pPr.getElementsByTagName("w:spacing")[0];
    if (spacingElement) {
      const before = spacingElement.getAttribute("w:before");
      const after = spacingElement.getAttribute("w:after");
      const line = spacingElement.getAttribute("w:line");
      const lineRule = spacingElement.getAttribute("w:lineRule");

      if (before) {
        formatting.marginTop = `${parseInt(before) / 20}pt`;
      }
      if (after) {
        formatting.marginBottom = `${parseInt(after) / 20}pt`;
      }
      if (line && lineRule) {
        if (lineRule === "auto") {
          formatting.lineHeight = (parseInt(line) / 240).toFixed(2);
        } else if (lineRule === "exact") {
          formatting.lineHeight = `${parseInt(line) / 20}pt`;
        }
      }
    }

    // Indentation
    const indentElement = pPr.getElementsByTagName("w:ind")[0];
    if (indentElement) {
      const left = indentElement.getAttribute("w:left");
      const right = indentElement.getAttribute("w:right");
      const firstLine = indentElement.getAttribute("w:firstLine");
      const hanging = indentElement.getAttribute("w:hanging");

      if (left) {
        formatting.marginLeft = `${parseInt(left) / 20}pt`;
      }
      if (right) {
        formatting.marginRight = `${parseInt(right) / 20}pt`;
      }
      if (firstLine) {
        formatting.textIndent = `${parseInt(firstLine) / 20}pt`;
      } else if (hanging) {
        formatting.textIndent = `-${parseInt(hanging) / 20}pt`;
        const currentLeft = formatting.marginLeft
          ? parseFloat(formatting.marginLeft)
          : 0;
        const hangingValue = parseInt(hanging) / 20;
        formatting.marginLeft = `${currentLeft + hangingValue}pt`;
      }
    }

    return formatting;
  }

  parseNumbering(numberingXml) {
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(numberingXml, "text/xml");

      const abstractNums = doc.getElementsByTagName("w:abstractNum");
      for (let i = 0; i < abstractNums.length; i++) {
        const abstractNum = abstractNums[i];
        const abstractNumId = abstractNum.getAttribute("w:abstractNumId");
        this.numbering.set(
          `abstract_${abstractNumId}`,
          this.parseAbstractNumbering(abstractNum)
        );
      }

      const nums = doc.getElementsByTagName("w:num");
      for (let i = 0; i < nums.length; i++) {
        const num = nums[i];
        const numId = num.getAttribute("w:numId");
        const abstractNumIdRef = num.getElementsByTagName("w:abstractNumId")[0];
        if (abstractNumIdRef) {
          const abstractNumId = abstractNumIdRef.getAttribute("w:val");
          this.numbering.set(
            numId,
            this.numbering.get(`abstract_${abstractNumId}`)
          );
        }
      }
    } catch (error) {
      console.warn("Warning: Could not parse numbering.xml:", error);
    }
  }

  parseAbstractNumbering(abstractNum) {
    const levels = new Map();
    const levelElements = abstractNum.getElementsByTagName("w:lvl");

    for (let i = 0; i < levelElements.length; i++) {
      const level = levelElements[i];
      const ilvl = level.getAttribute("w:ilvl");

      const levelInfo = {
        level: parseInt(ilvl),
        format: "bullet",
        text: "•",
      };

      const numFmt = level.getElementsByTagName("w:numFmt")[0];
      if (numFmt) {
        levelInfo.format = numFmt.getAttribute("w:val");
      }

      const lvlText = level.getElementsByTagName("w:lvlText")[0];
      if (lvlText) {
        levelInfo.text = lvlText.getAttribute("w:val");
      }

      levels.set(parseInt(ilvl), levelInfo);
    }

    return levels;
  }

  parseRelationships(relsXml) {
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(relsXml, "text/xml");
      const relationships = doc.getElementsByTagName("Relationship");

      for (let i = 0; i < relationships.length; i++) {
        const rel = relationships[i];
        const id = rel.getAttribute("Id");
        const type = rel.getAttribute("Type");
        const target = rel.getAttribute("Target");
        this.relationships.set(id, { type, target });
      }
    } catch (error) {
      console.warn("Warning: Could not parse relationships:", error);
    }
  }

  async extractImages() {
    try {
      const mediaFolder = this.zip.folder("word/media");
      if (!mediaFolder) return;

      const files = mediaFolder.file(/.+/);
      for (const file of files) {
        const filename = file.name.replace("word/media/", "");
        const blob = file.asUint8Array();
        const base64 = this.uint8ArrayToBase64(blob);
        const mimeType = this.getMimeType(filename);

        this.images.set(filename, {
          src: `data:${mimeType};base64,${base64}`,
          filename,
          size: blob.length,
        });
      }
    } catch (error) {
      console.warn("Warning: Could not extract images:", error);
    }
  }

  async convertDocumentToHtml(documentXml) {
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(documentXml, "text/xml");
      const body = doc.getElementsByTagName("w:body")[0];

      if (!body) {
        throw new Error("No document body found");
      }

      let html = "";
      const children = body.childNodes;

      for (let i = 0; i < children.length; i++) {
        const child = children[i];
        if (child.nodeType !== 1) continue;

        const processed = this.processElement(child);

        if (processed.trim().startsWith("<li")) {
          const matchType = processed.match(/data-list-type="(ul|ol)"/);
          const listType = matchType ? matchType[1] : "ul";

          let listHtml = `<${listType}>`;
          listHtml += processed;

          let j = i + 1;
          for (; j < children.length; j++) {
            const sib = children[j];
            if (sib.nodeType !== 1) break;
            const sibProcessed = this.processElement(sib);
            if (!sibProcessed.trim().startsWith("<li")) break;
            listHtml += sibProcessed;
          }

          listHtml += `</${listType}>`;
          html += listHtml;
          i = j - 1;
        } else {
          html += processed;
        }
      }

      return html;
    } catch (error) {
      console.error("Error converting document to HTML:", error);
      throw error;
    }
  }

  processElement(element) {
    const tagName = element.tagName;

    switch (tagName) {
      case "w:p":
        return this.processParagraph(element);
      case "w:tbl":
        return this.processTable(element);
      case "w:sectPr":
        return "";
      default:
        return "";
    }
  }

  processParagraph(pElement) {
    const pPr = pElement.getElementsByTagName("w:pPr")[0];
    let formatting = {};
    let listInfo = null;

    // Parse direct paragraph formatting
    if (pPr) {
      formatting = this.parseParagraphProperties(pPr);

      // Get style-based formatting
      const pStyleElement = pPr.getElementsByTagName("w:pStyle")[0];
      if (pStyleElement) {
        const pStyleId = pStyleElement.getAttribute("w:val");
        const namedStyle = this.styles.get(pStyleId);
        if (namedStyle && namedStyle.formatting) {
          // Merge style formatting first, then override with direct formatting
          formatting = { ...namedStyle.formatting, ...formatting };
        }
      }

      // Check for list information
      const numPr = pPr.getElementsByTagName("w:numPr")[0];
      if (numPr) {
        const numId = numPr
          .getElementsByTagName("w:numId")[0]
          ?.getAttribute("w:val");
        const ilvl =
          numPr.getElementsByTagName("w:ilvl")[0]?.getAttribute("w:val") || "0";

        if (numId && this.numbering.has(numId)) {
          const numberingDef = this.numbering.get(numId);
          listInfo = {
            numId,
            level: parseInt(ilvl),
            def: numberingDef.get(parseInt(ilvl)),
          };
        }
      }
    }

    // Enhanced heading detection
    let tagName = "p";
    const pStyleElement = pPr ? pPr.getElementsByTagName("w:pStyle")[0] : null;
    const pStyleId = pStyleElement ? pStyleElement.getAttribute("w:val") : null;

    if (pStyleId) {
      const namedStyle = this.styles.get(pStyleId);
      const styleName =
        namedStyle && namedStyle.name ? namedStyle.name.toLowerCase() : "";
      const styleId = pStyleId.toLowerCase();

      let headingMatch = null;

      if (styleName) {
        headingMatch =
          (styleName.match(/^title$/i) && [null, "1"]) ||
          (styleName.match(/^subtitle$/i) && [null, "2"]) ||
          styleName.match(/heading\s*([1-6])/i) ||
          styleName.match(/^h([1-6])$/i);
      }

      if (!headingMatch && styleId) {
        headingMatch =
          styleId.match(/^heading([1-6])/i) ||
          styleId.match(/^h([1-6])/i) ||
          (styleId.match(/^title$/i) && [null, "1"]);
      }

      if (headingMatch && headingMatch[1]) {
        const headingLevel = Math.min(
          Math.max(parseInt(headingMatch[1]), 1),
          6
        );
        tagName = `h${headingLevel}`;
      }
    }

    // Process content with enhanced font and bold detection
    let content = "";
    const runs = pElement.getElementsByTagName("w:r");
    let paragraphHasBold = false;
    let paragraphFonts = new Set();

    // First pass: detect paragraph-level formatting
    for (let i = 0; i < runs.length; i++) {
      const rPr = runs[i].getElementsByTagName("w:rPr")[0];
      if (rPr) {
        const runFormatting = this.parseRunProperties(rPr);
        if (runFormatting.fontWeight === "bold" || runFormatting.isBold) {
          paragraphHasBold = true;
        }
        if (runFormatting.fontFamily) {
          paragraphFonts.add(runFormatting.fontFamily);
        }
      }
    }

    // Second pass: generate content
    for (let i = 0; i < runs.length; i++) {
      content += this.processRun(runs[i]);
    }

    const drawings = pElement.getElementsByTagName("w:drawing");
    for (let i = 0; i < drawings.length; i++) {
      content += this.processDrawing(drawings[i]);
    }

    // Handle list items
    if (listInfo && listInfo.def) {
      const listTypeAttr = listInfo.def.format === "bullet" ? "ul" : "ol";
      const levelAttr = listInfo.level || 0;

      const style = this.formatToCSS(formatting);
      return `<li data-list-type="${listTypeAttr}" data-numbering-level="${levelAttr}" style="${style}">${content}</li>`;
    }

    if (!content.trim()) {
      content = "&nbsp;";
    }

    // Build comprehensive attributes
    const dataAttrs = [];
    const inlineStyles = [];

    // Style information
    if (pStyleId) {
      dataAttrs.push(`data-style-id="${pStyleId}"`);
      const namedStyle = this.styles.get(pStyleId);
      if (namedStyle && namedStyle.name) {
        dataAttrs.push(`data-style-name="${namedStyle.name}"`);
      }
    }

    // Text alignment - always include
    if (formatting.textAlign) {
      inlineStyles.push(`text-align: ${formatting.textAlign}`);
      dataAttrs.push(`data-text-align="${formatting.textAlign}"`);
    } else {
      inlineStyles.push(`text-align: left`);
      dataAttrs.push(`data-text-align="left"`);
    }

    // Font information with enhanced detection
    if (formatting.fontFamily) {
      const cleanFont = fontLoader.cleanFontName(formatting.fontFamily);
      inlineStyles.push(`font-family: ${cleanFont}`);
      dataAttrs.push(`data-font-family="${cleanFont}"`);
      console.log(`Setting paragraph font: ${cleanFont}`);
    } else if (paragraphFonts.size > 0) {
      // Use the first detected font from runs
      const firstFont = Array.from(paragraphFonts)[0];
      const cleanFont = fontLoader.cleanFontName(firstFont);
      inlineStyles.push(`font-family: ${cleanFont}`);
      dataAttrs.push(`data-font-family="${cleanFont}"`);
      console.log(`Setting paragraph font from runs: ${cleanFont}`);
    }

    if (formatting.fontSize) {
      inlineStyles.push(`font-size: ${formatting.fontSize}`);
      dataAttrs.push(`data-font-size="${formatting.fontSize}"`);
    }

    // Enhanced bold handling for headings and paragraphs
    if (
      formatting.fontWeight === "bold" ||
      formatting.isBold ||
      paragraphHasBold
    ) {
      inlineStyles.push(`font-weight: bold`);
      dataAttrs.push(`data-is-bold="true"`);
    }

    if (formatting.fontStyle === "italic" || formatting.isItalic) {
      inlineStyles.push(`font-style: italic`);
      dataAttrs.push(`data-is-italic="true"`);
    }

    if (formatting.lineHeight) {
      inlineStyles.push(`line-height: ${formatting.lineHeight}`);
      dataAttrs.push(`data-line-height="${formatting.lineHeight}"`);
    }

    if (formatting.marginTop) {
      inlineStyles.push(`margin-top: ${formatting.marginTop}`);
      dataAttrs.push(`data-spacing-before="${formatting.marginTop}"`);
    }

    if (formatting.marginBottom) {
      inlineStyles.push(`margin-bottom: ${formatting.marginBottom}`);
      dataAttrs.push(`data-spacing-after="${formatting.marginBottom}"`);
    }

    if (formatting.marginLeft) {
      inlineStyles.push(`margin-left: ${formatting.marginLeft}`);
      dataAttrs.push(`data-indent-left="${formatting.marginLeft}"`);
    }

    if (formatting.marginRight) {
      inlineStyles.push(`margin-right: ${formatting.marginRight}`);
      dataAttrs.push(`data-indent-right="${formatting.marginRight}"`);
    }

    if (formatting.textIndent) {
      inlineStyles.push(`text-indent: ${formatting.textIndent}`);
    }

    // Ensure headings are bold when content is bold
    if (
      tagName.startsWith("h") &&
      (paragraphHasBold || formatting.fontWeight === "bold")
    ) {
      if (!inlineStyles.some((s) => s.startsWith("font-weight"))) {
        inlineStyles.push("font-weight: bold");
      }
      dataAttrs.push('data-heading-bold="true"');
    }

    const styleAttr =
      inlineStyles.length > 0 ? ` style="${inlineStyles.join("; ")}"` : "";
    const dataAttrString =
      dataAttrs.length > 0 ? ` ${dataAttrs.join(" ")}` : "";

    return `<${tagName}${styleAttr}${dataAttrString}>${content}</${tagName}>`;
  }

  processRun(runElement) {
    const rPr = runElement.getElementsByTagName("w:rPr")[0];
    let formatting = {};

    if (rPr) {
      formatting = this.parseRunProperties(rPr);
    }

    let content = "";
    const textElements = runElement.getElementsByTagName("w:t");

    for (let i = 0; i < textElements.length; i++) {
      content += textElements[i].textContent || "";
    }

    // Handle breaks
    const breaks = runElement.getElementsByTagName("w:br");
    for (let i = 0; i < breaks.length; i++) {
      content += "<br>";
    }

    // Handle tabs
    const tabs = runElement.getElementsByTagName("w:tab");
    for (let i = 0; i < tabs.length; i++) {
      content += "&nbsp;&nbsp;&nbsp;&nbsp;";
    }

    // Enhanced span wrapping with comprehensive data attributes
    if (Object.keys(formatting).length > 0) {
      const inlineStyles = [];
      const dataAttrs = [];

      if (formatting.fontFamily) {
        const cleanFont = fontLoader.cleanFontName(formatting.fontFamily);
        // Register font with loader for background loading, but use original name in CSS
        fontLoader.addDocumentFont(cleanFont);
        inlineStyles.push(`font-family: ${cleanFont}`);
        dataAttrs.push(`data-font-family="${cleanFont}"`);
      }

      if (formatting.fontSize) {
        inlineStyles.push(`font-size: ${formatting.fontSize}`);
        dataAttrs.push(`data-font-size="${formatting.fontSize}"`);
      }

      if (formatting.fontWeight === "bold" || formatting.isBold) {
        inlineStyles.push(`font-weight: bold`);
        dataAttrs.push(`data-is-bold="true"`);
        dataAttrs.push(`data-bold="true"`); // Additional attribute for detection
      }

      if (formatting.fontStyle === "italic" || formatting.isItalic) {
        inlineStyles.push(`font-style: italic`);
        dataAttrs.push(`data-is-italic="true"`);
      }

      if (formatting.textDecoration === "underline" || formatting.isUnderline) {
        inlineStyles.push(`text-decoration: underline`);
        dataAttrs.push(`data-is-underline="true"`);
      }

      if (formatting.color) {
        inlineStyles.push(`color: ${formatting.color}`);
        dataAttrs.push(`data-color="${formatting.color}"`);
      }

      if (formatting.backgroundColor) {
        inlineStyles.push(`background-color: ${formatting.backgroundColor}`);
        dataAttrs.push(`data-highlight="${formatting.backgroundColor}"`);
      }

      const styleAttr =
        inlineStyles.length > 0 ? ` style="${inlineStyles.join("; ")}"` : "";
      const dataAttrString =
        dataAttrs.length > 0 ? ` ${dataAttrs.join(" ")}` : "";

      // Linkify content inside formatted spans
      const linkified = this.linkifyRunContent(runElement, content);

      return `<span${styleAttr}${dataAttrString}>${linkified}</span>`;
    }

    // Unformatted text: also linkify
    return this.linkifyRunContent(runElement, content);
  }

  // Convert plain http/https/www URLs into clickable <a> anchors.
  // If the run is inside a w:hyperlink element, prefer the relationship target.
  linkifyRunContent(runElement, content) {
    if (!content || typeof content !== "string") return content;

    // First: check if run is inside a w:hyperlink node and use relationships mapping
    let node = runElement;
    while (node) {
      if (node.tagName === "w:hyperlink") {
        // r:id or id attribute may be present depending on parser
        const relId =
          node.getAttribute &&
          (node.getAttribute("r:id") ||
            node.getAttribute("id") ||
            node.getAttribute("rid"));
        if (relId && this.relationships && this.relationships.has(relId)) {
          let href = this.relationships.get(relId).target || "";
          // Normalize relative targets
          if (href.startsWith("../")) href = href.replace(/^\.\.\//, "");
          if (!/^https?:\/\//i.test(href) && !href.startsWith("mailto:")) {
            // If target looks like a host (www.example...), ensure protocol
            if (href.startsWith("www.")) href = "http://" + href;
          }
          return `<a href="${href}" target="_blank" rel="noopener noreferrer">${content}</a>`;
        }
        break; // if hyperlink node found but no rel mapping, don't fallthrough to regex
      }
      node = node.parentNode;
    }

    // Regex linkification for plain text: http(s) and www.
    const urlRegex = /(?:(?:https?:\/\/)|(?:www\.))[^\s<>()]+/gi;

    // Avoid double-wrapping if content already contains an <a> tag
    if (/<a\s+/i.test(content)) return content;

    return content.replace(urlRegex, (match) => {
      let href = match;
      if (href.startsWith("www.")) href = "http://" + href;
      return `<a href="${href}" target="_blank" rel="noopener noreferrer">${match}</a>`;
    });
  }

  processDrawing(drawingElement) {
    try {
      const blips = drawingElement.getElementsByTagName("a:blip");
      if (blips.length === 0) return "";

      const blip = blips[0];
      const embedId = blip.getAttribute("r:embed");

      if (!embedId || !this.relationships.has(embedId)) return "";

      const relationship = this.relationships.get(embedId);
      const imagePath = relationship.target.replace("../", "");
      const filename = imagePath.split("/").pop();

      if (!this.images.has(filename)) return "";

      const image = this.images.get(filename);

      // Generate unique figure ID
      this.figureCounter++;
      const figureId = `imported-figure-${this.figureCounter}`;

      // Look for figure caption in surrounding paragraphs
      let captionText = this.findFigureCaption(drawingElement);

      let widthPx = null;
      let heightPx = null;

      const extents = drawingElement.getElementsByTagName("wp:extent")[0];
      if (extents) {
        const cx = extents.getAttribute("cx");
        const cy = extents.getAttribute("cy");
        if (cx) widthPx = Math.round(parseInt(cx) / 9525);
        if (cy) heightPx = Math.round(parseInt(cy) / 9525);
      }

      if (widthPx === null || heightPx === null) {
        const aExt = drawingElement.getElementsByTagName("a:ext")[0];
        if (aExt) {
          const w = aExt.getAttribute("cx") || aExt.getAttribute("w");
          const h = aExt.getAttribute("cy") || aExt.getAttribute("h");
          if (w && !widthPx) widthPx = Math.round(parseInt(w) / 9525);
          if (h && !heightPx) heightPx = Math.round(parseInt(h) / 9525);
        }
      }

      const styles = [];
      if (widthPx) styles.push(`width: ${widthPx}px`);
      if (heightPx) styles.push(`height: ${heightPx}px`);
      styles.push("max-width: none");
      styles.push("display: inline-block");
      styles.push("vertical-align: baseline");

      const styleAttr = styles.join("; ");
      const widthAttr = widthPx ? ` width="${widthPx}"` : "";
      const heightAttr = heightPx ? ` height="${heightPx}"` : "";

      const dataAttrs = [];
      if (widthPx) dataAttrs.push(`data-docx-width="${widthPx}px"`);
      if (heightPx) dataAttrs.push(`data-docx-height="${heightPx}px"`);
      dataAttrs.push(`data-filename="${filename}"`);
      dataAttrs.push(`data-figure-id="${figureId}"`);
      dataAttrs.push(`data-imported="true"`);
      if (image.size) dataAttrs.push(`data-original-size="${image.size}"`);

      // Create figure container with caption input (matches manual insertion structure)
      const figureHtml = `
        <div class="figure-container" data-figure-id="${figureId}">
          <img src="${image.src}" alt="Figure ${
        this.figureCounter
      }" style="${styleAttr}" ${dataAttrs.join(" ")}${widthAttr}${heightAttr} />
          <div class="figure-caption-container" contenteditable="false" style="margin-top: 8px; margin-bottom: 16px; pointer-events: none;">
            <input 
              type="text" 
              class="figure-caption-input" 
              data-figure-id="${figureId}" 
              data-figure-input="${figureId}"
              placeholder="Enter figure caption..." 
              value="${captionText}" 
              style="
                width: 100%; 
                border: none; 
                outline: none; 
                background: transparent; 
                font-family: 'Times New Roman', serif; 
                font-size: 11pt; 
                text-align: center; 
                font-weight: bold; 
                padding: 4px 0; 
                pointer-events: auto;
              "
            />
          </div>
        </div>`;

      // Store imported figure data
      const figureData = {
        figureid: figureId,
        id: figureId,
        title:
          captionText || `Figure ${this.figureCounter}: [Enter caption here]`,
        src: image.src,
        alt: `Figure ${this.figureCounter}`,
        width: widthPx ? `${widthPx}px` : "auto",
        height: heightPx ? `${heightPx}px` : "auto",
        position: this.figureCounter - 1,
        figureOrder: this.figureCounter,
        sectionId: null, // Will be set when editor processes this
        sectionTitle: "",
        isImported: true,
      };

      this.importedFigures.push(figureData);

      console.log(
        `🖼️ Processed imported figure ${this.figureCounter} with caption:`,
        captionText
      );

      return figureHtml;
    } catch (error) {
      console.warn("Error processing image:", error);
      return "";
    }
  }

  processTable(tableElement) {
    // Generate unique table ID
    this.tableCounter++;
    const tableId = `imported-table-${this.tableCounter}`;

    // Look for table caption in previous or next sibling paragraphs
    let captionText = this.findTableCaption(tableElement);

    // Build table content
    let tableHtml = `<table data-table-id="${tableId}" data-imported="true" style="border-collapse: collapse; width: 100%;">`;

    const rows = tableElement.getElementsByTagName("w:tr");
    for (let i = 0; i < rows.length; i++) {
      tableHtml += "<tr>";

      const cells = rows[i].getElementsByTagName("w:tc");
      for (let j = 0; j < cells.length; j++) {
        const cell = cells[j];
        let cellContent = "";

        const paragraphs = cell.getElementsByTagName("w:p");
        for (let k = 0; k < paragraphs.length; k++) {
          cellContent += this.processParagraph(paragraphs[k]);
        }

        const tagName = i === 0 ? "th" : "td";
        tableHtml += `<${tagName} style="border: 1pt solid #000; padding: 4pt 8pt; vertical-align: top;">${cellContent}</${tagName}>`;
      }

      tableHtml += "</tr>";
    }

    tableHtml += "</table>";

    // Create caption container (matches the structure from manual table insertion)
    let captionHtml = `
      <div class="table-caption-container" contenteditable="false" style="margin-top: 8px; margin-bottom: 16px; pointer-events: none;">
        <input 
          type="text" 
          class="table-caption-input" 
          data-table-id="${tableId}" 
          data-table-input="${tableId}"
          placeholder="Enter table caption..." 
          value="${captionText}" 
          style="
            width: 100%; 
            border: none; 
            outline: none; 
            background: transparent; 
            font-family: 'Times New Roman', serif; 
            font-size: 11pt; 
            text-align: center; 
            font-weight: bold; 
            padding: 4px 0; 
            pointer-events: auto;
          "
        />
      </div>`;

    // Store imported table data
    const tableData = {
      id: tableId,
      title: captionText || `Table ${this.tableCounter}: [Enter caption here]`,
      content: tableHtml,
      position: this.tableCounter - 1,
      tableOrder: this.tableCounter,
      sectionId: null, // Will be set when editor processes this
      sectionTitle: "",
      isImported: true,
    };

    this.importedTables.push(tableData);

    console.log(
      `📊 Processed imported table ${this.tableCounter} with caption:`,
      captionText
    );

    return tableHtml + captionHtml;
  }

  findTableCaption(tableElement) {
    // Look for table caption in surrounding paragraphs
    let captionText = "";

    // Check previous sibling for table caption style
    let prevSibling = tableElement.previousElementSibling;
    if (prevSibling && prevSibling.tagName === "w:p") {
      const captionCandidate = this.extractCaptionFromParagraph(prevSibling);
      if (captionCandidate) {
        captionText = captionCandidate;
      }
    }

    // Check next sibling if no caption found in previous
    if (!captionText) {
      let nextSibling = tableElement.nextElementSibling;
      if (nextSibling && nextSibling.tagName === "w:p") {
        const captionCandidate = this.extractCaptionFromParagraph(nextSibling);
        if (captionCandidate) {
          captionText = captionCandidate;
        }
      }
    }

    return captionText;
  }

  extractCaptionFromParagraph(paragraphElement) {
    // Check if paragraph has caption-like style
    const pPr = paragraphElement.getElementsByTagName("w:pPr")[0];
    if (pPr) {
      const pStyleElement = pPr.getElementsByTagName("w:pStyle")[0];
      const pStyleId = pStyleElement
        ? pStyleElement.getAttribute("w:val")
        : null;

      // Common caption style IDs in DOCX files
      const captionStyles = [
        "Caption",
        "TableCaption",
        "caption",
        "table-caption",
        "FigureCaption",
        "figure-caption",
      ];

      if (
        pStyleId &&
        captionStyles.some((style) =>
          pStyleId.toLowerCase().includes(style.toLowerCase())
        )
      ) {
        return this.extractTextFromParagraph(paragraphElement);
      }
    }

    // Also check text content for caption-like patterns
    const text = this.extractTextFromParagraph(paragraphElement);
    if (text && this.looksLikeCaption(text)) {
      return text;
    }

    return null;
  }

  extractTextFromParagraph(paragraphElement) {
    let text = "";
    const runs = paragraphElement.getElementsByTagName("w:r");
    for (let i = 0; i < runs.length; i++) {
      const textElements = runs[i].getElementsByTagName("w:t");
      for (let j = 0; j < textElements.length; j++) {
        text += textElements[j].textContent || "";
      }
    }
    return text.trim();
  }

  looksLikeCaption(text) {
    // Check if text looks like a table or figure caption
    const captionPatterns = [
      /^Table\s+\d+/i,
      /^Figure\s+\d+/i,
      /^Tab\.\s+\d+/i,
      /^Fig\.\s+\d+/i,
      /^Tabla\s+\d+/i,
      /^Figura\s+\d+/i,
    ];

    return (
      captionPatterns.some((pattern) => pattern.test(text)) ||
      (text.length < 200 && text.includes(":"))
    );
  }

  findFigureCaption(drawingElement) {
    // Look for figure caption in surrounding paragraphs
    let captionText = "";

    // Navigate up to find the parent paragraph containing the drawing
    let parentParagraph = drawingElement.parentNode;
    while (parentParagraph && parentParagraph.tagName !== "w:p") {
      parentParagraph = parentParagraph.parentNode;
    }

    if (parentParagraph) {
      // Check next sibling paragraph for caption
      let nextSibling = parentParagraph.nextElementSibling;
      if (nextSibling && nextSibling.tagName === "w:p") {
        const captionCandidate = this.extractCaptionFromParagraph(nextSibling);
        if (captionCandidate) {
          captionText = captionCandidate;
        }
      }

      // Check previous sibling if no caption found in next
      if (!captionText) {
        let prevSibling = parentParagraph.previousElementSibling;
        if (prevSibling && prevSibling.tagName === "w:p") {
          const captionCandidate =
            this.extractCaptionFromParagraph(prevSibling);
          if (captionCandidate) {
            captionText = captionCandidate;
          }
        }
      }
    }

    return captionText;
  }

  formatToCSS(formatting) {
    const styles = [];

    for (const [property, value] of Object.entries(formatting)) {
      if (value) {
        const cssProperty = this.camelToKebab(property);
        styles.push(`${cssProperty}: ${value}`);
      }
    }

    return styles.join("; ");
  }

  camelToKebab(str) {
    return str.replace(/([a-z0-9]|(?=[A-Z]))([A-Z])/g, "$1-$2").toLowerCase();
  }

  convertAlignment(align) {
    const alignments = {
      left: "left",
      center: "center",
      centre: "center",
      right: "right",
      both: "justify",
      justify: "justify",
      distribute: "justify",
      mediumKashida: "justify",
      highKashida: "justify",
      lowKashida: "justify",
      thaiDistribute: "justify",
      start: "left",
      end: "right",
    };

    return alignments[align] || "left";
  }

  getHighlightColor(highlight) {
    const colors = {
      yellow: "#ffff00",
      green: "#00ff00",
      cyan: "#00ffff",
      magenta: "#ff00ff",
      blue: "#0000ff",
      red: "#ff0000",
      darkBlue: "#000080",
      darkCyan: "#008080",
      darkGreen: "#008000",
      darkMagenta: "#800080",
      darkRed: "#800000",
      darkYellow: "#808000",
      darkGray: "#808080",
      lightGray: "#c0c0c0",
      black: "#000000",
    };

    return colors[highlight] || "#ffff00";
  }

  getMimeType(filename) {
    const ext = filename.split(".").pop().toLowerCase();
    const mimeTypes = {
      png: "image/png",
      jpg: "image/jpeg",
      jpeg: "image/jpeg",
      gif: "image/gif",
      bmp: "image/bmp",
      svg: "image/svg+xml",
      webp: "image/webp",
    };

    return mimeTypes[ext] || "image/png";
  }

  uint8ArrayToBase64(uint8Array) {
    let binary = "";
    const len = uint8Array.byteLength;
    for (let i = 0; i < len; i++) {
      binary += String.fromCharCode(uint8Array[i]);
    }
    return btoa(binary);
  }
}

// Export functions
export const importDocxWithEnhancedOpenXML = async (file) => {
  const parser = new EnhancedOpenXMLParser();
  return await parser.parseDocx(file);
};

export default importDocxWithEnhancedOpenXML;
