// docx4jsUtils.js - Professional DOCX Import with Superior Styling Preservation
// Based on docx4js library for direct XML access and perfect formatting preservation

import docx4js from 'docx4js';
import { Buffer } from 'buffer';

// Polyfill Buffer for browser environment
if (typeof window !== 'undefined') {
  window.Buffer = Buffer;
}

/**
 * Import DOCX file using docx4js with superior styling preservation
 * @param {File} file - The DOCX file to import
 * @returns {Promise<string>} - HTML content with preserved formatting
 */
export const importDocxWithDocx4js = async (file) => {
  try {
    console.log('🚀 Starting DOCX4JS import with superior styling preservation...');
    console.log('📄 File details:', {
      name: file.name,
      size: file.size,
      type: file.type,
      lastModified: new Date(file.lastModified)
    });

    // Enhanced validation
    if (!file) {
      throw new Error('No file provided for import');
    }

    const fileName = file.name.toLowerCase();
    if (!fileName.endsWith('.docx') && !fileName.endsWith('.doc')) {
      throw new Error('File must be a .docx or .doc file');
    }

    // Convert file to ArrayBuffer
    const arrayBuffer = await file.arrayBuffer();
    if (!arrayBuffer || arrayBuffer.byteLength === 0) {
      throw new Error('File appears to be empty or corrupted');
    }

    console.log(`📄 Processing file: ${file.name} (${(arrayBuffer.byteLength / 1024 / 1024).toFixed(2)} MB)`);

    // Load document with docx4js
    const docx = await docx4js.load(arrayBuffer);
    
    // Extract content with superior styling preservation
    const content = await extractDocx4jsContent(docx);
    
    console.log('✨ DOCX4JS import completed with superior formatting preservation!');
    return content;

  } catch (error) {
    console.error('💥 Error in DOCX4JS import:', error);
    
    // Provide detailed user-friendly error messages
    if (error.message.includes('Could not find file')) {
      throw new Error('File not found. Please select a valid DOCX file.');
    } else if (error.message.includes('Invalid file format')) {
      throw new Error('Invalid DOCX format. Please ensure the file is a valid Microsoft Word document.');
    } else if (error.message.includes('File too large')) {
      throw new Error('File is too large. Please try a smaller document.');
    } else if (error.message.includes('Corrupted')) {
      throw new Error('Document appears to be corrupted. Please try another file.');
    } else {
      throw new Error(`Import failed: ${error.message}`);
    }
  }
};

/**
 * Extract content from docx4js document with superior styling preservation
 * @param {Object} docx - The loaded docx4js document
 * @returns {Promise<string>} - HTML content with preserved formatting
 */
const extractDocx4jsContent = async (docx) => {
  try {
    console.log('🔍 Extracting document content...');
    
    // Get document parts
    const mainDocument = docx.getObjectPart("word/document.xml");
    const stylesXml = docx.getObjectPart("word/styles.xml");
    const numberingXml = docx.getObjectPart("word/numbering.xml");
    
    if (!mainDocument) {
      throw new Error('Could not access document content');
    }

    // Extract styles for mapping
    const stylesMap = extractStyles(stylesXml);
    const numberingMap = extractNumbering(numberingXml);
    
    console.log('📋 Extracted styles:', Object.keys(stylesMap).length);
    console.log('📝 Extracted numbering:', Object.keys(numberingMap).length);

    let htmlContent = '';
    
    // Process document body
    const body = mainDocument.querySelector('w\\:body, body');
    if (body) {
      htmlContent = await processDocumentBody(body, stylesMap, numberingMap, docx);
    }

    // Post-process for TipTap compatibility
    return postProcessDocx4jsContent(htmlContent);

  } catch (error) {
    console.error('💥 Error extracting DOCX4JS content:', error);
    throw new Error(`Content extraction failed: ${error.message}`);
  }
};

/**
 * Extract styles from styles.xml for accurate formatting
 * @param {Object} stylesXml - The styles XML object
 * @returns {Object} - Map of style IDs to style definitions
 */
const extractStyles = (stylesXml) => {
  const stylesMap = {};
  
  if (!stylesXml) return stylesMap;
  
  try {
    const styles = stylesXml.querySelectorAll('w\\:style, style');
    
    styles.forEach(style => {
      const styleId = style.getAttribute('w:styleId') || style.getAttribute('styleId');
      const name = style.querySelector('w\\:name, name');
      const styleName = name ? (name.getAttribute('w:val') || name.getAttribute('val')) : styleId;
      
      if (styleId) {
        stylesMap[styleId] = {
          id: styleId,
          name: styleName,
          type: style.getAttribute('w:type') || style.getAttribute('type'),
          element: style
        };
      }
    });
    
  } catch (error) {
    console.warn('Error extracting styles:', error);
  }
  
  return stylesMap;
};

/**
 * Extract numbering definitions for lists
 * @param {Object} numberingXml - The numbering XML object
 * @returns {Object} - Map of numbering definitions
 */
const extractNumbering = (numberingXml) => {
  const numberingMap = {};
  
  if (!numberingXml) return numberingMap;
  
  try {
    const numDefs = numberingXml.querySelectorAll('w\\:num, num');
    
    numDefs.forEach(numDef => {
      const numId = numDef.getAttribute('w:numId') || numDef.getAttribute('numId');
      if (numId) {
        numberingMap[numId] = {
          id: numId,
          element: numDef
        };
      }
    });
    
  } catch (error) {
    console.warn('Error extracting numbering:', error);
  }
  
  return numberingMap;
};

/**
 * Process document body with all elements
 * @param {Object} body - The document body element
 * @param {Object} stylesMap - Style definitions
 * @param {Object} numberingMap - Numbering definitions
 * @param {Object} docx - The docx document for image processing
 * @returns {Promise<string>} - HTML content
 */
const processDocumentBody = async (body, stylesMap, numberingMap, docx) => {
  let htmlContent = '';
  
  const children = body.children || body.childNodes;
  
  for (const child of children) {
    const tagName = child.tagName || child.nodeName;
    
    if (tagName.includes('p')) {
      // Process paragraph
      const paragraphHtml = await processParagraph(child, stylesMap, numberingMap, docx);
      if (paragraphHtml.trim()) {
        htmlContent += paragraphHtml + '\n';
      }
    } else if (tagName.includes('tbl')) {
      // Process table
      const tableHtml = await processTable(child, stylesMap, docx);
      if (tableHtml.trim()) {
        htmlContent += tableHtml + '\n';
      }
    } else if (tagName.includes('sectPr')) {
      // Section properties - skip for now
      continue;
    }
  }
  
  return htmlContent;
};

/**
 * Process paragraph with complete styling preservation and font matching
 * @param {Object} paragraph - The paragraph element
 * @param {Object} stylesMap - Style definitions
 * @param {Object} numberingMap - Numbering definitions  
 * @param {Object} docx - The docx document
 * @returns {Promise<string>} - HTML paragraph
 */
const processParagraph = async (paragraph, stylesMap, numberingMap, docx) => {
  try {
    // Extract paragraph properties
    const pPr = paragraph.querySelector('w\\:pPr, pPr');
    let paragraphStyle = '';
    let alignment = '';
    let indent = '';
    let spacing = '';
    let isNumbered = false;
    let listLevel = 0;
    let listType = 'bullet';
  let paragraphFont = 'Times New Roman, Times, serif'; // Default Word font
    let paragraphFontSize = '11pt'; // Default Word size

    if (pPr) {
      // Get style reference for font inheritance
      const pStyle = pPr.querySelector('w\\:pStyle, pStyle');
      if (pStyle) {
        const styleId = pStyle.getAttribute('w:val') || pStyle.getAttribute('val');
        if (stylesMap[styleId]) {
          // Extract font from style definition
          const styleElement = stylesMap[styleId].element;
          const rPr = styleElement.querySelector('w\\:rPr, rPr');
          if (rPr) {
            const rFonts = rPr.querySelector('w\\:rFonts, rFonts');
            if (rFonts) {
              const ascii = rFonts.getAttribute('w:ascii') || rFonts.getAttribute('ascii');
              if (ascii) paragraphFont = `'${ascii}', sans-serif`;
            }
            const sz = rPr.querySelector('w\\:sz, sz');
            if (sz) {
              const val = sz.getAttribute('w:val') || sz.getAttribute('val');
              if (val) paragraphFontSize = `${Math.round(parseInt(val) / 2)}pt`;
            }
          }
        }
      }

      // Text alignment
      const jc = pPr.querySelector('w\\:jc, jc');
      if (jc) {
        const val = jc.getAttribute('w:val') || jc.getAttribute('val');
        alignment = val === 'center' ? 'center' : 
                   val === 'right' ? 'right' : 
                   val === 'justify' ? 'justify' : 'left';
      }

      // Indentation with precise measurements
      const ind = pPr.querySelector('w\\:ind, ind');
      if (ind) {
        const left = ind.getAttribute('w:left') || ind.getAttribute('left');
        const firstLine = ind.getAttribute('w:firstLine') || ind.getAttribute('firstLine');
        const hanging = ind.getAttribute('w:hanging') || ind.getAttribute('hanging');
        
        if (left) {
          const leftPt = Math.round(parseInt(left) / 20);
          indent += `margin-left: ${leftPt}pt; `;
        }
        if (firstLine) {
          const firstLinePt = Math.round(parseInt(firstLine) / 20);
          indent += `text-indent: ${firstLinePt}pt; `;
        }
        if (hanging) {
          const hangingPt = Math.round(parseInt(hanging) / 20);
          indent += `text-indent: -${hangingPt}pt; margin-left: ${hangingPt}pt; `;
        }
      }

      // Spacing with exact Word measurements
      const spc = pPr.querySelector('w\\:spacing, spacing');
      if (spc) {
        const before = spc.getAttribute('w:before') || spc.getAttribute('before');
        const after = spc.getAttribute('w:after') || spc.getAttribute('after');
        const lineRule = spc.getAttribute('w:lineRule') || spc.getAttribute('lineRule');
        const line = spc.getAttribute('w:line') || spc.getAttribute('line');
        
        if (before) spacing += `margin-top: ${Math.round(parseInt(before) / 20)}pt; `;
        if (after) spacing += `margin-bottom: ${Math.round(parseInt(after) / 20)}pt; `;
        if (line && lineRule !== 'auto') {
          const lineHeight = Math.round(parseInt(line) / 240 * 100) / 100;
          spacing += `line-height: ${lineHeight}; `;
        }
      }

      // Check for numbering (lists)
      const numPr = pPr.querySelector('w\\:numPr, numPr');
      if (numPr) {
        const numId = numPr.querySelector('w\\:numId, numId');
        const ilvl = numPr.querySelector('w\\:ilvl, ilvl');
        
        if (numId) {
          isNumbered = true;
          listLevel = ilvl ? parseInt(ilvl.getAttribute('w:val') || ilvl.getAttribute('val') || '0') : 0;
          
          // Determine list type from numbering definition
          const numIdVal = numId.getAttribute('w:val') || numId.getAttribute('val');
          if (numberingMap[numIdVal]) {
            listType = determineListType(numberingMap[numIdVal], listLevel);
          }
        }
      }
    }

    // Build comprehensive paragraph style with font preservation
    let baseStyle = `font-family: ${paragraphFont}; font-size: ${paragraphFontSize}; `;
    if (alignment) baseStyle += `text-align: ${alignment}; `;
    if (indent) baseStyle += indent;
    if (spacing) baseStyle += spacing;
    else baseStyle += 'line-height: 1.15; '; // Default Word line height

    paragraphStyle = baseStyle;

    // Process runs (text content with formatting)
    const runs = paragraph.querySelectorAll('w\\:r, r');
    let paragraphContent = '';

    for (const run of runs) {
      const runHtml = await processRun(run, docx, paragraphFont, paragraphFontSize);
      paragraphContent += runHtml;
    }

    // Handle empty paragraphs
    if (!paragraphContent.trim()) {
      paragraphContent = '&nbsp;';
    }

    // Check if it's a heading
    const styleId = getStyleId(paragraph, pPr);
    const isHeading = styleId && (styleId.toLowerCase().includes('heading') || styleId.toLowerCase().includes('title'));
    
    if (isHeading) {
      const headingLevel = extractHeadingLevel(styleId);
      const headingStyle = getHeadingStyle(headingLevel, paragraphFont);
      return `<h${headingLevel} style="${headingStyle}${paragraphStyle}">${paragraphContent}</h${headingLevel}>`;
    }

    // Handle lists
    if (isNumbered) {
      const listTag = listType === 'ordered' ? 'ol' : 'ul';
      const listStyle = getListStyle(listLevel, listType, paragraphFont);
      return `<${listTag} style="${listStyle}"><li style="margin: 0 0 3pt 0; line-height: 1.15; font-family: ${paragraphFont};">${paragraphContent}</li></${listTag}>`;
    }

    // Regular paragraph with font preservation
    const defaultMargin = spacing ? '' : 'margin: 0 0 12pt 0; ';
    return `<p style="${paragraphStyle}${defaultMargin}">${paragraphContent}</p>`;

  } catch (error) {
    console.error('💥 Error processing paragraph:', error);
    return '';
  }
};

/**
 * Process run (text with character formatting) with font inheritance
 * @param {Object} run - The run element
 * @param {Object} docx - The docx document
 * @param {string} inheritedFont - Font inherited from paragraph
 * @param {string} inheritedFontSize - Font size inherited from paragraph
 * @returns {Promise<string>} - HTML formatted text
 */
const processRun = async (run, docx, inheritedFont = 'Times New Roman, Times, serif', inheritedFontSize = '11pt') => {
  try {
    // Extract run properties
    const rPr = run.querySelector('w\\:rPr, rPr');
    let runStyle = '';
    let isBold = false;
    let isItalic = false;
    let isUnderline = false;
    let isStrikethrough = false;
    let verticalAlign = '';
    let runFont = inheritedFont; // Use inherited font as default
    let runFontSize = inheritedFontSize; // Use inherited size as default

    if (rPr) {
      // Bold
      const bold = rPr.querySelector('w\\:b, b');
      if (bold && (!bold.hasAttribute('w:val') || bold.getAttribute('w:val') !== '0')) {
        isBold = true;
      }

      // Italic
      const italic = rPr.querySelector('w\\:i, i');
      if (italic && (!italic.hasAttribute('w:val') || italic.getAttribute('w:val') !== '0')) {
        isItalic = true;
      }

      // Underline
      const underline = rPr.querySelector('w\\:u, u');
      if (underline) {
        isUnderline = true;
      }

      // Strikethrough
      const strike = rPr.querySelector('w\\:strike, strike');
      if (strike) {
        isStrikethrough = true;
      }

      // Font family - override inherited if specified
      const rFonts = rPr.querySelector('w\\:rFonts, rFonts');
      if (rFonts) {
        const ascii = rFonts.getAttribute('w:ascii') || rFonts.getAttribute('ascii');
        if (ascii) {
          runFont = `'${ascii}', sans-serif`;
        }
      }

      // Font size - override inherited if specified
      const sz = rPr.querySelector('w\\:sz, sz');
      if (sz) {
        const val = sz.getAttribute('w:val') || sz.getAttribute('val');
        if (val) {
          runFontSize = `${Math.round(parseInt(val) / 2)}pt`;
        }
      }

      // Always apply font styles (either inherited or overridden)
      runStyle += `font-family: ${runFont}; font-size: ${runFontSize}; `;

      // Color
      const color = rPr.querySelector('w\\:color, color');
      if (color) {
        const val = color.getAttribute('w:val') || color.getAttribute('val');
        if (val && val !== 'auto') {
          runStyle += `color: #${val}; `;
        }
      }

      // Highlight
      const highlight = rPr.querySelector('w\\:highlight, highlight');
      if (highlight) {
        const val = highlight.getAttribute('w:val') || highlight.getAttribute('val');
        if (val && val !== 'none') {
          runStyle += `background-color: ${val}; `;
        }
      }

      // Vertical alignment (superscript/subscript)
      const vertAlign = rPr.querySelector('w\\:vertAlign, vertAlign');
      if (vertAlign) {
        const val = vertAlign.getAttribute('w:val') || vertAlign.getAttribute('val');
        verticalAlign = val;
        if (val === 'superscript') {
          runStyle += 'vertical-align: super; font-size: smaller; ';
        } else if (val === 'subscript') {
          runStyle += 'vertical-align: sub; font-size: smaller; ';
        }
      }
    } else {
      // No run properties - use inherited styles
      runStyle += `font-family: ${runFont}; font-size: ${runFontSize}; `;
    }

    // Extract text content
    let textContent = '';
    
    // Handle different child elements
    const children = run.children || run.childNodes;
    for (const child of children) {
      const childTag = child.tagName || child.nodeName;
      
      if (childTag.includes('t')) {
        // Text node
        textContent += child.textContent || '';
      } else if (childTag.includes('br')) {
        // Line break
        textContent += '<br>';
      } else if (childTag.includes('tab')) {
        // Tab
        textContent += '&nbsp;&nbsp;&nbsp;&nbsp;';
      } else if (childTag.includes('drawing') || childTag.includes('pict')) {
        // Image - process separately
        const imageHtml = await processImage(child, docx);
        if (imageHtml) textContent += imageHtml;
      }
    }

    // Apply formatting tags
    let formattedContent = textContent;
    
    if (verticalAlign === 'superscript') {
      formattedContent = `<sup>${formattedContent}</sup>`;
    } else if (verticalAlign === 'subscript') {
      formattedContent = `<sub>${formattedContent}</sub>`;
    }
    
    if (isBold) formattedContent = `<strong>${formattedContent}</strong>`;
    if (isItalic) formattedContent = `<em>${formattedContent}</em>`;
    if (isUnderline) formattedContent = `<u>${formattedContent}</u>`;
    if (isStrikethrough) formattedContent = `<s>${formattedContent}</s>`;

    // Always apply inline styles for font consistency
    formattedContent = `<span style="${runStyle}">${formattedContent}</span>`;

    return formattedContent;

  } catch (error) {
    console.error('💥 Error processing run:', error);
    return '';
  }
};

/**
 * Process table with complete styling
 * @param {Object} table - The table element
 * @param {Object} stylesMap - Style definitions
 * @param {Object} docx - The docx document
 * @returns {Promise<string>} - HTML table
 */
const processTable = async (table, stylesMap, docx) => {
  try {
  let tableHtml = '<table style="border-collapse: collapse; width: 100%; margin: 12pt 0; font-family: \"Times New Roman\", Times, serif; border: 1pt solid #BFBFBF;">';

    const rows = table.querySelectorAll('w\\:tr, tr');
    for (const row of rows) {
      tableHtml += '<tr>';
      
      const cells = row.querySelectorAll('w\\:tc, tc');
      for (const cell of cells) {
        const cellContent = await processCellContent(cell, stylesMap, docx);
        const isHeader = isHeaderCell(cell, row);
        const cellStyle = isHeader ? 
          'border: 1pt solid #BFBFBF; padding: 2pt 5.4pt; font-weight: bold; background-color: #D9E2F3; vertical-align: top;' :
          'border: 1pt solid #BFBFBF; padding: 2pt 5.4pt; vertical-align: top;';
        
        const tag = isHeader ? 'th' : 'td';
        tableHtml += `<${tag} style="${cellStyle}">${cellContent}</${tag}>`;
      }
      
      tableHtml += '</tr>';
    }

    tableHtml += '</table>';
    return tableHtml;

  } catch (error) {
    console.error('💥 Error processing table:', error);
    return '';
  }
};

/**
 * Process image from drawing or picture element
 * @param {Object} imageElement - The image container element
 * @param {Object} docx - The docx document
 * @returns {Promise<string>} - HTML image tag
 */
const processImage = async (imageElement, docx) => {
  try {
    // Find image reference
    const blip = imageElement.querySelector('a\\:blip, blip');
    if (!blip) return '';
    
    const embedId = blip.getAttribute('r:embed') || blip.getAttribute('embed');
    if (!embedId) return '';
    
    // Get image data from document relationships
    const rels = docx.getObjectPart("word/_rels/document.xml.rels");
    if (!rels) return '';
    
    const relationship = rels.querySelector(`Relationship[Id="${embedId}"]`);
    if (!relationship) return '';
    
    const target = relationship.getAttribute('Target');
    if (!target) return '';
    
    // Get image binary data
    const imagePart = docx.getObjectPart(`word/${target}`);
    if (!imagePart) return '';
    
    // Convert to base64
    const imageData = await imagePart.load();
    const base64 = btoa(String.fromCharCode(...new Uint8Array(imageData)));
    const mimeType = getMimeTypeFromExtension(target);
    
    return `<img src="data:${mimeType};base64,${base64}" style="max-width: 100%; height: auto; display: block; margin: 6pt auto;" alt="Document Image">`;
    
  } catch (error) {
    console.warn('Error processing image:', error);
    return '';
  }
};

// Helper functions
const getStyleId = (paragraph, pPr) => {
  if (!pPr) return null;
  const pStyle = pPr.querySelector('w\\:pStyle, pStyle');
  return pStyle ? (pStyle.getAttribute('w:val') || pStyle.getAttribute('val')) : null;
};

const extractHeadingLevel = (styleId) => {
  const match = styleId.match(/heading(\d+)|Heading(\d+)|title/i);
  if (match) {
    return parseInt(match[1] || match[2]) || 1;
  }
  return 1;
};

const getHeadingStyle = (level, font = '\"Times New Roman\", Times, serif') => {
  const styles = {
    1: `font-size: 20pt; font-weight: bold; margin: 24pt 0 12pt 0; color: #2F5597; line-height: 1.2; font-family: ${font}; `,
    2: `font-size: 16pt; font-weight: bold; margin: 18pt 0 6pt 0; color: #2F5597; line-height: 1.2; font-family: ${font}; `,
    3: `font-size: 14pt; font-weight: bold; margin: 14pt 0 4pt 0; color: #1F3864; line-height: 1.2; font-family: ${font}; `,
    4: `font-size: 12pt; font-weight: bold; margin: 12pt 0 3pt 0; color: #1F3864; line-height: 1.2; font-family: ${font}; `,
    5: `font-size: 11pt; font-weight: bold; margin: 11pt 0 3pt 0; color: #1F3864; line-height: 1.2; font-family: ${font}; `,
    6: `font-size: 10pt; font-weight: bold; margin: 10pt 0 3pt 0; color: #1F3864; line-height: 1.2; font-family: ${font}; `
  };
  return styles[level] || styles[1];
};

const determineListType = (numberingDef, level) => {
  // Simple heuristic - check for decimal format
  try {
    const abstractNum = numberingDef.element.querySelector('w\\:abstractNumId, abstractNumId');
    if (abstractNum) {
      // For now, assume ordered lists use decimal, others are bullet
      return 'ordered'; // This would need more sophisticated parsing
    }
  } catch (error) {
    console.warn('Error determining list type:', error);
  }
  return 'bullet';
};

const getListStyle = (level, type, font = '\"Times New Roman\", Times, serif') => {
  const indent = 36 + (level * 18); // Base indent + level offset
  const listStyles = {
    ordered: {
      0: `margin: 0 0 6pt ${indent}pt; padding: 0; list-style-type: decimal; font-family: ${font}; `,
      1: `margin: 0 0 6pt ${indent}pt; padding: 0; list-style-type: lower-alpha; font-family: ${font}; `,
      2: `margin: 0 0 6pt ${indent}pt; padding: 0; list-style-type: lower-roman; font-family: ${font}; `
    },
    bullet: {
      0: `margin: 0 0 6pt ${indent}pt; padding: 0; list-style-type: disc; font-family: ${font}; `,
      1: `margin: 0 0 6pt ${indent}pt; padding: 0; list-style-type: circle; font-family: ${font}; `,
      2: `margin: 0 0 6pt ${indent}pt; padding: 0; list-style-type: square; font-family: ${font}; `
    }
  };
  
  return listStyles[type]?.[level] || listStyles[type]?.[0] || `margin: 0 0 6pt ${indent}pt; padding: 0; font-family: ${font}; `;
};

const processCellContent = async (cell, stylesMap, docx) => {
  const paragraphs = cell.querySelectorAll('w\\:p, p');
  let content = '';
  
  for (const paragraph of paragraphs) {
    const paragraphContent = await processParagraph(paragraph, stylesMap, {}, docx);
    content += paragraphContent;
  }
  
  return content || '&nbsp;';
};

const isHeaderCell = (cell, row) => {
  // Simple heuristic: first row cells are headers
  const table = row.closest('w\\:tbl, tbl');
  const firstRow = table?.querySelector('w\\:tr, tr');
  return row === firstRow;
};

const getMimeTypeFromExtension = (filename) => {
  const ext = filename.toLowerCase().split('.').pop();
  const mimeTypes = {
    'png': 'image/png',
    'jpg': 'image/jpeg',
    'jpeg': 'image/jpeg',
    'gif': 'image/gif',
    'bmp': 'image/bmp',
    'svg': 'image/svg+xml'
  };
  return mimeTypes[ext] || 'image/png';
};

/**
 * Post-process content for TipTap compatibility
 * @param {string} html - Raw HTML content
 * @returns {string} - Processed HTML content
 */
const postProcessDocx4jsContent = (html) => {
  try {
    console.log('🔧 Post-processing DOCX4JS content for TipTap compatibility...');
    
    let processedHtml = html
      // Clean up empty paragraphs
      .replace(/<p[^>]*>\s*<\/p>/g, '')
      .replace(/<p[^>]*><br><\/p>/g, '<p><br></p>')
      
      // Ensure proper paragraph structure
      .replace(/(<\/p>)\s*(<p[^>]*>)/g, '$1\n$2')
      
      // Group consecutive list items
      .replace(/<\/ol>\s*<ol[^>]*>/g, '')
      .replace(/<\/ul>\s*<ul[^>]*>/g, '')
      
      // Clean up excessive whitespace
      .replace(/\s+/g, ' ')
      .replace(/>\s+</g, '><')
      .trim();

    console.log('✨ DOCX4JS post-processing completed!');
    return processedHtml;

  } catch (error) {
    console.error('💥 Error in DOCX4JS post-processing:', error);
    return html;
  }
};

