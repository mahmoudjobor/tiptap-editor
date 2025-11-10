import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { saveAs } from 'file-saver';

/**
 * Professional PDF export with proper text rendering
 * This uses jsPDF's HTML plugin for better text quality
 */
export async function exportToPdfProfessional(content, filename = "document.pdf") {
  try {
    // Create a temporary container with A4 dimensions
    const container = document.createElement('div');
    container.style.position = 'absolute';
    container.style.top = '-99999px';
    container.style.left = '-99999px';
    container.style.width = '210mm'; // A4 width
    container.style.backgroundColor = 'white';
    container.style.padding = '25mm 20mm'; // Professional margins
    container.style.boxSizing = 'border-box';
    container.className = 'pdf-export-container';
    
    // Add professional styling
    const style = document.createElement('style');
    style.textContent = `
      @import url('https://fonts.googleapis.com/css2?family=Times+New+Roman&display=swap');
      
      .pdf-export-container {
        font-family: 'Times New Roman', serif !important;
        color: #000000 !important;
        background: white !important;
      }
      
      .pdf-export-container * {
        max-width: 100% !important;
        word-wrap: break-word !important;
        overflow-wrap: break-word !important;
      }
      
      .pdf-export-container h1 {
        font-size: 24pt !important;
        font-weight: bold !important;
        margin: 18pt 0 12pt 0 !important;
        line-height: 1.2 !important;
        page-break-after: avoid !important;
      }
      
      .pdf-export-container h2 {
        font-size: 18pt !important;
        font-weight: bold !important;
        margin: 15pt 0 10pt 0 !important;
        line-height: 1.2 !important;
        page-break-after: avoid !important;
      }
      
      .pdf-export-container h3 {
        font-size: 14pt !important;
        font-weight: bold !important;
        margin: 12pt 0 8pt 0 !important;
        line-height: 1.2 !important;
        page-break-after: avoid !important;
      }
      
      .pdf-export-container p {
        font-size: 11pt !important;
        line-height: 1.5 !important;
        margin: 0 0 10pt 0 !important;
        text-align: justify !important;
        text-indent: 0 !important;
      }
      
      .pdf-export-container ul, .pdf-export-container ol {
        font-size: 11pt !important;
        line-height: 1.5 !important;
        margin: 10pt 0 !important;
        padding-left: 36pt !important;
      }
      
      .pdf-export-container li {
        margin: 4pt 0 !important;
        line-height: 1.5 !important;
      }
      
      .pdf-export-container table {
        width: 100% !important;
        border-collapse: collapse !important;
        margin: 12pt 0 !important;
        font-size: 10pt !important;
        page-break-inside: avoid !important;
      }
      
      .pdf-export-container th {
        background-color: #f0f0f0 !important;
        font-weight: bold !important;
        text-align: left !important;
        padding: 8pt !important;
        border: 1pt solid #000 !important;
      }
      
      .pdf-export-container td {
        padding: 6pt !important;
        border: 1pt solid #000 !important;
        vertical-align: top !important;
      }
      
      .pdf-export-container img {
        max-width: 60% !important;
        max-height: 200px !important;
        height: auto !important;
        display: block !important;
        margin: 8pt auto !important;
        page-break-inside: avoid !important;
      }
      
      .pdf-export-container blockquote {
        border-left: 3pt solid #666 !important;
        margin: 12pt 0 12pt 24pt !important;
        padding: 0 0 0 12pt !important;
        font-style: italic !important;
        color: #333 !important;
      }
      
      .pdf-export-container strong, .pdf-export-container b {
        font-weight: bold !important;
      }
      
      .pdf-export-container em, .pdf-export-container i {
        font-style: italic !important;
      }
      
      .pdf-export-container u {
        text-decoration: underline !important;
      }
      
      .pdf-export-container strike, .pdf-export-container s {
        text-decoration: line-through !important;
      }
      
      .pdf-export-container sup {
        vertical-align: super !important;
        font-size: 0.75em !important;
      }
      
      .pdf-export-container sub {
        vertical-align: sub !important;
        font-size: 0.75em !important;
      }
      
      /* Hide footnotes in export */
      .pdf-export-container .footnotes {
        display: none !important;
      }
      
      /* Ensure page breaks work properly */
      .pdf-export-container .page-break {
        page-break-after: always !important;
        break-after: always !important;
      }
    `;
    
    container.innerHTML = content;
    document.head.appendChild(style);
    document.body.appendChild(container);
    
    // Wait for content to render
    await new Promise(resolve => setTimeout(resolve, 500));
    
    // Create high-quality PDF using html2canvas with better settings
    const canvas = await html2canvas(container, {
      scale: 3, // Higher scale for better quality
      useCORS: true,
      allowTaint: false,
      backgroundColor: '#ffffff',
      logging: false,
      letterRendering: true, // Better text rendering
      imageTimeout: 15000,
      width: container.scrollWidth,
      height: container.scrollHeight
    });
    
    // Clean up DOM
    document.body.removeChild(container);
    document.head.removeChild(style);
    
    // Create PDF with proper A4 dimensions
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true
    });
    
    const imgData = canvas.toDataURL('image/png', 1.0); // Use PNG for better quality
    
    // A4 dimensions in mm
    const pageWidth = 210;
    const pageHeight = 297;
    const margins = {
      top: 25,
      bottom: 25,
      left: 20,
      right: 20
    };
    
    const contentWidth = pageWidth - margins.left - margins.right;
    const contentHeight = pageHeight - margins.top - margins.bottom;
    
    // Calculate image dimensions
    const imgWidth = canvas.width;
    const imgHeight = canvas.height;
    const ratio = imgWidth / imgHeight;
    
    // Calculate scaling to fit content width
    const pdfImgWidth = contentWidth;
    const pdfImgHeight = pdfImgWidth / ratio;
    
    // Handle pagination
    let currentPage = 1;
    let yPosition = 0;
    const totalHeight = pdfImgHeight;
    const pagesNeeded = Math.ceil(totalHeight / contentHeight);
    
    for (let page = 0; page < pagesNeeded; page++) {
      if (page > 0) {
        pdf.addPage();
      }
      
      const startY = page * contentHeight * (imgHeight / pdfImgHeight);
      const sourceHeight = Math.min(
        contentHeight * (imgHeight / pdfImgHeight),
        imgHeight - startY
      );
      
      // Create a temporary canvas for this page section
      const pageCanvas = document.createElement('canvas');
      const ctx = pageCanvas.getContext('2d');
      pageCanvas.width = imgWidth;
      pageCanvas.height = sourceHeight;
      
      // Draw the specific section
      ctx.drawImage(
        canvas,
        0, startY, imgWidth, sourceHeight,
        0, 0, imgWidth, sourceHeight
      );
      
      const pageData = pageCanvas.toDataURL('image/png', 1.0);
      const pageImgHeight = Math.min(contentHeight, (sourceHeight / imgHeight) * pdfImgHeight);
      
      pdf.addImage(
        pageData,
        'PNG',
        margins.left,
        margins.top,
        pdfImgWidth,
        pageImgHeight
      );
      
      // Add page number
      pdf.setFontSize(9);
      pdf.setTextColor(100, 100, 100);
      pdf.text(
        `Page ${page + 1} of ${pagesNeeded}`,
        pageWidth / 2,
        pageHeight - 10,
        { align: 'center' }
      );
    }
    
    // Save the PDF
    pdf.save(filename);
    return true;
    
  } catch (error) {
    console.error('Professional PDF export error:', error);
    throw error;
  }
}

/**
 * Alternative method using direct HTML to PDF (fastest, smallest file size)
 */
export async function exportToPdfDirect(content, filename = "document.pdf") {
  try {
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'pt',
      format: 'a4',
      compress: true,
      putOnlyUsedFonts: true
    });
    
    // Add HTML plugin if not already loaded
    if (!pdf.html) {
      throw new Error('jsPDF HTML plugin not loaded. Using canvas method instead.');
    }
    
    // Create container with proper formatting
    const container = document.createElement('div');
    container.style.width = '595pt'; // A4 width in points
    container.style.padding = '72pt 56pt'; // 1 inch top/bottom, 0.75 inch sides
    container.style.fontFamily = 'Times New Roman, serif';
    container.style.fontSize = '11pt';
    container.style.lineHeight = '1.5';
    container.style.color = '#000';
    container.innerHTML = content;
    
    // Use jsPDF's HTML method for direct conversion
    await pdf.html(container, {
      callback: function (pdf) {
        pdf.save(filename);
      },
      x: 0,
      y: 0,
      width: 595, // A4 width in points
      windowWidth: 595,
      html2canvas: {
        scale: 0.5, // Lower scale since we're using HTML method
        letterRendering: true,
        useCORS: true
      },
      autoPaging: 'text', // Better text flow across pages
      margin: [72, 56, 72, 56], // Top, right, bottom, left in points
      filename: filename
    });
    
    return true;
    
  } catch (error) {
    console.error('Direct PDF export error, falling back to canvas method:', error);
    // Fallback to canvas method
    return exportToPdfProfessional(content, filename);
  }
}

/**
 * Main export function that chooses the best method
 */
export async function exportToPdfAdvanced(editorRef, filename = "document.pdf") {
  try {
    // Get HTML content from editor
    let content = '';
    if (editorRef && editorRef.current && typeof editorRef.current.getHTML === 'function') {
      content = editorRef.current.getHTML();
    } else if (editorRef && typeof editorRef.getHTML === 'function') {
      content = editorRef.getHTML();
    } else if (typeof editorRef === 'string') {
      content = editorRef;
    } else {
      throw new Error('Invalid editor reference or content');
    }

    if (!content || content.trim() === '<p></p>' || content.trim() === '') {
      throw new Error('No content to export');
    }

    // Try direct HTML to PDF first (best quality)
    try {
      return await exportToPdfDirect(content, filename);
    } catch (directError) {
      console.warn('Direct PDF failed, using professional canvas method:', directError);
      return await exportToPdfProfessional(content, filename);
    }
    
  } catch (error) {
    console.error('PDF export error:', error);
    throw error;
  }
}

/**
 * High quality canvas export (use for complex layouts with images)
 */
export async function exportToPdfCanvas(content, filename = "document.pdf") {
  return exportToPdfProfessional(content, filename);
}

// Keep the simple text export as a lightweight option
export async function exportToPdfText(content, filename = "document.pdf") {
  const pdf = new jsPDF('portrait', 'pt', 'a4');
  
  // Simple text extraction and addition
  const tempDiv = document.createElement('div');
  tempDiv.innerHTML = content;
  const text = tempDiv.innerText || tempDiv.textContent || '';
  
  pdf.setFontSize(11);
  const lines = pdf.splitTextToSize(text, 500);
  
  let y = 72;
  for (let i = 0; i < lines.length; i++) {
    if (y > 720) {
      pdf.addPage();
      y = 72;
    }
    pdf.text(lines[i], 56, y);
    y += 15;
  }
  
  pdf.save(filename);
  return true;
}