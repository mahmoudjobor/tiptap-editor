// Enhanced fontLoader.js with automatic font detection and loading
class FontLoader {
  constructor() {
    this.loadedFonts = new Set();
    this.fontCache = new Map();
    this.documentFonts = new Set(); // Track fonts detected in documents
    this.fontLoadPromises = new Map(); // Track loading promises to avoid duplicates
    
    this.googleFonts = new Set([
      'Open Sans', 'Roboto', 'Lato', 'Montserrat', 'Source Sans Pro', 'Raleway',
      'Poppins', 'Nunito', 'Playfair Display', 'Merriweather', 'PT Sans', 'PT Serif',
      'Lora', 'Crimson Text', 'Work Sans', 'Fira Sans', 'IBM Plex Sans', 'IBM Plex Serif',
      'Cormorant Garamond', 'EB Garamond', 'Libre Baskerville', 'Libre Franklin',
      'Noto Sans', 'Noto Serif', 'Quicksand', 'Rubik', 'Inter', 'DM Sans', 'Space Grotesk',
      'JetBrains Mono', 'Fira Code', 'Oswald', 'Merriweather Sans', 'Roboto Slab',
      'Source Code Pro', 'PT Mono', 'Ubuntu Mono', 'Inconsolata', 'Droid Sans',
      'Cabin', 'Karla', 'Bitter', 'Arimo', 'Tinos', 'Cousine'
    ]);
    
    // System fonts that don't need loading
  this.systemFonts = new Set([
      'Arial', 'Helvetica', 'Times New Roman', 'Times', 'Courier New', 'Courier',
      'Georgia', 'Verdana', 'Tahoma', 'Trebuchet MS', 'Impact', 'Arial Black',
      'Comic Sans MS', 'Lucida Console', 'system-ui', '-apple-system', 'BlinkMacSystemFont',
      'Segoe UI', 'Roboto', 'Oxygen', 'Ubuntu', 'Cantarell', 'sans-serif', 'serif', 'monospace',
  'Times New Roman', 'Cambria', 'Candara', 'Consolas', 'Constantia', 'Corbel', 'Aptos', 'Aptos Display'
    ]);
    
    // Office and common business fonts
    this.officeFonts = new Set([
      'Times New Roman', 'Cambria', 'Candara', 'Consolas', 'Constantia', 'Corbel',
      'Aptos', 'Aptos Display', 'Segoe UI', 'Century Gothic', 'Book Antiqua',
      'Palatino Linotype', 'Franklin Gothic Medium', 'Garamond'
    ]);
    
    this.initializeCommonFonts();
  }

  async initializeCommonFonts() {
    // Pre-load common fonts that might be in DOCX files
    const commonDocxFonts = [
      'Times New Roman', 'Cambria', 'Aptos', 'Aptos Display', 'Calibri', 
      'Arial', 'Georgia', 'Verdana', 'Trebuchet MS', 'Century Gothic',
      'Book Antiqua', 'Palatino Linotype', 'Franklin Gothic Medium',
      'Garamond', 'Segoe UI'
    ];
    
    for (const font of commonDocxFonts) {
      this.ensureFontAvailable(font).catch(() => {
        // Ignore errors for pre-loading
      });
    }
  }

  cleanFontName(fontName) {
    if (!fontName || fontName === 'Calibri') {
      // If input is missing or Calibri, fall back to Times New Roman instead of Calibri
      return fontName || 'Times New Roman';
    }

    // Remove quotes and extra whitespace
    let cleaned = fontName.toString().replace(/['"]/g, '').trim();

    // Handle comma-separated font families - take the first one
    if (cleaned.includes(',')) {
      cleaned = cleaned.split(',')[0].trim();
    }

    // Handle special cases and mappings
    const fontMap = {
      'Times': 'Times New Roman',
      'Helvetica': 'Arial',
      'Courier': 'Courier New',
      'MS Sans Serif': 'Arial',
      'MS Serif': 'Times New Roman',
      'System': 'system-ui'
    };

    return fontMap[cleaned] || cleaned;
  }

  async ensureFontAvailable(fontName) {
    const cleanName = this.cleanFontName(fontName);
    
    if (!cleanName || this.loadedFonts.has(cleanName)) {
      return cleanName;
    }

    // Avoid duplicate loading attempts
    if (this.fontLoadPromises.has(cleanName)) {
      try {
        return await this.fontLoadPromises.get(cleanName);
      } catch (error) {
        this.fontLoadPromises.delete(cleanName);
        return this.getFallbackFont(cleanName);
      }
    }

    const loadPromise = this.loadFontInternal(cleanName);
    this.fontLoadPromises.set(cleanName, loadPromise);

    try {
      const result = await loadPromise;
      this.fontLoadPromises.delete(cleanName);
      return result;
    } catch (error) {
      this.fontLoadPromises.delete(cleanName);
      console.warn(`⚠️ Could not load font "${cleanName}":`, error.message);
      
      // Return the original font name, not a fallback
      // This preserves the original font in CSS even if loading fails
      console.log(`🔄 Keeping original font: ${cleanName} (fallback available if needed)`);
      return cleanName;
    }
  }

  async loadFontInternal(cleanName) {
    try {
      // Check if it's a system font
      if (this.systemFonts.has(cleanName)) {
        this.loadedFonts.add(cleanName);
        console.log(`✅ System font available: ${cleanName}`);
        return cleanName;
      }

      // Check if font is already available
      if (await this.isFontAvailable(cleanName)) {
        this.loadedFonts.add(cleanName);
        console.log(`✅ Font already available: ${cleanName}`);
        return cleanName;
      }

      // Try to load from Google Fonts if it's a known Google Font
      if (this.googleFonts.has(cleanName)) {
        await this.loadGoogleFont(cleanName);
        this.loadedFonts.add(cleanName);
        this.documentFonts.add(cleanName);
        console.log(`✅ Loaded Google Font: ${cleanName}`);
        return cleanName;
      }

      // Try to load as a web font or system font variation
      await this.loadWebFont(cleanName);
      this.loadedFonts.add(cleanName);
      this.documentFonts.add(cleanName);
      console.log(`✅ Loaded web font: ${cleanName}`);
      return cleanName;

    } catch (error) {
      throw new Error(`Failed to load font: ${cleanName}`);
    }
  }

  async isFontAvailable(fontName) {
    if (!fontName) return false;
    
    try {
      // Use the CSS Font Loading API if available
      if ('fonts' in document) {
        const font = new FontFace(fontName, 'url()');
        try {
          await font.load();
          return true;
        } catch {
          // Font loading failed, try canvas method
        }
      }

      // Fallback: canvas-based detection
      return this.canvasFontDetection(fontName);
    } catch {
      return false;
    }
  }

  canvasFontDetection(fontName) {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    const text = 'abcdefghijklmnopqrstuvwxyz0123456789';
    
    // Measure text with a standard font
    context.font = '72px monospace';
    const baselineWidth = context.measureText(text).width;
    
    // Measure text with the target font
    context.font = `72px "${fontName}", monospace`;
    const testWidth = context.measureText(text).width;
    
    // If widths differ, the font is likely available
    return Math.abs(baselineWidth - testWidth) > 1;
  }

  async loadGoogleFont(fontName) {
    const googleFontUrl = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(fontName).replace(/%20/g, '+')}:wght@400&display=swap`;
    
    return new Promise((resolve, reject) => {
      // Check if already loaded
      const existingLink = document.querySelector(`link[href*="${encodeURIComponent(fontName)}"]`);
      if (existingLink) {
        resolve();
        return;
      }

      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = googleFontUrl;
      
      link.onload = () => {
        console.log(`📥 Google Font loaded: ${fontName}`);
        resolve();
      };
      
      link.onerror = () => {
        console.warn(`❌ Failed to load Google Font: ${fontName}`);
        reject(new Error(`Failed to load Google Font: ${fontName}`));
      };
      
      document.head.appendChild(link);
      
      // Reduced timeout to 2 seconds for faster fallback
      setTimeout(() => {
        reject(new Error(`Timeout loading Google Font: ${fontName}`));
      }, 2000);
    });
  }

  async loadWebFont(fontName) {
    if ('fonts' in document) {
      try {
        // Try to load the font using CSS Font Loading API
        const font = new FontFace(fontName, `local("${fontName}")`);
        await font.load();
        document.fonts.add(font);
        return;
      } catch {
        // Local font not found, ignore
      }
    }
    
    throw new Error(`Font "${fontName}" not available locally or from web sources`);
  }

  getFallbackFont(fontName) {
    // Provide a reasonable fallback based on whether the requested font looks
    // like a serif or sans-serif. Keep it simple and deterministic.
    if (!fontName) return 'Times New Roman';

    const lower = fontName.toLowerCase();
    const sansIndicators = ['arial', 'helvetica', 'verdana', 'tahoma', 'trebuchet', 'calibri', 'roboto', 'open sans', 'system-ui', 'sans-serif'];

    const looksSans = sansIndicators.some(s => lower.includes(s));
    return looksSans ? 'Arial' : 'Times New Roman';
  }

  // Return a stable list of fonts available to the editor (system + office + loaded + document)
  getAvailableFonts() {
    const fonts = [
      // Prefer Times New Roman first for serif documents
      'Times New Roman',
      // Common system fonts
      'Arial', 'Georgia', 'Verdana', 'Helvetica', 'Courier New', 'Trebuchet MS', 'Impact', 'Comic Sans MS', 'Lucida Console', 'Tahoma',
      // Office fonts
      'Cambria', 'Candara', 'Consolas', 'Constantia', 'Corbel', 'Calibri', 'Aptos', 'Aptos Display',
      // Include any dynamically loaded or document-detected fonts
      ...Array.from(this.loadedFonts),
      ...Array.from(this.documentFonts),
    ];

    // Remove duplicates while preserving order
    const unique = [];
    for (const f of fonts) {
      if (!f) continue;
      const cleaned = f.toString().trim();
      if (!unique.includes(cleaned)) unique.push(cleaned);
    }

    return unique;
  }

  // Get fonts detected in the current document
  getDocumentFonts() {
    return Array.from(this.documentFonts);
  }

  // Add a font that was detected in the document
  addDocumentFont(fontName) {
    const cleanName = this.cleanFontName(fontName);
    if (cleanName) {
      this.documentFonts.add(cleanName);
      console.log(`📚 Document font registered: ${cleanName}`);
    }
  }

  // Force load a font and add it to available fonts
  async addCustomFont(fontName, fontUrl) {
    try {
      const cleanName = this.cleanFontName(fontName);
      
      if (fontUrl) {
        // Load from URL
        const font = new FontFace(cleanName, `url(${fontUrl})`);
        await font.load();
        document.fonts.add(font);
      }
      
      this.loadedFonts.add(cleanName);
      console.log(`✅ Custom font added: ${cleanName}`);
      return cleanName;
    } catch (error) {
      console.error(`❌ Failed to add custom font "${fontName}":`, error);
      throw error;
    }
  }
}

// Export singleton instance
export const fontLoader = new FontLoader();
export default fontLoader;