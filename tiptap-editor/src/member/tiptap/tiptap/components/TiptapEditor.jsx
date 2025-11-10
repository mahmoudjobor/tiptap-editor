import React, { useRef, useMemo, useEffect, useState } from 'react';
import { TextSelection } from 'prosemirror-state';
import { useEditor, EditorContent, Extension } from '@tiptap/react';
import { StarterKit } from '@tiptap/starter-kit';
import Document from '@tiptap/extension-document';
import { Footnotes, Footnote, FootnoteReference } from 'tiptap-footnotes';
import { TextStyle } from '@tiptap/extension-text-style';
import { Mark } from '@tiptap/core';
import { Color } from '@tiptap/extension-color';
import { Link } from '@tiptap/extension-link';
import { Image } from '@tiptap/extension-image';
import { Underline } from '@tiptap/extension-underline';
import { Strike } from '@tiptap/extension-strike';
import { Subscript } from '@tiptap/extension-subscript';
import { Superscript } from '@tiptap/extension-superscript';
import { TextAlign } from '@tiptap/extension-text-align';
import { Highlight } from '@tiptap/extension-highlight';
import { FontFamily } from '@tiptap/extension-font-family';
import { TaskList } from '@tiptap/extension-task-list';
import { TaskItem } from '@tiptap/extension-task-item';
import { Table } from '@tiptap/extension-table';
import { TableRow } from '@tiptap/extension-table-row';
import { TableHeader } from '@tiptap/extension-table-header';
import AdvancedSuggestionMark from '../extensions/AdvancedSuggestionMark';
import { TableCell } from '@tiptap/extension-table-cell';
import { ListItem } from '@tiptap/extension-list-item';
import { OrderedList } from '@tiptap/extension-ordered-list';
import { BulletList } from '@tiptap/extension-bullet-list';
import { Paper, Box } from '@mui/material';
import PaginationExtension from './PaginationExtension';
import ImageToolbar from './ImageToolbar';
import { fontLoader } from '../utils/fontLoader';

// PERFECT Font Size Extension with Word-like support
const PerfectFontSize = Extension.create({
    name: 'fontSize',

    addOptions() {
        return {
            types: ['textStyle'],
        };
    },

    addGlobalAttributes() {
        const types = this.options?.types || ['paragraph']; // Fallback to 'paragraph' if types are undefined
        return [
            {
                types,
                attributes: {
                    fontSize: {
                        default: null,
                        parseHTML: element => {
                            // Check multiple sources for font size
                            const fontSizeStyle = element.style && element.style.fontSize;
                            const dataFontSize = element.getAttribute && (element.getAttribute('data-font-size') || element.getAttribute('data-fontsize'));
                            const sizeAttr = element.getAttribute && element.getAttribute('size');

                            let fontSize = fontSizeStyle || dataFontSize;

                            // Convert size attribute to pt if needed
                            if (!fontSize && sizeAttr) {
                                const sizeMap = { '1': '8pt', '2': '10pt', '3': '12pt', '4': '14pt', '5': '18pt', '6': '24pt', '7': '36pt' };
                                fontSize = sizeMap[sizeAttr] || '12pt';
                            }

                            if (fontSize) {
                                if (fontSize.includes && fontSize.includes('px')) {
                                    const px = parseFloat(fontSize);
                                    return Math.round((px * 72) / 96) + 'pt'; // More accurate px to pt conversion
                                }
                                return fontSize;
                            }
                            return null;
                        },
                        renderHTML: attrs => {
                            if (!attrs.fontSize) return {};
                            return {
                                style: `font-size: ${attrs.fontSize};`
                            };
                        },
                    },
                },
            },
        ];
    },

    addCommands() {
        return {
            setFontSize:
                fontSize =>
                    ({ chain }) => {
                        return chain().setMark('textStyle', { fontSize }).run();
                    },
            unsetFontSize:
                () =>
                    ({ chain }) => {
                        return chain().setMark('textStyle', { fontSize: null }).removeEmptyTextStyle().run();
                    },
        };
    },
});

// PERFECT Line Height Extension with Word-like support
const PerfectLineHeight = Extension.create({
    name: 'lineHeight',

    addOptions() {
        return {
            types: ['heading', 'paragraph', 'listItem'],
            heights: ['1.0', '1.08', '1.15', '1.2', '1.5', '1.6', '2.0', '2.5', '3.0'],
        };
    },

    addGlobalAttributes() {
        const types = this.options?.types || ['paragraph'];
        return [
            {
                types,
                attributes: {
                    lineHeight: {
                        default: null,
                        parseHTML: element => {
                            // Accept inline style or mammoth data attribute 'data-line-spacing'
                            const lhStyle = element.style && element.style.lineHeight;
                            const dataLine = element.getAttribute && element.getAttribute('data-line-spacing');
                            const lineHeight = lhStyle || dataLine;
                            if (lineHeight) {
                                if (lineHeight.includes && lineHeight.includes('px')) {
                                    const fontSize = parseFloat(element.style.fontSize) || 12;
                                    const lineHeightPx = parseFloat(lineHeight);
                                    return (lineHeightPx / fontSize).toFixed(2);
                                }
                                return lineHeight;
                            }
                            return null;
                        },
                        renderHTML: attributes => {
                            if (!attributes.lineHeight) return {};
                            return { style: `line-height: ${attributes.lineHeight}` };
                        },
                    },
                },
            },
        ];
    },

    addCommands() {
        return {
            setLineHeight:
                lineHeight =>
                    ({ chain }) => {
                        return chain().updateAttributes('paragraph', { lineHeight }).run();
                    },
            unsetLineHeight:
                () =>
                    ({ chain }) => {
                        return chain().updateAttributes('paragraph', { lineHeight: null }).run();
                    },
        };
    },
});

// Add PerfectLineHeight, PerfectIndentation, PerfectSpacing back to extensions
const PerfectLineHeightExtension = Extension.create({
    name: 'perfectLineHeight',

    addGlobalAttributes() {
        return [
            {
                types: ['paragraph', 'heading', 'listItem'],
                attributes: {
                    lineHeight: {
                        default: null,
                        parseHTML: element => {
                            return (element.style && element.style.lineHeight) || (element.getAttribute && element.getAttribute('data-line-spacing')) || null;
                        },
                        renderHTML: attrs => attrs.lineHeight ? { style: `line-height: ${attrs.lineHeight};` } : {},
                    },
                },
            },
        ];
    },
});

// PERFECT Indentation Extension for Word-like margins
const PerfectIndentation = Extension.create({
    name: 'indentation',

    addOptions() {
        return {
            types: ['heading', 'paragraph', 'listItem'],
        };
    },

    addGlobalAttributes() {
        const types = this.options?.types || ['paragraph']; // Fallback to 'paragraph' if types are undefined
        return [
            {
                types,
                attributes: {
                    marginLeft: {
                        default: null,
                        parseHTML: element => {
                            // Support inline style or mammoth post-processed data attribute
                            const ml = element.style && element.style.marginLeft;
                            const dataMl = element.getAttribute && element.getAttribute('data-indent-left');
                            return ml || dataMl || null;
                        },
                        renderHTML: attributes => {
                            if (!attributes.marginLeft) {
                                return {};
                            }
                            return { style: `margin-left: ${attributes.marginLeft};` };
                        },
                    },
                    marginRight: {
                        default: null,
                        parseHTML: element => {
                            const mr = element.style && element.style.marginRight;
                            const dataMr = element.getAttribute && element.getAttribute('data-indent-right');
                            return mr || dataMr || null;
                        },
                        renderHTML: attributes => {
                            if (!attributes.marginRight) {
                                return {};
                            }
                            return {
                                style: `margin-right: ${attributes.marginRight};`,
                            };
                        },
                    },
                },
            },
        ];
    },

    addCommands() {
        return {
            setIndentation:
                ({ left, right }) =>
                    ({ chain }) => {
                        const attrs = {};
                        if (left) attrs.marginLeft = left;
                        if (right) attrs.marginRight = right;
                        return chain().updateAttributes('paragraph', attrs).run();
                    },
            increaseIndent:
                () =>
                    ({ chain }) => {
                        return chain().updateAttributes('paragraph', { marginLeft: '36pt' }).run();
                    },
            decreaseIndent:
                () =>
                    ({ chain }) => {
                        return chain().updateAttributes('paragraph', { marginLeft: null }).run();
                    },
        };
    },
});

// PERFECT Spacing Extension for Word-like paragraph spacing
const PerfectSpacing = Extension.create({
    name: 'spacing',

    addOptions() {
        return {
            types: ['heading', 'paragraph', 'listItem'],
        };
    },

    addGlobalAttributes() {
        const types = this.options?.types || ['paragraph'];
        return [
            {
                types,
                attributes: {
                    marginTop: {
                        default: null,
                        parseHTML: element => {
                            return (element.style && element.style.marginTop) || (element.getAttribute && element.getAttribute('data-spacing-before')) || null;
                        },
                        renderHTML: attributes => attributes.marginTop ? { style: `margin-top: ${attributes.marginTop}` } : {},
                    },
                    marginBottom: {
                        default: null,
                        parseHTML: element => {
                            return (element.style && element.style.marginBottom) || (element.getAttribute && element.getAttribute('data-spacing-after')) || null;
                        },
                        renderHTML: attributes => attributes.marginBottom ? { style: `margin-bottom: ${attributes.marginBottom}` } : {},
                    },
                },
            },
        ];
    },

    addCommands() {
        return {
            setSpacing:
                ({ before, after }) =>
                    ({ chain }) => {
                        const attrs = {};
                        if (before) attrs.marginTop = before;
                        if (after) attrs.marginBottom = after;
                        return chain().updateAttributes('paragraph', attrs).run();
                    },
        };
    },
});

// Simplified Pagination Extension (without complex features that cause errors)
const SimplePaginationExtension = Extension.create({
    name: 'simplePagination',

    addOptions() {
        return {
            pageHeight: 800,
        };
    },

    addGlobalAttributes() {
        const types = this.options?.types || ['paragraph'];
        return [
            {
                types,
                attributes: {
                    lineHeight: {
                        default: null,
                        parseHTML: element => element.style.lineHeight,
                        renderHTML: attributes => {
                            if (!attributes.lineHeight) {
                                return {};
                            }
                            return {
                                style: `line-height: ${attributes.lineHeight}`,
                            };
                        },
                    },
                },
            },
        ];
    },

    addCommands() {
        return {
            setLineHeight:
                lineHeight =>
                    ({ chain }) => {
                        return chain().updateAttributes('paragraph', { lineHeight }).focus().run();
                    },
            unsetLineHeight:
                () =>
                    ({ chain }) => {
                        return chain().resetAttributes('paragraph', 'lineHeight').focus().run();
                    },
        };
    },
});

// Simple Header Extension
const HeaderExtension = Extension.create({
    name: 'documentHeader',

    addStorage() {
        return {
            headerContent: '',
            showHeader: false,
        };
    },

    addCommands() {
        return {
            setHeader: (content) => () => {
                this.storage.headerContent = content;
                this.storage.showHeader = true;
                return true;
            },
            toggleHeader: () => () => {
                this.storage.showHeader = !this.storage.showHeader;
                return true;
            },
        };
    },

    addGlobalAttributes() {
        return [
            {
                types: ['paragraph', 'heading'],
                attributes: {
                    'data-is-header': {
                        default: null,
                        parseHTML: element => element.getAttribute('data-is-header'),
                        renderHTML: attributes => {
                            if (!attributes['data-is-header']) return {};
                            return { 'data-is-header': attributes['data-is-header'] };
                        },
                    },
                },
            },
        ];
    },
});

// Extension for Tab Indentation Support
const TabIndentExtension = Extension.create({
    name: 'tabIndent',

    addKeyboardShortcuts() {
        return {
            'Tab': () => {
                // Add left margin indentation on Tab
                const { selection } = this.editor.state;
                const { from, to } = selection;

                // Get current paragraph
                const paragraph = this.editor.state.doc.nodeAt(from);
                if (paragraph && paragraph.type.name === 'paragraph') {
                    // Add tab indentation class
                    this.editor.commands.updateAttributes('paragraph', {
                        class: 'tab-indent'
                    });

                    // Or add direct margin-left style
                    this.editor.commands.setTextSelection({ from, to });
                    this.editor.commands.updateAttributes('paragraph', {
                        style: 'margin-left: 0.5in;'
                    });
                }

                return true;
            },
            'Shift-Tab': () => {
                // Remove indentation on Shift+Tab
                this.editor.commands.updateAttributes('paragraph', {
                    style: 'margin-left: 0;'
                });
                return true;
            }
        };
    },
});

// Enhanced Font Family Extension for DOCX imports
const EnhancedFontFamily = Extension.create({
    name: 'enhancedFontFamily',

    addGlobalAttributes() {
        return [
            {
                types: ['paragraph', 'heading', 'listItem', 'textStyle'],
                attributes: {
                    fontFamily: {
                        default: null,
                        parseHTML: element => {
                            // Check for inline style first, then data attributes
                            const inlineFont = element.style && element.style.fontFamily;
                            const dataFont = element.getAttribute && element.getAttribute('data-font-family');
                            const faceAttr = element.getAttribute && element.getAttribute('face');

                            // Clean up font family string - remove quotes and take first font
                            let font = inlineFont || dataFont || faceAttr || null;
                            if (font) {
                                font = font.replace(/['"]/g, '').trim();
                                if (font.includes(',')) {
                                    font = font.split(',')[0].trim();
                                }
                            }

                            return font;
                        },
                        renderHTML: attrs => {
                            if (!attrs.fontFamily) return {};
                            return {
                                style: `font-family: ${attrs.fontFamily};`
                            };
                        },
                    },
                },
            },
        ];
    },

    addCommands() {
        return {
            setFontFamily:
                fontFamily =>
                    ({ chain }) => {
                        return chain()
                            .setMark('textStyle', { fontFamily })
                            .run();
                    },
            unsetFontFamily:
                () =>
                    ({ chain }) => {
                        return chain()
                            .setMark('textStyle', { fontFamily: null })
                            .removeEmptyTextStyle()
                            .run();
                    },
        };
    },
});

// Enhanced Text Alignment Extension for DOCX imports
const EnhancedTextAlign = Extension.create({
    name: 'enhancedTextAlign',

    addOptions() {
        return {
            types: ['heading', 'paragraph', 'listItem'],
            alignments: ['left', 'center', 'right', 'justify'],
            defaultAlignment: null, // Don't force any default alignment
        };
    },

    addGlobalAttributes() {
        return [
            {
                types: this.options.types,
                attributes: {
                    textAlign: {
                        default: null,
                        parseHTML: element => {
                            // Check for inline text-align style first
                            const inlineAlign = element.style && element.style.textAlign;
                            const dataAlign = element.getAttribute && element.getAttribute('data-text-align');

                            return inlineAlign || dataAlign || null;
                        },
                        renderHTML: attrs => {
                            if (!attrs.textAlign) return {};
                            return {
                                style: `text-align: ${attrs.textAlign};`
                            };
                        },
                    },
                },
            },
        ];
    },

    addCommands() {
        return {
            setTextAlign:
                alignment =>
                    ({ commands }) => {
                        if (!this.options.alignments.includes(alignment)) {
                            return false;
                        }

                        // Try to apply alignment to the first node type that matches the current selection.
                        // Previously `every` was used which short-circuited if the first type didn't match
                        // and prevented applying the alignment to paragraphs. Use a loop and return true
                        // if any updateAttributes call succeeds.
                        let applied = false;
                        for (const type of this.options.types) {
                            try {
                                const result = commands.updateAttributes(type, { textAlign: alignment });
                                if (result) applied = true;
                            } catch (e) {
                                // ignore and continue trying other types
                            }
                        }
                        return applied;
                    },
            unsetTextAlign:
                () =>
                    ({ commands }) => {
                        // Reset the attribute on any applicable node types. Return true if at least
                        // one reset succeeded.
                        let resetAny = false;
                        for (const type of this.options.types) {
                            try {
                                const res = commands.resetAttributes(type, 'textAlign');
                                if (res) resetAny = true;
                            } catch (e) {
                                // continue
                            }
                        }
                        return resetAny;
                    },
        };
    },

    addKeyboardShortcuts() {
        return {
            'Mod-Shift-l': () => this.editor.commands.setTextAlign('left'),
            'Mod-Shift-e': () => this.editor.commands.setTextAlign('center'),
            'Mod-Shift-r': () => this.editor.commands.setTextAlign('right'),
            'Mod-Shift-j': () => this.editor.commands.setTextAlign('justify'),
        };
    },
});

// Extension to read mammoth post-processed data-* attributes into textStyle
const MammothDataAttributes = Extension.create({
    name: 'mammothDataAttributes',

    addGlobalAttributes() {
        return [
            {
                types: ['textStyle'],
                attributes: {
                    fontFamily: {
                        default: null,
                        parseHTML: element => {
                            return element.getAttribute && (
                                element.getAttribute('data-font-family') ||
                                element.style.fontFamily ||
                                element.getAttribute('face')
                            ) || null;
                        },
                        renderHTML: attrs => (attrs.fontFamily ? { style: `font-family: ${attrs.fontFamily};` } : {}),
                    },
                    color: {
                        default: null,
                        parseHTML: element => {
                            return element.getAttribute && (
                                element.getAttribute('data-color') ||
                                element.style.color ||
                                element.getAttribute('color')
                            ) || null;
                        },
                        renderHTML: attrs => (attrs.color ? { style: `color: ${attrs.color};` } : {}),
                    },
                    highlight: {
                        default: null,
                        parseHTML: element => {
                            return element.getAttribute && (
                                element.getAttribute('data-highlight') ||
                                element.style.backgroundColor
                            ) || null;
                        },
                        renderHTML: attrs => (attrs.highlight ? { style: `background-color: ${attrs.highlight};` } : {}),
                    },
                    fontSize: {
                        default: null,
                        parseHTML: element => {
                            return element.getAttribute && (
                                element.getAttribute('data-font-size') ||
                                element.style.fontSize ||
                                element.getAttribute('size')
                            ) || null;
                        },
                        renderHTML: attrs => (attrs.fontSize ? { style: `font-size: ${attrs.fontSize};` } : {}),
                    },
                },
            },
        ];
    },
});

// Map paragraph/heading/listItem data-* attributes (alignment, indent, spacing, numbering)
const ParagraphDataAttributes = Extension.create({
    name: 'paragraphDataAttributes',

    addGlobalAttributes() {
        return [
            {
                types: ['paragraph', 'heading', 'listItem'],
                attributes: {
                    // Canonical attribute: textAlign — parse from data-text-align or inline style
                    textAlign: {
                        default: 'left', // Ensure we always have an alignment value
                        parseHTML: element => {
                            if (!element) return 'left';
                            const data = element.getAttribute && element.getAttribute('data-text-align');
                            const inline = element.style && element.style.textAlign;
                            return data || inline || 'left'; // Always return 'left' as default instead of null
                        },
                        renderHTML: attrs => ({ style: `text-align: ${attrs.textAlign || 'left'};` }),
                    },
                    dataIndentLeft: {
                        default: null,
                        parseHTML: element => element.getAttribute && (element.getAttribute('data-indent-left') || element.style.marginLeft) || null,
                        renderHTML: attrs => (attrs.dataIndentLeft ? { style: `margin-left: ${attrs.dataIndentLeft};` } : {}),
                    },
                    dataIndentRight: {
                        default: null,
                        parseHTML: element => element.getAttribute && (element.getAttribute('data-indent-right') || element.style.marginRight) || null,
                        renderHTML: attrs => (attrs.dataIndentRight ? { style: `margin-right: ${attrs.dataIndentRight};` } : {}),
                    },
                    dataSpacingBefore: {
                        default: null,
                        parseHTML: element => element.getAttribute && (element.getAttribute('data-spacing-before') || element.style.marginTop) || null,
                        renderHTML: attrs => (attrs.dataSpacingBefore ? { style: `margin-top: ${attrs.dataSpacingBefore};` } : {}),
                    },
                    dataSpacingAfter: {
                        default: null,
                        parseHTML: element => element.getAttribute && (element.getAttribute('data-spacing-after') || element.style.marginBottom) || null,
                        renderHTML: attrs => (attrs.dataSpacingAfter ? { style: `margin-bottom: ${attrs.dataSpacingAfter};` } : {}),
                    },
                    dataNumberingLevel: {
                        default: null,
                        parseHTML: element => element.getAttribute && (element.getAttribute('data-numbering-level') || null),
                        renderHTML: attrs => (attrs.dataNumberingLevel ? { 'data-numbering-level': attrs.dataNumberingLevel } : {}),
                    },
                    dataListType: {
                        default: null,
                        parseHTML: element => element.getAttribute && (element.getAttribute('data-list-type') || null),
                        renderHTML: attrs => (attrs.dataListType ? { 'data-list-type': attrs.dataListType } : {}),
                    },
                },
            },
        ];
    },
});

// Map image data attributes (original width/height + inches) into the image node
const ImageDataAttributes = Extension.create({
    name: 'imageDataAttributes',

    addGlobalAttributes() {
        return [
            {
                types: ['image'],
                attributes: {
                    originalWidth: {
                        default: null,
                        parseHTML: element => element.getAttribute && (element.getAttribute('data-original-width') || null),
                        renderHTML: attrs => (attrs.originalWidth ? { 'data-original-width': attrs.originalWidth } : {}),
                    },
                    originalHeight: {
                        default: null,
                        parseHTML: element => element.getAttribute && (element.getAttribute('data-original-height') || null),
                        renderHTML: attrs => (attrs.originalHeight ? { 'data-original-height': attrs.originalHeight } : {}),
                    },
                    docxWidth: {
                        default: null,
                        parseHTML: element => element.getAttribute && (element.getAttribute('data-docx-width') || null),
                        renderHTML: attrs => (attrs.docxWidth ? { 'data-docx-width': attrs.docxWidth } : {}),
                    },
                    docxHeight: {
                        default: null,
                        parseHTML: element => element.getAttribute && (element.getAttribute('data-docx-height') || null),
                        renderHTML: attrs => (attrs.docxHeight ? { 'data-docx-height': attrs.docxHeight } : {}),
                    },
                    widthInches: {
                        default: null,
                        parseHTML: element => element.getAttribute && (element.getAttribute('data-width-inches') || null),
                        renderHTML: attrs => (attrs.widthInches ? { 'data-width-inches': attrs.widthInches } : {}),
                    },
                    heightInches: {
                        default: null,
                        parseHTML: element => element.getAttribute && (element.getAttribute('data-height-inches') || null),
                        renderHTML: attrs => (attrs.heightInches ? { 'data-height-inches': attrs.heightInches } : {}),
                    },
                },
            },
        ];
    },
});

const TiptapEditor = ({ content, onChange, editorRef, disabled, onSuggestionClick }) => {
    const isInternalUpdate = useRef(false);
    const lastKnownContent = useRef(content);
    const fontLoadTimeout = useRef(null);
    const lastContentLength = useRef(0);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [editorError, setEditorError] = useState(null);
    const [selectedImage, setSelectedImage] = useState(null);
    const [imageToolbarPosition, setImageToolbarPosition] = useState({ x: 0, y: 0 });

    const extensions = useMemo(() => {
        try {
            // Temporarily use a minimal, stable extension set to avoid runtime errors
            // Custom PERFECT extensions (font size/line height/indentation/spacing)
            // are being iteratively reintroduced once the editor is stable.
            return [
                StarterKit.configure({
                    table: false,
                    tableRow: false,
                    tableHeader: false,
                    tableCell: false,
                    listItem: false, // We'll use enhanced versions
                    orderedList: false,
                    bulletList: false,
                }),
                TextStyle,
                PerfectFontSize, // reintroduce font size
                PerfectLineHeightExtension, // Add simplified line height support
                TabIndentExtension, // Add tab indentation support
                HeaderExtension, // Add header support
                MammothDataAttributes,
                ParagraphDataAttributes,
                ImageDataAttributes,
                Color.configure({
                    types: ['textStyle'],
                }),
                Highlight.configure({
                    multicolor: true,
                }),
                Underline,
                Strike,
                Subscript,
                Superscript,
                EnhancedTextAlign,
                EnhancedFontFamily,
                // Enhanced list support with better numbering
                ListItem.configure({
                    HTMLAttributes: {
                        style: 'margin: 0pt 0pt 6pt 0pt; line-height: 1.15;',
                    },
                }),
                OrderedList.configure({
                    HTMLAttributes: {
                        style: 'margin: 0pt 0pt 0pt 36pt; padding: 0pt; list-style-type: decimal;',
                    },
                    keepMarks: true,
                    keepAttributes: true,
                }),
                BulletList.configure({
                    HTMLAttributes: {
                        style: 'margin: 0pt 0pt 0pt 36pt; padding: 0pt; list-style-type: disc;',
                    },
                    keepMarks: true,
                    keepAttributes: true,
                }),
                // Perfect table support
                Table.configure({
                    resizable: true,
                    cellMinWidth: 50,
                    handleWidth: 5,
                    HTMLAttributes: {
                        style: 'border-collapse: collapse; width: 100%; margin: 12pt 0; font-size: 11pt; border: 1pt solid #000;',
                    },
                }),
                TableRow,
                TableHeader.configure({
                    HTMLAttributes: {
                        style: 'border: 1pt solid #000; padding: 0pt 5.4pt; font-weight: bold; background-color: #f2f2f2;',
                    },
                }),
                TableCell.configure({
                    HTMLAttributes: {
                        style: 'border: 1pt solid #000; padding: 0pt 5.4pt; vertical-align: top;',
                    },
                }),
                // Footnotes support - place footnotes at document end
                Document.extend({
                    content: 'block+ footnotes?'
                }),
                Footnotes,
                Footnote,
                FootnoteReference,
                Link.configure({
                    openOnClick: false,
                    autolink: true,
                    linkOnPaste: true,
                    HTMLAttributes: {
                        style: 'color: #0066cc; text-decoration: underline;',
                    },
                    protocols: ['http', 'https', 'ftp', 'mailto'],
                }),
                Image.configure({
                    allowBase64: true,
                    inline: true,
                    HTMLAttributes: {
                        // Let DOCX parser control sizing completely
                        style: 'display: inline-block; vertical-align: baseline;',
                    },
                }),
                TaskList,
                TaskItem.configure({
                    nested: true,
                }),
                PaginationExtension, // Add proper pagination support
                AdvancedSuggestionMark, // Advanced suggestion system
                // Remove the old adviser mark - now using AdvancedSuggestionMark
            ];
        } catch (error) {
            console.error('Error configuring extensions:', error);
            setEditorError(error);
            // Return minimal extensions if there's an error
            return [StarterKit];
        }
    }, []);

    const editor = useEditor({
        extensions,
        content: content || '<p>Document</p>',
        editable: !disabled,
        onUpdate: ({ editor }) => {
            try {
                // Note: we no longer set storedMarks on each update (that caused per-letter marking).
                // Adviser should mark whole selections or insert suggestion blocks explicitly via
                // the provided API (markSelectionOrInsertSuggestion / addSuggestion).

                const newContent = editor.getHTML();
                if (newContent !== lastKnownContent.current && !isInternalUpdate.current) {
                    lastKnownContent.current = newContent;
                    onChange?.(newContent);
                    updatePageCount();

                    // Load fonts detected in the content (debounced to prevent blocking)
                    // Only load fonts if content significantly changed
                    if (Math.abs(newContent.length - (lastContentLength.current || 0)) > 100) {
                        lastContentLength.current = newContent.length;
                        // Debounce font loading to prevent blocking UI
                        clearTimeout(fontLoadTimeout.current);
                        fontLoadTimeout.current = setTimeout(() => {
                            loadFontsFromContent(editor);
                        }, 1000); // Only load fonts after 1 second of no typing
                    }
                }
            } catch (error) {
                console.error('Error in editor onUpdate:', error);
            }
        },
        onSelectionUpdate: ({ editor }) => {
            try {
                // Don't load fonts on every selection change - too expensive!
                // Only load fonts when content actually changes significantly

                // Check if an image is selected
                const { state } = editor;
                const { selection } = state;

                if (selection.node && selection.node.type.name === 'image') {
                    // Get the position of the selected image
                    const pos = selection.from;
                    const dom = editor.view.domAtPos(pos);
                    const imgElement = dom.node?.nodeType === 1 ? dom.node : dom.node?.parentElement;

                    if (imgElement && imgElement.tagName === 'IMG') {
                        const rect = imgElement.getBoundingClientRect();
                        setSelectedImage({
                            node: selection.node,
                            getPos: () => pos,
                        });
                        setImageToolbarPosition({
                            x: rect.right + 10,
                            y: rect.top,
                        });
                    }
                } else {
                    setSelectedImage(null);
                }
            } catch (error) {
                console.error('Error in editor onSelectionUpdate:', error);
            }
        },
        onError: ({ error }) => {
            console.error('TipTap Editor Error:', error);
            setEditorError(error);
        },
        onCreate: ({ editor }) => {
            try {
                // Safe initialization
                console.log('Editor created successfully');
                console.log('Available marks:', Object.keys(editor.schema.marks));
                console.log('Has suggestion mark:', !!editor.schema.marks.suggestion);

                // Set up suggestion click handler
                if (editor.view && editor.view.dom) {
                    editor.view.dom.addEventListener('suggestionClick', (event) => {
                        console.log('Suggestion clicked:', event.detail);
                        // You can emit this to parent component or handle it here
                        if (onSuggestionClick) {
                            onSuggestionClick(event.detail);
                        }
                    });
                }

                updatePageCount();
            } catch (error) {
                console.warn('Error in editor onCreate:', error);
            }
        },
        editorProps: {
            attributes: {
                class:
                    'prose prose-sm sm:prose lg:prose-lg xl:prose-2xl mx-auto focus:outline-none enhanced-editor',
                spellcheck: 'true',
            },
            handleDOMEvents: {
                drop: (view, event) => {
                    try {
                        // Handle image drops with positioning
                        const files = Array.from(event.dataTransfer?.files || []);
                        const imageFiles = files.filter(file => file.type.startsWith('image/'));

                        if (imageFiles.length > 0) {
                            event.preventDefault();
                            imageFiles.forEach(file => {
                                const reader = new FileReader();
                                reader.onload = () => {
                                    try {
                                        const { state } = view;
                                        const { tr } = state;
                                        const pos = view.posAtCoords({ left: event.clientX, top: event.clientY });

                                        if (pos && state.schema.nodes.image) {
                                            tr.insert(
                                                pos.pos,
                                                state.schema.nodes.image.create({
                                                    src: reader.result,
                                                    alt: file.name,
                                                })
                                            );
                                            view.dispatch(tr);
                                        }
                                    } catch (error) {
                                        console.warn('Error inserting dropped image:', error);
                                    }
                                };
                                reader.readAsDataURL(file);
                            });
                            return true;
                        }
                    } catch (error) {
                        console.warn('Error handling drop:', error);
                    }
                    return false;
                },
            },
        },
    });

    // Enhanced font loading from editor content
    const loadFontsFromContent = async (editorInstance) => {
        if (!editorInstance?.view?.dom) return;

        try {
            const contentElement = editorInstance.view.dom;
            const fontFamilies = new Set();

            // Scan all elements for font families
            const allElements = contentElement.querySelectorAll('*');
            allElements.forEach(element => {
                // Check data attributes from DOCX parser
                const dataFont = element.getAttribute('data-font-family');
                if (dataFont) {
                    fontFamilies.add(fontLoader.cleanFontName(dataFont));
                }

                // Check computed styles
                const computedStyle = window.getComputedStyle(element);
                if (computedStyle.fontFamily) {
                    let cssFont = computedStyle.fontFamily.replace(/['"]/g, '').trim();
                    if (cssFont.includes(',')) {
                        cssFont = cssFont.split(',')[0].trim();
                    }
                    if (cssFont !== 'system-ui' && !cssFont.includes('sans-serif') && !cssFont.includes('serif')) {
                        fontFamilies.add(fontLoader.cleanFontName(cssFont));
                    }
                }
            });

            // Load detected fonts
            const loadPromises = Array.from(fontFamilies).map(async (font) => {
                try {
                    await fontLoader.ensureFontAvailable(font);
                } catch (error) {
                    console.warn(`Failed to load font: ${font}`, error);
                }
            });

            await Promise.allSettled(loadPromises);

            if (fontFamilies.size > 0) {
                console.log(`🎯 Loaded ${fontFamilies.size} fonts from content:`, Array.from(fontFamilies));
            }
        } catch (error) {
            console.warn('Error loading fonts from content:', error);
        }
    };

    const updatePageCount = () => {
        try {
            if (!editor?.view?.dom) return;

            const editorElement = editor.view.dom;
            const contentHeight = editorElement.scrollHeight;
            const pageHeight = 1056; // A4 height in pixels at 96 DPI
            const pages = Math.max(1, Math.ceil(contentHeight / pageHeight));

            setTotalPages(pages);
        } catch (error) {
            console.warn('Error updating page count:', error);
        }
    };

    // Handle content updates safely
    useEffect(() => {
        if (editor && content !== lastKnownContent.current && content !== undefined) {
            try {
                isInternalUpdate.current = true;
                const { from, to } = editor.state.selection;
                const wasAtEnd = from === editor.state.doc.content.size - 1;

                editor.commands.setContent(content, false);
                lastKnownContent.current = content;

                requestAnimationFrame(() => {
                    try {
                        if (wasAtEnd || from > editor.state.doc.content.size) {
                            editor.commands.focus('end');
                        } else {
                            editor.commands.setTextSelection({
                                from: Math.min(from, editor.state.doc.content.size),
                                to: Math.min(to, editor.state.doc.content.size),
                            });
                        }
                    } catch (e) {
                        editor.commands.focus();
                    }
                    isInternalUpdate.current = false;
                    updatePageCount();
                });
            } catch (error) {
                console.error('Error updating editor content:', error);
                isInternalUpdate.current = false;
            }
        }
    }, [content, editor]);

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            // Clear any pending font loading timeouts
            if (fontLoadTimeout.current) {
                clearTimeout(fontLoadTimeout.current);
            }

            if (editor) {
                try {
                    editor.destroy();
                } catch (error) {
                    console.warn('Error destroying editor:', error);
                }
            }
        };
    }, [editor]);

    // Imperative handle for parent component
    React.useImperativeHandle(
        editorRef,
        () => ({
            editor,
            getHTML: () => {
                try {
                    return editor?.getHTML() || '';
                } catch (error) {
                    console.error('Error getting HTML:', error);
                    return '';
                }
            },
            getText: () => {
                try {
                    return editor?.getText() || '';
                } catch (error) {
                    console.error('Error getting text:', error);
                    return '';
                }
            },
            setContent: newContent => {
                try {
                    if (editor && newContent !== lastKnownContent.current) {
                        isInternalUpdate.current = true;
                        lastKnownContent.current = newContent;
                        editor.commands.setContent(newContent, false);
                        setTimeout(() => {
                            editor.commands.focus();
                            isInternalUpdate.current = false;
                            updatePageCount();
                        }, 10);
                    }
                } catch (error) {
                    console.error('Error setting content:', error);
                    isInternalUpdate.current = false;
                }
            },
            focus: () => {
                try {
                    editor?.commands.focus();
                } catch (error) {
                    console.warn('Error focusing editor:', error);
                }
            },
            blur: () => {
                try {
                    editor?.commands.blur();
                } catch (error) {
                    console.warn('Error blurring editor:', error);
                }
            },
            insertImage: (src, attributes = {}) => {
                try {
                    editor?.commands.setImage({ src, ...attributes });
                } catch (error) {
                    console.error('Error inserting image:', error);
                }
            },
            insertPageBreak: () => {
                try {
                    editor?.commands.insertPageBreak();
                } catch (error) {
                    console.error('Error inserting page break:', error);
                }
            },
            // Enable adviser-mode: when true, typed/pasted text will be wrapped with adviser mark
            setAdviserMode: (enabled) => {
                try {
                    console.log('[suggestion] setAdviserMode called with enabled:', enabled);
                    if (!editor) {
                        console.warn('[suggestion] No editor available');
                        return;
                    }

                    if (enabled) {
                        console.log('[suggestion] Enabling suggestion mode...');
                        editor._isSuggestionMode = true;

                        // Prefer telling the SuggestionExtension to enable auto-suggestion mode
                        try {
                            if (editor.commands && typeof editor.commands.enableSuggestionMode === 'function') {
                                editor.commands.enableSuggestionMode();
                                console.log('[suggestion] enableSuggestionMode command executed');
                            }
                        } catch (e) {
                            console.warn('[suggestion] enableSuggestionMode command failed:', e);
                        }

                        // As a fallback, set stored marks so immediate typing receives a suggestion mark
                        const suggestionMarkType = editor.schema.marks.suggestion;
                        if (suggestionMarkType) {
                            const mark = suggestionMarkType.create({
                                id: `suggestion-${Date.now()}`,
                                author: 'adviser',
                                status: 'pending',
                                timestamp: Date.now()
                            });
                            try {
                                if (editor.view && typeof editor.view.dispatch === 'function') {
                                    const tr = editor.state.tr.setStoredMarks([mark]);
                                    editor.view.dispatch(tr);
                                    console.log('[suggestion] Stored marks set for suggestions (via dispatch)');
                                } else if (editor.commands && typeof editor.commands.setStoredMarks === 'function') {
                                    editor.commands.setStoredMarks([mark]);
                                    console.log('[suggestion] Stored marks set for suggestions (via command)');
                                } else {
                                    console.warn('[suggestion] No way to set stored marks on this editor instance');
                                }
                            } catch (e) {
                                console.warn('[suggestion] Error setting stored marks:', e);
                            }
                        } else {
                            console.warn('[suggestion] No suggestion mark type found in schema');
                        }
                    } else {
                        console.log('[suggestion] Disabling suggestion mode...');
                        // Tell the extension to disable auto-suggestion mode if available
                        try {
                            if (editor.commands && typeof editor.commands.disableSuggestionMode === 'function') {
                                editor.commands.disableSuggestionMode();
                                console.log('[suggestion] disableSuggestionMode command executed');
                            }
                        } catch (e) {
                            console.warn('[suggestion] disableSuggestionMode command failed:', e);
                        }

                        try {
                            if (editor.view && typeof editor.view.dispatch === 'function') {
                                const tr = editor.state.tr.setStoredMarks([]);
                                editor.view.dispatch(tr);
                            } else if (editor.commands && typeof editor.commands.setStoredMarks === 'function') {
                                editor.commands.setStoredMarks([]);
                            } else {
                                console.warn('[suggestion] Unable to clear stored marks: no dispatch or command available');
                            }
                        } catch (e) {
                            console.warn('[suggestion] Error clearing stored marks:', e);
                        }
                        editor._isSuggestionMode = false;
                    }
                } catch (error) {
                    console.warn('Error toggling suggestion mode', error);
                }
            },
            addSuggestion: (text) => {
                try {
                    console.log('[suggestion] Adding suggestion text (new request):', text);
                    if (!editor) {
                        console.warn('[suggestion] No editor available');
                        return;
                    }

                    // Always insert a fresh suggestion request (do not mark existing selection)
                    const suggestionId = `suggestion-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
                    const mark = editor.schema.marks.suggestion.create({
                        id: suggestionId,
                        author: 'adviser',
                        status: 'pending',
                        timestamp: Date.now()
                    });

                    // Insert suggestion via a transaction so we can select the placeholder for editing
                    try {
                        const { state, view } = editor;
                        const { tr } = state;
                        const insertPos = state.selection.from;
                        // Treat an explicit empty string as 'insert mark without text'
                        const contentText = (typeof text === 'string' && text.length === 0) ? null : (text || 'New suggested text');

                        if (contentText === null) {
                            // Don't insert any placeholder text — set stored marks so typing will create marked text
                            try {
                                const selTr = view.state.tr.setSelection(TextSelection.create(view.state.doc, insertPos));
                                selTr.setStoredMarks([mark]);
                                view.dispatch(selTr);
                            } catch (e) {
                                try {
                                    editor.commands.setStoredMarks([mark]);
                                } catch (e2) { /* ignore */ }
                            }
                        } else {
                            tr.insertText(contentText, insertPos, insertPos);
                            tr.addMark(insertPos, insertPos + contentText.length, mark);
                            // append an unmarked space to separate subsequent suggestions
                            tr.insertText(' ', insertPos + contentText.length, insertPos + contentText.length);
                            view.dispatch(tr);
                        }

                        // Ensure the selection is set directly on the document using a TextSelection
                        try {
                            if (contentText === null) {
                                const selTr = view.state.tr.setSelection(TextSelection.create(view.state.doc, insertPos));
                                view.dispatch(selTr);
                            } else {
                                const selTr = view.state.tr.setSelection(TextSelection.create(view.state.doc, insertPos, insertPos + contentText.length));
                                view.dispatch(selTr);
                            }
                        } catch (e) { /* ignore */ }

                        // Select the placeholder so adviser typing replaces it and force focus
                        try {
                            // prefer focusing the view DOM then view and commands
                            try { if (view && view.dom && typeof view.dom.focus === 'function') view.dom.focus(); } catch (e) { }
                            try { if (view && typeof view.focus === 'function') view.focus(); } catch (e) { }
                            try { editor.commands.setTextSelection({ from: insertPos, to: insertPos + contentText.length }); } catch (e) { }
                            try { editor.commands.focus(); } catch (e) { }
                            // retry focusing and reapplying selection a few times to overcome UI focus stealing
                            (function retryFocusAndSelect(attemptsLeft = 6) {
                                try {
                                    if (view && view.dom && typeof view.dom.focus === 'function') view.dom.focus();
                                } catch (e) { }
                                try { if (view && typeof view.focus === 'function') view.focus(); } catch (e) { }
                                try { editor.commands.focus(); } catch (e) { }
                                try { const selTr2 = view.state.tr.setSelection(TextSelection.create(view.state.doc, insertPos, insertPos + contentText.length)); view.dispatch(selTr2); } catch (e) { }
                                if (document.activeElement !== (view && view.dom) && attemptsLeft > 0) {
                                    setTimeout(() => retryFocusAndSelect(attemptsLeft - 1), 80);
                                }
                            })();
                        } catch (e) {
                            // ignore selection errors
                        }
                    } catch (e) {
                        // fallback to simple insert
                        editor.commands.insertContent([
                            { type: 'text', text: text || 'New suggested text', marks: [mark] }
                        ]);
                        editor.commands.insertContent({ type: 'text', text: ' ' });
                    }

                    console.log('[suggestion] New suggestion request added with ID:', suggestionId);
                    return suggestionId;
                } catch (error) {
                    console.error('Error adding suggestion:', error);
                }
            },
            acceptSuggestion: (suggestionId) => {
                try {
                    console.log('[suggestion] Accepting suggestion:', suggestionId);
                    if (!editor) return;

                    // Use the mark command to remove suggestion mark but keep text
                    if (editor.commands && typeof editor.commands.acceptSuggestion === 'function') {
                        return editor.commands.acceptSuggestion(suggestionId);
                    }
                    // Fallback to updateSuggestionStatus -> accepted then remove mark
                    const ok = editor.commands.updateSuggestionStatus && editor.commands.updateSuggestionStatus(suggestionId, 'accepted');
                    if (ok && editor.commands.acceptSuggestion) {
                        return editor.commands.acceptSuggestion(suggestionId);
                    }
                    return ok;
                } catch (error) {
                    console.error('Error accepting suggestion:', error);
                }
            },
            rejectSuggestion: (suggestionId) => {
                try {
                    console.log('[suggestion] Rejecting suggestion:', suggestionId);
                    if (!editor) return;

                    // Determine suggestion level by scanning document marks for this suggestion id
                    let level = 1;
                    try {
                        const { state } = editor;
                        state.doc.descendants((node, pos) => {
                            if (node.marks && node.marks.length) {
                                node.marks.forEach(m => {
                                    if (m.type && m.type.name === 'suggestion' && m.attrs && m.attrs.id === suggestionId) {
                                        if (m.attrs.level) level = Number(m.attrs.level) || 1;
                                    }
                                });
                            }
                        });
                    } catch (e) { /* ignore */ }

                    if (level === 1) {
                        // For level 1, rejecting removes the suggestion text immediately
                        if (editor.commands && typeof editor.commands.removeSuggestion === 'function') {
                            return editor.commands.removeSuggestion(suggestionId);
                        }
                        return false;
                    } else if (level === 2) {
                        // For level 2, mark as rejected but keep text until adviser confirms
                        if (editor.commands && typeof editor.commands.rejectSuggestion === 'function') {
                            return editor.commands.rejectSuggestion(suggestionId);
                        }
                        if (editor.commands && typeof editor.commands.updateSuggestionStatus === 'function') {
                            return editor.commands.updateSuggestionStatus(suggestionId, 'rejected');
                        }
                        return false;
                    } else if (level === 3) {
                        // Level 3: student is not allowed to reject
                        console.warn('Reject is disallowed for level 3 suggestions');
                        return false;
                    }
                    return false;
                } catch (error) {
                    console.error('Error rejecting suggestion:', error);
                }
            },
            // Remove suggestion content entirely (imperative wrapper)
            removeSuggestion: (suggestionId) => {
                try {
                    if (!editor) return false;
                    if (editor.commands && typeof editor.commands.removeSuggestion === 'function') {
                        return editor.commands.removeSuggestion(suggestionId);
                    }
                    return false;
                } catch (e) {
                    console.error('Error in removeSuggestion wrapper:', e);
                    return false;
                }
            },
            // Update suggestion status imperatively
            updateSuggestionStatus: (suggestionId, status) => {
                try {
                    if (!editor) return false;
                    if (editor.commands && typeof editor.commands.updateSuggestionStatus === 'function') {
                        return editor.commands.updateSuggestionStatus(suggestionId, status);
                    }
                    return false;
                } catch (e) {
                    console.error('Error in updateSuggestionStatus wrapper:', e);
                    return false;
                }
            },
            updateSuggestionLevel: (suggestionId, level) => {
                try {
                    if (!editor) return false;
                    if (editor.commands && typeof editor.commands.updateSuggestionLevel === 'function') {
                        return editor.commands.updateSuggestionLevel(suggestionId, level);
                    }
                    return false;
                } catch (e) {
                    console.error('Error in updateSuggestionLevel wrapper:', e);
                    return false;
                }
            },
            // Mark current selection as suggestion or insert suggestion text
            markSelectionOrInsertSuggestion: (text) => {
                try {
                    if (!editor) return null;
                    const suggestionId = `suggestion-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
                    const mark = editor.schema.marks.suggestion.create({ id: suggestionId, author: 'adviser', status: 'pending', timestamp: Date.now() });

                    // Always insert a fresh suggestion request and do NOT mark any existing selected text
                    try {
                        const { state, view } = editor;
                        const { tr } = state;
                        const insertPos = state.selection.from;
                        const contentText = text || 'New suggested text';

                        tr.insertText(contentText, insertPos, insertPos);
                        tr.addMark(insertPos, insertPos + contentText.length, mark);
                        tr.insertText(' ', insertPos + contentText.length, insertPos + contentText.length);
                        view.dispatch(tr);

                        // Ensure selection is explicit via TextSelection and focus after a short delay
                        try {
                            const selTr = view.state.tr.setSelection(TextSelection.create(view.state.doc, insertPos, insertPos + contentText.length));
                            view.dispatch(selTr);
                        } catch (e) { /* ignore */ }

                        try {
                            try { if (view && view.dom && typeof view.dom.focus === 'function') view.dom.focus(); } catch (e) { }
                            try { if (view && typeof view.focus === 'function') view.focus(); } catch (e) { }
                            try { editor.commands.setTextSelection({ from: insertPos, to: insertPos + contentText.length }); } catch (e) { }
                            try { editor.commands.focus(); } catch (e) { }
                            (function retryFocusAndSelect(attemptsLeft = 6) {
                                try {
                                    if (view && view.dom && typeof view.dom.focus === 'function') view.dom.focus();
                                } catch (e) { }
                                try { if (view && typeof view.focus === 'function') view.focus(); } catch (e) { }
                                try { editor.commands.focus(); } catch (e) { }
                                try { const selTr2 = view.state.tr.setSelection(TextSelection.create(view.state.doc, insertPos, insertPos + contentText.length)); view.dispatch(selTr2); } catch (e) { }
                                if (document.activeElement !== (view && view.dom) && attemptsLeft > 0) {
                                    setTimeout(() => retryFocusAndSelect(attemptsLeft - 1), 80);
                                }
                            })();
                        } catch (e) { }

                        return suggestionId;
                    } catch (e) {
                        editor.commands.insertContent([{ type: 'text', text: text || 'New suggested text', marks: [mark] }]);
                        editor.commands.insertContent({ type: 'text', text: ' ' });
                        return suggestionId;
                    }
                } catch (e) {
                    console.error('Error marking selection or inserting suggestion:', e);
                    return null;
                }
            },
            // Expose helper to remove suggestion content (used by adviser to confirm rejection)
            removeSuggestion: (suggestionId) => {
                try {
                    if (!editor) return false;
                    if (editor.commands && typeof editor.commands.removeSuggestion === 'function') {
                        return editor.commands.removeSuggestion(suggestionId);
                    }
                    return false;
                } catch (e) {
                    console.error('Error removing suggestion:', e);
                    return false;
                }
            },
            // Expose updateSuggestionStatus for external callers
            updateSuggestionStatus: (suggestionId, status) => {
                try {
                    if (!editor) return false;
                    if (editor.commands && typeof editor.commands.updateSuggestionStatus === 'function') {
                        return editor.commands.updateSuggestionStatus(suggestionId, status);
                    }
                    return false;
                } catch (e) {
                    console.error('Error updating suggestion status:', e);
                    return false;
                }
            },
            setFontSize: size => {
                try {
                    editor?.commands.setFontSize(size);
                } catch (error) {
                    console.error('Error setting font size:', error);
                }
            },
            setLineHeight: height => {
                try {
                    editor?.commands.setLineHeight(height);
                } catch (error) {
                    console.error('Error setting line height:', error);
                }
            },
            isEmpty: editor?.isEmpty ?? true,
        }),
        [editor]
    );

    // Show error if editor failed to initialize
    if (editorError) {
        return (
            <Paper sx={{ p: 2, color: 'error.main' }}>
                <Box>
                    <h3>Editor Error</h3>
                    <p>Failed to initialize the editor: {editorError.message}</p>
                    <button onClick={() => window.location.reload()}>Reload Page</button>
                </Box>
            </Paper>
        );
    }

    if (!editor) {
        return (
            <Paper sx={{ p: 2, textAlign: 'center' }}>
                <Box>Loading editor...</Box>
            </Paper>
        );
    }

    return (
        <>
            <style>{`

                /* Add this to the existing <style> tag in TiptapEditor.jsx */

/* Hide the ordered list numbers in footnotes section in the editor */
.enhanced-editor ol.footnotes {
  list-style-type: none !important;
  padding-left: 0 !important;
  margin: 20px 0 !important;
}

.enhanced-editor ol.footnotes li {
  list-style: none !important;
  margin: 4px 0 !important;
  padding: 2px 0 !important;
  border-bottom: 1px solid #eee;
  counter-increment: none !important;
}

.enhanced-editor ol.footnotes li::before {
  content: none !important;
}

/* Hide footnotes section completely in editor if you prefer */
.enhanced-editor ol.footnotes {
  display: none !important;
}

/* Keep footnote references (superscript numbers) visible */
span[data-footnote-id] {
  color: #0066cc !important;
  cursor: pointer !important;
  user-select: none !important;
  text-decoration: none !important;
  font-weight: normal !important;
  border: none !important;
  background: transparent !important;
  padding: 0 !important;
  margin: 0 1px !important;
  font-size: 0.75em !important;
  vertical-align: super !important;
  line-height: 1 !important;
  font-family: inherit !important;
}

span[data-footnote-id]:hover {
  color: #004499 !important;
  text-decoration: underline !important;
}

        .enhanced-editor {
          font-family: inherit;
          color: #000;
          background: white;
          padding: 1in;
          margin: 0 auto;
          min-height: 11in;
          box-shadow: 0 0 10px rgba(0,0,0,0.1);
          word-wrap: break-word;
          overflow-wrap: break-word;
          text-align: inherit;
        }

        /* Force zero margins for paragraphs/headings/list items so imported DOCX spacing/line-height is respected */
        .enhanced-editor p,
        .enhanced-editor h1,
        .enhanced-editor h2,
        .enhanced-editor h3,
        .enhanced-editor h4,
        .enhanced-editor h5,
        .enhanced-editor h6,
        .enhanced-editor li {
          margin: 0 !important;
          padding: 0;
          line-height: inherit; /* let inline styles / data-attributes control line-height */
          font-family: inherit; /* let inline styles control font family */
          text-align: inherit;
        }

        /* Remove CSS inheritance override for text alignment - let inline styles work */
        .enhanced-editor p,
        .enhanced-editor h1,
        .enhanced-editor h2,
        .enhanced-editor h3,
        .enhanced-editor h4,
        .enhanced-editor h5,
        .enhanced-editor h6 {
          text-align: inherit; /* Don't force any alignment, let inline styles work */
        }

        /* Ensure font family from inline styles takes precedence */
        .enhanced-editor p[style*="font-family"],
        .enhanced-editor h1[style*="font-family"],
        .enhanced-editor h2[style*="font-family"],
        .enhanced-editor h3[style*="font-family"],
        .enhanced-editor h4[style*="font-family"],
        .enhanced-editor h5[style*="font-family"],
        .enhanced-editor h6[style*="font-family"],
        .enhanced-editor span[style*="font-family"] {
        text-align: inherit;
        }

        .enhanced-editor ul, .enhanced-editor ol {
          margin: 0;
          padding-left: 0;
          line-height: inherit;
          text-align: inherit;
        }

        .enhanced-editor li {
          margin: 0;
          line-height: inherit;
        }

        .enhanced-editor table {
          border-collapse: collapse;
          margin: 0;
          width: 100%;
          font-size: inherit;
          line-height: inherit;
        }

        .enhanced-editor table td, .enhanced-editor table th {
          border: 1px solid #000;
          padding: 4pt 6pt;
          vertical-align: top;
          font-size: inherit;
          line-height: inherit;
        }

        .enhanced-editor table th {
          background-color: #f0f0f0;
          font-weight: bold;
        }

        .enhanced-editor img {
          /* Preserve exact dimensions from DOCX parser when specified */
          max-width: 100%;
          height: auto;
          display: inline-block;
          vertical-align: baseline;
        }

        /* Override for images with specific inline dimensions to preserve exact size */
        .enhanced-editor img[style*="width"] {
          max-width: none !important;
        }

        .enhanced-editor code {
          font-family: 'Courier New', monospace;
          background-color: #f4f4f4;
          padding: 1pt 2pt;
          border-radius: 2pt;
        }

        .enhanced-editor pre {
          font-family: 'Courier New', monospace;
          background-color: #f4f4f4;
          padding: 12pt;
          border-radius: 4pt;
          margin: 12pt 0;
          overflow-x: auto;
        }

        /* Task list styles */
        .enhanced-editor ul[data-type="taskList"] {
          list-style: none;
          padding: 0;
        }

        .enhanced-editor ul[data-type="taskList"] p {
          margin: 0;
        }

        .enhanced-editor li[data-type="taskItem"] {
          display: flex;
          align-items: flex-start;
        }

        .enhanced-editor li[data-type="taskItem"] > label {
          margin-right: 8pt;
          margin-top: 2pt;
          user-select: none;
        }

        .enhanced-editor li[data-type="taskItem"] > div {
          flex: 1;
        }

        /* Print styles */
        @media print {
          .enhanced-editor {
            box-shadow: none;
            margin: 0;
            padding: 0;
            max-width: none;
          }
        }

        /* Page break styles (scoped) */
        .page-break {
          page-break-before: always !important;
          border-top: 2px dashed #ccc !important;
          margin: 20px 0 !important;
          /* scoped: don't override paragraph inline alignment */
          text-align: center;
          height: 1px !important;
        }

        .page-break > span {
          background: white !important;
          padding: 0 10px !important;
          color: #999 !important;
          font-size: 0.8rem !important;
        }

        @media print {
          .page-break {
            visibility: hidden;
            height: 0;
            margin: 0;
          }
        }
      `}</style>

            <Paper
                sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    height: '100%',
                    overflow: 'auto',
                    position: 'relative',
                    bgcolor: '#f5f5f5',
                }}
                elevation={0}
            >
                <Box
                    sx={{
                        flex: 1,
                        overflow: 'auto',
                        position: 'relative',
                        padding: '20px',
                    }}
                >
                    <EditorContent
                        editor={editor}
                        style={{
                            minHeight: '100%',
                            boxSizing: 'border-box',
                        }}
                    />

                    {/* Image Toolbar - Shows when image is selected */}
                    {selectedImage && (
                        <div
                            style={{
                                position: 'fixed',
                                left: imageToolbarPosition.x,
                                top: imageToolbarPosition.y,
                                zIndex: 2000,
                            }}
                        >
                            <ImageToolbar
                                editor={editor}
                                node={selectedImage.node}
                                getPos={selectedImage.getPos}
                            />
                        </div>
                    )}

                    {/* Simple page counter */}
                    <div
                        style={{
                            position: 'sticky',
                            bottom: '20px',
                            right: '20px',
                            float: 'right',
                            background: 'rgba(255, 255, 255, 0.9)',
                            padding: '4pt 8pt',
                            border: '1px solid #ddd',
                            borderRadius: '4pt',
                            boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                            fontSize: '10pt',
                            color: '#666',
                            zIndex: 1000,
                        }}
                    >
                        Page {currentPage} of {totalPages}
                    </div>
                </Box>
            </Paper>
        </>
    );
};

export default React.memo(TiptapEditor);
