import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
    Box,
    Button,
    Select,
    MenuItem,
    IconButton,
    Tooltip,
    Divider,
    FormControl,
    InputLabel,
    ButtonGroup,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    TextField,
    Typography,
    Grid,
    Card,
    CardContent,
    Chip,
    Paper,
    Stack,
    Alert,
} from '@mui/material';
import {
    FormatBold,
    FormatItalic,
    FormatUnderlined,
    FormatAlignLeft,
    FormatAlignCenter,
    FormatAlignRight,
    FormatAlignJustify,
    FormatListBulleted,
    FormatListNumbered,
    FormatQuote,
    TableChart,
    Link,
    Image,
    Undo,
    Redo,
    FormatStrikethrough,
    Edit,
    PhotoLibrary,
    FormatLineSpacing,
    FormatSize,
    FontDownload,
    Palette,
    FormatColorText,
    FormatIndentIncrease,
    FormatIndentDecrease,
    Info,
    MenuBook,
    School,
} from '@mui/icons-material';
import { fontLoader } from '../utils/fontLoader';

const TiptapToolbar = ({ editor, disabled, onAddReference = null, onEditReference = null, activeReference = null, onShowComments = null, onAddComment = null, onAddFootnote = null, showCommentControls = true }) => {
    // small helper to escape HTML in user-provided strings
    const escapeHtml = (unsafe) => {
        if (unsafe === null || unsafe === undefined) return '';
        return String(unsafe)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    };
    const [imageDialog, setImageDialog] = useState(false);
    const [imageEditDialog, setImageEditDialog] = useState(false);
    const [imageUrl, setImageUrl] = useState('');
    const [imageAlt, setImageAlt] = useState('');
    const [imageWidth, setImageWidth] = useState('');
    const [imageHeight, setImageHeight] = useState('');
    const [imageFloat, setImageFloat] = useState('none');

    // Enhanced state for format detection
    const [currentFormats, setCurrentFormats] = useState({});
    const [detectedFont, setDetectedFont] = useState('Times New Roman');
    const [detectedSize, setDetectedSize] = useState('11pt');
    const [detectedLineHeight, setDetectedLineHeight] = useState('1.15');
    const [detectedAlignment, setDetectedAlignment] = useState('left');
    const [detectedColor, setDetectedColor] = useState('#000000');
    const [detectedHighlight, setDetectedHighlight] = useState('#ffffff');

    // FIXED: Improved color persistence system
    const lastManualColorChange = useRef(0);
    const lastManualColorValue = useRef(null);
    const lastManualHighlightValue = useRef(null);
    const persistColorUntilNewSelection = useRef(false);
    const persistHighlightUntilNewSelection = useRef(false);
    const prevSelectionRef = useRef(null);
    const colorPersistenceTimer = useRef(null);
    const highlightPersistenceTimer = useRef(null);

    const [detectedFormatting, setDetectedFormatting] = useState({});
    const [availableFonts, setAvailableFonts] = useState([]);
    const [fontSizeNumber, setFontSizeNumber] = useState(11);

    const fileInputRef = useRef(null);
    const lastSelectionRef = useRef(null);

    const getButtonStyles = useCallback(
        active => ({
            borderRadius: 1,
            bgcolor: active ? 'rgba(25,118,210,0.12)' : 'transparent',
            '&:hover': {
                bgcolor: active ? 'rgba(25,118,210,0.2)' : 'rgba(0,0,0,0.04)',
            },
        }),
        []
    );

    // Track whether the footnotes panel is open so the toolbar button can show active state
    const [footnotesPanelOpen, setFootnotesPanelOpen] = useState(false);
    useEffect(() => {
        const onOpen = () => setFootnotesPanelOpen(true);
        const onClose = () => setFootnotesPanelOpen(false);
        window.addEventListener('open-footnotes-panel', onOpen);
        window.addEventListener('close-footnotes-panel', onClose);
        return () => {
            window.removeEventListener('open-footnotes-panel', onOpen);
            window.removeEventListener('close-footnotes-panel', onClose);
        };
    }, []);

    // FIXED: Enhanced font family detection with better parsing
    const cleanFontFamily = useCallback((fontFamily) => {
        if (!fontFamily) return 'Times New Roman';

        let cleaned = fontFamily.replace(/['"]/g, '').trim();

        if (cleaned.includes(',')) {
            cleaned = cleaned.split(',')[0].trim();
        }

        const fontMap = {
            'Times': 'Times New Roman',
            'Arial Black': 'Arial',
            'Helvetica': 'Arial',
            'Courier': 'Courier New',
            'Georgia': 'Times New Roman',
            'Verdana': 'Arial',
            'Trebuchet MS': 'Arial',
            'Comic Sans MS': 'Arial',
            'Impact': 'Arial',
            'Palatino': 'Times New Roman',
        };

        cleaned = fontMap[cleaned] || cleaned;
        return cleaned;
    }, []);

    // FIXED: Enhanced current formatting detection with proper priority
    const getCurrentFontFamily = useCallback(() => {
        // Try to read live TipTap attributes first (immediate reflection)
        try {
            const liveAttrs = editor && editor.getAttributes ? editor.getAttributes('textStyle') : null;
            const liveFont = liveAttrs && liveAttrs.fontFamily ? liveAttrs.fontFamily : null;
            if (liveFont) {
                const cleanedLive = cleanFontFamily(liveFont);
                return cleanedLive;
            }
        } catch (e) {
            // ignore and fall back to detectedFormatting
        }

        // Priority: TipTap attributes (from detection) > data attributes > CSS computed > default
        const tiptapFont = detectedFormatting?.tiptapFontFamily;
        const dataFont = detectedFormatting?.dataFontFamily;
        const detectedFont = detectedFormatting?.detectedFontFamily;

        const rawFont = tiptapFont || dataFont || detectedFont || 'Times New Roman';
        const cleanedFont = cleanFontFamily(rawFont);

        return cleanedFont;
    }, [detectedFormatting, cleanFontFamily]);

    const getCurrentFontSize = useCallback(() => {
        // Live check first
        try {
            const liveAttrs = editor && editor.getAttributes ? editor.getAttributes('textStyle') : null;
            const liveSize = liveAttrs && liveAttrs.fontSize ? liveAttrs.fontSize : null;
            if (liveSize) return liveSize;
        } catch (e) { }

        const tiptapSize = detectedFormatting?.tiptapFontSize;
        const dataSize = detectedFormatting?.dataFontSize;
        const detectedSize = detectedFormatting?.detectedFontSize;

        const finalSize = tiptapSize || dataSize || detectedSize || '11pt';

        return finalSize;
    }, [detectedFormatting]);

    const getCurrentLineHeight = useCallback(() => {
        // Prefer live TipTap attributes (textStyle or paragraph) so selecting a word shows block line-height
        try {
            const liveText = editor && editor.getAttributes ? editor.getAttributes('textStyle') : {};
            const livePara = editor && editor.getAttributes ? editor.getAttributes('paragraph') : {};
            const liveLine = liveText?.lineHeight || livePara?.lineHeight;
            if (liveLine) return liveLine;
        } catch (e) {
            // ignore and fall back to detected formatting
        }

        // Fallback priority: tiptap paragraph attr > tiptap text attr > data-* attributes > detected value > default
        return (
            detectedFormatting?.tiptapParaLineHeight ||
            detectedFormatting?.tiptapLineHeight ||
            detectedFormatting?.dataLineHeight ||
            detectedFormatting?.detectedLineHeight ||
            '1.15'
        );
    }, [editor, detectedFormatting]);

    // FIXED: Enhanced alignment detection with proper fallback
    const getCurrentAlignment = useCallback(() => {
        const tiptapAlign = detectedFormatting?.tiptapTextAlign;
        const dataAlign = detectedFormatting?.dataTextAlign;
        const detectedAlign = detectedFormatting?.detectedTextAlign;

        const finalAlign = tiptapAlign || dataAlign || detectedAlign || 'left';

        return finalAlign;
    }, [detectedFormatting]);

    const getCurrentHeadingLevel = useCallback(() => {
        if (currentFormats.heading1) return 'h1';
        if (currentFormats.heading2) return 'h2';
        if (currentFormats.heading3) return 'h3';
        if (currentFormats.heading4) return 'h4';
        if (currentFormats.heading5) return 'h5';
        if (currentFormats.heading6) return 'h6';
        return 'paragraph';
    }, [currentFormats]);

    // FIXED: Improved color detection with persistence priority
    const getCurrentTextColor = useCallback(() => {
        // If we have a persisted manual color, use that first
        if (persistColorUntilNewSelection.current && lastManualColorValue.current) {
            return lastManualColorValue.current;
        }

        // Check live TipTap attributes
        try {
            const liveAttrs = editor && editor.getAttributes ? editor.getAttributes('textStyle') : null;
            const liveColor = liveAttrs && liveAttrs.color ? liveAttrs.color : null;
            if (liveColor) return liveColor;
        } catch (e) { }

        // Fall back to detected formatting
        return detectedFormatting?.detectedColor || detectedColor || '#000000';
    }, [editor, detectedFormatting, detectedColor, persistColorUntilNewSelection, lastManualColorValue]);

    const getCurrentHighlightColor = useCallback(() => {
        // If we have a persisted manual highlight, use that first
        if (persistHighlightUntilNewSelection.current && lastManualHighlightValue.current) {
            return lastManualHighlightValue.current;
        }

        // Check live TipTap attributes
        try {
            const liveAttrs = editor && editor.getAttributes ? editor.getAttributes('highlight') : null;
            const liveHighlight = liveAttrs && liveAttrs.color ? liveAttrs.color : null;
            if (liveHighlight) return liveHighlight;
        } catch (e) { }

        // Fall back to detected formatting
        return detectedFormatting?.detectedHighlight || detectedFormatting?.detectedBackgroundColor || detectedFormatting?.dataHighlight || detectedHighlight || '#ffffff';
    }, [editor, detectedFormatting, detectedHighlight, persistHighlightUntilNewSelection, lastManualHighlightValue]);

    const rgbToHex = useCallback(rgb => {
        const result = /^rgba?\((\d+),\s*(\d+),\s*(\d+)/i.exec(rgb);
        return result
            ? '#' +
            (
                (1 << 24) +
                (parseInt(result[1]) << 16) +
                (parseInt(result[2]) << 8) +
                parseInt(result[3])
            )
                .toString(16)
                .slice(1)
            : rgb;
    }, []);

    // FIXED: Improved color persistence system
    const applyColorPersistence = useCallback(() => {
        if (!editor) return;

        try {
            // Handle text color persistence
            if (persistColorUntilNewSelection.current && lastManualColorValue.current) {
                const color = lastManualColorValue.current;
                console.log('🎨 Applying persistent text color:', color);

                // Apply color to current selection and set stored marks for typing
                editor.chain().focus().setColor(color).run();

                // Set stored marks for new text being typed
                const { tr } = editor.state;
                const colorMark = editor.schema.marks.textStyle.create({ color });
                const existingMarks = tr.storedMarks || [];
                const filteredMarks = existingMarks.filter(mark =>
                    mark.type.name !== 'textStyle' || !mark.attrs.color
                );
                tr.setStoredMarks([...filteredMarks, colorMark]);
                editor.view.dispatch(tr);
            }

            // Handle highlight persistence
            if (persistHighlightUntilNewSelection.current && lastManualHighlightValue.current) {
                const highlight = lastManualHighlightValue.current;
                console.log('🎨 Applying persistent highlight:', highlight);

                // Apply highlight
                editor.chain().focus().setHighlight({ color: highlight }).run();

                // Set stored marks for new text being typed
                const { tr } = editor.state;
                const highlightMark = editor.schema.marks.highlight.create({ color: highlight });
                const existingMarks = tr.storedMarks || [];
                const filteredMarks = existingMarks.filter(mark => mark.type.name !== 'highlight');
                tr.setStoredMarks([...filteredMarks, highlightMark]);
                editor.view.dispatch(tr);
            }
        } catch (error) {
            console.warn('Error applying color persistence:', error);
        }
    }, [editor, persistColorUntilNewSelection, lastManualColorValue, persistHighlightUntilNewSelection, lastManualHighlightValue]);

    // Enhanced formatting detection with comprehensive attribute scanning (optimized)
    const detectCurrentFormatting = useCallback(() => {
        if (!editor) return {};

        try {
            const { state } = editor;
            const { selection } = state;
            const { $from } = selection;

            // Basic TipTap format detection
            const formats = {
                bold: editor.isActive('bold'),
                italic: editor.isActive('italic'),
                underline: editor.isActive('underline'),
                strike: editor.isActive('strike'),
                paragraph: editor.isActive('paragraph'),
                heading1: editor.isActive('heading', { level: 1 }),
                heading2: editor.isActive('heading', { level: 2 }),
                heading3: editor.isActive('heading', { level: 3 }),
                heading4: editor.isActive('heading', { level: 4 }),
                heading5: editor.isActive('heading', { level: 5 }),
                heading6: editor.isActive('heading', { level: 6 }),
                bulletList: editor.isActive('bulletList'),
                orderedList: editor.isActive('orderedList'),
                taskList: editor.isActive('taskList'),
                blockquote: editor.isActive('blockquote'),
                link: editor.isActive('link'),
                image: editor.isActive('image'),
                table: editor.isActive('table'),
            };

            // Populate TipTap attribute-based values so toolbar getters can prefer them
            try {
                const textStyleAttrs = editor.getAttributes ? editor.getAttributes('textStyle') : {};
                const paraAttrs = editor.getAttributes ? editor.getAttributes('paragraph') : {};
                formats.tiptapFontFamily = textStyleAttrs?.fontFamily || null;
                formats.tiptapFontSize = textStyleAttrs?.fontSize || null;
                formats.tiptapTextAlign = paraAttrs?.textAlign || null;
                formats.tiptapLineHeight = textStyleAttrs?.lineHeight || null;
                formats.tiptapParaLineHeight = paraAttrs?.lineHeight || null;
                formats.tiptapFontWeight = textStyleAttrs?.fontWeight || null;
            } catch (e) {
                formats.tiptapFontFamily = null;
                formats.tiptapFontSize = null;
                formats.tiptapTextAlign = null;
            }

            // Skip heavy DOM scanning during parsing operations to prevent freezing
            if (isParsing) {
                return formats;
            }

            // Enhanced DOM-based detection (optimized)
            try {
                if (editor.view.domAtPos) {
                    const domPos = editor.view.domAtPos($from.pos);
                    if (domPos.node) {
                        const element = domPos.node.nodeType === Node.TEXT_NODE ?
                            domPos.node.parentElement : domPos.node;

                        if (element) {
                            // Reduced comprehensive attribute scanning
                            let currentElement = element;
                            let scannedLevels = 0;
                            const maxScanLevels = 8; // Reduced from 15 to 8

                            let foundFont = null;
                            let foundSize = null;
                            let foundLineHeight = null;
                            let foundAlignment = null;
                            let foundColor = null;
                            let foundHighlight = null;
                            let foundBold = false;
                            let foundItalic = false;
                            let foundUnderline = false;

                            const normalizeLineHeight = (value, el) => {
                                if (!value) return null;
                                try {
                                    const v = String(value).trim();
                                    if (v.endsWith('%')) {
                                        const num = parseFloat(v.replace('%', '')) || 100;
                                        return (num / 100).toFixed(2);
                                    }
                                    if (v.endsWith('px')) {
                                        const px = parseFloat(v.replace('px', '')) || NaN;
                                        const computedFontSize = 12; // Use default instead of expensive computation
                                        if (!isNaN(px)) return (px / computedFontSize).toFixed(2);
                                    }
                                    const asNum = parseFloat(v);
                                    if (!isNaN(asNum)) return asNum.toFixed(2);
                                    return v;
                                } catch (e) {
                                    return value;
                                }
                            };

                            while (currentElement && currentElement !== document.body && scannedLevels < maxScanLevels) {
                                // Priority 1: TipTap node attributes
                                if (currentElement.getAttribute && !foundFont) {
                                    const tiptapFont = currentElement.getAttribute('data-font-family') ||
                                        currentElement.getAttribute('fontFamily');
                                    if (tiptapFont) {
                                        foundFont = fontLoader.cleanFontName(tiptapFont);
                                    }
                                }

                                if (currentElement.getAttribute && !foundSize) {
                                    const tiptapSize = currentElement.getAttribute('data-font-size') ||
                                        currentElement.getAttribute('fontSize');
                                    if (tiptapSize) {
                                        foundSize = tiptapSize;
                                    }
                                }

                                if (currentElement.getAttribute && !foundAlignment) {
                                    const tiptapAlign = currentElement.getAttribute('data-text-align') ||
                                        currentElement.getAttribute('textAlign');
                                    if (tiptapAlign) {
                                        foundAlignment = tiptapAlign;
                                    }
                                }

                                // Priority 2: DOCX parser data attributes
                                if (currentElement.getAttribute && !foundFont) {
                                    const docxFont = currentElement.getAttribute('data-font-family');
                                    if (docxFont) {
                                        const clean = fontLoader.cleanFontName(docxFont);
                                        foundFont = clean;
                                        formats.dataFontFamily = clean;
                                    }
                                }

                                if (currentElement.getAttribute && !foundSize) {
                                    const docxSize = currentElement.getAttribute('data-font-size');
                                    if (docxSize) {
                                        foundSize = docxSize;
                                        formats.dataFontSize = docxSize;
                                    }
                                }

                                if (currentElement.getAttribute && !foundAlignment) {
                                    const docxAlign = currentElement.getAttribute('data-text-align') ||
                                        currentElement.getAttribute('data-alignment');
                                    if (docxAlign) {
                                        foundAlignment = docxAlign;
                                    }
                                }

                                if (currentElement.getAttribute && !foundLineHeight) {
                                    const docxLineHeight = currentElement.getAttribute('data-line-height') ||
                                        currentElement.getAttribute('data-line-spacing');
                                    if (docxLineHeight) {
                                        const norm = normalizeLineHeight(docxLineHeight, currentElement);
                                        foundLineHeight = norm;
                                        formats.detectedLineHeight = norm;
                                    }
                                }

                                // Bold detection from data attributes
                                if (currentElement.getAttribute && !foundBold) {
                                    const isBold = currentElement.getAttribute('data-is-bold') === 'true' ||
                                        currentElement.getAttribute('data-heading-bold') === 'true' ||
                                        currentElement.getAttribute('data-bold') === 'true';
                                    if (isBold) {
                                        foundBold = true;
                                        formats.bold = true;
                                    }
                                }

                                // Italic detection
                                if (currentElement.getAttribute && !foundItalic) {
                                    const isItalic = currentElement.getAttribute('data-is-italic') === 'true';
                                    if (isItalic) {
                                        foundItalic = true;
                                        formats.italic = true;
                                    }
                                }

                                // Underline detection
                                if (currentElement.getAttribute && !foundUnderline) {
                                    const isUnderline = currentElement.getAttribute('data-is-underline') === 'true';
                                    if (isUnderline) {
                                        foundUnderline = true;
                                        formats.underline = true;
                                    }
                                }

                                // Color detection
                                if (currentElement.getAttribute && !foundColor) {
                                    const docxColor = currentElement.getAttribute('data-color');
                                    if (docxColor && docxColor !== '#000000') {
                                        foundColor = docxColor;
                                    }
                                }

                                // Highlight detection
                                if (currentElement.getAttribute && !foundHighlight) {
                                    const docxHighlight = currentElement.getAttribute('data-highlight');
                                    if (docxHighlight && docxHighlight !== 'transparent' && docxHighlight !== '#ffffff') {
                                        foundHighlight = docxHighlight;
                                    }
                                }

                                // Priority 3: CSS computed styles (fallback)
                                if (!foundFont || !foundSize || !foundAlignment || !foundColor) {
                                    const computedStyle = window.getComputedStyle(currentElement);

                                    if (!foundFont && computedStyle.fontFamily) {
                                        let cssFont = computedStyle.fontFamily.replace(/['"]/g, '').trim();
                                        if (cssFont.includes(',')) {
                                            cssFont = cssFont.split(',')[0].trim();
                                        }
                                        if (cssFont !== 'system-ui' && !cssFont.includes('sans-serif') && !cssFont.includes('serif')) {
                                            foundFont = fontLoader.cleanFontName(cssFont);
                                        }
                                    }

                                    if (!foundSize && computedStyle.fontSize) {
                                        let cssSize = computedStyle.fontSize;
                                        if (cssSize.includes('px')) {
                                            const pxSize = parseFloat(cssSize);
                                            cssSize = Math.round((pxSize * 72) / 96) + 'pt';
                                        }
                                        foundSize = cssSize;
                                    }

                                    if (!foundAlignment && computedStyle.textAlign) {
                                        foundAlignment = computedStyle.textAlign;
                                    }

                                    if (!foundColor && computedStyle.color) {
                                        foundColor = rgbToHex(computedStyle.color);
                                    }

                                    if (!foundHighlight && computedStyle.backgroundColor) {
                                        const bgColor = rgbToHex(computedStyle.backgroundColor);
                                        if (bgColor !== 'transparent' && bgColor !== '#ffffff') {
                                            foundHighlight = bgColor;
                                        }
                                    }

                                    if (!foundLineHeight && computedStyle.lineHeight) {
                                        const candidate = computedStyle.lineHeight === 'normal' ? '1.15' : computedStyle.lineHeight;
                                        const norm = normalizeLineHeight(candidate, currentElement);
                                        foundLineHeight = norm;
                                    }
                                }

                                currentElement = currentElement.parentElement;
                                scannedLevels++;
                            }

                            // Store detected formatting for toolbar display (normalized keys)
                            formats.detectedFontFamily = foundFont || null;
                            formats.detectedFontSize = foundSize || null;
                            formats.detectedLineHeight = foundLineHeight || null;
                            formats.detectedTextAlign = foundAlignment || null;
                            formats.detectedColor = foundColor || null;
                            formats.detectedHighlight = foundHighlight || null;

                            // Ensure data fields exist (for toolbar getter priority)
                            formats.dataFontFamily = formats.dataFontFamily || null;
                            formats.dataFontSize = formats.dataFontSize || null;

                            // Update state - but don't override manual color choices
                            setDetectedFont(formats.detectedFontFamily || 'Times New Roman');
                            setDetectedSize(formats.detectedFontSize || '11pt');
                            setDetectedLineHeight(formats.detectedLineHeight || '1.15');
                            setDetectedAlignment(formats.detectedTextAlign || 'left');

                            // FIXED: Only update colors if not persisting manual choices
                            const now = Date.now();
                            const recentManualColor = now - (lastManualColorChange.current || 0) < 5000;
                            if (!recentManualColor && !persistColorUntilNewSelection.current) {
                                setDetectedColor(formats.detectedColor || '#000000');
                            }
                            if (!recentManualColor && !persistHighlightUntilNewSelection.current) {
                                setDetectedHighlight(formats.detectedHighlight || '#ffffff');
                            }
                        }
                    }
                }
            } catch (domError) {
                console.warn('DOM analysis failed:', domError);
            }

            setCurrentFormats(formats);
            return formats;

        } catch (error) {
            console.error('Enhanced formatting detection failed:', error);
            return {};
        }
    }, [editor, rgbToHex]);

    useEffect(() => {
        if (!editor) return;

        // Load available fonts
        const loadFonts = async () => {
            const fonts = fontLoader.getAvailableFonts();
            setAvailableFonts(fonts);
        };
        loadFonts();

        const updateFormats = () => {
            const formats = detectCurrentFormatting();
            setCurrentFormats(formats);
            setDetectedFormatting(formats);
        };

        // Initial detection
        setTimeout(updateFormats, 50);

        const handleSelectionUpdate = () => {
            // Check if selection actually changed
            const currentSelection = editor.state.selection;
            const prevSelection = prevSelectionRef.current;

            const selectionChanged = !prevSelection ||
                prevSelection.from !== currentSelection.from ||
                prevSelection.to !== currentSelection.to;

            if (selectionChanged) {
                // Clear color persistence when selection changes
                persistColorUntilNewSelection.current = false;
                persistHighlightUntilNewSelection.current = false;
                lastManualColorValue.current = null;
                lastManualHighlightValue.current = null;

                // Clear timers
                if (colorPersistenceTimer.current) {
                    clearTimeout(colorPersistenceTimer.current);
                }
                if (highlightPersistenceTimer.current) {
                    clearTimeout(highlightPersistenceTimer.current);
                }

                prevSelectionRef.current = { from: currentSelection.from, to: currentSelection.to };
            }

            // Increase timeout to reduce frequency of heavy formatting detection
            setTimeout(updateFormats, 100); // Increased from 10ms to 100ms
        };

        const handleTransaction = ({ transaction }) => {
            // Apply color persistence after transactions
            requestAnimationFrame(() => {
                applyColorPersistence();
            });

            setTimeout(updateFormats, 10);
        };

        const handleFocus = () => {
            setTimeout(updateFormats, 10);
        };

        editor.on('selectionUpdate', handleSelectionUpdate);
        editor.on('transaction', handleTransaction);
        editor.on('focus', handleFocus);

        return () => {
            if (editor && !editor.isDestroyed) {
                editor.off('selectionUpdate', handleSelectionUpdate);
                editor.off('transaction', handleTransaction);
                editor.off('focus', handleFocus);
            }

            // Clear timers on cleanup
            if (colorPersistenceTimer.current) {
                clearTimeout(colorPersistenceTimer.current);
            }
            if (highlightPersistenceTimer.current) {
                clearTimeout(highlightPersistenceTimer.current);
            }
        };
    }, [editor, detectCurrentFormatting, applyColorPersistence]);

    // Ensure that when a live/detected font appears, it's added to the availableFonts list
    useEffect(() => {
        const addMissingFonts = () => {
            try {
                const fonts = fontLoader.getAvailableFonts();
                const liveAttrs = editor && editor.getAttributes ? editor.getAttributes('textStyle') : {};
                const liveFont = liveAttrs?.fontFamily ? cleanFontFamily(liveAttrs.fontFamily) : null;
                const detected = detectedFormatting?.detectedFontFamily || detectedFormatting?.dataFontFamily;
                const detectedFont = detected ? cleanFontFamily(detected) : null;

                const toAdd = [];
                if (liveFont && !fonts.includes(liveFont) && !availableFonts.includes(liveFont)) toAdd.push(liveFont);
                if (detectedFont && !fonts.includes(detectedFont) && !availableFonts.includes(detectedFont)) toAdd.push(detectedFont);

                if (toAdd.length > 0) {
                    setAvailableFonts(prev => Array.from(new Set([...(prev || fonts), ...toAdd])));
                }
            } catch (e) {
                // swallow
            }
        };

        addMissingFonts();
    }, [detectedFormatting, editor, cleanFontFamily]);

    // Sync numeric font-size input with current/detected font size
    useEffect(() => {
        try {
            const current = getCurrentFontSize();
            if (current && typeof current === 'string') {
                const parsed = String(current).trim().replace(/pt$/i, '');
                const n = parseFloat(parsed);
                if (!isNaN(n)) setFontSizeNumber(Math.round(n));
            }
        } catch (e) {
            // ignore
        }
    }, [detectedFormatting, editor, getCurrentFontSize]);

    const formatChips = React.useMemo(() => {
        return Object.entries(currentFormats)
            .filter(([, isActive]) => isActive === true)
            .map(([format]) => <Chip key={format} label={format} size="small" sx={{ mr: 0.5 }} />);
    }, [currentFormats]);

    const handleImageUpload = event => {
        const file = event.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = e => {
            const base64Image = e.target.result;
            editor.chain().focus().setImage({ src: base64Image }).run();
        };
        reader.readAsDataURL(file);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const handleImageFromUrl = () => {
        setImageUrl('');
        setImageAlt('');
        setImageDialog(true);
    };

    const insertImage = () => {
        if (imageUrl) {
            const attributes = {
                src: imageUrl,
                alt: imageAlt,
            };

            if (imageWidth) attributes.width = imageWidth;
            if (imageHeight) attributes.height = imageHeight;
            if (imageFloat !== 'none') attributes.float = imageFloat;

            editor.chain().focus().setImage(attributes).run();
        }
        setImageDialog(false);
        setImageUrl('');
        setImageAlt('');
        setImageWidth('');
        setImageHeight('');
        setImageFloat('none');
    };

    const editSelectedImage = () => {
        if (editor.isActive('image')) {
            const attrs = editor.getAttributes('image');
            setImageUrl(attrs.src || '');
            setImageAlt(attrs.alt || '');
            setImageWidth(attrs.width || '');
            setImageHeight(attrs.height || '');
            setImageFloat(attrs.float || 'none');
            setImageEditDialog(true);
        }
    };

    const updateImage = () => {
        const attributes = {
            src: imageUrl,
            alt: imageAlt,
            width: imageWidth || null,
            height: imageHeight || null,
            float: imageFloat !== 'none' ? imageFloat : null,
        };

        editor.chain().focus().updateAttributes('image', attributes).run();
        setImageEditDialog(false);
    };

    const setLink = () => {
        const previousUrl = editor?.getAttributes('link').href || '';
        const url = window.prompt('Enter URL:', previousUrl);

        if (url === null || !editor) return;

        if (url === '') {
            editor.chain().focus().extendMarkRange('link').unsetLink().run();
            return;
        }

        editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
    };

    const fontSizes = [
        '8pt', '9pt', '10pt', '10.5pt', '11pt', '12pt', '14pt', '16pt', '18pt', '20pt',
        '22pt', '24pt', '26pt', '28pt', '32pt', '36pt', '40pt', '44pt', '48pt', '54pt',
        '60pt', '66pt', '72pt', '80pt', '88pt', '96pt',
    ];

    const lineHeights = ['1.0', '1.08', '1.15', '1.2', '1.5', '1.6', '2.0', '2.5', '3.0'];

    const [lineHeightNumber, setLineHeightNumber] = useState(getCurrentLineHeight() || '1.15');

    // Reference dialog state
    const [refDialogOpen, setRefDialogOpen] = useState(false);
    const [refTitle, setRefTitle] = useState('');
    // Raw APA text candidate extracted from selection or entered manually
    const [refApaText, setRefApaText] = useState('');
    // Structured reference fields
    const [refAuthor, setRefAuthor] = useState('');
    const [refSource, setRefSource] = useState('');
    const [refYear, setRefYear] = useState('');
    const [refPages, setRefPages] = useState('');
    const [editingRefId, setEditingRefId] = useState(null);
    const [batchMode, setBatchMode] = useState(false);
    const [batchItems, setBatchItems] = useState([]);
    const [isParsing, setIsParsing] = useState(false);
    // Citation (APA) dialog state - single APA text input
    const [citationDialogOpen, setCitationDialogOpen] = useState(false);
    const [citApaText, setCitApaText] = useState('');
    const [useSelectionAsCitation, setUseSelectionAsCitation] = useState(true);

    // Helper: generate a simple APA-like preview string from fields
    const generateApaPreview = (author, year, title, source, pages) => {
        // Normalize inputs
        const a = (author || '').trim();
        const y = (year || '').trim();
        const t = (title || '').trim();
        const s = (source || '').trim();
        const p = (pages || '').trim();

        // Author: if multiple authors separated by semicolon, convert to comma + & for preview
        let authorText = a;
        if (authorText.includes(';')) {
            const parts = authorText.split(';').map(p => p.trim()).filter(Boolean);
            if (parts.length === 1) authorText = parts[0];
            else if (parts.length === 2) authorText = `${parts[0]} & ${parts[1]}`;
            else authorText = `${parts[0]} et al.`;
        }

        const parts = [];
        if (authorText) parts.push(authorText + (y ? ` (${y}).` : '.'));
        if (t) parts.push(t.endsWith('.') ? t : `${t}.`);
        if (s) parts.push(s.endsWith('.') ? s : `${s}.`);
        if (p) parts.push(`pp. ${p}.`);

        return parts.join(' ');
    };

    // Very small heuristic parser for a single-line/multi-line APA-style citation string.
    // It attempts to extract: author, year, title, source (journal/book), pages.
    const parseApaText = (text) => {
        const t = (text || '').trim();
        if (!t) return {};

        // Find year like (2020)
        const yearMatch = t.match(/\((\d{4})\)/);
        const year = yearMatch ? yearMatch[1] : '';

        // Author: everything before the year parentheses
        let author = '';
        if (yearMatch) {
            const idx = t.indexOf(yearMatch[0]);
            author = t.slice(0, idx).replace(/[.,;\s]+$/, '').trim();
        } else {
            // fallback: take up to the first period as author
            const firstDot = t.indexOf('.');
            if (firstDot > 0 && firstDot < 60) {
                author = t.slice(0, firstDot).trim();
            }
        }

        // After the year, take the remainder
        let after = t;
        if (yearMatch) {
            after = t.slice(t.indexOf(yearMatch[0]) + yearMatch[0].length).trim();
        }

        // Split into sentences by period, but keep possible title subtitles (heuristic: if there are more than 2 sentences, consider all but last as title)
        const sentences = after.split(/\.(?!\d)/).map(s => s.trim()).filter(Boolean);

        let title = '';
        let source = '';
        let pages = '';

        if (sentences.length === 0) {
            // nothing more
        } else if (sentences.length === 1) {
            // Could be "Title. Source, pages." collapsed — try to split by comma+digits
            const s = sentences[0];
            const pagesMatch = s.match(/(pp?\.?\s*)?(\d{1,4}\s*-\s*\d{1,4})/);
            if (pagesMatch) {
                pages = pagesMatch[2];
                // source is the fragment before the pages match's comma
                const before = s.slice(0, pagesMatch.index).trim();
                // if there's a comma, last part after last period/comma is likely source
                const commaIdx = before.lastIndexOf(',');
                if (commaIdx !== -1) {
                    source = before.slice(0, commaIdx).trim();
                } else {
                    // tough guess: split by capitalization / multiple words - fallback assign to source
                    source = before;
                }
            } else {
                // treat whole as title
                title = s;
            }
        } else {
            // Multiple sentences: assume title comprises the first N-1 sentences, source (journal) is last sentence.
            title = sentences.slice(0, -1).join('. ');
            const last = sentences[sentences.length - 1];
            // Try to extract pages from last
            const pagesMatch = last.match(/(pp?\.?\s*)?(\d{1,4}\s*-\s*\d{1,4})/);
            if (pagesMatch) {
                pages = pagesMatch[2];
                // source is last up to pagesMatch
                source = last.slice(0, pagesMatch.index).replace(/[,\.]$/, '').trim();
            } else {
                source = last.replace(/[.,]$/, '').trim();
            }
        }

        // Cleanup: remove trailing punctuation
        title = title.replace(/^\.|\.$/g, '').trim();
        source = source.replace(/^\.|\.$/g, '').trim();
        author = author.replace(/^\.|\.$/g, '').trim();

        // If title empty but there are multiple sentences, fallback to first sentence
        if (!title && sentences.length > 0) title = sentences[0];

        return { author, year, title, source, pages };
    };

    // Submit citation: accept a single APA text input, parse it, create a reference via onAddReference and insert APA in-text citation or link
    const submitCitation = async () => {
        try {
            const parsed = parseApaText(citApaText || '');
            const payload = {
                type: 'citation',
                author: (parsed.author || '').trim(),
                title: (parsed.title || '').trim(),
                source: (parsed.source || '').trim(),
                year: (parsed.year || '').trim(),
                pages: (parsed.pages || '').trim(),
                raw: (citApaText || '').trim(),
            };

            // Let parent create the reference entry and return an object with id
            let created = null;
            if (onAddReference && typeof onAddReference === 'function') {
                try {
                    created = await onAddReference(payload) || null;
                } catch (err) {
                    console.warn('onAddReference threw error for citation:', err);
                }
            }

            // Build APA in-text citation (Author, Year, p. X) using simple heuristics
            const authorForCitation = (parsed.author || '').split(';')[0] || '';
            let shortAuthor = authorForCitation;
            if (shortAuthor.includes(',')) shortAuthor = shortAuthor.split(',')[0].trim();
            if (!shortAuthor && parsed.title) shortAuthor = parsed.title.split(' ')[0];

            const yearText = parsed.year ? parsed.year : 'n.d.';
            const inText = shortAuthor ? `(${shortAuthor}, ${yearText}${parsed.pages ? `, p. ${parsed.pages}` : ''})` : `(${yearText})`;

            // Build link target (in-page anchor)
            const targetId = created && created.id ? `#ref-${created.id}` : '';

            if (editor && editor.chain) {
                const sel = editor.state.selection;

                // Build concise author-year text for the hyperlink
                const authorYearText = shortAuthor ? `${shortAuthor}, ${yearText}` : `${yearText}`;
                const displayText = authorYearText ? `(${authorYearText})` : `(${yearText})`;

                const href = targetId || '';
                const anchorHTML = `<a href="${href}" data-ref-id="${created && created.id ? created.id : ''}" style="text-decoration: underline; color:inherit;">${displayText}</a>`;

                // Replace selection if it's a range, otherwise insert at cursor
                if (sel && sel.from !== sel.to) {
                    editor.chain().focus().deleteRange({ from: sel.from, to: sel.to }).insertContent(anchorHTML).run();
                } else {
                    editor.chain().focus().insertContent(anchorHTML).run();
                }

                // Remove any target attributes from created anchors to keep navigation in-page
                try {
                    const edDom = editor && editor.view && editor.view.dom;
                    if (edDom && created && created.id) {
                        const selector = `a[href*="#ref-${created.id}"]`;
                        const anchors = edDom.querySelectorAll ? edDom.querySelectorAll(selector) : [];
                        anchors.forEach(a => { try { if (a.getAttribute && a.getAttribute('target')) a.removeAttribute('target'); } catch (e) { } });
                    }
                } catch (e) { /* ignore */ }
            }

            setCitationDialogOpen(false);
            setCitApaText('');
        } catch (e) {
            console.warn('submitCitation failed:', e);
        }
    };

    const openReferenceDialog = () => {
        if (isParsing) return; // prevent re-entry
        setIsParsing(true);

        // Open dialog immediately to avoid blocking UI
        setBatchMode(false);
        setBatchItems([]);
        setRefTitle('');
        setRefDialogOpen(true);

        // Get selection bounds first (cheap operation)
        const sel = editor && editor.state && editor.state.selection ? editor.state.selection : null;
        const selFrom = sel ? sel.from : null;
        const selTo = sel ? sel.to : null;

        const parseWork = () => {
            try {
                let selText = '';

                // Only extract text if we have a selection and it's not too large
                if (selFrom != null && selTo != null && selFrom !== selTo) {
                    const posDiff = Math.abs(selTo - selFrom);
                    const MAX_POS_DIFF = 8000; // Increased limit to handle larger text blocks

                    if (posDiff > MAX_POS_DIFF) {
                        window.alert('Selection is too large to auto-parse. Please select a smaller block or paste text into the dialog fields.');
                        setIsParsing(false);
                        return;
                    }

                    // Use setTimeout to make textBetween async and prevent blocking
                    setTimeout(() => {
                        try {
                            selText = editor.view.state.doc.textBetween(selFrom, selTo, '\n');
                            processSelectionText(selText);
                        } catch (e) {
                            console.warn('Failed to extract selection text:', e);
                            setIsParsing(false);
                        }
                    }, 0);
                    return; // Exit here to prevent synchronous processing
                } else {
                    // No selection, process immediately
                    processSelectionText('');
                }
            } catch (error) {
                console.error('Error in parseWork:', error);
                setIsParsing(false);
            }
        };

        // Separate function to process the extracted text
        const processSelectionText = (selText) => {
            try {
                if (selText && selText.trim()) {
                    const lines = selText.split(/\r?\n/).map(l => l.trim()).filter(Boolean);

                    if (lines.length > 1) {
                        // Process in chunks to prevent blocking
                        const chunkSize = 5; // Increased chunk size for better performance with larger text
                        const chunks = [];
                        for (let i = 0; i < lines.length; i += chunkSize) {
                            chunks.push(lines.slice(i, i + chunkSize));
                        }

                        const parsed = [];
                        let chunkIndex = 0;

                        const processChunk = () => {
                            if (chunkIndex >= chunks.length) {
                                // All chunks processed
                                setBatchMode(true);
                                setBatchItems(parsed);

                                // Prefill dialog with first item
                                if (parsed.length > 0) {
                                    setRefTitle(parsed[0].title || 'Untitled');
                                    // description/links removed per user request
                                }
                                setIsParsing(false);
                                return;
                            }

                            // Process current chunk
                            const chunk = chunks[chunkIndex];
                            const chunkParsed = chunk.map(line => {
                                // Simplified parsing to reduce computation
                                const urlMatches = line.match(/https?:\/\/[^\s,;\)]+/g) || [];
                                const wwwMatches = line.match(/www\.[^\s,;\)]+/g) || [];
                                const lineLinks = [
                                    ...urlMatches,
                                    ...wwwMatches.map(l => `http://${l}`)
                                ];

                                let desc = line;
                                lineLinks.forEach(l => {
                                    desc = desc.replace(l.replace('http://', ''), '');
                                });
                                desc = desc.replace(/\s+/g, ' ').trim();

                                // Enhanced title extraction: text before first period
                                let title = '';
                                const dotIdx = desc.indexOf('.');
                                if (dotIdx > 0 && dotIdx < 150) {
                                    title = desc.slice(0, dotIdx).trim();
                                    desc = desc.slice(dotIdx + 1).trim();
                                } else {
                                    title = desc.length <= 100 ? desc : desc.slice(0, 100).trim();
                                    desc = desc.length > title.length ? desc.slice(title.length).trim() : '';
                                }

                                title = title.replace(/[,:;\-]$/, '').trim();
                                return {
                                    original: line,
                                    title: title || 'Untitled',
                                    description: desc || '',
                                    links: lineLinks
                                };
                            });

                            parsed.push(...chunkParsed);
                            chunkIndex++;

                            // Schedule next chunk processing
                            setTimeout(processChunk, 0);
                        };

                        // Start chunk processing
                        processChunk();
                        return;
                    }

                    // Single line processing (simplified)
                    const urlMatches = selText.match(/https?:\/\/[^\s,;\)]+/g) || [];
                    const wwwMatches = selText.match(/www\.[^\s,;\)]+/g) || [];
                    const links = [
                        ...urlMatches,
                        ...wwwMatches.map(l => `http://${l}`)
                    ];

                    let desc = selText;
                    links.forEach(l => {
                        desc = desc.replace(l.replace('http://', ''), '');
                    });
                    desc = desc.replace(/\s+/g, ' ').trim();

                    // Enhanced title extraction
                    let title = '';
                    const dotIdx = desc.indexOf('.');
                    if (dotIdx > 0 && dotIdx < 120) {
                        title = desc.slice(0, dotIdx).trim();
                        desc = desc.slice(dotIdx + 1).trim();
                    } else {
                        title = desc.length <= 100 ? desc : desc.slice(0, 100).trim();
                        if (desc.startsWith(title)) desc = desc.slice(title.length).trim();
                    }

                    setBatchMode(false);
                    setBatchItems([]);
                    // Prefill legacy fields but also store the raw selection as APA text candidate
                    setRefTitle(title || 'Untitled');
                    // description/links removed per user request
                    setRefApaText(selText || '');
                    setIsParsing(false);
                    return;
                }

                // No selection - open empty dialog
                setBatchMode(false);
                setBatchItems([]);
                // Reset fields and APA text
                setRefTitle('');
                setRefApaText('');
                setIsParsing(false);
            } catch (error) {
                console.error('Error processing selection text:', error);
                setIsParsing(false);
            }
        };

        // Defer heavy parsing to avoid blocking the UI
        if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
            requestIdleCallback(parseWork, { timeout: 100 }); // Shorter timeout
        } else {
            setTimeout(parseWork, 0);
        }
    };

    const handleRefSubmit = async () => {
        // Batch mode: create multiple references via parent callback, no editor insertion
        if (batchMode && batchItems && batchItems.length > 0) {
            for (const item of batchItems) {
                const payload = { type: 'reference', author: '', title: item.title || 'Untitled', source: '', year: '', pages: '' };
                try {
                    if (onAddReference && typeof onAddReference === 'function') {
                        onAddReference(payload);
                    }
                } catch (err) {
                    console.warn('onAddReference threw error for batch item:', err);
                }
            }

            setBatchMode(false);
            setBatchItems([]);
            setRefDialogOpen(false);
            setRefTitle('');
            return;
        }

        // Single reference path
        let payload = null;
        if (refApaText && String(refApaText || '').trim()) {
            const p = parseApaText(refApaText || '');
            payload = {
                type: 'reference',
                raw: String(refApaText || '').trim(),
                author: (p.author || '').trim(),
                title: (p.title || '').trim() || (refTitle || '').trim(),
                source: (p.source || '').trim(),
                year: (p.year || '').trim(),
                pages: (p.pages || '').trim(),
            };
        } else {
            payload = {
                type: 'reference',
                author: (refAuthor || '').trim(),
                title: (refTitle || 'Untitled').trim(),
                source: (refSource || '').trim(),
                year: (refYear || '').trim(),
                pages: (refPages || '').trim(),
            };
        }

        // If editing an existing reference, call onEditReference and update any in-editor paragraph
        if (editingRefId) {
            try {
                const updated = { id: String(editingRefId), ...payload };
                if (onEditReference && typeof onEditReference === 'function') {
                    try { onEditReference(updated); } catch (err) { console.warn('onEditReference threw error:', err); }
                }

                // Try to update any in-editor paragraph with id `ref-<id>`
                try {
                    const edDom = editor && editor.view && editor.view.dom;
                    if (edDom) {
                        const el = edDom.querySelector ? edDom.querySelector(`#ref-${String(editingRefId)}`) : null;
                        if (el) {
                            // replace inner text with formatted APA
                            const formatApa = (p) => {
                                if (!p) return '';
                                if (p.raw && String(p.raw || '').trim()) return String(p.raw).trim();
                                const parts = [];
                                if (p.author) parts.push(p.author.trim());
                                if (p.year) parts.push(`(${p.year.trim()}).`); else parts.push('(n.d.).');
                                if (p.title) parts.push(`${p.title.trim()}.`);
                                const src = p.source ? p.source.trim() : '';
                                const pages = p.pages ? p.pages.trim() : '';
                                if (src && pages) parts.push(`${src}, ${pages}.`);
                                else if (src) parts.push(`${src}.`);
                                else if (pages) parts.push(`${pages}.`);
                                return parts.join(' ').replace(/\s+/g, ' ').trim();
                            };
                            el.textContent = formatApa(updated);
                        }
                    }
                } catch (e) { /* ignore DOM update errors */ }
            } catch (err) {
                console.warn('onEditReference failed:', err);
            }
        } else {
            // Create new reference via parent
            let created = null;
            try {
                if (onAddReference && typeof onAddReference === 'function') {
                    try { created = await onAddReference(payload) || null; } catch (err) { console.warn('onAddReference threw error:', err); }
                }
            } catch (err) {
                console.warn('onAddReference threw error:', err);
            }

            // Insert concise author (year) hyperlink into editor (inline) that links to the reference in the panel
            try {
                if (editor && editor.chain) {
                    const escapeHtml = (str) => String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

                    // Build display: prefer structured author and year
                    const authorText = (payload.author || '').trim();
                    const yearText = (payload.year || '').trim() || 'n.d.';
                    let displayText = '';
                    if (authorText) {
                        displayText = `${authorText} (${yearText})`;
                    } else {
                        // Fallback: use parsed title or raw
                        const fallback = (payload.title || payload.raw || '').trim();
                        displayText = fallback ? `${fallback} (${yearText})` : `Reference (${yearText})`;
                    }

                    const sel = editor.state.selection;
                    const refId = created && created.id ? String(created.id) : '';
                    const href = refId ? `#ref-${refId}` : '';

                    const anchorHTML = `<a href="${href}" data-ref-id="${refId}" style="text-decoration: underline; color:inherit;">${escapeHtml(displayText)}</a>`;

                    if (sel && sel.from !== sel.to) {
                        editor.chain().focus().deleteRange({ from: sel.from, to: sel.to }).insertContent(anchorHTML).run();
                    } else {
                        editor.chain().focus().insertContent(anchorHTML).run();
                    }

                    // Remove any target attributes from created anchors to keep navigation in-page
                    try {
                        const edDom = editor && editor.view && editor.view.dom;
                        if (edDom && refId) {
                            const selector = `a[href*="#ref-${refId}"]`;
                            const anchors = edDom.querySelectorAll ? edDom.querySelectorAll(selector) : [];
                            anchors.forEach(a => { try { if (a.getAttribute && a.getAttribute('target')) a.removeAttribute('target'); } catch (e) { } });
                        }
                    } catch (e) { /* ignore */ }
                }
            } catch (e) { console.warn('Failed to insert APA reference anchor in editor:', e); }
        }

        // close dialog and reset edit state
        setEditingRefId(null);
        setRefDialogOpen(false);
        // clear dialog inputs so values are not kept
        setRefTitle('');
        setRefApaText('');
        setRefAuthor('');
        setRefSource('');
        setRefYear('');
        setRefPages('');
    };


    useEffect(() => {
        try {
            const current = getCurrentLineHeight();
            if (current) setLineHeightNumber(String(current));
        } catch (e) { }
    }, [detectedFormatting, editor, getCurrentLineHeight]);

    const fontFamilies = availableFonts.length > 0 ? availableFonts : [
        'Times New Roman', 'Arial', 'Cambria', 'Georgia', 'Verdana', 'Courier New', 'Calibri',
        'Helvetica', 'Tahoma', 'Trebuchet MS', 'Century Gothic', 'Book Antiqua', 'Palatino Linotype',
        'Impact', 'Arial Black', 'Comic Sans MS', 'Lucida Console', 'Garamond', 'Franklin Gothic Medium',
        'Segoe UI', 'Open Sans', 'Roboto', 'Lato', 'Montserrat', 'Source Sans Pro', 'Raleway',
        'Poppins', 'Nunito', 'Playfair Display', 'Merriweather', 'PT Sans', 'PT Serif', 'Lora',
        'Crimson Text', 'Work Sans', 'Fira Sans', 'IBM Plex Sans', 'IBM Plex Serif',
        'Cormorant Garamond', 'EB Garamond', 'Libre Baskerville', 'Libre Franklin', 'Noto Sans',
        'Noto Serif', 'Quicksand', 'Rubik', 'Inter', 'DM Sans', 'Space Grotesk', 'JetBrains Mono', 'Fira Code',
    ];

    // FIXED: Improved color change handlers with better persistence
    const handleTextColorChange = (newColor) => {
        try {
            if (!editor) return;

            // Store the current selection
            const sel = editor.state.selection;
            const currentSelection = { from: sel.from, to: sel.to };

            // Set persistence flags and values
            lastManualColorChange.current = Date.now();
            lastManualColorValue.current = newColor;
            persistColorUntilNewSelection.current = true;

            // Update local state immediately for UI feedback
            setDetectedColor(newColor);

            // Apply color to the editor
            editor.chain().focus().setColor(newColor).run();

            // Set stored marks for future typing
            requestAnimationFrame(() => {
                try {
                    const { tr } = editor.state;
                    const colorMark = editor.schema.marks.textStyle.create({ color: newColor });
                    const existingMarks = tr.storedMarks || [];
                    const filteredMarks = existingMarks.filter(mark =>
                        mark.type.name !== 'textStyle' || !mark.attrs.color
                    );
                    tr.setStoredMarks([...filteredMarks, colorMark]);
                    editor.view.dispatch(tr);

                    // Restore selection if it was a range
                    if (currentSelection.from !== currentSelection.to) {
                        editor.chain().setTextSelection(currentSelection).run();
                    }
                } catch (e) {
                    console.warn('Error setting stored marks for color:', e);
                }
            });

            // Set up automatic persistence clearing after 10 seconds of no activity
            if (colorPersistenceTimer.current) {
                clearTimeout(colorPersistenceTimer.current);
            }
            colorPersistenceTimer.current = setTimeout(() => {
                persistColorUntilNewSelection.current = false;
                lastManualColorValue.current = null;
            }, 10000);

            console.log('🎨 Text color changed to:', newColor, 'Persistence enabled');
        } catch (error) {
            console.error('Error handling text color change:', error);
        }
    };

    const handleHighlightColorChange = (newColor) => {
        try {
            if (!editor) return;

            // Store the current selection
            const sel = editor.state.selection;
            const currentSelection = { from: sel.from, to: sel.to };

            // Set persistence flags and values
            lastManualColorChange.current = Date.now();
            lastManualHighlightValue.current = newColor;
            persistHighlightUntilNewSelection.current = true;

            // Update local state immediately for UI feedback
            setDetectedHighlight(newColor);

            // Apply highlight to the editor
            editor.chain().focus().setHighlight({ color: newColor }).run();

            // Set stored marks for future typing
            requestAnimationFrame(() => {
                try {
                    const { tr } = editor.state;
                    const highlightMark = editor.schema.marks.highlight.create({ color: newColor });
                    const existingMarks = tr.storedMarks || [];
                    const filteredMarks = existingMarks.filter(mark => mark.type.name !== 'highlight');
                    tr.setStoredMarks([...filteredMarks, highlightMark]);
                    editor.view.dispatch(tr);

                    // Restore selection if it was a range
                    if (currentSelection.from !== currentSelection.to) {
                        editor.chain().setTextSelection(currentSelection).run();
                    }
                } catch (e) {
                    console.warn('Error setting stored marks for highlight:', e);
                }
            });

            // Set up automatic persistence clearing after 10 seconds of no activity
            if (highlightPersistenceTimer.current) {
                clearTimeout(highlightPersistenceTimer.current);
            }
            highlightPersistenceTimer.current = setTimeout(() => {
                persistHighlightUntilNewSelection.current = false;
                lastManualHighlightValue.current = null;
            }, 10000);

            console.log('🎨 Highlight color changed to:', newColor, 'Persistence enabled');
        } catch (error) {
            console.error('Error handling highlight color change:', error);
        }
    };

    if (!editor) {
        return null;
    }

    return (
        <>
            <Box
                className="compact-toolbar"
                sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 1,
                    p: 1,
                    bgcolor: '#f8f9fa',
                    borderBottom: '1px solid #e0e0e0',
                    borderRadius: 1,
                    boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                    position: 'relative', // Add relative positioning for absolute children
                }}
            >
                {/* Comment buttons moved to bottom-right */}
                {/* Current Format Display */}
                {/* <Box sx={{ mb: 1 }}>
          <Alert
            severity="info"
            variant="outlined"
            sx={{
              py: 0.5,
              '& .MuiAlert-message': { py: 0 },
              bgcolor: 'rgba(25, 118, 210, 0.02)',
            }}
          >
            <Stack direction="row" spacing={0.5} alignItems="center" flexWrap="wrap">
              <Typography
                variant="caption"
                sx={{ mr: 1, color: 'text.secondary', fontWeight: 500 }}
              >
                Current Format:
              </Typography>
              {formatChips}
            </Stack>
          </Alert>
        </Box> */}

                {/* Enhanced formatting info display */}
                {detectedFormatting && Object.keys(detectedFormatting).length > 0 && (
                    <Box sx={{ mb: 1 }}>
                        {/* <Paper
              elevation={0}
              sx={{
                p: 1,
                bgcolor: 'rgba(0, 0, 0, 0.02)',
                border: '1px solid rgba(0, 0, 0, 0.08)',
                borderRadius: 1,
              }}
            >
              <Typography
                variant="caption"
                sx={{ fontWeight: 500, color: 'text.secondary', mb: 0.5, display: 'block' }}
              >
                Detailed Formatting (Word-like):
              </Typography>

              <Grid container spacing={1}>
                <Grid item xs={12} sm={4}>
                  <Typography variant="caption" color="text.secondary">
                    <strong>Font:</strong> {getCurrentFontFamily()}, {getCurrentFontSize()}
                  </Typography>
                </Grid>

                <Grid item xs={12} sm={3}>
                  <Typography variant="caption" color="text.secondary">
                    <strong>Line Height:</strong> {getCurrentLineHeight()}
                  </Typography>
                </Grid>

                <Grid item xs={12} sm={2}>
                  <Typography variant="caption" color="text.secondary">
                    <strong>Align:</strong> {getCurrentAlignment()}
                  </Typography>
                </Grid>

                <Grid item xs={12} sm={3}>
                  <Typography variant="caption" color="text.secondary">
                    <strong>Style:</strong>{' '}
                    {getCurrentHeadingLevel() === 'paragraph'
                      ? 'Normal'
                      : getCurrentHeadingLevel().toUpperCase()}
                  </Typography>
                </Grid>
              </Grid>
            </Paper> */}
                    </Box>
                )}

                {/* Main Enhanced Toolbar */}
                <Box
                    sx={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: 0.5,
                        alignItems: 'center',
                    }}
                >
                    {/* Undo/Redo */}
                    <ButtonGroup size="small">
                        <Tooltip title="Undo">
                            <IconButton
                                onClick={() => editor.chain().focus().undo().run()}
                                disabled={!editor.can().undo() || disabled}
                                sx={getButtonStyles(false)}
                            >
                                <Undo fontSize="small" />
                            </IconButton>
                        </Tooltip>
                        // Replace your current footnote button with this code:


                        <Tooltip title="Redo">
                            <IconButton
                                onClick={() => editor.chain().focus().redo().run()}
                                disabled={!editor.can().redo() || disabled}
                                sx={getButtonStyles(false)}
                            >
                                <Redo fontSize="small" />
                            </IconButton>
                        </Tooltip>
                    </ButtonGroup>

                    <Divider orientation="vertical" flexItem sx={{ height: 24, my: 0.5 }} />

                    {/* Enhanced Font Controls */}
                    <FormControl size="small" sx={{ minWidth: 140 }}>
                        <Select
                            value={getCurrentFontFamily()}
                            onChange={async (e) => {
                                const selectedFont = e.target.value;
                                if (selectedFont === 'default') {
                                    editor.chain().focus().unsetFontFamily().run();
                                } else {
                                    try {
                                        const loadedFont = await fontLoader.ensureFontAvailable(selectedFont);
                                        editor.chain().focus().setFontFamily(loadedFont).run();

                                        const updatedFonts = fontLoader.getAvailableFonts();
                                        setAvailableFonts(updatedFonts);
                                    } catch (error) {
                                        console.warn('Failed to load font:', selectedFont, error);
                                        editor.chain().focus().setFontFamily(selectedFont).run();
                                    }
                                }
                            }}
                            disabled={!editor || disabled}
                            startAdornment={<FontDownload fontSize="small" sx={{ mr: 0.5 }} />}
                        >
                            {getCurrentFontFamily() && !fontFamilies.includes(getCurrentFontFamily()) && (
                                <MenuItem key={getCurrentFontFamily()} value={getCurrentFontFamily()} sx={{
                                    fontFamily: getCurrentFontFamily(),
                                    bgcolor: 'rgba(25,118,210,0.08)',
                                    fontWeight: 'bold'
                                }}>
                                    {getCurrentFontFamily()} (Document Font)
                                </MenuItem>
                            )}
                            {fontFamilies.map(font => (
                                <MenuItem key={font} value={font} sx={{ fontFamily: font }}>
                                    {font}
                                </MenuItem>
                            ))}
                        </Select>
                    </FormControl>

                    {/* Font Size Controls */}
                    <FormControl size="small" sx={{ minWidth: 160, display: 'flex', flexDirection: 'row', gap: 0.5, alignItems: 'center' }}>
                        <TextField
                            size="small"
                            type="number"
                            inputProps={{ min: 1, max: 96, step: 1 }}
                            value={fontSizeNumber}
                            onChange={e => {
                                const raw = e.target.value;
                                const num = raw === '' ? '' : Math.max(1, Math.min(96, parseInt(String(raw).replace(/\D/g, ''), 10)));
                                setFontSizeNumber(num === '' ? '' : num);

                                if (num !== '' && editor && editor.chain) {
                                    const value = `${num}pt`;
                                    try {
                                        editor.chain().focus().setFontSize(value).run();
                                    } catch (err) {
                                        console.warn('Failed to set font size from numeric input', err);
                                    }
                                }
                            }}
                            sx={{ width: 72 }}
                            disabled={!editor || disabled}
                        />

                        <Select
                            value={getCurrentFontSize()}
                            onChange={e => {
                                const selected = e.target.value;
                                const parsed = String(selected).replace(/pt$/i, '');
                                const num = parseFloat(parsed) || 11;
                                setFontSizeNumber(Math.round(num));
                                editor.chain().focus().setFontSize(selected).run();
                            }}
                            disabled={!editor || disabled}
                            startAdornment={<FormatSize fontSize="small" sx={{ mr: 0.5 }} />}
                            sx={{ minWidth: 80 }}
                        >
                            {fontSizes.map(size => (
                                <MenuItem key={size} value={size}>
                                    {size}
                                </MenuItem>
                            ))}
                        </Select>
                    </FormControl>

                    {/* Line Height Controls */}
                    <FormControl size="small" sx={{ minWidth: 140, display: 'flex', gap: 0.5, alignItems: 'center' }}>
                        <Select
                            value={lineHeightNumber}
                            onChange={e => {
                                const value = e.target.value;
                                setLineHeightNumber(String(value));
                                try {
                                    if (editor && editor.commands && typeof editor.commands.setLineHeight === 'function') {
                                        editor.chain().focus().setLineHeight(value).run();
                                    } else if (editor && editor.commands && typeof editor.commands.updateAttributes === 'function') {
                                        if (editor.isActive('heading')) {
                                            editor.chain().focus().updateAttributes('heading', { lineHeight: value }).run();
                                        } else {
                                            editor.chain().focus().updateAttributes('paragraph', { lineHeight: value }).run();
                                        }
                                    }
                                } catch (err) {
                                    console.warn('Failed to set line-height', err);
                                }
                            }}
                            disabled={!editor || disabled}
                            startAdornment={<FormatLineSpacing fontSize="small" sx={{ mr: 0.5 }} />}
                            sx={{ minWidth: 80 }}
                        >
                            {lineHeights.map(height => (
                                <MenuItem key={height} value={height}>
                                    {height}
                                </MenuItem>
                            ))}
                        </Select>
                    </FormControl>

                    <Divider orientation="vertical" flexItem sx={{ height: 24, my: 0.5 }} />

                    {/* Text Formatting */}
                    <ButtonGroup size="small">
                        <Tooltip title="Bold">
                            <IconButton
                                onClick={() => editor.chain().focus().toggleBold().run()}
                                disabled={disabled}
                                sx={getButtonStyles(currentFormats.bold)}
                            >
                                <FormatBold fontSize="small" />
                            </IconButton>
                        </Tooltip>
                        <Tooltip title="Italic">
                            <IconButton
                                onClick={() => editor.chain().focus().toggleItalic().run()}
                                disabled={disabled}
                                sx={getButtonStyles(currentFormats.italic)}
                            >
                                <FormatItalic fontSize="small" />
                            </IconButton>
                        </Tooltip>
                        <Tooltip title="Underline">
                            <IconButton
                                onClick={() => editor.chain().focus().toggleUnderline().run()}
                                disabled={disabled}
                                sx={getButtonStyles(currentFormats.underline)}
                            >
                                <FormatUnderlined fontSize="small" />
                            </IconButton>
                        </Tooltip>
                        <Tooltip title="Strikethrough">
                            <IconButton
                                onClick={() => editor.chain().focus().toggleStrike().run()}
                                disabled={disabled}
                                sx={getButtonStyles(currentFormats.strike)}
                            >
                                <FormatStrikethrough fontSize="small" />
                            </IconButton>
                        </Tooltip>
                    </ButtonGroup>

                    <Divider orientation="vertical" flexItem sx={{ height: 24, my: 0.5 }} />

                    {/* FIXED: Improved Color Controls with better persistence */}
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Tooltip title={`Text Color: ${getCurrentTextColor()}`}>
                            <Box sx={{ display: 'flex', alignItems: 'center' }}>
                                <FormatColorText fontSize="small" sx={{ mr: 0.5, color: '#000' }} />

                                <Box
                                    onClick={() => {
                                        const el = document.getElementById('tiptap-text-color-input');
                                        if (el) el.click();
                                    }}
                                    sx={{
                                        width: 18,
                                        height: 18,
                                        borderRadius: '4px',
                                        border: '1px solid #ccc',
                                        background: getCurrentTextColor(),
                                        mr: 1,
                                        cursor: editor && !disabled ? 'pointer' : 'not-allowed',
                                        '&:hover': {
                                            transform: 'scale(1.1)',
                                            transition: 'transform 0.1s ease',
                                        }
                                    }}
                                />

                                <input
                                    id="tiptap-text-color-input"
                                    type="color"
                                    onChange={e => handleTextColorChange(e.target.value)}
                                    value={getCurrentTextColor()}
                                    disabled={!editor || disabled}
                                    style={{ display: 'none' }}
                                />
                            </Box>
                        </Tooltip>

                        <Tooltip title={`Highlight Color: ${getCurrentHighlightColor()}`}>
                            <Box sx={{ display: 'flex', alignItems: 'center' }}>
                                <Palette fontSize="small" sx={{ mr: 0.5, color: '#000' }} />

                                <Box
                                    onClick={() => {
                                        const el = document.getElementById('tiptap-highlight-color-input');
                                        if (el) el.click();
                                    }}
                                    sx={{
                                        width: 18,
                                        height: 18,
                                        borderRadius: '4px',
                                        border: '1px solid #ccc',
                                        background: getCurrentHighlightColor(),
                                        mr: 1,
                                        cursor: editor && !disabled ? 'pointer' : 'not-allowed',
                                        '&:hover': {
                                            transform: 'scale(1.1)',
                                            transition: 'transform 0.1s ease',
                                        }
                                    }}
                                />

                                <input
                                    id="tiptap-highlight-color-input"
                                    type="color"
                                    onChange={e => handleHighlightColorChange(e.target.value)}
                                    value={getCurrentHighlightColor()}
                                    disabled={!editor || disabled}
                                    style={{ display: 'none' }}
                                />
                            </Box>
                        </Tooltip>
                    </Box>

                    <Divider orientation="vertical" flexItem sx={{ height: 24, my: 0.5 }} />

                    {/* Alignment Controls */}
                    <ButtonGroup size="small">
                        <Tooltip title="Align Left">
                            <IconButton
                                onClick={() => editor.chain().focus().setTextAlign('left').run()}
                                disabled={disabled}
                                sx={getButtonStyles(getCurrentAlignment() === 'left')}
                            >
                                <FormatAlignLeft fontSize="small" />
                            </IconButton>
                        </Tooltip>
                        <Tooltip title="Align Center">
                            <IconButton
                                onClick={() => editor.chain().focus().setTextAlign('center').run()}
                                disabled={disabled}
                                sx={getButtonStyles(getCurrentAlignment() === 'center')}
                            >
                                <FormatAlignCenter fontSize="small" />
                            </IconButton>
                        </Tooltip>
                        <Tooltip title="Align Right">
                            <IconButton
                                onClick={() => editor.chain().focus().setTextAlign('right').run()}
                                disabled={disabled}
                                sx={getButtonStyles(getCurrentAlignment() === 'right')}
                            >
                                <FormatAlignRight fontSize="small" />
                            </IconButton>
                        </Tooltip>
                        <Tooltip title="Justify">
                            <IconButton
                                onClick={() => editor.chain().focus().setTextAlign('justify').run()}
                                disabled={disabled}
                                sx={getButtonStyles(getCurrentAlignment() === 'justify')}
                            >
                                <FormatAlignJustify fontSize="small" />
                            </IconButton>
                        </Tooltip>
                    </ButtonGroup>

                    <Divider orientation="vertical" flexItem sx={{ height: 24, my: 0.5 }} />

                    {/* Lists */}
                    <ButtonGroup size="small">
                        <Tooltip title="Bullet List">
                            <IconButton
                                onClick={() => editor.chain().focus().toggleBulletList().run()}
                                disabled={disabled}
                                sx={getButtonStyles(currentFormats.bulletList)}
                            >
                                <FormatListBulleted fontSize="small" />
                            </IconButton>
                        </Tooltip>
                        <Tooltip title="Numbered List">
                            <IconButton
                                onClick={() => editor.chain().focus().toggleOrderedList().run()}
                                disabled={disabled}
                                sx={getButtonStyles(currentFormats.orderedList)}
                            >
                                <FormatListNumbered fontSize="small" />
                            </IconButton>
                        </Tooltip>
                    </ButtonGroup>

                    <Divider orientation="vertical" flexItem sx={{ height: 24, my: 0.5 }} />

                    {/* Insert Elements */}
                    <ButtonGroup size="small">
                        <Tooltip title="Quote">
                            <IconButton
                                onClick={() => editor.chain().focus().toggleBlockquote().run()}
                                disabled={disabled}
                                sx={getButtonStyles(currentFormats.blockquote)}
                            >
                                <FormatQuote fontSize="small" />
                            </IconButton>
                        </Tooltip>

                        <Tooltip title="Insert Table">
                            <IconButton
                                onClick={() =>
                                    editor.commands.insertTable({ rows: 3, cols: 3, withHeaderRow: true })
                                }
                                disabled={disabled}
                                sx={getButtonStyles(currentFormats.table)}
                            >
                                <TableChart fontSize="small" />
                            </IconButton>
                        </Tooltip>

                        <Tooltip title="Add Link">
                            <IconButton
                                onClick={setLink}
                                disabled={disabled}
                                sx={getButtonStyles(currentFormats.link)}
                            >
                                <Link fontSize="small" />
                            </IconButton>
                        </Tooltip>

                        <Tooltip title="Add Reference">
                            <IconButton
                                onClick={async () => {
                                    // Try to auto-create a reference from the selected text (like Add Citation)
                                    try {
                                        const sel = editor && editor.state && editor.state.selection ? editor.state.selection : null;
                                        if (sel && sel.from !== sel.to && editor && editor.view) {
                                            const txt = editor.view.state.doc.textBetween(sel.from, sel.to, ' ');
                                            const parsed = parseApaText(txt || '');

                                            const hasParsed = parsed && (parsed.title || parsed.author || parsed.source || parsed.year || parsed.pages);
                                            if (hasParsed) {
                                                const payload = {
                                                    type: 'reference',
                                                    raw: String(txt || '').trim(),
                                                    author: (parsed.author || '').trim(),
                                                    title: (parsed.title || '').trim() || 'Untitled',
                                                    source: (parsed.source || '').trim(),
                                                    year: (parsed.year || '').trim(),
                                                    pages: (parsed.pages || '').trim(),
                                                };

                                                let created = null;
                                                if (onAddReference && typeof onAddReference === 'function') {
                                                    try { created = await onAddReference(payload) || null; } catch (err) { console.warn('onAddReference threw error:', err); }
                                                }

                                                // Insert APA paragraph replacing the selection, and attach id if available
                                                try {
                                                    if (editor && editor.chain) {
                                                        // basic APA formatter & escaper
                                                        const escapeHtml = (str) => String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
                                                        const formatApa = (p) => {
                                                            if (!p) return '';
                                                            if (p.raw && String(p.raw || '').trim()) return String(p.raw).trim();
                                                            const parts = [];
                                                            if (p.author) parts.push(p.author.trim());
                                                            if (p.year) parts.push(`(${p.year.trim()}).`); else parts.push('(n.d.).');
                                                            if (p.title) parts.push(`${p.title.trim()}.`);
                                                            const src = p.source ? p.source.trim() : '';
                                                            const pages = p.pages ? p.pages.trim() : '';
                                                            if (src && pages) parts.push(`${src}, ${pages}.`);
                                                            else if (src) parts.push(`${src}.`);
                                                            else if (pages) parts.push(`${pages}.`);
                                                            return parts.join(' ').replace(/\s+/g, ' ').trim();
                                                        };

                                                        const apaText = formatApa(payload) || 'Reference';
                                                        // replace selection
                                                        editor.chain().focus().deleteRange({ from: sel.from, to: sel.to }).run();
                                                        const anchorId = created && created.id ? `ref-${created.id}` : null;
                                                        const paraHTML = anchorId
                                                            ? `<p id="${anchorId}" style="margin: 0; padding: 2px 0; font-size: 10pt;">${escapeHtml(apaText)}</p>`
                                                            : `<p style="margin: 0; padding: 2px 0; font-size: 10pt;">${escapeHtml(apaText)}</p>`;
                                                        editor.chain().focus().insertContent(paraHTML).run();
                                                    }
                                                } catch (e) { console.warn('Failed to insert APA reference in editor (auto):', e); }

                                                return; // done
                                            }
                                        }
                                    } catch (e) {
                                        console.warn('Auto add reference failed:', e);
                                    }

                                    // Fallback: open dialog for manual entry
                                    openReferenceDialog();
                                }}
                                disabled={disabled}
                                sx={getButtonStyles(false)}
                            >
                                <Info fontSize="small" />
                            </IconButton>
                        </Tooltip>
                        <Tooltip title="Add Citation (APA)">
                            <IconButton
                                onClick={() => {
                                    // Prefill from selection if present
                                    try {
                                        const sel = editor && editor.state && editor.state.selection ? editor.state.selection : null;
                                        if (sel && sel.from !== sel.to && editor && editor.view) {
                                            const txt = editor.view.state.doc.textBetween(sel.from, sel.to, ' ');
                                            setCitApaText(txt.slice(0, 100));
                                            setUseSelectionAsCitation(true);
                                        } else {
                                            setCitApaText('');
                                            setUseSelectionAsCitation(false);
                                        }
                                    } catch (e) { setUseSelectionAsCitation(false); }
                                    setCitApaText('');
                                    setCitationDialogOpen(true);
                                }}
                                disabled={disabled}
                                sx={getButtonStyles(false)}
                            >
                                <MenuBook fontSize="small" />
                            </IconButton>
                        </Tooltip>
                        {/* Footnote controls placed next to Citation */}
                        <Tooltip title="Add Footnote">
                            <IconButton
                                onClick={() => {
                                    try {
                                        // Prefer the parent callback (wired in default.jsx) which
                                        // attempts the tiptap-footnotes extension first and falls
                                        // back to the legacy DOM manager. If the parent provided
                                        // a handler, call it then open the footnotes panel.
                                        if (typeof onAddFootnote === 'function') {
                                            try {
                                                const res = onAddFootnote();
                                                // If the parent returns a promise, we don't await here to avoid blocking UI.
                                            } catch (err) {
                                                console.warn(' threw:', err);
                                            }
                                            // Open the footnotes panel so the user sees the created footnote
                                            window.dispatchEvent(new CustomEvent('tiptap:show-footnotes'));
                                            return;
                                        }

                                        // Access footnote manager via global app ref
                                        if (window.footnoteManager && typeof window.footnoteManager.addFootnote === 'function') {
                                            window.footnoteManager.addFootnote();
                                            window.dispatchEvent(new CustomEvent('tiptap:show-footnotes'));
                                        } else {
                                            // Fallback: dispatch event for footnote manager to handle
                                            window.dispatchEvent(new CustomEvent('tiptap:add-footnote'));
                                            // Also show the footnotes panel (manager should have added footnote)
                                            window.dispatchEvent(new CustomEvent('tiptap:show-footnotes'));
                                        }
                                    } catch (e) {
                                        console.error('Error adding footnote:', e);
                                    }
                                }}
                                disabled={disabled}
                                sx={getButtonStyles(false)}
                            >
                                <sup style={{ fontSize: 14, color: '#1976d2' }}>¹</sup>
                            </IconButton>
                        </Tooltip>

                        <Tooltip title="Show Footnotes">
                            <IconButton
                                onClick={() => {
                                    try {
                                        // Single event - the app shell will toggle panel visibility
                                        window.dispatchEvent(new CustomEvent('tiptap:show-footnotes'));
                                    } catch (err) {
                                        console.warn('show-footnotes dispatch failed', err);
                                    }
                                }}
                                disabled={disabled}
                                sx={getButtonStyles(!!footnotesPanelOpen)}
                            >
                                <sup style={{ fontSize: 14, color: '#1976d2' }}>📝</sup>
                            </IconButton>
                        </Tooltip>
                        {activeReference && (
                            <Tooltip title="Edit Reference">
                                <IconButton
                                    onClick={() => {
                                        try {
                                            // Only allow editing when an activeReference is present (user clicked a title in editor)
                                            if (activeReference) {
                                                setRefTitle(activeReference.title || '');
                                                setEditingRefId(String(activeReference.id));
                                                setRefDialogOpen(true);
                                            } else {
                                                // Fallback behavior: prompt user for id
                                                const ask = window.prompt('Enter reference id to edit (e.g. 1):');
                                                if (!ask) return;
                                                // Ask parent for the reference via custom event
                                                const detail = { id: String(ask.trim()) };
                                                const respEvent = new CustomEvent('tiptap:requestReference', { detail, cancelable: true });
                                                window.dispatchEvent(respEvent);
                                                const resp = window.__tiptap_reference_response || null;
                                                if (resp && resp.id === String(ask.trim()) && resp.data) {
                                                    setRefTitle(resp.data.title || '');
                                                    setEditingRefId(String(resp.id));
                                                    setRefDialogOpen(true);
                                                } else {
                                                    setEditingRefId(String(ask.trim()));
                                                    setRefDialogOpen(true);
                                                }
                                            }
                                        } catch (e) {
                                            console.warn('Edit reference failed:', e);
                                        }
                                    }}
                                    disabled={disabled}
                                    sx={getButtonStyles(false)}
                                >
                                    <Edit fontSize="small" />
                                </IconButton>
                            </Tooltip>
                        )}
                    </ButtonGroup>

                    <Divider orientation="vertical" flexItem sx={{ height: 24, my: 0.5 }} />

                    {/* Image Controls */}
                    <ButtonGroup size="small">
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            onChange={handleImageUpload}
                            style={{ display: 'none' }}
                        />

                        <Tooltip title="Upload Image">
                            <IconButton
                                onClick={() => fileInputRef.current?.click()}
                                disabled={disabled}
                                sx={getButtonStyles(false)}
                            >
                                <PhotoLibrary fontSize="small" />
                            </IconButton>
                        </Tooltip>

                        <Tooltip title="Image from URL">
                            <IconButton
                                onClick={handleImageFromUrl}
                                disabled={disabled}
                                sx={getButtonStyles(false)}
                            >
                                <Image fontSize="small" />
                            </IconButton>
                        </Tooltip>

                        {currentFormats.image && (
                            <Tooltip title="Edit Image">
                                <IconButton
                                    onClick={editSelectedImage}
                                    disabled={disabled}
                                    sx={getButtonStyles(true)}
                                >
                                    <Edit fontSize="small" />
                                </IconButton>
                            </Tooltip>
                        )}
                    </ButtonGroup>
                </Box>
                
                {/* Bottom-right comment buttons */}
                <Box sx={{ position: 'absolute', right: 8, bottom: 8, display: 'flex', gap: 1 }}>
                    {onShowComments && <Button size="small" variant="outlined" onClick={onShowComments}>Show Comments</Button>}
                    {onAddComment && <Button size="small" variant="outlined" onClick={onAddComment}>Add Comment</Button>}
                </Box>
            </Box>

            {/* Image Insert Dialog */}
            <Dialog open={imageDialog} onClose={() => setImageDialog(false)} maxWidth="md" fullWidth>
                <DialogTitle>Insert Image</DialogTitle>
                <DialogContent>
                    <Grid container spacing={2} sx={{ mt: 1 }}>
                        <Grid item xs={12}>
                            <TextField
                                fullWidth
                                label="Image URL"
                                value={imageUrl}
                                onChange={e => setImageUrl(e.target.value)}
                                placeholder="https://example.com/image.jpg or data:image/..."
                            />
                        </Grid>

                        <Grid item xs={12}>
                            <TextField
                                fullWidth
                                label="Alt Text (Description)"
                                value={imageAlt}
                                onChange={e => setImageAlt(e.target.value)}
                                placeholder="Describe the image"
                            />
                        </Grid>

                        <Grid item xs={6}>
                            <TextField
                                fullWidth
                                label="Width"
                                value={imageWidth}
                                onChange={e => setImageWidth(e.target.value)}
                                placeholder="e.g., 300px, 50%, auto"
                            />
                        </Grid>

                        <Grid item xs={6}>
                            <TextField
                                fullWidth
                                label="Height"
                                value={imageHeight}
                                onChange={e => setImageHeight(e.target.value)}
                                placeholder="e.g., 200px, auto"
                            />
                        </Grid>

                        <Grid item xs={12}>
                            <FormControl fullWidth>
                                <InputLabel>Position</InputLabel>
                                <Select
                                    value={imageFloat}
                                    onChange={e => setImageFloat(e.target.value)}
                                    label="Position"
                                >
                                    <MenuItem value="none">Normal</MenuItem>
                                    <MenuItem value="left">Float Left</MenuItem>
                                    <MenuItem value="right">Float Right</MenuItem>
                                </Select>
                            </FormControl>
                        </Grid>

                        {imageUrl && (
                            <Grid item xs={12}>
                                <Card>
                                    <CardContent>
                                        <Typography variant="subtitle2" gutterBottom>
                                            Preview:
                                        </Typography>
                                        <img
                                            src={imageUrl}
                                            alt={imageAlt || 'Preview'}
                                            style={{
                                                maxWidth: '100%',
                                                maxHeight: '200px',
                                                width: imageWidth || 'auto',
                                                height: imageHeight || 'auto',
                                            }}
                                        />
                                    </CardContent>
                                </Card>
                            </Grid>
                        )}
                    </Grid>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setImageEditDialog(false)}>Cancel</Button>
                    <Button onClick={updateImage} variant="contained">
                        Update Image
                    </Button>
                </DialogActions>
            </Dialog>
            {/* Reference Dialog */}
            <Dialog open={refDialogOpen} onClose={() => setRefDialogOpen(false)} maxWidth="sm" fullWidth>
                <DialogTitle>{editingRefId ? 'Edit Reference' : 'Add Reference'}</DialogTitle>
                <DialogContent>
                    <Grid container spacing={2} sx={{ mt: 1 }}>
                        <Grid item xs={12}>
                            <TextField fullWidth label="Author(s)" placeholder="Last, F. M.; Last, F. M." value={refAuthor} onChange={e => setRefAuthor(e.target.value)} sx={{ mb: 1 }} />
                        </Grid>
                        <Grid item xs={12}>
                            <TextField fullWidth label="Title" value={refTitle} onChange={e => setRefTitle(e.target.value)} sx={{ mb: 1 }} />
                        </Grid>
                        <Grid item xs={12} sm={8}>
                            <TextField fullWidth label="Journal / Book" value={refSource} onChange={e => setRefSource(e.target.value)} />
                        </Grid>
                        <Grid item xs={6} sm={2}>
                            <TextField fullWidth label="Year" value={refYear} onChange={e => setRefYear(e.target.value)} />
                        </Grid>
                        <Grid item xs={6} sm={2}>
                            <TextField fullWidth label="Pages" value={refPages} onChange={e => setRefPages(e.target.value)} />
                        </Grid>

                        {/* Description and Links removed per user request */}

                        <Grid item xs={12}>
                            <Typography variant="caption" color="text.secondary">Preview</Typography>
                            <Box sx={{ p: 1, bgcolor: 'grey.50', borderRadius: 1, border: '1px solid', borderColor: 'grey.200', mt: 1 }}>
                                <Typography variant="body2">{generateApaPreview(refAuthor, refYear, refTitle, refSource, refPages)}</Typography>
                            </Box>
                        </Grid>
                    </Grid>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setRefDialogOpen(false)}>Cancel</Button>
                    <Button variant="contained" onClick={handleRefSubmit}>{editingRefId ? 'Update Reference' : 'Add Reference'}</Button>
                </DialogActions>
            </Dialog>

            {/* Citation (APA) Dialog */}
            <Dialog open={citationDialogOpen} onClose={() => setCitationDialogOpen(false)} maxWidth="sm" fullWidth>
                <DialogTitle>Add Citation (APA)</DialogTitle>
                <DialogContent>
                    <Grid container spacing={2} sx={{ mt: 1 }}>
                        <Grid item xs={12}>
                            <TextField
                                fullWidth
                                label="APA Citation Text"
                                multiline
                                rows={3}
                                placeholder={`Samia, W. (2020). Antûn SAADEH's Social-Nationalist Doctrine. Presenting and Reconstructing an Original Economic and Social Theory. Economic alternatives, 492-504.`}
                                value={citApaText}
                                onChange={e => setCitApaText(e.target.value)}
                            />
                        </Grid>

                        <Grid item xs={12}>
                            <Typography variant="caption" color="text.secondary">APA Preview</Typography>
                            <Box sx={{ p: 1, bgcolor: 'grey.50', borderRadius: 1, border: '1px solid', borderColor: 'grey.200', mt: 1 }}>
                                <Typography variant="body2">
                                    {(() => {
                                        const p = parseApaText(citApaText || '');
                                        if (!p || (!p.author && !p.title && !p.source && !p.year && !p.pages)) return 'No parsed data yet.';
                                        return generateApaPreview(p.author, p.year, p.title, p.source, p.pages);
                                    })()}
                                </Typography>
                            </Box>
                        </Grid>

                        <Grid item xs={12}>
                            <FormControl>
                                <InputLabel shrink>Use selection as in-text anchor</InputLabel>
                                <Select
                                    value={useSelectionAsCitation ? 'selection' : 'inline'}
                                    onChange={e => setUseSelectionAsCitation(e.target.value === 'selection')}
                                    label="Use selection as in-text anchor"
                                >
                                    <MenuItem value="selection">Use selected text as citation anchor (replace selection)</MenuItem>
                                    <MenuItem value="inline">Insert inline citation at cursor</MenuItem>
                                </Select>
                            </FormControl>
                        </Grid>
                    </Grid>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setCitationDialogOpen(false)}>Cancel</Button>
                    <Button variant="contained" onClick={submitCitation}>Insert Citation</Button>
                </DialogActions>
            </Dialog>

        </>
    );
};

export default TiptapToolbar;

// Reference Dialog Markup (rendered by the toolbar component when open)
/* NOTE: Dialog is mounted next to the toolbar */
export const ReferenceDialogPlaceholder = () => null;