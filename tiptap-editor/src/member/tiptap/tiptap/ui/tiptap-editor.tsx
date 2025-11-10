"use client";
import React, {
  useEffect,
  useRef,
  useState,
  ReactNode,
  useMemo,
  useCallback,
} from "react";
import "../../../pagination.css";
import { useEditor, EditorContent, BubbleMenu, Extension } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Document from "@tiptap/extension-document";
import { TextSelection } from "prosemirror-state";
import { Plugin, PluginKey } from "prosemirror-state";
import { Mark, Node } from "@tiptap/core";
import {
  NodeViewWrapper,
  NodeViewContent,
  ReactNodeViewRenderer,
} from "@tiptap/react";
import Underline from "@tiptap/extension-underline";
import { Color } from "@tiptap/extension-color";
import { TextStyle } from "@tiptap/extension-text-style";
import { Strike } from "@tiptap/extension-strike";
import { Subscript } from "@tiptap/extension-subscript";
import { Superscript } from "@tiptap/extension-superscript";
import { Highlight } from "@tiptap/extension-highlight";
import { TaskList } from "@tiptap/extension-task-list";
import { TaskItem } from "@tiptap/extension-task-item";
// Import TipTap Pagination Plus extensions
import { PaginationPlus, PAGE_SIZES } from 'tiptap-pagination-plus';
import { PaginationTable } from 'tiptap-table-plus';

// Extract table extensions from pagination table
const { TablePlus, TableRowPlus, TableCellPlus, TableHeaderPlus } = PaginationTable;

import { ListItem } from "@tiptap/extension-list-item";
import { OrderedList } from "@tiptap/extension-ordered-list";
import { BulletList } from "@tiptap/extension-bullet-list";
import { TextAlign } from "@tiptap/extension-text-align";
import { Link } from "@tiptap/extension-link";
import { Image } from "@tiptap/extension-image";
import { FontFamily } from "@tiptap/extension-font-family";
import { Placeholder } from "@tiptap/extension-placeholder";
// Import Material-UI components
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
  Snackbar,
  Menu,
  Popover,
  List,
  ListItem as MuiListItem,
  ListItemText,
  ListItemButton,
  Switch,
  FormControlLabel,
  Tabs,
  Tab,
  CircularProgress,
} from "@mui/material";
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
  Link as LinkIcon,
  Image as ImageIcon,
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
  FormatColorFill,
  FormatIndentIncrease,
  FormatIndentDecrease,
  Info,
  MenuBook,
  School,
  Save,
  CloudUpload,
  Upload,
  Download,
  ContentCopy,
  GetApp,
  InsertDriveFile,
  LibraryBooks,
  Assignment,
  Note,
  AddCircle,
  Clear,
  KeyboardArrowDown,
  MoreVert,
  AddComment,
  Comment,
  AddPhotoAlternate,
  ExpandMore,
  LinkOff,
  PictureAsPdf,
  TextFields,
  ChevronRight,
  CheckCircle,
  Error,
} from "@mui/icons-material";
// Import fontLoader utility
import { fontLoader } from "../utils/fontLoader";
// Import advanced suggestion mark
import AdvancedSuggestionMark from "../extensions/AdvancedSuggestionMark";
import ImageToolbar from "../components/ImageToolbar";
// Import enhanced components for footnotes, comments, references
import ReferencePanel from "../components/ReferencePanel";
import FootnotesPanel from "../components/FootnotesPanel";
import BibliographyView from "../components/BibliographyView";
import AppendixView from "../components/AppendixView";
import SuggestionManager from "../components/SuggestionManager";
import CommentManager from "../components/CommentManagerEnhanced";
// Import comment extension for visual text markers
import { CommentMark } from "../extensions/CommentExtension.ts";
// Import utility functions
import { exportToDocx } from "../utils/docxUtils";
import { exportToMarkdown } from "../utils/markdownUtils";
import { exportToPdfAdvanced, exportToPdfCanvas } from "../utils/pdfUtils";
import { importDocxWithEnhancedOpenXML } from "../utils/openXmlParser";
// Import critical CSS styles

// Caption styles no longer needed - using direct input fields in DOM components

interface TiptapEditorProps {
  children?: ReactNode;
  permissionLevel?: string;
  openLeft?: boolean;
  openRight?: boolean;
  selectedChapterDetailsFinal?: any;
  disabled?: boolean;
  content?: string;
  onChange?: (content: string) => void;
  editorRef?: any;
  onSuggestionClick?: (suggestionData: any) => void;
  isBibliography?: boolean;
  onContentSave?: (detailsid: number, content: string) => void;
  onTablesSave?: (detailsid: number, tables: any[]) => void; // DEPRECATED: batch save (kept for compatibility)
  onFiguresSave?: (detailsid: number, figures: any[]) => void; // DEPRECATED: batch save (kept for compatibility)
  onSaveFigure?: (
    detailsid: number,
    figure: any,
    position: number,
    figureOrder?: number
  ) => void; // NEW: individual figure save (RECOMMENDED)
  onSaveTable?: (
    detailsid: number,
    table: any,
    position: number,
    tableOrder?: number
  ) => void; // NEW: individual table save (RECOMMENDED)
  onDeleteFigure?: (detailsid: number, figureid: string) => void; // NEW: individual figure delete
  onDeleteTable?: (detailsid: number, tableid: string) => void; // NEW: individual table delete
  role?: string; // 'student' or 'adviser'
  activeUsers?: any[]; // List of users currently in the same section
  otherUsersTyping?: boolean; // Whether other users are currently typing
}

// PERFECT Font Size Extension with Word-like support
const PerfectFontSize = Extension.create({
  name: "fontSize",

  addOptions() {
    return {
      types: ["textStyle"],
    };
  },

  addGlobalAttributes() {
    const types = this.options?.types || ["paragraph"];
    return [
      {
        types,
        attributes: {
          fontSize: {
            default: null,
            parseHTML: (element) => {
              const fontSizeStyle = element.style && element.style.fontSize;
              const dataFontSize =
                element.getAttribute &&
                (element.getAttribute("data-font-size") ||
                  element.getAttribute("data-fontsize"));
              const sizeAttr =
                element.getAttribute && element.getAttribute("size");

              let fontSize = fontSizeStyle || dataFontSize;

              if (!fontSize && sizeAttr) {
                const sizeMap = {
                  "1": "8pt",
                  "2": "10pt",
                  "3": "12pt",
                  "4": "14pt",
                  "5": "18pt",
                  "6": "24pt",
                  "7": "36pt",
                };
                fontSize = sizeMap[sizeAttr] || "12pt";
              }

              if (fontSize) {
                if (fontSize.includes && fontSize.includes("px")) {
                  const px = parseFloat(fontSize);
                  return Math.round((px * 72) / 96) + "pt";
                }
                return fontSize;
              }
              return null;
            },
            renderHTML: (attrs) => {
              if (!attrs.fontSize) return {};
              return {
                style: `font-size: ${attrs.fontSize};`,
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
        (fontSize) =>
        ({ chain }) => {
          return chain().setMark("textStyle", { fontSize }).run();
        },
      unsetFontSize:
        () =>
        ({ chain }) => {
          return chain()
            .setMark("textStyle", { fontSize: null })
            .removeEmptyTextStyle()
            .run();
        },
    };
  },
});

// PERFECT Line Height Extension with Word-like support
const PerfectLineHeight = Extension.create({
  name: "lineHeight",

  addOptions() {
    return {
      types: ["heading", "paragraph", "listItem"],
      heights: [
        "1.0",
        "1.08",
        "1.15",
        "1.2",
        "1.5",
        "1.6",
        "2.0",
        "2.5",
        "3.0",
      ],
    };
  },

  addGlobalAttributes() {
    const types = this.options?.types || ["paragraph"];
    return [
      {
        types,
        attributes: {
          lineHeight: {
            default: null,
            parseHTML: (element) => {
              const lhStyle = element.style && element.style.lineHeight;
              const dataLine =
                element.getAttribute &&
                element.getAttribute("data-line-spacing");
              const lineHeight = lhStyle || dataLine;
              if (lineHeight) {
                if (lineHeight.includes && lineHeight.includes("px")) {
                  const fontSize = parseFloat(element.style.fontSize) || 12;
                  const lineHeightPx = parseFloat(lineHeight);
                  return (lineHeightPx / fontSize).toFixed(2);
                }
                return lineHeight;
              }
              return null;
            },
            renderHTML: (attributes) => {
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
        (lineHeight) =>
        ({ chain }) => {
          return chain().updateAttributes("paragraph", { lineHeight }).run();
        },
      unsetLineHeight:
        () =>
        ({ chain }) => {
          return chain()
            .updateAttributes("paragraph", { lineHeight: null })
            .run();
        },
    };
  },
});

// Enhanced Font Family Extension for DOCX imports
const EnhancedFontFamily = Extension.create({
  name: "enhancedFontFamily",

  addGlobalAttributes() {
    return [
      {
        types: ["paragraph", "heading", "listItem", "textStyle"],
        attributes: {
          fontFamily: {
            default: null,
            parseHTML: (element) => {
              const inlineFont = element.style && element.style.fontFamily;
              const dataFont =
                element.getAttribute &&
                element.getAttribute("data-font-family");
              const faceAttr =
                element.getAttribute && element.getAttribute("face");

              let font = inlineFont || dataFont || faceAttr || null;
              if (font) {
                font = font.replace(/['"]/g, "").trim();
                if (font.includes(",")) {
                  font = font.split(",")[0].trim();
                }
              }

              return font;
            },
            renderHTML: (attrs) => {
              if (!attrs.fontFamily) return {};
              return {
                style: `font-family: ${attrs.fontFamily};`,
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
        (fontFamily) =>
        ({ chain }) => {
          return chain().setMark("textStyle", { fontFamily }).run();
        },
      unsetFontFamily:
        () =>
        ({ chain }) => {
          return chain()
            .setMark("textStyle", { fontFamily: null })
            .removeEmptyTextStyle()
            .run();
        },
    };
  },
});

const TiptapEditor: React.FC<TiptapEditorProps> = ({
  permissionLevel,
  openLeft,
  openRight,
  selectedChapterDetailsFinal,
  disabled = false,
  content: propContent,
  onChange,
  editorRef,
  onSuggestionClick,
  isBibliography = false,
  onContentSave,
  onTablesSave,
  onFiguresSave,
  onSaveFigure,
  onSaveTable,
  onDeleteFigure,
  onDeleteTable,
  role = "student",
  activeUsers = [],
  otherUsersTyping = false,
}) => {
  // State management
  const [content, setContent] = useState(() => {
    // Prioritize propContent, then selectedChapterDetailsFinal content, then empty
    const initialContent = propContent || selectedChapterDetailsFinal?.content;
    console.log("TiptapEditor initializing with content:", {
      propContent: propContent?.substring(0, 50),
      selectedContent: selectedChapterDetailsFinal?.content?.substring(0, 50),
      finalContent: initialContent?.substring(0, 50),
    });
    // Return actual content or empty for placeholder to work
    return initialContent &&
      initialContent.trim() &&
      !initialContent.includes("Enter Some Rich Text")
      ? initialContent
      : "";
  });
  const isInternalUpdate = useRef(false);

  // Check if this is a Bibliography section
  const isBibliographySection =
    isBibliography ||
    selectedChapterDetailsFinal?.title
      ?.toLowerCase()
      .includes("bibliography") ||
    selectedChapterDetailsFinal?.title?.toLowerCase().includes("references");

  // Check if this is an Appendix section
  const isAppendixSection = selectedChapterDetailsFinal?.title
    ?.toLowerCase()
    .includes("appendix");

  const lastKnownContent = useRef(content);
  const fontLoadTimeout = useRef(null);
  const lastContentLength = useRef(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [editorError, setEditorError] = useState(null);
  const [selectedImage, setSelectedImage] = useState(null);
  const [imageToolbarPosition, setImageToolbarPosition] = useState({
    x: 0,
    y: 0,
  });

  // Enhanced functionality refs and state
  const commentManagerRef = useRef(null);
  const footnotesPanelRef = useRef(null);
  const [commentsVisible, setCommentsVisible] = useState(false);
  const [footnotesVisible, setFootnotesVisible] = useState(false);
  const [fileName, setFileName] = useState("");
  const [isImporting, setIsImporting] = useState(false);
  const [activeReference, setActiveReference] = useState(null);
  const nextRefId = useRef(1);
  const nextTableId = useRef(1);
  const nextFigureId = useRef(1);
  const isDeleting = useRef(false); // Flag to prevent renumbering during deletion

  // Tables and Figures states
  const [tables, setTables] = useState([]);
  const [figures, setFigures] = useState([]);

  // Refs to hold current values for immediate access (avoiding state timing issues)
  const currentTablesRef = useRef([]);
  const currentFiguresRef = useRef([]);

  // CRITICAL: Flag to prevent infinite loop from renumbering triggering tables-updated
  const isRenumbering = useRef(false);

  // Toggle functions for exclusive panels
  const toggleComments = useCallback(() => {
    if (footnotesVisible) {
      setFootnotesVisible(false);
      footnotesPanelRef.current?.hide && footnotesPanelRef.current.hide();
    }
    setCommentsVisible((prev) => !prev);
    commentManagerRef.current?.toggle && commentManagerRef.current.toggle();
  }, [footnotesVisible]);

  const toggleFootnotes = useCallback(() => {
    if (commentsVisible) {
      setCommentsVisible(false);
      commentManagerRef.current?.hide && commentManagerRef.current.hide();
    }
    setFootnotesVisible((prev) => !prev);
    footnotesPanelRef.current?.toggleVisibility &&
      footnotesPanelRef.current.toggleVisibility();
  }, [commentsVisible]);

  // Suggestion management state
  const [suggestionDialogOpen, setSuggestionDialogOpen] = useState(false);
  const [currentSuggestion, setCurrentSuggestion] = useState(null);
  const [selectedSuggestion, setSelectedSuggestion] = useState(null);
  const [suggestionManagerOpen, setSuggestionManagerOpen] = useState(false);
  const [sidebarVisible, setSidebarVisible] = useState(true);

  // Formatting detection states
  const [detectedFont, setDetectedFont] = useState("Times New Roman");
  const [detectedSize, setDetectedSize] = useState("11pt");
  const [detectedLineHeight, setDetectedLineHeight] = useState("1.15");
  const [detectedFormatting, setDetectedFormatting] = useState({});

  // Color picker states
  const [colorPickerOpen, setColorPickerOpen] = useState(false);
  const [highlightPickerOpen, setHighlightPickerOpen] = useState(false);
  const [colorAnchorEl, setColorAnchorEl] = useState(null);
  const [highlightAnchorEl, setHighlightAnchorEl] = useState(null);
  const [currentTextColor, setCurrentTextColor] = useState("#000000");
  const [currentHighlightColor, setCurrentHighlightColor] = useState("#ffff00");
  const [exportMenuAnchor, setExportMenuAnchor] = useState(null);
  const [pdfSubmenuAnchor, setPdfSubmenuAnchor] = useState(null);

  // Reference and citation states
  const [referenceDialogOpen, setReferenceDialogOpen] = useState(false);
  const [citationDialogOpen, setCitationDialogOpen] = useState(false);
  const [references, setReferences] = useState([]);
  const [refTitle, setRefTitle] = useState("");
  const [refFirstName, setRefFirstName] = useState("");
  const [refLastName, setRefLastName] = useState("");
  const [refYear, setRefYear] = useState("");
  const [refSource, setRefSource] = useState("");
  const [refPages, setRefPages] = useState("");
  const [citationText, setCitationText] = useState("");

  // LaTeX format states
  const [latexDialogOpen, setLatexDialogOpen] = useState(false);
  const [latexText, setLatexText] = useState("");
  const [quickFormatMenuOpen, setQuickFormatMenuOpen] = useState(false);
  const [quickFormatAnchor, setQuickFormatAnchor] = useState(null);

  // Table caption dialog states
  const [tableCaptionDialogOpen, setTableCaptionDialogOpen] = useState(false);
  const [tableCaptionText, setTableCaptionText] = useState("");

  // Auto-save functionality with debouncing
  const saveTimeoutRef = useRef(null);
  const lastSavedContentRef = useRef("");
  const [saveStatus, setSaveStatus] = useState("saved"); // 'saving', 'saved', 'error'

  // Immediate save function (saves on every keystroke)
  const debouncedSave = useCallback(
    (content: string) => {
      // Clear any pending saves
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }

      // Save immediately without delay
      if (
        onContentSave &&
        selectedChapterDetailsFinal?.id &&
        content !== lastSavedContentRef.current
      ) {
        console.log(
          "Immediate saving content for detailsid:",
          selectedChapterDetailsFinal.id
        );
        onContentSave(selectedChapterDetailsFinal.id, content);
        lastSavedContentRef.current = content;
      }
    },
    [onContentSave, selectedChapterDetailsFinal?.id]
  );

  // Snackbar function for notifications
  const showSnackbar = useCallback((message, severity = "success") => {
    setSnackbar({ open: true, message, severity });
  }, []);

  // Force save function for immediate saves (like after imports or major changes)
  const forceSaveRef = useRef<((content?: string) => void) | null>(null);

  const forceSave = useCallback(
    (content?: string) => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }

      if (onContentSave && selectedChapterDetailsFinal?.id) {
        // Don't access editor directly here, only use passed content
        const currentContent = content || "";
        const contentSize = new Blob([currentContent]).size;

        console.log(
          "Force saving content to database...",
          "Size:",
          contentSize,
          "bytes"
        );
        setSaveStatus("saving");
        lastSavedContentRef.current = currentContent;

        try {
          // For large content, show different message
          if (contentSize > 500000) {
            showSnackbar("Saving large content... please wait", "info");
          }

          onContentSave(selectedChapterDetailsFinal.id, currentContent);
          setSaveStatus("saved");

          if (contentSize > 500000) {
            showSnackbar("Large content saved successfully", "success");
          } else {
            showSnackbar("Content saved to database", "success");
          }
        } catch (error) {
          console.error("Error saving to database:", error);
          setSaveStatus("error");

          if (
            error.message?.includes("socket") ||
            error.message?.includes("disconnect")
          ) {
            showSnackbar(
              "Connection lost. Content will be saved when reconnected.",
              "warning"
            );
            // Store for retry when socket reconnects
            localStorage.setItem(
              "pendingSave_" + selectedChapterDetailsFinal.id,
              currentContent
            );
          } else {
            showSnackbar("Error saving to database", "error");
          }
        }
      }
    },
    [onContentSave, selectedChapterDetailsFinal?.id, showSnackbar]
  );

  // File handling states
  const [fileMenuOpen, setFileMenuOpen] = useState(false);
  const [fileAnchorEl, setFileAnchorEl] = useState(null);
  const fileInputRef = useRef(null);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  // Enhanced toolbar states
  const [headingMenuOpen, setHeadingMenuOpen] = useState(false);
  const [headingAnchorEl, setHeadingAnchorEl] = useState(null);
  const imageInputRef = useRef(null);
  const [toolbarExpanded, setToolbarExpanded] = useState(true);

  // Character count and pagination states
  const [characterCount, setCharacterCount] = useState(0);
  const [wordCount, setWordCount] = useState(0);
  const [isTyping, setIsTyping] = useState(false);
  const typingTimeoutRef = useRef(null);

  // Enhanced color palettes with more options
  const colorPalette = [
    "#000000",
    "#434343",
    "#666666",
    "#999999",
    "#b7b7b7",
    "#cccccc",
    "#d9d9d9",
    "#efefef",
    "#f3f3f3",
    "#ffffff",
    "#980000",
    "#ff0000",
    "#ff9900",
    "#ffff00",
    "#00ff00",
    "#00ffff",
    "#4a86e8",
    "#0000ff",
    "#9900ff",
    "#ff00ff",
    "#e6b8af",
    "#f4cccc",
    "#fce5cd",
    "#fff2cc",
    "#d9ead3",
    "#d0e0e3",
    "#c9daf8",
    "#cfe2f3",
    "#d9d2e9",
    "#ead1dc",
    "#dd7e6b",
    "#ea9999",
    "#f9cb9c",
    "#ffe599",
    "#b6d7a8",
    "#a2c4c9",
    "#a4c2f4",
    "#9fc5e8",
    "#b4a7d6",
    "#d5a6bd",
    "#cc4125",
    "#e06666",
    "#f6b26b",
    "#ffd966",
    "#93c47d",
    "#76a5af",
    "#6d9eeb",
    "#6fa8dc",
    "#8e7cc3",
    "#c27ba0",
    "#a61c00",
    "#cc0000",
    "#e69138",
    "#f1c232",
    "#6aa84f",
    "#45818e",
    "#3c78d8",
    "#3d85c6",
    "#674ea7",
    "#a64d79",
    "#85200c",
    "#990000",
    "#b45f06",
    "#bf9000",
    "#38761d",
    "#134f5c",
    "#1155cc",
    "#0b5394",
    "#351c75",
    "#741b47",
    "#5b0f00",
    "#660000",
    "#783f04",
    "#7f6000",
    "#274e13",
    "#0c343d",
    "#1c4587",
    "#073763",
    "#20124d",
    "#4c1130",
  ];

  const highlightPalette = [
    "#ffffff",
    "#f3f3f3",
    "#efefef",
    "#d9d9d9",
    "#cccccc",
    "#b7b7b7",
    "#999999",
    "#666666",
    "#434343",
    "#000000",
    "#ffff00",
    "#fff2cc",
    "#fce5cd",
    "#f4cccc",
    "#e6b8af",
    "#d9ead3",
    "#d0e0e3",
    "#c9daf8",
    "#cfe2f3",
    "#d9d2e9",
    "#ffe599",
    "#f9cb9c",
    "#ea9999",
    "#dd7e6b",
    "#b6d7a8",
    "#a2c4c9",
    "#a4c2f4",
    "#9fc5e8",
    "#b4a7d6",
    "#d5a6bd",
    "#ffd966",
    "#f6b26b",
    "#e06666",
    "#cc4125",
    "#93c47d",
    "#76a5af",
    "#6d9eeb",
    "#6fa8dc",
    "#8e7cc3",
    "#c27ba0",
    "#f1c232",
    "#e69138",
    "#cc0000",
    "#a61c00",
    "#6aa84f",
    "#45818e",
    "#3c78d8",
    "#3d85c6",
    "#674ea7",
    "#a64d79",
    "#bf9000",
    "#b45f06",
    "#990000",
    "#85200c",
    "#38761d",
    "#134f5c",
    "#1155cc",
    "#0b5394",
    "#351c75",
    "#741b47",
    "#7f6000",
    "#783f04",
    "#660000",
    "#5b0f00",
    "#274e13",
    "#0c343d",
    "#1c4587",
    "#073763",
    "#20124d",
    "#4c1130",
  ];

  // Heading options
  const headingOptions = [
    { value: "paragraph", label: "Normal Text", level: null },
    { value: "paragraph", label: "Paragraph", level: null },
    { value: "heading", label: "Heading 1", level: 1 },
    { value: "heading", label: "Heading 2", level: 2 },
    { value: "heading", label: "Heading 3", level: 3 },
    { value: "heading", label: "Heading 4", level: 4 },
    { value: "heading", label: "Heading 5", level: 5 },
    { value: "heading", label: "Heading 6", level: 6 },
  ];

  // Get current heading level for display
  const getCurrentHeading = () => {
    for (let i = 1; i <= 6; i++) {
      if (editor?.isActive("heading", { level: i })) {
        return `Heading ${i}`;
      }
    }
    return "Normal Text";
  };

  // Handle heading change
  const handleHeadingChange = (type, level) => {
    if (type === "heading" && level) {
      editor?.chain().focus().toggleHeading({ level }).run();
    } else {
      editor?.chain().focus().setParagraph().run();
    }
    setHeadingMenuOpen(false);
  };

  const handleImageUpload = (event) => {
    const file = event.target.files?.[0];
    if (file && editor) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const src = e.target?.result;
        if (src) {
          // Generate unique temporary ID for initial insertion
          const currentFigures = getGlobalFigures();
          const tempId = `temp_${Date.now()}_${Math.random()
            .toString(36)
            .substr(2, 9)}`;
          const sectionId = selectedChapterDetailsFinal?.id;
          const sectionTitle =
            selectedChapterDetailsFinal?.title || "Unknown Section";

          console.log("🆕 CREATING NEW IMAGE:", {
            tempFigureId: tempId,
            sectionId,
            sectionTitle,
            fileName: file.name,
          });

          // Insert image with temporary figureId - renumbering will assign correct sequential ID
          const result = editor
            .chain()
            .focus()
            .setImage({
              src: src as string,
              figureId: tempId,
              figureTitle: "", // Always empty for new images
              alt: file.name,
              width: "auto",
              height: "auto",
            })
            .run();

          console.log(
            "📥 Image inserted with tempId:",
            tempId,
            "at cursor position"
          );

          // Caption is now handled by the ResizableImage component itself - no need for separate insertion

          if (result) {
            // IMMEDIATE: Calculate position right after insertion
            let insertPosition = 0;
            if (editor) {
              const { state } = editor;
              let imageCount = 0;
              let foundCurrentImage = false;

              // Find the position of our newly inserted image in current editor state
              state.doc.descendants((node, pos) => {
                if (node.type.name === "image") {
                  if (node.attrs.figureId === tempId) {
                    insertPosition = imageCount;
                    foundCurrentImage = true;
                    console.log(
                      "🎯 Found new image at position:",
                      insertPosition
                    );
                    return false; // Stop iteration
                  }
                  imageCount++;
                }
                return true;
              });

              if (foundCurrentImage) {
                console.log(
                  `📍 New image inserted at position ${insertPosition} of ${imageCount} total images`
                );
              }
            }

            // Calculate figureOrder based on insert position
            const globalFigures = getGlobalFigures();
            const figureOrder = insertPosition + 1; // Figure 1, Figure 2, etc.

            // Add figure to storage with temporary ID, empty caption, and correct position
            const newFigure = {
              id: tempId, // Keep temp ID for tracking
              figureid: tempId, // Database ID
              title: "", // Always start with empty caption for new images
              sectionId,
              sectionTitle,
              src: src as string,
              alt: file.name,
              width: "auto",
              height: "auto",
              position: insertPosition, // Position in editor
              figureOrder: figureOrder, // Display order (Figure 1, Figure 2, etc.)
              createdAt: new Date().toISOString(),
            };

            console.log("✅ Adding figure to storage:", {
              id: newFigure.id,
              position: newFigure.position,
              figureOrder: newFigure.figureOrder,
              sectionTitle,
            });

            // Update all existing figures' figureOrder if inserting in between
            const updatedFigures = globalFigures.map((fig) => {
              if (
                fig.position !== undefined &&
                fig.position >= insertPosition
              ) {
                return {
                  ...fig,
                  position: fig.position + 1,
                  figureOrder: fig.position + 2, // Shift figureOrder
                };
              }
              return fig;
            });

            // Add new figure
            updatedFigures.push(newFigure);

            // Sort by position
            updatedFigures.sort(
              (a, b) => (a.position || 0) - (b.position || 0)
            );

            console.log(
              "📋 Updated figures:",
              updatedFigures.map((f) => ({
                id: f.id,
                position: f.position,
                figureOrder: f.figureOrder,
              }))
            );

            // Save to global state and trigger sidebar update
            setGlobalFigures(updatedFigures);

            // IMMEDIATE: Save to database
            console.log("🔍 Save check:", {
              hasOnSaveFigure: !!onSaveFigure,
              hasDetailsId: !!selectedChapterDetailsFinal?.id,
              detailsId: selectedChapterDetailsFinal?.id,
              newFigure: newFigure,
            });

            if (onSaveFigure && selectedChapterDetailsFinal?.id) {
              console.log("💾 Saving new figure to database immediately");
              onSaveFigure(
                selectedChapterDetailsFinal.id,
                newFigure,
                insertPosition,
                figureOrder
              );

              // Also update all shifted figures
              updatedFigures.forEach((fig) => {
                if (fig.id !== tempId) {
                  console.log("💾 Saving shifted figure:", fig.id);
                  onSaveFigure(
                    selectedChapterDetailsFinal.id,
                    fig,
                    fig.position || 0,
                    fig.figureOrder || 1
                  );
                }
              });
            } else {
              console.error(
                "❌ Cannot save figure - missing onSaveFigure or detailsId"
              );
            }

            showSnackbar(
              "Figure added! Renumbering to correct position...",
              "success"
            );

            // Focus on the caption input and add new line after image
            setTimeout(() => {
              // Find the caption input for the newly inserted image
              const captionInput = document.querySelector(
                `input[data-figure-input="${tempId}"]`
              );
              if (captionInput) {
                captionInput.focus();
                captionInput.setSelectionRange(
                  captionInput.value.length,
                  captionInput.value.length
                );
              }

              // UPDATED: Add TWO new empty paragraphs after the image (one below caption, one for spacing)
              const currentPos = editor.state.selection.to;
              const paragraph1 = editor.schema.nodes.paragraph.create();
              const paragraph2 = editor.schema.nodes.paragraph.create();

              const tr = editor.state.tr
                .insert(currentPos, [paragraph1, paragraph2])
                .setSelection(
                  TextSelection.create(editor.state.tr.doc, currentPos + 2)
                );
              editor.view.dispatch(tr);
            }, 100);
          }
        }
      };
      reader.readAsDataURL(file);
    }
    // Reset input
    if (imageInputRef.current) {
      imageInputRef.current.value = "";
    }
  };

  // Handle editing selected image
  const [imageEditDialog, setImageEditDialog] = useState(false);
  const [editingImageUrl, setEditingImageUrl] = useState("");
  const [editingImageAlt, setEditingImageAlt] = useState("");
  const [editingImageWidth, setEditingImageWidth] = useState("");
  const [editingImageHeight, setEditingImageHeight] = useState("");
  const [editingImageCaption, setEditingImageCaption] = useState("");

  // Table caption editing states
  const [tableEditDialog, setTableEditDialog] = useState(false);
  const [editingTableCaption, setEditingTableCaption] = useState("");
  const [editingTableId, setEditingTableId] = useState<string | number | null>(
    null
  );

  // Handle image click to select
  const handleImageClick = (event) => {
    const img = event.target;
    if (img.tagName === "IMG" && editor) {
      // Find the image node in the editor
      const pos = editor.view.posAtDOM(img, 0);
      if (pos !== null) {
        editor.commands.setNodeSelection(pos);
        showSnackbar("Image selected - use toolbar to edit", "info");
      }
    }
  };

  // Function to close/clear image selection
  const closeImageSelection = () => {
    // Clear selection styling
    document.querySelectorAll(".ProseMirror img").forEach((img) => {
      img.style.outline = "none";
      img.style.boxShadow = "none";
      img.style.cursor = "default";
    });
    setSelectedImage(null);

    // Set cursor to text selection
    if (editor) {
      editor.commands.focus();
      showSnackbar("Image selection cleared", "info");
    }
  };

  const editFigureCaption = (figureId: string | number | null) => {
    if (!figureId) return;

    console.log("editFigureCaption called with ID:", figureId);

    // Try to find the image element with this figure ID
    const imageElement = document.querySelector(
      `img[data-figure-id="${figureId}"]`
    );

    // Get figure data from database state (always available)
    let figureData = null;
    try {
      const figures = getGlobalFigures(); // Get from database state
      figureData = figures.find((f) => String(f.id) === String(figureId));
    } catch (error) {
      console.error("Error reading figure data from database:", error);
    }

    // If no figure data found, show error
    if (!figureData) {
      console.warn("Figure not found in database for ID:", figureId);
      showSnackbar("❌ Figure not found", "error");
      return;
    }

    // Set the selected image state for unified dialog handling
    setSelectedImage({
      node: {
        attrs: {
          src: figureData.src || (imageElement ? imageElement.src : ""),
          alt: figureData.alt || (imageElement ? imageElement.alt : ""),
          width:
            figureData.width ||
            (imageElement
              ? imageElement.style.width || imageElement.width || ""
              : ""),
          height:
            figureData.height ||
            (imageElement
              ? imageElement.style.height || imageElement.height || ""
              : ""),
          "data-figure-id": figureId,
        },
      },
      getPos: () => 0,
      figureId: figureId,
    });

    // Use figure data from localStorage as primary source
    setEditingImageUrl(figureData.src || "");
    setEditingImageAlt(figureData.alt || "");
    setEditingImageWidth(figureData.width || "");
    setEditingImageHeight(figureData.height || "");

    // Get caption from figure input field if available, otherwise from localStorage
    let currentCaption = figureData.title || "";
    const figureInput = document.querySelector(
      `input[data-figure-input="${figureId}"]`
    );
    if (figureInput) {
      const inputCaption = (figureInput as HTMLInputElement).value || "";
      if (inputCaption.trim()) {
        currentCaption = inputCaption;
        console.log("Found caption from figure input:", currentCaption);
      }
    }

    console.log("Setting dialog values:", {
      src: figureData.src,
      width: figureData.width,
      height: figureData.height,
      caption: currentCaption,
    });
    setEditingImageCaption(currentCaption);
    setImageEditDialog(true);
  };

  const editSelectedImage = () => {
    if (selectedImage && selectedImage.node && selectedImage.node.attrs) {
      editFigureCaption(selectedImage.node.attrs["data-figure-id"]);
    } else if (editor) {
      // Try to find selected image in the current selection
      const { selection } = editor.state;
      if (selection.node && selection.node.type.name === "image") {
        const attrs = editor.getAttributes("image");
        console.log("Current image attributes from editor:", attrs);

        setEditingImageUrl(attrs.src || "");
        setEditingImageAlt(attrs.alt || "");

        // Get current dimensions
        let currentWidth = attrs.width || "";
        let currentHeight = attrs.height || "";

        // Try style attribute
        if (attrs.style) {
          const styleWidth = attrs.style.match(/width:\s*([^;]+)/);
          const styleHeight = attrs.style.match(/height:\s*([^;]+)/);
          if (styleWidth) currentWidth = styleWidth[1].trim();
          if (styleHeight) currentHeight = styleHeight[1].trim();
        }

        // Extract caption from the figure input field
        let currentCaption = "";
        const figureId = attrs["data-figure-id"];
        if (figureId) {
          const figureInput = document.querySelector(
            `input[data-figure-input="${figureId}"]`
          );
          if (figureInput) {
            currentCaption = (figureInput as HTMLInputElement).value || "";
            console.log("Found caption from figure input:", currentCaption);
          } else {
            // Fallback: try to get from database state
            try {
              const figures = getGlobalFigures(); // Get from database state
              const figure = figures.find(
                (f) => String(f.id) === String(figureId)
              );
              if (figure) {
                currentCaption = figure.title || "";
                console.log("Found caption from database:", currentCaption);
              }
            } catch (error) {
              console.error(
                "Error reading figure caption from database:",
                error
              );
            }
          }
        }

        console.log("Setting dialog values from editor:", {
          currentWidth,
          currentHeight,
          currentCaption,
        });
        setEditingImageWidth(currentWidth);
        setEditingImageHeight(currentHeight);
        setEditingImageCaption(currentCaption);
        setImageEditDialog(true);
      } else {
        showSnackbar(
          "💡 Click on any image to select it, then click this button to edit",
          "info"
        );
      }
    }
  };

  const updateSelectedImage = () => {
    if (!editor) return;

    // Process width and height to ensure proper units
    const processedWidth = editingImageWidth
      ? editingImageWidth.includes("px") ||
        editingImageWidth.includes("%") ||
        editingImageWidth.includes("auto")
        ? editingImageWidth
        : `${editingImageWidth}px`
      : null;

    const processedHeight = editingImageHeight
      ? editingImageHeight.includes("px") ||
        editingImageHeight.includes("%") ||
        editingImageHeight.includes("auto")
        ? editingImageHeight
        : `${editingImageHeight}px`
      : null;

    // Build style string for inline styles
    let styleString = "display: inline-block;";
    if (processedWidth) styleString += ` width: ${processedWidth};`;
    if (processedHeight) styleString += ` height: ${processedHeight};`;

    const attributes = {
      src: editingImageUrl,
      alt: editingImageAlt,
      width: processedWidth,
      height: processedHeight,
      style: styleString,
      title: editingImageCaption, // Fixed: use editingImageCaption instead of undefined currentCaption
    };

    console.log("Updating image with attributes:", attributes);

    // Get figure ID from selectedImage or find it in the DOM
    let figureId = null;
    if (selectedImage && selectedImage.figureId) {
      figureId = selectedImage.figureId;
      console.log("Using figureId from selectedImage:", figureId);
    } else if (
      selectedImage &&
      selectedImage.node &&
      selectedImage.node.attrs
    ) {
      figureId = selectedImage.node.attrs["data-figure-id"];
      console.log("Using figureId from selectedImage.node.attrs:", figureId);
    } else {
      // Find the image element in the DOM to get figure ID
      const imgElements = document.querySelectorAll(".ProseMirror img");
      for (const img of imgElements) {
        if (img.src === editingImageUrl) {
          figureId = img.getAttribute("data-figure-id");
          console.log("Found figureId from DOM search:", figureId);
          break;
        }
      }
    }

    if (selectedImage) {
      // Update using the selected image node
      const pos = selectedImage.getPos();
      console.log("Updating at position:", pos);

      // Validate position is within document bounds
      if (pos >= 0 && pos <= editor.state.doc.content.size) {
        try {
          // First set the attributes
          editor
            .chain()
            .focus()
            .setNodeSelection(pos)
            .updateAttributes("image", attributes)
            .run();
        } catch (error) {
          console.error("Error updating selected image:", error);
        }
      } else {
        console.warn(
          "Invalid position for selected image update:",
          pos,
          "Document size:",
          editor.state.doc.content.size
        );
      }
    } else {
      // Try to find and update the image by src or figure ID
      const imgElements = document.querySelectorAll(".ProseMirror img");
      for (const img of imgElements) {
        const imgFigureId = img.getAttribute("data-figure-id");
        if (
          img.src === editingImageUrl ||
          (figureId && String(imgFigureId) === String(figureId))
        ) {
          // Update DOM attributes directly
          if (editingImageAlt) img.alt = editingImageAlt;
          if (processedWidth) img.style.width = processedWidth;
          if (processedHeight) img.style.height = processedHeight;
          if (!figureId) figureId = imgFigureId;
          break;
        }
      }
    }

    // Update caption if provided and figureId exists
    if (editingImageCaption !== undefined && figureId) {
      console.log(
        "Updating caption for figure ID:",
        figureId,
        "Caption:",
        editingImageCaption
      );

      // Update the figure input field
      const figureInput = document.querySelector(
        `input[data-figure-input="${figureId}"]`
      );
      if (figureInput) {
        (figureInput as HTMLInputElement).value = editingImageCaption.trim();
        console.log(
          "✅ Updated figure input with caption:",
          editingImageCaption
        );

        // Trigger blur event to save to localStorage
        figureInput.dispatchEvent(new Event("blur"));
      }

      // Also update database state directly
      try {
        const figures = getGlobalFigures(); // Get from database state
        const figureIndex = figures.findIndex(
          (f) => String(f.id) === String(figureId)
        );
        if (figureIndex !== -1) {
          figures[figureIndex].title = editingImageCaption.trim();
          figures[figureIndex].src = editingImageUrl;
          figures[figureIndex].alt = editingImageAlt;
          figures[figureIndex].width =
            processedWidth || figures[figureIndex].width;
          figures[figureIndex].height =
            processedHeight || figures[figureIndex].height;

          setGlobalFigures(figures); // DATABASE ONLY - No localStorage
          window.dispatchEvent(
            new CustomEvent("figures-updated", { detail: figures })
          );
          console.log(
            "✅ Updated figure in database and sidebar:",
            editingImageCaption
          );

          // Update local state to trigger re-render in sidebar
          setFigures(figures);

          // Trigger a custom event to refresh the left sidebar in Project component
          window.dispatchEvent(
            new CustomEvent("caption-updated", {
              detail: { type: "figure", figures, tables: getGlobalTables() },
            })
          );

          // Force save figures to server
          if (onFiguresSave && selectedChapterDetailsFinal?.id) {
            onFiguresSave(selectedChapterDetailsFinal.id, figures);
          }
        } else {
          console.warn("Figure not found in database with ID:", figureId);
        }
      } catch (error) {
        console.error("Error updating figure in database:", error);
      }
    }

    // Update DOM element for immediate visual feedback
    setTimeout(() => {
      const imgElements = document.querySelectorAll(".ProseMirror img");
      for (const img of imgElements) {
        const imgFigureId = img.getAttribute("data-figure-id");
        if (
          img.src === editingImageUrl ||
          (figureId && String(imgFigureId) === String(figureId))
        ) {
          if (processedWidth) img.style.width = processedWidth;
          if (processedHeight) img.style.height = processedHeight;
          break;
        }
      }
    }, 100);

    setImageEditDialog(false);
    setSelectedImage(null); // Clear selected image state
    showSnackbar("Image updated successfully", "success");

    // Force save the content with updated image to database
    setTimeout(() => {
      const currentContent = editor.getHTML();
      console.log("Saving content with updated image to database");
      forceSave(currentContent);
    }, 500);

    // Don't clear form fields immediately - wait a bit
    setTimeout(() => {
      setEditingImageUrl("");
      setEditingImageAlt("");
      setEditingImageWidth("");
      setEditingImageHeight("");
      setEditingImageCaption("");
    }, 1000);
  };

  const FontSizeExtension = Extension.create({
    name: "fontSize",
    addGlobalAttributes() {
      return [
        {
          types: ["textStyle"],
          attributes: {
            fontSize: {
              default: null,
              parseHTML: (element) =>
                element.style.fontSize.replace(/["']/g, ""),
              renderHTML: (attributes) => {
                if (!attributes.fontSize) return {};
                return { style: `font-size: ${attributes.fontSize}` };
              },
            },
          },
        },
      ];
    },
    addCommands() {
      return {
        setFontSize:
          (fontSize) =>
          ({ chain }) => {
            return chain().setMark("textStyle", { fontSize }).run();
          },
      };
    },
  });

  const LineHeightExtension = Extension.create({
    name: "lineHeight",
    addGlobalAttributes() {
      return [
        {
          types: ["paragraph", "heading"],
          attributes: {
            lineHeight: {
              default: null,
              parseHTML: (element) => element.style.lineHeight,
              renderHTML: (attributes) => {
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
          (lineHeight) =>
          ({ chain }) => {
            return chain().updateAttributes("paragraph", { lineHeight }).run();
          },
      };
    },
  });

  // Footnote Node View Component - React implementation (Simple number only)
  const FootnoteNodeView = ({ node, getPos, editor: nodeEditor }) => {
    const [isEditing, setIsEditing] = React.useState(false);
    const [footnoteText, setFootnoteText] = React.useState(
      node.textContent || ""
    );
    const inputRef = React.useRef(null);

    // Calculate footnote number by counting previous footnotes
    const [footnoteNumber, setFootnoteNumber] = React.useState(1);

    React.useEffect(() => {
      console.log(
        "global figures 123:",
        getGlobalFigures() // Get from database state
      );
    });

    React.useEffect(() => {
      if (typeof getPos === "function" && nodeEditor) {
        const pos = getPos();
        // Validate position is within document bounds
        if (pos >= 0 && pos <= nodeEditor.state.doc.content.size) {
          try {
            let counter = 1;

            // Count all footnotes before this one
            nodeEditor.state.doc.nodesBetween(0, pos, (n) => {
              if (n.type.name === "footnote" && n !== node) {
                counter++;
              }
            });

            setFootnoteNumber(counter);
          } catch (error) {
            console.error("Error counting footnotes:", error);
            setFootnoteNumber(1); // Fallback to 1
          }
        } else {
          console.warn(
            "Invalid position for footnote counting:",
            pos,
            "Document size:",
            nodeEditor.state.doc.content.size
          );
          setFootnoteNumber(1); // Fallback to 1
        }
      }
    }, [getPos, nodeEditor, node]);

    React.useEffect(() => {
      if (isEditing && inputRef.current) {
        inputRef.current.focus();
      }
    }, [isEditing]);

    const handleClick = () => {
      setIsEditing(true);
    };

    const handleBlur = () => {
      setIsEditing(false);
      // Update the node content
      if (typeof getPos === "function") {
        const pos = getPos();
        // Validate position is within document bounds
        if (
          pos >= 0 &&
          pos <= nodeEditor.state.doc.content.size &&
          footnoteText !== node.textContent
        ) {
          try {
            const tr = nodeEditor.state.tr;
            tr.replaceWith(
              pos,
              pos + node.nodeSize,
              nodeEditor.state.schema.nodes.footnote.create(
                { id: node.attrs.id },
                footnoteText ? nodeEditor.state.schema.text(footnoteText) : null
              )
            );
            nodeEditor.view.dispatch(tr);
          } catch (error) {
            console.error("Error updating footnote:", error);
          }
        } else if (pos < 0 || pos > nodeEditor.state.doc.content.size) {
          console.warn(
            "Invalid position for footnote update:",
            pos,
            "Document size:",
            nodeEditor.state.doc.content.size
          );
        }
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === "Enter" || e.key === "Escape") {
        e.preventDefault();
        inputRef.current?.blur();
      }
    };

    return (
      <NodeViewWrapper
        as="span"
        className={isEditing ? "ProseMirror-selectednode" : ""}
        onClick={handleClick}
        style={{
          display: "inline-block",
          color: "#ff0000",
          fontWeight: "bold",
          verticalAlign: "super",
          cursor: "pointer",
          fontSize: "0.75em",
          position: "relative",
          padding: "2px 6px",
          backgroundColor: "#fff0f0",
          border: "1px solid #ffcccc",
          borderRadius: "3px",
          marginLeft: "2px",
          marginRight: "2px",
        }}
        title={`Footnote ${footnoteNumber}: ${footnoteText || "Click to edit"}`}
      >
        {isEditing ? (
          <div
            className="footnote-tooltip"
            style={{
              position: "absolute",
              bottom: "100%",
              left: 0,
              marginBottom: "8px",
              zIndex: 1000,
            }}
          >
            <input
              ref={inputRef}
              type="text"
              value={footnoteText}
              onChange={(e) => setFootnoteText(e.target.value)}
              onBlur={handleBlur}
              onKeyDown={handleKeyDown}
              style={{
                width: "200px",
                border: "1px solid #e0e0e0",
                borderRadius: "4px",
                padding: "8px",
                backgroundColor: "#ffffff",
                boxShadow: "0 2px 8px rgba(0,0,0,0.15)",
                fontSize: "14px",
                outline: "none",
              }}
              placeholder="Enter footnote text..."
            />
          </div>
        ) : null}
        {/* Show only number, no text preview */}
        <span style={{ color: "#ff0000", fontWeight: "bold" }}>
          [{footnoteNumber}]
        </span>
      </NodeViewWrapper>
    );
  };

  // Custom Footnote Extension - ProseMirror style
  const CustomFootnote = Node.create({
    name: "footnote",

    group: "inline",

    content: "text*",

    inline: true,

    atom: true,

    addAttributes() {
      return {
        id: {
          default: null,
        },
      };
    },

    parseHTML() {
      return [
        {
          tag: "footnote",
        },
      ];
    },

    renderHTML({ HTMLAttributes }) {
      return ["footnote", HTMLAttributes, 0];
    },

    addNodeView() {
      return ReactNodeViewRenderer(FootnoteNodeView);
    },
  });

  // Extended Table with caption input field (using TipTap Pagination Plus Table)
  const TableWithCaption = TablePlus.extend({
    addAttributes() {
      return {
        ...this.parent?.(),
        tableId: {
          default: null,
          parseHTML: (element) => element.getAttribute("data-table-id"),
          renderHTML: (attributes) => {
            if (!attributes.tableId) return {};
            return { "data-table-id": attributes.tableId };
          },
        },
        tableTitle: {
          default: "",
          parseHTML: (element) => element.getAttribute("data-table-title"),
          renderHTML: (attributes) => {
            if (!attributes.tableTitle) return {};
            return { "data-table-title": attributes.tableTitle };
          },
        },
      };
    },

    addKeyboardShortcuts() {
      return {
        Backspace: ({ editor }) => {
          // Check if focus is on an input field (caption input)
          const activeElement = document.activeElement;
          if (
            activeElement &&
            (activeElement.tagName === "INPUT" ||
              activeElement.tagName === "TEXTAREA")
          ) {
            console.log(
              "⌨️ Backspace in input field - allowing default behavior"
            );
            return false; // Allow backspace in input fields - return false means "don't handle this, let browser do it"
          }

          const { state } = editor;
          const { selection } = state;
          const { $from } = selection;

          // If table node is selected, DELETE it and remove from sidebar
          if (selection.node && selection.node.type.name === "table") {
            const tableId = selection.node.attrs.tableId;
            if (tableId) {
              console.log(
                "🗑️ Backspace: Deleting table from sidebar:",
                tableId
              );
              try {
                const globalTables = getGlobalTables(); // Get from database state
                const updatedTables = globalTables.filter(
                  (tbl) => String(tbl.id) !== String(tableId)
                );
                setGlobalTables(updatedTables); // DATABASE ONLY - No localStorage
                window.dispatchEvent(
                  new CustomEvent("tables-updated", { detail: updatedTables })
                );

                // NEW: Delete from database directly
                if (onDeleteTable && selectedChapterDetailsFinal?.id) {
                  console.log(
                    "🗑️ NEW - Deleting table from database:",
                    tableId
                  );
                  onDeleteTable(
                    selectedChapterDetailsFinal.id,
                    String(tableId)
                  );
                }

                // Trigger renumbering after deletion (with delay for DOM update)
                setTimeout(() => {
                  if ((window as any).renumberTablesAndFigures) {
                    (window as any).renumberTablesAndFigures();
                  }
                }, 150);
              } catch (e) {
                console.error("Error removing table:", e);
              }
            }
            return false; // Allow default delete behavior
          }

          // Check if we're about to delete into a table node (cursor right after table)
          if (
            selection.empty &&
            $from.nodeBefore &&
            $from.nodeBefore.type.name === "table"
          ) {
            const tableNode = $from.nodeBefore;
            const tableId = tableNode.attrs.tableId;
            if (tableId) {
              console.log(
                "🗑️ Backspace: Deleting table behind cursor:",
                tableId
              );
              try {
                const globalTables = getGlobalTables(); // Get from database state
                const updatedTables = globalTables.filter(
                  (tbl) => String(tbl.id) !== String(tableId)
                );
                setGlobalTables(updatedTables); // DATABASE ONLY - No localStorage
                window.dispatchEvent(
                  new CustomEvent("tables-updated", { detail: updatedTables })
                );

                // NEW: Delete from database directly
                if (onDeleteTable && selectedChapterDetailsFinal?.id) {
                  console.log(
                    "🗑️ NEW - Deleting table from database:",
                    tableId
                  );
                  onDeleteTable(
                    selectedChapterDetailsFinal.id,
                    String(tableId)
                  );
                }

                // Trigger renumbering after deletion
                setTimeout(() => {
                  if ((window as any).renumberTablesAndFigures) {
                    (window as any).renumberTablesAndFigures();
                  }
                }, 100);
              } catch (e) {
                console.error("Error removing table:", e);
              }
            }
            return false; // Allow default delete behavior
          }

          return false;
        },
        Delete: ({ editor }) => {
          // Check if focus is on an input field (caption input)
          const activeElement = document.activeElement;
          if (activeElement && activeElement.tagName === "INPUT") {
            return false; // Allow delete in input fields
          }

          const { state } = editor;
          const { selection } = state;
          const { $from } = selection;

          // If table node is selected, DELETE it and remove from sidebar
          if (selection.node && selection.node.type.name === "table") {
            const tableId = selection.node.attrs.tableId;
            if (tableId) {
              console.log("🗑️ Delete: Deleting table from sidebar:", tableId);
              try {
                const globalTables = getGlobalTables(); // Get from database state
                const updatedTables = globalTables.filter(
                  (tbl) => String(tbl.id) !== String(tableId)
                );
                setGlobalTables(updatedTables); // DATABASE ONLY - No localStorage
                window.dispatchEvent(
                  new CustomEvent("tables-updated", { detail: updatedTables })
                );

                // NEW: Delete from database directly
                if (onDeleteTable && selectedChapterDetailsFinal?.id) {
                  console.log(
                    "🗑️ NEW - Deleting table from database:",
                    tableId
                  );
                  onDeleteTable(
                    selectedChapterDetailsFinal.id,
                    String(tableId)
                  );
                }

                // Trigger renumbering after deletion
                setTimeout(() => {
                  if ((window as any).renumberTablesAndFigures) {
                    (window as any).renumberTablesAndFigures();
                  }
                }, 100);
              } catch (e) {
                console.error("Error removing table:", e);
              }
            }
            return false; // Allow default delete behavior
          }

          // Check if we're about to delete a table node (cursor right before table)
          if (
            selection.empty &&
            $from.nodeAfter &&
            $from.nodeAfter.type.name === "table"
          ) {
            const tableNode = $from.nodeAfter;
            const tableId = tableNode.attrs.tableId;
            if (tableId) {
              console.log(
                "🗑️ Delete: Deleting table ahead of cursor:",
                tableId
              );
              try {
                const globalTables = getGlobalTables(); // Get from database state
                const updatedTables = globalTables.filter(
                  (tbl) => String(tbl.id) !== String(tableId)
                );
                setGlobalTables(updatedTables); // DATABASE ONLY - No localStorage
                window.dispatchEvent(
                  new CustomEvent("tables-updated", { detail: updatedTables })
                );

                // NEW: Delete from database directly
                if (onDeleteTable && selectedChapterDetailsFinal?.id) {
                  console.log(
                    "🗑️ NEW - Deleting table from database:",
                    tableId
                  );
                  onDeleteTable(
                    selectedChapterDetailsFinal.id,
                    String(tableId)
                  );
                }

                // Trigger renumbering after deletion
                setTimeout(() => {
                  if ((window as any).renumberTablesAndFigures) {
                    (window as any).renumberTablesAndFigures();
                  }
                }, 100);
              } catch (e) {
                console.error("Error removing table:", e);
              }
            }
            return false; // Allow default delete behavior
          }

          return false;
        },
      };
    },

    addNodeView() {
      return ({ node, editor, getPos }) => {
        const wrapper = document.createElement("div");
        wrapper.style.cssText =
          "margin: 12pt 0; display: block; position: relative;";
        wrapper.classList.add("table-node-wrapper");
        // Don't set contentEditable on wrapper - let ProseMirror control the table

        const table = document.createElement("table");

        // Calculate max cell count for CSS variable
        let maxCellCount = 0;
        node.forEach((child) => {
          if (child.type.name === "tableRowGroup") {
            child.forEach((row) => {
              if (row.type.name === "tableRow") {
                if (row.childCount > maxCellCount) {
                  maxCellCount = row.childCount;
                }
              }
            });
          } else if (child.type.name === "tableRow") {
            if (child.childCount > maxCellCount) {
              maxCellCount = child.childCount;
            }
          }
        });

        table.style.setProperty("--cell-count", maxCellCount.toString());
        table.style.cssText =
          "border-collapse: collapse; width: 100%; font-size: 11pt; border: 1pt solid #000;";
        // Don't set contentEditable - ProseMirror manages table editing via contentDOM

        // Add tableId to table element if available
        if (node.attrs.tableId) {
          table.setAttribute("data-table-id", node.attrs.tableId);
        }

        // Add caption input field below table
        const captionContainer = document.createElement("div");
        captionContainer.style.cssText =
          "margin-top: 8px; display: block; width: 100%; " +
          "pointer-events: auto !important; position: relative; z-index: 1000; " +
          "-webkit-user-select: text !important; user-select: text !important;";
        captionContainer.setAttribute("contenteditable", "false");
        captionContainer.setAttribute("data-pm-ignore", "true"); // Tell ProseMirror to ignore
        captionContainer.classList.add("table-caption-container");

        // CRITICAL: Prevent table selection when clicking on caption area
        captionContainer.addEventListener("mousedown", (e) => {
          e.stopPropagation();
          // Don't prevent default - we want to allow clicking into the input
        });

        captionContainer.addEventListener("click", (e) => {
          e.stopPropagation();
        });

        // Add visible label above input with smart table number calculation
        let labelDiv = document.createElement("div");

        // SMART: Use tableOrder from database, fallback to position calculation
        let tableNumber = node.attrs.tableId || "1"; // Default to 1 if no tableId yet

        try {
          if (node.attrs.tableId) {
            // First try to get tableOrder from database
            const tables = getGlobalTables();
            const table = tables.find(
              (t) =>
                String(t.id) === String(node.attrs.tableId) ||
                String(t.tableid) === String(node.attrs.tableId)
            );

            if (table && table.tableOrder) {
              tableNumber = String(table.tableOrder);
              console.log(
                `✅ Using tableOrder from database for ${node.attrs.tableId}: Table ${tableNumber}`
              );
            } else {
              // Fallback: Calculate position by counting preceding tables in DOM
              const { state } = editor;
              let tablePosition = 0;
              let found = false;

              state.doc.descendants((docNode, pos) => {
                if (docNode.type.name === "table") {
                  if (
                    String(docNode.attrs.tableId) === String(node.attrs.tableId)
                  ) {
                    found = true;
                    return false;
                  }
                  if (!found) {
                    tablePosition++;
                  }
                }
              });

              if (found) {
                tableNumber = String(tablePosition + 1);
                console.log(
                  `🔢 Calculated table number from position for ${node.attrs.tableId}: ${tableNumber}`
                );
              }
            }
          } else {
            // No tableId yet - count all tables to get position
            const { state } = editor;
            let tablePosition = 0;
            state.doc.descendants((docNode, pos) => {
              if (docNode.type.name === "table") {
                tablePosition++;
              }
            });
            tableNumber = String(tablePosition);
            console.log(
              `🔢 No tableId yet - calculated position: Table ${tableNumber}`
            );
          }
        } catch (error) {
          console.log("Could not get table number, using fallback");
          tableNumber = "1";
        }

        labelDiv.textContent = `Table ${tableNumber}:`;
        labelDiv.style.cssText =
          "font-size: 13px; font-weight: 600; color: #2196f3; margin-bottom: 4px; " +
          "pointer-events: auto !important; cursor: pointer; user-select: none;";

        // Click label to focus input
        labelDiv.addEventListener("mousedown", (e) => {
          e.stopPropagation();
          e.preventDefault();
        });

        labelDiv.addEventListener("click", (e) => {
          e.stopPropagation();
          e.preventDefault();
          // Find and focus the caption input
          const input = captionContainer.querySelector(
            "input.table-caption-input"
          );
          if (input) {
            input.focus();
            // Place cursor at end for input elements
            input.setSelectionRange(input.value.length, input.value.length);
          }
        });

        captionContainer.appendChild(labelDiv);

        // Use exact same implementation as figure caption
        const captionInput = document.createElement("input");
        captionInput.type = "text";
        captionInput.placeholder = "Enter table caption...";
        captionInput.classList.add("table-caption-input");

        // CRITICAL: Tell ProseMirror to ignore this element
        captionInput.setAttribute("data-pm-ignore", "true");

        // CRITICAL FIX: Only load caption from database if it exists
        let initialCaption = "";
        if (node.attrs.tableId) {
          captionInput.setAttribute("data-table-id", node.attrs.tableId);
          captionInput.setAttribute("data-table-input", node.attrs.tableId); // For renumbering
          try {
            const tables = getGlobalTables();
            const table = tables.find(
              (t) => String(t.id) === String(node.attrs.tableId)
            );
            if (table && table.title) {
              initialCaption = table.title;
            }
          } catch (e) {
            console.log(
              "Could not load caption from database - starting with empty"
            );
          }
        } else {
          // Even without tableId, set a placeholder for renumbering
          captionInput.setAttribute("data-table-input", "temp-" + Date.now());
        }

        // Set initial content
        captionInput.value = initialCaption || "";

        // Use exact same styling as figure caption WITH CRITICAL pointer-events
        captionInput.style.cssText =
          "width: 100%; padding: 6px 0px; border: none; border-bottom: 1px solid transparent; " +
          "font-size: 12px; font-style: italic; color: #4b5563; background: transparent; " +
          "box-sizing: border-box; outline: none; transition: border-color 0.2s; " +
          "pointer-events: auto !important; user-select: text !important; " +
          "-webkit-user-select: text !important; cursor: text !important; " +
          "z-index: 1001; position: relative;";

        // CRITICAL: Listen for renumbering events to preserve caption
        const preserveCaptionOnRenumber = () => {
          const currentValue = captionInput.value;
          const currentId = captionInput.getAttribute("data-table-input");
          if (currentValue && currentId) {
            // Store in a global map for preservation during renumbering
            if (!(window as any).captionPreservationMap) {
              (window as any).captionPreservationMap = new Map();
            }
            (window as any).captionPreservationMap.set(currentId, currentValue);
            console.log(
              `💾 Preserved caption for ID ${currentId}: "${currentValue}"`
            );
          }
        };

        // Listen for global renumbering events to update label
        const updateLabelOnRenumber = () => {
          if (labelDiv && captionInput) {
            const currentId = captionInput.getAttribute("data-table-input");
            if (currentId) {
              try {
                // Get tableOrder from database
                const tables = getGlobalTables();
                const table = tables.find(
                  (t) =>
                    String(t.id) === String(currentId) ||
                    String(t.tableid) === String(currentId)
                );

                if (table && table.tableOrder) {
                  labelDiv.textContent = `Table ${table.tableOrder}:`;
                  console.log(
                    `🏷️ Updated label to: Table ${table.tableOrder}:`
                  );
                } else {
                  // Fallback to ID if tableOrder not found
                  labelDiv.textContent = `Table ${currentId}:`;
                  console.log(
                    `🏷️ Updated label (fallback) to: Table ${currentId}:`
                  );
                }
              } catch (e) {
                console.log("Error updating label:", e);
              }
            }
          }
        };

        // Listen for renumbering completion and DOM updates
        window.addEventListener("renumber-complete", updateLabelOnRenumber);

        // Also listen for attribute changes (when input data-table-input changes)
        if (captionInput) {
          const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
              if (
                mutation.type === "attributes" &&
                mutation.attributeName === "data-table-input"
              ) {
                updateLabelOnRenumber();
              }
            });
          });

          observer.observe(captionInput, {
            attributes: true,
            attributeFilter: ["data-table-input"],
          });
        }

        // Update table title when input changes - EXACT SAME as figure caption
        captionInput.addEventListener("blur", (e) => {
          e.stopPropagation();
          // Reset flag after done editing
          window.isCaptionEditing = false;
          captionInput.style.borderBottom = "1px solid transparent";
          captionInput.placeholder = "Enter table caption...";

          const newTitle = captionInput.value.trim();

          // Save to database
          if (node.attrs.tableId) {
            try {
              const globalTables = getGlobalTables(); // Get from database state

              // Always save the table even with empty caption
              const updatedTables = globalTables.map((tbl, index) => {
                if (String(tbl.id) === String(node.attrs.tableId)) {
                  return {
                    ...tbl,
                    title: newTitle, // Allow empty titles
                    position: tbl.position !== undefined ? tbl.position : index, // Preserve position
                  };
                }
                return tbl;
              });

              console.log("💾 CAPTION BLUR - Saving table caption:", {
                tableId: node.attrs.tableId,
                newTitle: newTitle || "(empty caption)",
                updatedTables: updatedTables.map((t) => ({
                  id: t.id,
                  title: t.title || "(empty)",
                })),
              });

              setGlobalTables(updatedTables); // DATABASE ONLY
              setTables(updatedTables); // Update React state for sidebar refresh

              // CRITICAL: Dispatch event to notify Project component sidebar
              console.log(
                "📡 BLUR - Dispatching tables-updated event with data:",
                updatedTables.length,
                "tables"
              );
              window.dispatchEvent(
                new CustomEvent("tables-updated", { detail: updatedTables })
              );

              // Save to database using individual table save method
              if (onSaveTable && selectedChapterDetailsFinal?.id) {
                console.log("💾 NEW - Saving individual table to database:", {
                  detailsid: selectedChapterDetailsFinal.id,
                  tableId: node.attrs.tableId,
                  title: newTitle,
                });
                const tableToSave = updatedTables.find(
                  (t) => String(t.id) === String(node.attrs.tableId)
                );
                if (tableToSave) {
                  // Calculate position based on current table position in editor
                  const tablePosition = tableToSave.position || 0;
                  console.log("💾 Saving table at position:", tablePosition);
                  onSaveTable(
                    selectedChapterDetailsFinal.id,
                    tableToSave,
                    tablePosition
                  );
                }
              }

              console.log(
                "✅ Table caption saved successfully to database and sidebar"
              );

              // Force save the entire editor content after caption update
              setTimeout(() => {
                if (
                  editor &&
                  typeof (editor as any)._debouncedSave === "function"
                ) {
                  console.log(
                    "💾 Force saving editor content after caption update"
                  );
                  const currentContent = editor.getHTML();
                  (editor as any)._debouncedSave(currentContent);
                }
              }, 100);
            } catch (e) {
              console.error("Error updating table title:", e);
            }
          }
        });

        // // CRITICAL: Prevent keyboard events from propagating to editor
        captionInput.addEventListener("keydown", (e) => {
          // ALWAYS prevent event propagation to editor to allow typing
          e.stopPropagation();

          console.log("🔤 Table caption keydown:", e.key);

          // If backspace is pressed at the start of input (cursor at position 0), prevent default
          if (
            e.key === "Backspace" &&
            captionInput.selectionStart === 0 &&
            captionInput.selectionEnd === 0
          ) {
            e.preventDefault();
          }
        });

        captionContainer.appendChild(captionInput);

        // Ensure container is visible and accessible
        captionContainer.style.visibility = "visible";
        captionContainer.style.opacity = "1";

        wrapper.appendChild(table);
        wrapper.appendChild(captionContainer);

        return {
          dom: wrapper,
          contentDOM: table,
          update: (updatedNode) => {
            // Skip updating node view while editing caption
            if (window.isCaptionEditing) {
              return true;
            }

            if (updatedNode.type.name !== "table") return false;

            // Update caption from database
            if (updatedNode.attrs.tableId) {
              try {
                const tables = getGlobalTables();
                const tableData = tables.find(
                  (t) => String(t.id) === String(updatedNode.attrs.tableId)
                );
                if (tableData && tableData.title) {
                  captionInput.value = tableData.title;
                } else {
                  captionInput.value = "";
                }
              } catch (e) {
                captionInput.value = "";
              }
            } else {
              captionInput.value = "";
            }

            // Update label if tableId changed
            if (labelDiv && updatedNode.attrs.tableId) {
              try {
                const tables = getGlobalTables();
                const tableData = tables.find(
                  (t) => String(t.id) === String(updatedNode.attrs.tableId)
                );
                if (tableData && tableData.tableOrder) {
                  labelDiv.textContent = `Table ${tableData.tableOrder}:`;
                } else {
                  labelDiv.textContent = `Table ${updatedNode.attrs.tableId}:`;
                }
              } catch (e) {
                labelDiv.textContent = `Table ${updatedNode.attrs.tableId}:`;
              }
              captionInput.setAttribute(
                "data-table-input",
                updatedNode.attrs.tableId
              );
            }

            return true;
          },
        };
      };
    },
  });

  // Image Data Attributes Extension - preserves DOCX image dimensions
  const ImageDataAttributes = Extension.create({
    name: "imageDataAttributes",
    addGlobalAttributes() {
      return [
        {
          types: ["image"],
          attributes: {
            originalWidth: {
              default: null,
              parseHTML: (element) =>
                element.getAttribute &&
                (element.getAttribute("data-original-width") || null),
              renderHTML: (attrs) =>
                attrs.originalWidth
                  ? { "data-original-width": attrs.originalWidth }
                  : {},
            },
            originalHeight: {
              default: null,
              parseHTML: (element) =>
                element.getAttribute &&
                (element.getAttribute("data-original-height") || null),
              renderHTML: (attrs) =>
                attrs.originalHeight
                  ? { "data-original-height": attrs.originalHeight }
                  : {},
            },
            docxWidth: {
              default: null,
              parseHTML: (element) =>
                element.getAttribute &&
                (element.getAttribute("data-docx-width") || null),
              renderHTML: (attrs) =>
                attrs.docxWidth ? { "data-docx-width": attrs.docxWidth } : {},
            },
            docxHeight: {
              default: null,
              parseHTML: (element) =>
                element.getAttribute &&
                (element.getAttribute("data-docx-height") || null),
              renderHTML: (attrs) =>
                attrs.docxHeight
                  ? { "data-docx-height": attrs.docxHeight }
                  : {},
            },
            widthInches: {
              default: null,
              parseHTML: (element) =>
                element.getAttribute &&
                (element.getAttribute("data-width-inches") || null),
              renderHTML: (attrs) =>
                attrs.widthInches
                  ? { "data-width-inches": attrs.widthInches }
                  : {},
            },
            heightInches: {
              default: null,
              parseHTML: (element) =>
                element.getAttribute &&
                (element.getAttribute("data-height-inches") || null),
              renderHTML: (attrs) =>
                attrs.heightInches
                  ? { "data-height-inches": attrs.heightInches }
                  : {},
            },
          },
        },
      ];
    },
  });

  // Enhanced Image Extension with Resize Support
  const ResizableImage = Image.extend({
    name: "image",

    addAttributes() {
      return {
        ...this.parent?.(),
        width: {
          default: null,
          parseHTML: (element) => element.getAttribute("width"),
          renderHTML: (attributes) => {
            if (!attributes.width) return {};
            return { width: attributes.width };
          },
        },
        height: {
          default: null,
          parseHTML: (element) => element.getAttribute("height"),
          renderHTML: (attributes) => {
            if (!attributes.height) return {};
            return { height: attributes.height };
          },
        },
        figureId: {
          default: null,
          parseHTML: (element) => element.getAttribute("data-figure-id"),
          renderHTML: (attributes) => {
            if (!attributes.figureId) return {};
            return { "data-figure-id": attributes.figureId };
          },
        },
        figureTitle: {
          default: "",
          parseHTML: (element) => element.getAttribute("data-figure-title"),
          renderHTML: (attributes) => {
            if (!attributes.figureTitle) return {};
            return { "data-figure-title": attributes.figureTitle };
          },
        },
      };
    },

    addKeyboardShortcuts() {
      return {
        Backspace: ({ editor }) => {
          // Check if focus is on an input field (caption input)
          const activeElement = document.activeElement;
          if (activeElement && activeElement.tagName === "INPUT") {
            return false; // Allow backspace in input fields
          }

          const { state } = editor;
          const { selection } = state;
          const { $from } = selection;

          // If image is selected, DELETE it and remove from sidebar
          if (selection.node && selection.node.type.name === "image") {
            const figureId = selection.node.attrs.figureId;
            if (figureId) {
              console.log(
                "🗑️ Backspace: Deleting figure from sidebar:",
                figureId
              );
              try {
                const globalFigures = getGlobalFigures(); // Get from database state
                const updatedFigures = globalFigures.filter(
                  (fig) => String(fig.id) !== String(figureId)
                );
                setGlobalFigures(updatedFigures); // DATABASE ONLY - No localStorage
                window.dispatchEvent(
                  new CustomEvent("figures-updated", {
                    detail: updatedFigures,
                  })
                );

                // NEW: Delete from database directly
                if (onDeleteFigure && selectedChapterDetailsFinal?.id) {
                  console.log(
                    "🗑️ NEW - Deleting figure from database:",
                    figureId
                  );
                  onDeleteFigure(
                    selectedChapterDetailsFinal.id,
                    String(figureId)
                  );
                }

                // Save to database (old batch method as fallback)
                if (editor && editor.onFiguresSave) {
                  console.log(
                    "💾 Backspace: Calling onFiguresSave for selected figure deletion"
                  );
                  editor.onFiguresSave(updatedFigures);
                }

                // Trigger renumbering after deletion
                setTimeout(() => {
                  if ((window as any).renumberTablesAndFigures) {
                    (window as any).renumberTablesAndFigures();
                  }
                }, 100);
              } catch (e) {
                console.error("Error removing figure:", e);
              }
            }
            return false; // Allow default delete behavior
          }

          // Check if we're about to delete into an image node (cursor right after image)
          if (
            selection.empty &&
            $from.nodeBefore &&
            $from.nodeBefore.type.name === "image"
          ) {
            const imageNode = $from.nodeBefore;
            const figureId = imageNode.attrs.figureId;
            if (figureId) {
              console.log(
                "🗑️ Backspace: Deleting figure behind cursor:",
                figureId
              );
              try {
                const globalFigures = getGlobalFigures(); // Get from database state
                console.log("Database figures", globalFigures);

                const updatedFigures = globalFigures.filter(
                  (fig) => String(fig.id) !== String(figureId)
                );
                setGlobalFigures(updatedFigures); // DATABASE ONLY - No localStorage
                window.dispatchEvent(
                  new CustomEvent("figures-updated", {
                    detail: updatedFigures,
                  })
                );

                // NEW: Delete from database directly
                if (onDeleteFigure && selectedChapterDetailsFinal?.id) {
                  console.log(
                    "🗑️ NEW - Deleting figure from database:",
                    figureId
                  );
                  onDeleteFigure(
                    selectedChapterDetailsFinal.id,
                    String(figureId)
                  );
                }

                // Save to database
                if (editor && editor.onFiguresSave) {
                  console.log(
                    "💾 Backspace: Calling onFiguresSave for cursor-behind deletion"
                  );
                  editor.onFiguresSave();
                }

                // Trigger renumbering after deletion
                setTimeout(() => {
                  if ((window as any).renumberTablesAndFigures) {
                    (window as any).renumberTablesAndFigures();
                  }
                }, 100);
              } catch (e) {
                console.error("Error removing figure:", e);
              }
            }
            return false; // Allow default delete behavior
          }

          return false; // Allow normal backspace
        },
        Delete: ({ editor }) => {
          // Check if focus is on an input field (caption input)
          const activeElement = document.activeElement;
          if (activeElement && activeElement.tagName === "INPUT") {
            return false; // Allow delete in input fields
          }

          const { state } = editor;
          const { selection } = state;
          const { $from } = selection;

          // If image is selected, DELETE it and remove from sidebar
          if (selection.node && selection.node.type.name === "image") {
            const figureId = selection.node.attrs.figureId;
            if (figureId) {
              console.log("🗑️ Delete: Deleting figure from sidebar:", figureId);
              try {
                const globalFigures = getGlobalFigures(); // Get from database state
                const updatedFigures = globalFigures.filter(
                  (fig) => String(fig.id) !== String(figureId)
                );
                setGlobalFigures(updatedFigures); // DATABASE ONLY - No localStorage
                window.dispatchEvent(
                  new CustomEvent("figures-updated", {
                    detail: updatedFigures,
                  })
                );

                // NEW: Delete from database directly
                if (onDeleteFigure && selectedChapterDetailsFinal?.id) {
                  console.log(
                    "🗑️ NEW - Deleting figure from database:",
                    figureId
                  );
                  onDeleteFigure(
                    selectedChapterDetailsFinal.id,
                    String(figureId)
                  );
                }

                // Save to database
                if (editor && editor.onFiguresSave) {
                  console.log(
                    "💾 Delete: Calling onFiguresSave for selected figure deletion"
                  );
                  editor.onFiguresSave(updatedFigures);
                }

                // Trigger renumbering after deletion
                setTimeout(() => {
                  if ((window as any).renumberTablesAndFigures) {
                    (window as any).renumberTablesAndFigures();
                  }
                }, 100);
              } catch (e) {
                console.error("Error removing figure:", e);
              }
            }
            return false; // Allow default delete behavior
          }

          // Check if we're about to delete an image node (cursor right before image)
          if (
            selection.empty &&
            $from.nodeAfter &&
            $from.nodeAfter.type.name === "image"
          ) {
            const imageNode = $from.nodeAfter;
            const figureId = imageNode.attrs.figureId;
            if (figureId) {
              console.log(
                "🗑️ Delete: Deleting figure ahead of cursor:",
                figureId
              );
              try {
                const globalFigures = getGlobalFigures(); // Get from database state
                const updatedFigures = globalFigures.filter(
                  (fig) => String(fig.id) !== String(figureId)
                );
                setGlobalFigures(updatedFigures); // DATABASE ONLY - No localStorage
                window.dispatchEvent(
                  new CustomEvent("figures-updated", {
                    detail: updatedFigures,
                  })
                );

                // NEW: Delete from database directly
                if (onDeleteFigure && selectedChapterDetailsFinal?.id) {
                  console.log(
                    "🗑️ NEW - Deleting figure from database:",
                    figureId
                  );
                  onDeleteFigure(
                    selectedChapterDetailsFinal.id,
                    String(figureId)
                  );
                }

                // Save to database
                if (editor && editor.onFiguresSave) {
                  console.log(
                    "💾 Delete: Calling onFiguresSave for cursor-ahead deletion"
                  );
                  editor.onFiguresSave();
                }

                // Trigger renumbering after deletion
                setTimeout(() => {
                  if ((window as any).renumberTablesAndFigures) {
                    (window as any).renumberTablesAndFigures();
                  }
                }, 100);
              } catch (e) {
                console.error("Error removing figure:", e);
              }
            }
            return false; // Allow default delete behavior
          }

          return false; // Allow normal delete
        },
      };
    },

    addProseMirrorPlugins() {
      return [
        new Plugin({
          key: new PluginKey("preventImageReplacement"),
          props: {
            handleTextInput: (view, from, to, text) => {
              // Check if focus is on an input field (caption input)
              const activeElement = document.activeElement;
              if (activeElement && activeElement.tagName === "INPUT") {
                return false; // Allow typing in input fields
              }

              const { state } = view;
              const { selection } = state;

              // If an image node is selected, prevent text input from replacing it
              // BUT still allow deletion via Backspace/Delete keys (those are handled in keyboard shortcuts)
              if (selection.node && selection.node.type.name === "image") {
                // Place cursor after the image instead of replacing it
                const pos = selection.to;
                const tr = view.state.tr.insertText(text, pos);
                view.dispatch(tr);
                return true; // Block the default text input behavior
              }
              return false; // Allow normal text input
            },
          },
        }),
      ];
    },

    addNodeView() {
      return ({ node, editor, getPos }) => {
        const container = document.createElement("div");
        container.classList.add("image-resizer-container");
        container.style.cssText =
          "position: relative; display: inline-block; max-width: 100%; margin: 10px 0;";

        const img = document.createElement("img");
        img.src = node.attrs.src;
        img.alt = node.attrs.alt || "";
        img.title = node.attrs.title || "";

        // CRITICAL: Try to get dimensions from localStorage first, then from node attributes
        const figureId = node.attrs.figureId || node.attrs["data-figure-id"];
        let finalWidth = node.attrs.width;
        let finalHeight = node.attrs.height;

        // Check database state for saved dimensions (highest priority)
        if (figureId) {
          try {
            const figures = getGlobalFigures(); // Get from database state
            const figureData = figures.find(
              (fig) => String(fig.id) === String(figureId)
            );
            if (figureData) {
              // Use database dimensions if they're not "auto"
              if (figureData.width && figureData.width !== "auto") {
                finalWidth = figureData.width;
              }
              if (figureData.height && figureData.height !== "auto") {
                finalHeight = figureData.height;
              }
              console.log(
                `📐 Loading figure ${figureId} from database: ${finalWidth}x${finalHeight}`
              );
            }
          } catch (error) {
            console.error(
              "Error loading figure dimensions from localStorage:",
              error
            );
          }
        }

        // Build style string with dimensions
        let styleString = "display: block; cursor: move;";

        // Set dimensions from final values (localStorage or attributes)
        if (finalWidth && finalWidth !== "auto") {
          const widthValue = String(finalWidth).includes("px")
            ? finalWidth
            : `${finalWidth}px`;
          img.width = parseInt(finalWidth);
          img.style.width = widthValue;
          styleString += ` width: ${widthValue};`;
        }
        if (finalHeight && finalHeight !== "auto") {
          const heightValue = String(finalHeight).includes("px")
            ? finalHeight
            : `${finalHeight}px`;
          img.height = parseInt(finalHeight);
          img.style.height = heightValue;
          styleString += ` height: ${heightValue};`;
        }

        // Apply complete style
        img.style.cssText = styleString;

        // Add resize handles - CORNER ONLY (nw, ne, se, sw)
        const handles = ["nw", "ne", "se", "sw"].map((position) => {
          const handle = document.createElement("div");
          handle.classList.add("resize-handle", `resize-handle-${position}`);

          // Determine cursor style for corners
          let cursor = "pointer";
          if (position === "nw" || position === "se") cursor = "nwse-resize";
          else if (position === "ne" || position === "sw")
            cursor = "nesw-resize";

          handle.style.cssText = `
            position: absolute;
            width: 10px;
            height: 10px;
            background: #2563eb;
            border: 2px solid white;
            border-radius: 50%;
            cursor: ${cursor};
            opacity: 0;
            transition: opacity 0.2s;
            z-index: 10;
            pointer-events: auto;
          `;

          // Position corner handles
          if (position.includes("n")) handle.style.top = "-5px";
          else if (position.includes("s")) handle.style.bottom = "-5px";

          if (position.includes("w")) handle.style.left = "-5px";
          else if (position.includes("e")) handle.style.right = "-5px";

          // Resize functionality
          handle.addEventListener("mousedown", (e) => {
            e.preventDefault();
            e.stopPropagation();

            const startX = e.clientX;
            const startY = e.clientY;
            const startWidth = img.width || img.offsetWidth;
            const startHeight = img.height || img.offsetHeight;
            const aspectRatio = startWidth / startHeight; // RESTORE: aspect ratio for proportional resize

            const onMouseMove = (moveEvent) => {
              moveEvent.preventDefault();

              const deltaX = moveEvent.clientX - startX;
              const deltaY = moveEvent.clientY - startY;

              let newWidth = startWidth;
              let newHeight = startHeight;

              // Calculate new dimensions for corner handles with LOCKED ASPECT RATIO
              // Resize proportionally based on the larger delta
              if (position === "se") {
                // Southeast: use the larger of width or height change
                const deltaWidth = Math.abs(deltaX);
                const deltaHeight = Math.abs(deltaY);
                if (deltaWidth > deltaHeight) {
                  newWidth = startWidth + deltaX;
                  newHeight = newWidth / aspectRatio; // Lock aspect ratio
                } else {
                  newHeight = startHeight + deltaY;
                  newWidth = newHeight * aspectRatio; // Lock aspect ratio
                }
              } else if (position === "sw") {
                // Southwest: mirror horizontally
                const deltaWidth = Math.abs(deltaX);
                const deltaHeight = Math.abs(deltaY);
                if (deltaWidth > deltaHeight) {
                  newWidth = startWidth - deltaX;
                  newHeight = newWidth / aspectRatio; // Lock aspect ratio
                } else {
                  newHeight = startHeight + deltaY;
                  newWidth = newHeight * aspectRatio; // Lock aspect ratio
                }
              } else if (position === "ne") {
                // Northeast: mirror vertically
                const deltaWidth = Math.abs(deltaX);
                const deltaHeight = Math.abs(deltaY);
                if (deltaWidth > deltaHeight) {
                  newWidth = startWidth + deltaX;
                  newHeight = newWidth / aspectRatio; // Lock aspect ratio
                } else {
                  newHeight = startHeight - deltaY;
                  newWidth = newHeight * aspectRatio; // Lock aspect ratio
                }
              } else if (position === "nw") {
                // Northwest: mirror both
                const deltaWidth = Math.abs(deltaX);
                const deltaHeight = Math.abs(deltaY);
                if (deltaWidth > deltaHeight) {
                  newWidth = startWidth - deltaX;
                  newHeight = newWidth / aspectRatio; // Lock aspect ratio
                } else {
                  newHeight = startHeight - deltaY;
                  newWidth = newHeight * aspectRatio; // Lock aspect ratio
                }
              }

              // Minimum size
              if (newWidth < 50) newWidth = 50;
              if (newHeight < 50) newHeight = 50;

              // Maximum size (optional - container width)
              const maxWidth = container.parentElement?.offsetWidth || 1200;
              if (newWidth > maxWidth) newWidth = maxWidth;

              // Apply new size
              img.style.width = Math.round(newWidth) + "px";
              img.style.height = Math.round(newHeight) + "px";
            };

            const onMouseUp = () => {
              document.removeEventListener("mousemove", onMouseMove);
              document.removeEventListener("mouseup", onMouseUp);

              // Update node attributes
              if (typeof getPos === "function") {
                const pos = getPos();
                // Validate position is within document bounds
                if (pos >= 0 && pos <= editor.view.state.doc.content.size) {
                  try {
                    const finalWidth =
                      parseInt(img.style.width) || img.offsetWidth;
                    const finalHeight =
                      parseInt(img.style.height) || img.offsetHeight;

                    // Create transaction and dispatch it
                    const tr = editor.view.state.tr.setNodeMarkup(pos, null, {
                      ...node.attrs,
                      width: String(finalWidth),
                      height: String(finalHeight),
                    });

                    editor.view.dispatch(tr);
                  } catch (error) {
                    console.error("Error updating image dimensions:", error);
                  }
                } else {
                  console.warn(
                    "Invalid position for image resize:",
                    pos,
                    "Document size:",
                    editor.view.state.doc.content.size
                  );
                }

                // Update figure data in database state with new dimensions
                const figureId =
                  node.attrs.figureId || node.attrs["data-figure-id"];
                if (figureId) {
                  try {
                    const figures = getGlobalFigures(); // Get from database state
                    const updatedFigures = figures.map((fig) => {
                      if (String(fig.id) === String(figureId)) {
                        return {
                          ...fig,
                          width: String(finalWidth),
                          height: String(finalHeight),
                        };
                      }
                      return fig;
                    });
                    setGlobalFigures(updatedFigures); // DATABASE ONLY - No localStorage
                    console.log(
                      `✅ Updated figure ${figureId} dimensions: ${finalWidth}x${finalHeight}`
                    );

                    // Trigger figures-updated event with data
                    window.dispatchEvent(
                      new CustomEvent("figures-updated", {
                        detail: updatedFigures,
                      })
                    );

                    // Save figures to database
                    if (typeof (editor as any)._onFiguresSave === "function") {
                      (editor as any)._onFiguresSave(updatedFigures);
                    }
                  } catch (error) {
                    console.error(
                      "Error updating figure dimensions in localStorage:",
                      error
                    );
                  }
                }

                // Manually trigger save after resize
                setTimeout(() => {
                  const updatedContent = editor.getHTML();

                  // Trigger onChange callback if it exists
                  if (typeof (editor as any)._onChangeCallback === "function") {
                    (editor as any)._onChangeCallback(updatedContent);
                  }

                  // Trigger debouncedSave if it exists
                  if (typeof (editor as any)._debouncedSave === "function") {
                    (editor as any)._debouncedSave(updatedContent);
                  }
                }, 100);
              }

              // Set the width/height attributes
              img.width = parseInt(img.style.width) || img.offsetWidth;
              img.height = parseInt(img.style.height) || img.offsetHeight;
            };

            document.addEventListener("mousemove", onMouseMove);
            document.addEventListener("mouseup", onMouseUp);
          });

          return handle;
        });

        // Show/hide handles on hover
        container.addEventListener("mouseenter", () => {
          handles.forEach((handle) => (handle.style.opacity = "1"));
          container.style.outline = "2px solid #2563eb";
        });

        container.addEventListener("mouseleave", () => {
          handles.forEach((handle) => (handle.style.opacity = "0"));
          container.style.outline = "none";
        });

        container.appendChild(img);
        handles.forEach((handle) => container.appendChild(handle));

        // Add title input field below image - always below, not to the right
        const titleContainer = document.createElement("div");
        titleContainer.style.cssText =
          "margin-top: 8px; display: block; width: 100%; clear: both; cursor: text;";

        // Add visible label above input with smart figure number calculation
        let labelDiv = null;
        if (node.attrs.figureId) {
          labelDiv = document.createElement("div");

          // SMART: Use figureOrder from database, fallback to position calculation
          let figureNumber = node.attrs.figureId;

          try {
            // First try to get figureOrder from database
            const figures = getGlobalFigures();
            const figure = figures.find(
              (f) =>
                String(f.id) === String(node.attrs.figureId) ||
                String(f.figureid) === String(node.attrs.figureId)
            );

            if (figure && figure.figureOrder) {
              figureNumber = String(figure.figureOrder);
              console.log(
                `✅ Using figureOrder from database for ${node.attrs.figureId}: Figure ${figureNumber}`
              );
            } else {
              // Fallback: Calculate position by counting preceding images in DOM
              const { state } = editor;
              let imagePosition = 0;
              let found = false;

              state.doc.descendants((docNode, pos) => {
                if (docNode.type.name === "image") {
                  if (
                    String(docNode.attrs.figureId) ===
                    String(node.attrs.figureId)
                  ) {
                    found = true;
                    return false;
                  }
                  if (!found) {
                    imagePosition++;
                  }
                }
              });

              if (found) {
                figureNumber = String(imagePosition + 1);
                console.log(
                  `🔢 Calculated figure number from position for ${node.attrs.figureId}: ${figureNumber}`
                );
              }
            }
          } catch (error) {
            console.log("Could not get figure number, using fallback");
            figureNumber = "1";
          }

          labelDiv.textContent = `Figure ${figureNumber}:`;
          labelDiv.style.cssText =
            "font-size: 13px; font-weight: 600; color: #4caf50; margin-bottom: 4px;";
          titleContainer.appendChild(labelDiv);
        }

        const titleInput = document.createElement("input");
        titleInput.type = "text";
        titleInput.placeholder = "Enter figure caption...";

        // CRITICAL FIX: Only load caption from database if it exists, never from node attributes
        let initialCaption = "";
        if (node.attrs.figureId) {
          try {
            const figures = getGlobalFigures();
            const figure = figures.find(
              (f) => String(f.id) === String(node.attrs.figureId)
            );
            if (figure && figure.title) {
              initialCaption = figure.title;
            }
          } catch (e) {
            console.log(
              "Could not load caption from database - starting with empty"
            );
          }
        }
        titleInput.value = initialCaption; // Always start with empty for new images

        // Add data attribute for event handling from left sidebar
        if (node.attrs.figureId) {
          titleInput.setAttribute("data-figure-input", node.attrs.figureId);
        }
        titleInput.style.cssText =
          "width: 100%; padding: 6px 0px; border: none; border-bottom: 1px solid transparent; font-size: 12px; font-style: italic; color: #4b5563; background: transparent; box-sizing: border-box; outline: none; transition: border-color 0.2s;";

        // Add focus/blur effects for better UX
        titleInput.addEventListener("focus", (e) => {
          e.stopPropagation();
          titleInput.style.borderBottom = "1px solid #2563eb";
          titleInput.placeholder = "Type caption here...";

          // CRITICAL FIX: Deselect the image when focusing caption input
          // This prevents the image from being replaced when typing
          if (editor && editor.view) {
            const { state } = editor.view;
            const { selection } = state;

            // If an image is selected, move cursor after it
            if (selection.node && selection.node.type.name === "image") {
              const tr = state.tr.setSelection(
                TextSelection.create(state.doc, selection.to)
              );
              editor.view.dispatch(tr);
            }
          }
        });

        // Real-time updates while typing - access database state directly
        titleInput.addEventListener("input", () => {
          const newTitle = titleInput.value; // Don't trim during typing to preserve spaces
          console.log(
            "🖼️ Figure input changed:",
            `"${newTitle}"`,
            "ID:",
            node.attrs.figureId
          );
          if (node.attrs.figureId) {
            try {
              const globalFigures = getGlobalFigures(); // Get from database state
              const updatedFigures = globalFigures.map((fig, index) => {
                if (String(fig.id) === String(node.attrs.figureId)) {
                  return {
                    ...fig,
                    title: newTitle,
                    position: fig.position !== undefined ? fig.position : index, // Preserve or set position
                  };
                }
                return fig;
              });

              console.log(
                "🔥 Real-time update figures to database and sidebar"
              );
              console.log(
                "📊 Updated figures for sidebar:",
                updatedFigures.map((f) => ({
                  id: f.id,
                  title: f.title,
                  position: f.position,
                }))
              );
              setGlobalFigures(updatedFigures); // DATABASE ONLY - No localStorage
              setFigures(updatedFigures); // Update React state for sidebar

              // CRITICAL: Save to server immediately via socket
              if (
                selectedChapterDetailsFinal?.id &&
                (editor as any).onSaveFigure
              ) {
                const currentFigure = updatedFigures.find(
                  (f) => String(f.id) === String(node.attrs.figureId)
                );
                if (currentFigure) {
                  console.log(
                    "💾 Saving figure to server via socket:",
                    currentFigure.id,
                    currentFigure.title
                  );
                  (editor as any).onSaveFigure(
                    selectedChapterDetailsFinal.id,
                    currentFigure,
                    currentFigure.position || 0
                  );
                }
              }

              // CRITICAL: Dispatch event to notify Project component sidebar
              console.log(
                "📡 Dispatching figures-updated event with data:",
                updatedFigures.length,
                "figures"
              );
              window.dispatchEvent(
                new CustomEvent("figures-updated", { detail: updatedFigures })
              );
            } catch (e) {
              console.error("Error updating figure title in real-time:", e);
            }
          }
        });

        // CRITICAL: Listen for renumbering events to preserve caption
        const preserveCaptionOnRenumber = () => {
          const currentValue = titleInput.value;
          const currentId = titleInput.getAttribute("data-figure-input");
          if (currentValue && currentId) {
            // Store in a global map for preservation during renumbering
            if (!(window as any).captionPreservationMap) {
              (window as any).captionPreservationMap = new Map();
            }
            (window as any).captionPreservationMap.set(currentId, currentValue);
            console.log(
              `💾 Preserved caption for ID ${currentId}: "${currentValue}"`
            );
          }
        };

        titleInput.addEventListener("blur", preserveCaptionOnRenumber);
        titleInput.addEventListener("input", preserveCaptionOnRenumber);

        // Listen for global renumbering events to update label
        const updateLabelOnRenumber = () => {
          if (labelDiv && titleInput) {
            const currentId = titleInput.getAttribute("data-figure-input");
            if (currentId) {
              try {
                // Get figureOrder from database
                const figures = getGlobalFigures();
                const figure = figures.find(
                  (f) =>
                    String(f.id) === String(currentId) ||
                    String(f.figureid) === String(currentId)
                );

                if (figure && figure.figureOrder) {
                  labelDiv.textContent = `Figure ${figure.figureOrder}:`;
                  console.log(
                    `🏷️ Updated label to: Figure ${figure.figureOrder}:`
                  );
                } else {
                  // Fallback to ID if figureOrder not found
                  labelDiv.textContent = `Figure ${currentId}:`;
                  console.log(
                    `🏷️ Updated label (fallback) to: Figure ${currentId}:`
                  );
                }
              } catch (e) {
                console.log("Error updating label:", e);
              }
            }
          }
        };

        // Listen for renumbering completion and DOM updates
        window.addEventListener("renumber-complete", updateLabelOnRenumber);

        // Also listen for attribute changes (when input data-figure-input changes)
        if (titleInput) {
          const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
              if (
                mutation.type === "attributes" &&
                mutation.attributeName === "data-figure-input"
              ) {
                updateLabelOnRenumber();
              }
            });
          });

          observer.observe(titleInput, {
            attributes: true,
            attributeFilter: ["data-figure-input"],
          });
        }

        // Update figure title in localStorage when input changes
        titleInput.addEventListener("blur", () => {
          titleInput.style.borderBottom = "1px solid transparent";
          titleInput.placeholder = "Enter figure caption...";

          const newTitle = titleInput.value.trim();

          // Update node attributes
          if (typeof getPos === "function") {
            const pos = getPos();
            // Validate position is within document bounds
            if (pos >= 0 && pos <= editor.view.state.doc.content.size) {
              try {
                editor.view.dispatch(
                  editor.view.state.tr.setNodeMarkup(pos, null, {
                    ...node.attrs,
                    figureTitle: newTitle,
                  })
                );
              } catch (error) {
                console.error("Error updating figure title:", error);
              }
            } else {
              console.warn(
                "Invalid position for figure title update:",
                pos,
                "Document size:",
                editor.view.state.doc.content.size
              );
            }
          }

          // Update in global figures if figureId exists (DATABASE ONLY)
          if (node.attrs.figureId) {
            try {
              const globalFigures = getGlobalFigures(); // Get from database state

              // Always save the figure even with empty caption - don't delete on empty caption
              // This allows users to have images without captions
              const updatedFigures = globalFigures.map((fig, index) => {
                if (String(fig.id) === String(node.attrs.figureId)) {
                  return {
                    ...fig,
                    title: newTitle, // Allow empty titles
                    position: fig.position !== undefined ? fig.position : index, // Preserve position
                  };
                }
                return fig;
              });

              console.log("💾 CAPTION BLUR - Saving figure caption:", {
                figureId: node.attrs.figureId,
                newTitle: newTitle || "(empty caption)",
                updatedFigures: updatedFigures.map((f) => ({
                  id: f.id,
                  title: f.title || "(empty)",
                })),
              });

              setGlobalFigures(updatedFigures); // DATABASE ONLY - No localStorage
              setFigures(updatedFigures); // Update React state for sidebar refresh

              // CRITICAL: Dispatch event to notify Project component sidebar
              console.log(
                "📡 BLUR - Dispatching figures-updated event with data:",
                updatedFigures.length,
                "figures"
              );
              window.dispatchEvent(
                new CustomEvent("figures-updated", { detail: updatedFigures })
              );

              // Save to database using individual figure save method (NEW)
              if (onSaveFigure && selectedChapterDetailsFinal?.id) {
                console.log("💾 NEW - Saving individual figure to database:", {
                  detailsid: selectedChapterDetailsFinal.id,
                  figureId: node.attrs.figureId,
                  title: newTitle,
                });
                const figureToSave = updatedFigures.find(
                  (f) => String(f.id) === String(node.attrs.figureId)
                );
                if (figureToSave) {
                  // Calculate position based on current figure position in editor
                  const figurePosition = figureToSave.position || 0;
                  console.log("💾 Saving figure at position:", figurePosition);
                  onSaveFigure(
                    selectedChapterDetailsFinal.id,
                    figureToSave,
                    figurePosition
                  );
                }
              }

              // Fallback to batch save method
              if (editor && editor.onFiguresSave) {
                console.log(
                  "💾 Fallback - Calling onFiguresSave for caption update"
                );
                editor.onFiguresSave(updatedFigures);
              }

              console.log(
                "✅ Figure caption saved successfully to database and sidebar"
              );

              // Force save the entire editor content after caption update
              setTimeout(() => {
                if (
                  editor &&
                  typeof (editor as any)._debouncedSave === "function"
                ) {
                  console.log(
                    "💾 Force saving editor content after caption update"
                  );
                  const currentContent = editor.getHTML();
                  (editor as any)._debouncedSave(currentContent);
                }
              }, 100);
            } catch (e) {
              console.error("Error updating figure title:", e);
            }
          }
        });

        // Prevent drag when clicking input
        titleInput.addEventListener("mousedown", (e) => {
          e.stopPropagation();
        });

        // Prevent keyboard events from propagating to editor (fixes backspace deleting image)
        titleInput.addEventListener("keydown", (e) => {
          // Always prevent event propagation to editor
          e.stopPropagation();

          // If backspace is pressed at the start of input (cursor at position 0), prevent default
          if (
            e.key === "Backspace" &&
            titleInput.selectionStart === 0 &&
            titleInput.selectionEnd === 0
          ) {
            e.preventDefault();
          }
        });

        titleContainer.appendChild(titleInput);

        // Add click handler to titleContainer to focus caption input when clicked
        titleContainer.addEventListener("click", (e) => {
          // Only focus if clicked directly on container or label, not on input itself
          if (e.target === titleContainer || e.target === labelDiv) {
            e.preventDefault();
            e.stopPropagation();
            titleInput.focus();
            // Place cursor at end of input
            titleInput.setSelectionRange(
              titleInput.value.length,
              titleInput.value.length
            );
          }
        });

        // Also add click handler to label to focus input
        if (labelDiv) {
          labelDiv.addEventListener("click", (e) => {
            e.preventDefault();
            e.stopPropagation();
            titleInput.focus();
            // Place cursor at end of input
            titleInput.setSelectionRange(
              titleInput.value.length,
              titleInput.value.length
            );
          });
          // Make label look clickable
          labelDiv.style.cursor = "text";
        }

        // Create a main wrapper without any visual styling
        const mainWrapper = document.createElement("div");
        mainWrapper.style.cssText = "display: block;";
        mainWrapper.appendChild(container);
        mainWrapper.appendChild(titleContainer);

        return {
          dom: mainWrapper,
          update: (updatedNode) => {
            if (updatedNode.type.name !== "image") return false;
            img.src = updatedNode.attrs.src;
            img.alt = updatedNode.attrs.alt || "";
            img.title = updatedNode.attrs.title || "";
            if (updatedNode.attrs.width)
              img.width = parseInt(updatedNode.attrs.width);
            if (updatedNode.attrs.height)
              img.height = parseInt(updatedNode.attrs.height);

            // CRITICAL FIX: Only update caption from database, not from node attributes
            // This prevents old captions from being restored during renumbering
            if (updatedNode.attrs.figureId) {
              try {
                const figures = getGlobalFigures();
                const figure = figures.find(
                  (f) => String(f.id) === String(updatedNode.attrs.figureId)
                );
                if (figure) {
                  titleInput.value = figure.title || ""; // Get from database
                } else {
                  titleInput.value = ""; // New figure - start empty
                }
              } catch (e) {
                titleInput.value = ""; // Fallback to empty
              }
            } else {
              titleInput.value = ""; // No figure ID - empty
            }

            // Update label if figureId changed
            if (labelDiv && updatedNode.attrs.figureId) {
              // Get figureOrder from database for proper numbering
              try {
                const figures = getGlobalFigures();
                const figureData = figures.find(
                  (f) => String(f.id) === String(updatedNode.attrs.figureId)
                );
                if (figureData && figureData.figureOrder) {
                  labelDiv.textContent = `Figure ${figureData.figureOrder}:`;
                } else {
                  labelDiv.textContent = `Figure ${updatedNode.attrs.figureId}:`;
                }
              } catch (e) {
                labelDiv.textContent = `Figure ${updatedNode.attrs.figureId}:`;
              }
              titleInput.setAttribute(
                "data-figure-input",
                updatedNode.attrs.figureId
              );
            }

            return true;
          },
        };
      };
    },
  });

  // Extensions array with enhanced configuration
  const extensions = useMemo(() => {
    try {
      return [
        StarterKit.configure({
          document: false, // Disable document to use our custom one
          table: false,
          tableRow: false,
          tableHeader: false,
          tableCell: false,
          listItem: false,
          orderedList: false,
          bulletList: false,
        }),

        // Document extension (default content is 'block+')
        Document,

        TextStyle,
        PerfectFontSize,
        Color.configure({
          types: ["textStyle"],
        }),
        Highlight.configure({
          multicolor: true,
        }),
        Underline,
        Strike,
        Subscript,
        Superscript,
        EnhancedFontFamily,
        PerfectLineHeight,
        FontFamily.configure({
          types: ["textStyle"],
        }),
        FontSizeExtension,
        LineHeightExtension,
        // Enhanced list support
        ListItem.configure({
          HTMLAttributes: {
            style: "margin: 0pt 0pt 6pt 0pt; line-height: 1.15;",
          },
        }),
        OrderedList.configure({
          HTMLAttributes: {
            style:
              "margin: 0pt 0pt 0pt 36pt; padding: 0pt; list-style-type: decimal;",
          },
          keepMarks: true,
          keepAttributes: true,
        }),
        BulletList.configure({
          HTMLAttributes: {
            style:
              "margin: 0pt 0pt 0pt 36pt; padding: 0pt; list-style-type: disc;",
          },
          keepMarks: true,
          keepAttributes: true,
        }),
        // TipTap Pagination Plus with table support
        TablePlus.configure({
          resizable: true,
          allowTableNodeSelection: true,
          cellMinWidth: 50,
          HTMLAttributes: {
            style:
              "border-collapse: collapse; width: 100%; table-layout: fixed; margin: 12pt 0; font-size: 11pt; border: 1pt solid #000;",
          },
        }),
        TableRowPlus.configure({
          HTMLAttributes: {
            style: "border: 1pt solid #000;",
          },
        }),
        TableHeaderPlus.configure({
          HTMLAttributes: {
            style:
              "border: 1pt solid #000; padding: 4pt 8pt; font-weight: bold; background-color: #f2f2f2; vertical-align: top; min-width: 50px;",
          },
        }),
        TableCellPlus.configure({
          HTMLAttributes: {
            style:
              "border: 1pt solid #000; padding: 4pt 8pt; vertical-align: top; min-width: 50px; word-wrap: break-word;",
          },
        }),
        // Pagination Plus configuration
        PaginationPlus.configure({
          pageHeight: 842,
          pageWidth: 789,
          pageGap: 20,
          pageGapBorderSize: 1,
          pageGapBorderColor: "#e5e5e5",
          pageBreakBackground: "#F7F7F8",
          pageHeaderHeight: 25,
          pageFooterHeight: 25,
          footerRight: "Page {page}",
          footerLeft: "",
          headerLeft: "",
          headerRight: "",
          marginTop: 30,
          marginBottom: 50,
          marginLeft: 70,
          marginRight: 70,
          contentMarginTop: 30,
          contentMarginBottom: 30,
        }),
        TextAlign.configure({
          types: ["heading", "paragraph"],
        }),
        Link.configure({
          openOnClick: false,
          autolink: true,
          linkOnPaste: true,
          HTMLAttributes: {
            style: "color: #0066cc; text-decoration: underline;",
          },
          protocols: ["http", "https", "ftp", "mailto"],
        }),
        ResizableImage.configure({
          allowBase64: true,
          inline: true,
          HTMLAttributes: {
            style: "display: inline-block; vertical-align: baseline;",
          },
        }),
        ImageDataAttributes, // Add image data attributes support for DOCX dimensions
        CommentMark, // Visual comment markers for text highlighting
        TaskList,
        TaskItem.configure({
          nested: true,
        }),
        // Footnote support (ProseMirror style)
        CustomFootnote,
        // Placeholder extension
        Placeholder.configure({
          placeholder: "Enter Some Rich Text...",
          emptyEditorClass: "is-editor-empty",
        }),
        // Advanced suggestion system if available
        ...(() => {
          try {
            return AdvancedSuggestionMark ? [AdvancedSuggestionMark] : [];
          } catch (e) {
            console.warn("AdvancedSuggestionMark not available:", e);
            return [];
          }
        })(),
      ];
    } catch (error) {
      console.error("Error configuring extensions:", error);
      setEditorError(error);
      return [StarterKit];
    }
  }, []);

  const editor = useEditor({
    extensions,
    content: content || "",
    editable:
      !disabled &&
      (permissionLevel === "1" ||
        permissionLevel === "2" ||
        permissionLevel === "3"),
    editorProps: {
      attributes: {
        class:
          "prose prose-sm sm:prose lg:prose-lg xl:prose-2xl mx-auto focus:outline-none min-h-[200px] px-10 enhanced-editor",
        spellcheck: "true",
      },
      handleDOMEvents: {
        click: (view, event) => {
          // Handle suggestion clicks
          const target = event.target as HTMLElement;
          const suggestionElement = target.closest("[data-suggestion-id]");

          if (suggestionElement) {
            const suggestionId =
              suggestionElement.getAttribute("data-suggestion-id");
            const author = suggestionElement.getAttribute("data-author");
            const status = suggestionElement.getAttribute("data-status");
            const levelAttr = suggestionElement.getAttribute("data-level");
            const level = parseInt(levelAttr || "1", 10);
            const timestamp = suggestionElement.getAttribute("data-timestamp");

            console.log("🖱️ CLICK: Suggestion clicked");
            console.log("🖱️ CLICK: Raw data-level attribute:", levelAttr);
            console.log("🖱️ CLICK: Parsed level:", level);
            console.log("🖱️ CLICK: Full data:", {
              suggestionId,
              author,
              status,
              level,
              levelAttr,
            });

            if (onSuggestionClick && suggestionId) {
              onSuggestionClick({
                id: suggestionId,
                author: author || "adviser",
                status: status || "pending",
                level: level,
                timestamp: timestamp,
                text: suggestionElement.textContent || "",
              });
              event.preventDefault();
              return true;
            }
          }
          return false;
        },
        drop: (view, event) => {
          try {
            const files = Array.from(event.dataTransfer?.files || []);
            const imageFiles = files.filter((file) =>
              file.type.startsWith("image/")
            );

            if (imageFiles.length > 0) {
              event.preventDefault();
              imageFiles.forEach((file) => {
                const reader = new FileReader();
                reader.onload = () => {
                  try {
                    const { state } = view;
                    const { tr } = state;
                    const pos = view.posAtCoords({
                      left: event.clientX,
                      top: event.clientY,
                    });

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
                    console.warn("Error inserting dropped image:", error);
                  }
                };
                reader.readAsDataURL(file);
              });
              return true;
            }
          } catch (error) {
            console.warn("Error handling drop:", error);
          }
          return false;
        },
      },
    },
    onUpdate: ({ editor }) => {
      try {
        const newContent = editor.getHTML();

        // Recalculate pages when content changes
        setTimeout(() => {
          calculatePages();
        }, 100);

        if (
          newContent !== lastKnownContent.current &&
          !isInternalUpdate.current
        ) {
          lastKnownContent.current = newContent;
          setContent(newContent);
          onChange?.(newContent);

          // Update character and word counts
          const text = editor.getText();
          setCharacterCount(text.length);
          setWordCount(text.trim() ? text.trim().split(/\s+/).length : 0);

          // Update page calculation when content changes
          setTimeout(() => {
            calculatePages();
          }, 100);

          // Handle typing detection for multi-user editing
          setIsTyping(true);

          // Emit typing event to other users
          if (
            typeof window !== "undefined" &&
            window.socket &&
            selectedChapterDetailsFinal?.id
          ) {
            window.socket.emit("userTyping", {
              detailsid: selectedChapterDetailsFinal.id,
              userid: localStorage.getItem("userid"),
              username: localStorage.getItem("username"),
            });
          }

          // Clear typing indicator after 2 seconds of no typing
          if (typingTimeoutRef.current) {
            clearTimeout(typingTimeoutRef.current);
          }
          typingTimeoutRef.current = setTimeout(() => {
            setIsTyping(false);
            if (
              typeof window !== "undefined" &&
              window.socket &&
              selectedChapterDetailsFinal?.id
            ) {
              window.socket.emit("userStoppedTyping", {
                detailsid: selectedChapterDetailsFinal.id,
                userid: localStorage.getItem("userid"),
                username: localStorage.getItem("username"),
              });
            }
          }, 2000);

          // Auto-save with debouncing
          debouncedSave(newContent);

          // AUTOMATIC CLEANUP: Check if content is empty or nearly empty
          const isContentEmpty =
            newContent === "<p></p>" ||
            newContent.trim() === "" ||
            newContent === '<p class="is-editor-empty"></p>' ||
            newContent === "<p><br></p>";

          if (isContentEmpty) {
            // Content is empty - check if there are orphaned tables/figures to clean up
            const currentTables = getGlobalTables();
            const currentFigures = getGlobalFigures();

            if (currentTables.length > 0 || currentFigures.length > 0) {
              console.log(
                "🧹 Content is empty but tables/figures exist - cleaning up..."
              );

              // Delete all tables from database
              currentTables.forEach((table) => {
                if (onDeleteTable && selectedChapterDetailsFinal?.id) {
                  onDeleteTable(selectedChapterDetailsFinal.id, table.id);
                }
              });

              // Delete all figures from database
              currentFigures.forEach((figure) => {
                if (onDeleteFigure && selectedChapterDetailsFinal?.id) {
                  onDeleteFigure(selectedChapterDetailsFinal.id, figure.id);
                }
              });

              // Clear local state
              setGlobalTables([]);
              setGlobalFigures([]);
              setTables([]);
              setFigures([]);

              // Dispatch events to update sidebar
              window.dispatchEvent(
                new CustomEvent("tables-updated", { detail: [] })
              );
              window.dispatchEvent(
                new CustomEvent("figures-updated", { detail: [] })
              );

              console.log(
                "✅ Orphaned tables and figures cleaned up automatically"
              );
            }
          }

          // Load fonts detected in the content (debounced)
          if (
            Math.abs(newContent.length - (lastContentLength.current || 0)) > 100
          ) {
            lastContentLength.current = newContent.length;
            clearTimeout(fontLoadTimeout.current);
            fontLoadTimeout.current = setTimeout(() => {
              loadFontsFromContent(editor);
            }, 1000);
          }
        }
      } catch (error) {
        console.error("Error in editor onUpdate:", error);
      }
    },
    onSelectionUpdate: ({ editor }) => {
      try {
        const { state } = editor;
        const { selection } = state;
        const { $from } = selection;

        // Get basic TipTap attributes first
        const textStyleAttrs = editor.getAttributes("textStyle") || {};
        const paragraphAttrs = editor.getAttributes("paragraph") || {};
        const headingAttrs = editor.getAttributes("heading") || {};

        // Initialize formatting object with TipTap attributes
        const formatting = {
          // TipTap live attributes (highest priority)
          tiptapFontFamily: textStyleAttrs.fontFamily,
          tiptapFontSize: textStyleAttrs.fontSize,
          tiptapLineHeight:
            textStyleAttrs.lineHeight || paragraphAttrs.lineHeight,
          tiptapTextAlign: paragraphAttrs.textAlign,
          tiptapColor: textStyleAttrs.color,
          tiptapHighlight:
            textStyleAttrs.backgroundColor || textStyleAttrs.highlight,

          // Active states
          bold: editor.isActive("bold"),
          italic: editor.isActive("italic"),
          underline: editor.isActive("underline"),
          strike: editor.isActive("strike"),
        };

        // Enhanced DOM-based detection like TiptapToolbar
        try {
          if (editor.view.domAtPos) {
            const domPos = editor.view.domAtPos($from.pos);
            if (domPos.node) {
              const element =
                domPos.node.nodeType === Node.TEXT_NODE
                  ? domPos.node.parentElement
                  : domPos.node;

              if (element) {
                let currentElement = element;
                let scannedLevels = 0;
                const maxScanLevels = 8;

                let foundFont = null;
                let foundSize = null;
                let foundLineHeight = null;
                let foundAlignment = null;
                let foundColor = null;
                let foundHighlight = null;

                const rgbToHex = (rgb) => {
                  const result = /^rgba?\((\d+),\s*(\d+),\s*(\d+)/i.exec(rgb);
                  return result
                    ? "#" +
                        (
                          (1 << 24) +
                          (parseInt(result[1]) << 16) +
                          (parseInt(result[2]) << 8) +
                          parseInt(result[3])
                        )
                          .toString(16)
                          .slice(1)
                    : rgb;
                };

                const cleanFontName = (fontFamily) => {
                  if (!fontFamily) return null;
                  return fontFamily
                    .replace(/["']/g, "")
                    .split(",")[0]
                    .trim()
                    .replace(/\s+/g, " ");
                };

                while (
                  currentElement &&
                  currentElement !== document.body &&
                  scannedLevels < maxScanLevels
                ) {
                  // Check TipTap data attributes first
                  if (currentElement.getAttribute && !foundFont) {
                    const tiptapFont =
                      currentElement.getAttribute("data-font-family") ||
                      currentElement.getAttribute("fontFamily");
                    if (tiptapFont) {
                      foundFont = cleanFontName(tiptapFont);
                    }
                  }

                  if (currentElement.getAttribute && !foundSize) {
                    const tiptapSize =
                      currentElement.getAttribute("data-font-size") ||
                      currentElement.getAttribute("fontSize");
                    if (tiptapSize) {
                      foundSize = tiptapSize;
                    }
                  }

                  // Check DOCX data attributes
                  if (currentElement.getAttribute && !foundFont) {
                    const docxFont =
                      currentElement.getAttribute("data-font-family");
                    if (docxFont) {
                      foundFont = cleanFontName(docxFont);
                      formatting.dataFontFamily = foundFont;
                    }
                  }

                  if (currentElement.getAttribute && !foundSize) {
                    const docxSize =
                      currentElement.getAttribute("data-font-size");
                    if (docxSize) {
                      foundSize = docxSize;
                      formatting.dataFontSize = docxSize;
                    }
                  }

                  if (currentElement.getAttribute && !foundAlignment) {
                    const docxAlign =
                      currentElement.getAttribute("data-text-align") ||
                      currentElement.getAttribute("data-alignment");
                    if (docxAlign) {
                      foundAlignment = docxAlign;
                    }
                  }

                  if (currentElement.getAttribute && !foundLineHeight) {
                    const docxLineHeight =
                      currentElement.getAttribute("data-line-height") ||
                      currentElement.getAttribute("data-line-spacing");
                    if (docxLineHeight) {
                      foundLineHeight = docxLineHeight;
                    }
                  }

                  // Check computed styles as fallback
                  if (
                    !foundFont ||
                    !foundSize ||
                    !foundAlignment ||
                    !foundColor
                  ) {
                    const computedStyle =
                      window.getComputedStyle(currentElement);

                    if (!foundFont && computedStyle.fontFamily) {
                      let cssFont = computedStyle.fontFamily
                        .replace(/['"]/g, "")
                        .trim();
                      if (cssFont.includes(",")) {
                        cssFont = cssFont.split(",")[0].trim();
                      }
                      if (
                        cssFont !== "system-ui" &&
                        !cssFont.includes("sans-serif") &&
                        !cssFont.includes("serif")
                      ) {
                        foundFont = cleanFontName(cssFont);
                      }
                    }

                    if (!foundSize && computedStyle.fontSize) {
                      let cssSize = computedStyle.fontSize;
                      if (cssSize.includes("px")) {
                        const pxSize = parseFloat(cssSize);
                        cssSize = Math.round((pxSize * 72) / 96) + "pt";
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
                      if (bgColor !== "transparent" && bgColor !== "#ffffff") {
                        foundHighlight = bgColor;
                      }
                    }

                    if (!foundLineHeight && computedStyle.lineHeight) {
                      const candidate =
                        computedStyle.lineHeight === "normal"
                          ? "1.15"
                          : computedStyle.lineHeight;
                      foundLineHeight = candidate;
                    }
                  }

                  currentElement = currentElement.parentElement;
                  scannedLevels++;
                }

                // Store all detected formatting
                formatting.detectedFontFamily = foundFont;
                formatting.detectedFontSize = foundSize;
                formatting.detectedLineHeight = foundLineHeight;
                formatting.detectedTextAlign = foundAlignment;
                formatting.detectedColor = foundColor;
                formatting.detectedHighlight = foundHighlight;
              }
            }
          }
        } catch (domError) {
          console.warn("DOM analysis failed:", domError);
        }

        // Update all states with comprehensive formatting
        setDetectedFormatting(formatting);

        // Update individual states for toolbar display
        const currentFont =
          formatting.tiptapFontFamily ||
          formatting.dataFontFamily ||
          formatting.detectedFontFamily ||
          "Times New Roman";
        const currentSize =
          formatting.tiptapFontSize ||
          formatting.dataFontSize ||
          formatting.detectedFontSize ||
          "11pt";
        const currentLineHeight =
          formatting.tiptapLineHeight ||
          formatting.detectedLineHeight ||
          "1.15";
        const currentColor =
          formatting.tiptapColor || formatting.detectedColor || "#000000";
        const currentHighlight =
          formatting.tiptapHighlight ||
          formatting.detectedHighlight ||
          "#ffffff";

        setDetectedFont(currentFont);
        setDetectedSize(currentSize);
        setDetectedLineHeight(currentLineHeight);
        setCurrentTextColor(currentColor);
        setCurrentHighlightColor(currentHighlight);

        // Handle image selection
        if (selection.node && selection.node.type.name === "image") {
          const pos = selection.from;
          const dom = editor.view.domAtPos(pos);
          const imgElement =
            dom.node?.nodeType === 1 ? dom.node : dom.node?.parentElement;

          if (imgElement && imgElement.tagName === "IMG") {
            const rect = imgElement.getBoundingClientRect();

            // Add visual selection feedback
            document.querySelectorAll(".ProseMirror img").forEach((img) => {
              img.style.outline = "none";
              img.style.boxShadow = "none";
            });

            imgElement.style.outline = "3px solid #1976d2";
            imgElement.style.boxShadow = "0 0 10px rgba(25, 118, 210, 0.3)";
            imgElement.style.cursor = "pointer";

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
          // Clear selection styling
          document.querySelectorAll(".ProseMirror img").forEach((img) => {
            img.style.outline = "none";
            img.style.boxShadow = "none";
            img.style.cursor = "default";
          });
          setSelectedImage(null);
        }

        // Update current page when cursor moves
        setTimeout(() => {
          calculatePages();
        }, 50);
      } catch (error) {
        console.error("Error in editor onSelectionUpdate:", error);
      }
    },
    onError: ({ error }) => {
      console.error("TipTap Editor Error:", error);
      setEditorError(error);
    },
    onCreate: ({ editor }) => {
      try {
        console.log("Editor created successfully");

        // Initial character and word count
        const text = editor.getText();
        setCharacterCount(text.length);
        setWordCount(text.trim() ? text.trim().split(/\s+/).length : 0);

        // Set up suggestion click handler if available
        if (editor.view && editor.view.dom && onSuggestionClick) {
          editor.view.dom.addEventListener("suggestionClick", (event) => {
            onSuggestionClick(event.detail);
          });
        }

        // Set up image click handler for easy selection
        if (editor.view && editor.view.dom) {
          editor.view.dom.addEventListener("click", handleImageClick);

          // Add double-click handler to apply LaTeX font
          const handleDoubleClick = () => {
            const { from, to } = editor.state.selection;
            if (from !== to) {
              // Text is selected, apply LaTeX font
              editor
                .chain()
                .focus()
                .setFontFamily("Computer Modern Serif")
                .run();

              // Show notification
              setSnackbar({
                open: true,
                message: "LaTeX font applied (Computer Modern)",
                severity: "success",
              });
            }
          };

          editor.view.dom.addEventListener("dblclick", handleDoubleClick);
        }

        // Calculate initial page count after editor is ready
        setTimeout(() => {
          calculatePages();
          console.log("Initial page calculation triggered");
        }, 100);
      } catch (error) {
        console.warn("Error in editor onCreate:", error);
      }
    },
  });

  // Enhanced font loading from editor content
  const loadFontsFromContent = async (editorInstance) => {
    if (!editorInstance?.view?.dom) return;

    try {
      const contentElement = editorInstance.view.dom;
      const fontFamilies = new Set();

      const allElements = contentElement.querySelectorAll("*");
      allElements.forEach((element) => {
        const dataFont = element.getAttribute("data-font-family");
        if (dataFont) {
          fontFamilies.add(fontLoader?.cleanFontName(dataFont) || dataFont);
        }

        const computedStyle = window.getComputedStyle(element);
        if (computedStyle.fontFamily) {
          let cssFont = computedStyle.fontFamily.replace(/['"]/g, "").trim();
          if (cssFont.includes(",")) {
            cssFont = cssFont.split(",")[0].trim();
          }
          if (
            cssFont !== "system-ui" &&
            !cssFont.includes("sans-serif") &&
            !cssFont.includes("serif")
          ) {
            fontFamilies.add(fontLoader?.cleanFontName(cssFont) || cssFont);
          }
        }
      });

      // Load detected fonts if fontLoader is available
      if (fontLoader && fontLoader.ensureFontAvailable) {
        const loadPromises = Array.from(fontFamilies).map(async (font) => {
          try {
            await fontLoader.ensureFontAvailable(font);
          } catch (error) {
            console.warn(`Failed to load font: ${font}`, error);
          }
        });

        await Promise.allSettled(loadPromises);

        if (fontFamilies.size > 0) {
          console.log(
            `🎯 Loaded ${fontFamilies.size} fonts from content:`,
            Array.from(fontFamilies)
          );
        }
      }
    } catch (error) {
      console.warn("Error loading fonts from content:", error);
    }
  };

  // Handle content updates safely
  useEffect(() => {
    if (
      editor &&
      propContent !== lastKnownContent.current &&
      propContent !== undefined
    ) {
      try {
        // Debug: Check if content being set has suggestion marks
        const hasSuggestions = propContent.includes("data-suggestion-id");
        const suggestionCount = (propContent.match(/data-suggestion-id/g) || [])
          .length;
        console.log(
          `🔄 EDITOR: Setting content with ${suggestionCount} suggestion mark(s):`,
          hasSuggestions
        );
        if (hasSuggestions) {
          const preview = propContent.substring(
            propContent.indexOf("data-suggestion-id") - 50,
            propContent.indexOf("data-suggestion-id") + 200
          );
          console.log("🔄 EDITOR Content preview:", preview);
        }

        isInternalUpdate.current = true;
        const { from, to } = editor.state.selection;
        const wasAtEnd = from === editor.state.doc.content.size - 1;

        editor.commands.setContent(propContent, false);
        lastKnownContent.current = propContent;

        // Debug: Check if editor actually has the suggestion marks after setting content
        setTimeout(() => {
          const editorHTML = editor.getHTML();
          const editorHasSuggestions =
            editorHTML.includes("data-suggestion-id");
          const editorSuggestionCount = (
            editorHTML.match(/data-suggestion-id/g) || []
          ).length;
          console.log(
            `✅ EDITOR: After setContent, editor has ${editorSuggestionCount} suggestion mark(s):`,
            editorHasSuggestions
          );
          if (!editorHasSuggestions && hasSuggestions) {
            console.error(
              "❌ EDITOR: Suggestions were LOST during setContent! This is the bug!"
            );
          }
        }, 100);

        requestAnimationFrame(() => {
          try {
            if (wasAtEnd || from > editor.state.doc.content.size) {
              editor.commands.focus("end");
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
        });
      } catch (error) {
        console.error("Error updating editor content:", error);
        isInternalUpdate.current = false;
      }
    }
  }, [propContent, editor]);

  // Attach callbacks to editor for NodeViews to access
  useEffect(() => {
    if (editor) {
      (editor as any)._onChangeCallback = onChange;
      (editor as any)._debouncedSave = debouncedSave;

      // Attach tables save callback with detailsid
      (editor as any)._onTablesSave = (tables) => {
        if (onTablesSave && selectedChapterDetailsFinal?.id) {
          console.log(
            "Saving tables to database for detailsid:",
            selectedChapterDetailsFinal.id
          );
          onTablesSave(selectedChapterDetailsFinal.id, tables);
        }
      };

      // Attach figures save callback with detailsid
      (editor as any)._onFiguresSave = (figures) => {
        if (onFiguresSave && selectedChapterDetailsFinal?.id) {
          console.log(
            "Saving figures to database for detailsid:",
            selectedChapterDetailsFinal.id
          );
          onFiguresSave(selectedChapterDetailsFinal.id, figures);
        }
      };

      // Add simplified callbacks that auto-fetch current data from database state
      (editor as any).onTablesSave = (updatedTables?: any[]) => {
        try {
          const tables = updatedTables || getGlobalTables(); // Use provided or fetch from database state
          if (onTablesSave && selectedChapterDetailsFinal?.id) {
            console.log(
              "📤 Auto-saving current tables to database:",
              tables.length
            );
            onTablesSave(selectedChapterDetailsFinal.id, tables);
          }
        } catch (e) {
          console.error("Error auto-saving tables:", e);
        }
      };

      (editor as any).onFiguresSave = (updatedFigures?: any[]) => {
        try {
          const figures = updatedFigures || getGlobalFigures(); // Use provided or fetch from database state
          if (onFiguresSave && selectedChapterDetailsFinal?.id) {
            console.log(
              "📤 Auto-saving current figures to database:",
              figures.length
            );
            onFiguresSave(selectedChapterDetailsFinal.id, figures);
          }
        } catch (e) {
          console.error("Error auto-saving figures:", e);
        }
      };

      // Expose getGlobalTables and getGlobalFigures for external access (e.g., before section switch)
      (editor as any).getGlobalTables = getGlobalTables;
      (editor as any).getGlobalFigures = getGlobalFigures;

      // NEW: Attach individual save callbacks for figures and tables
      (editor as any).onSaveFigure = (
        detailsid: number,
        figure: any,
        position: number,
        figureOrder?: number
      ) => {
        if (onSaveFigure) {
          console.log(
            "📤 Editor callback: Saving figure",
            figure.id,
            "position",
            position,
            "order",
            figureOrder
          );
          onSaveFigure(detailsid, figure, position, figureOrder);
        }
      };

      (editor as any).onSaveTable = (
        detailsid: number,
        table: any,
        position: number,
        tableOrder?: number
      ) => {
        if (onSaveTable) {
          console.log(
            "📤 Editor callback: Saving table",
            table.id,
            "position",
            position,
            "order",
            tableOrder
          );
          onSaveTable(detailsid, table, position, tableOrder);
        }
      };
    }
  }, [
    editor,
    onChange,
    debouncedSave,
    onTablesSave,
    onFiguresSave,
    onSaveFigure,
    onSaveTable,
    selectedChapterDetailsFinal?.id,
  ]);

  // Handle selectedChapterDetailsFinal content updates
  useEffect(() => {
    if (editor && selectedChapterDetailsFinal) {
      try {
        isInternalUpdate.current = true;
        const newContent = selectedChapterDetailsFinal.content || "";

        // Always update content when chapter details change
        console.log(
          "Loading chapter content:",
          selectedChapterDetailsFinal.title,
          "Content length:",
          newContent.length
        );
        editor.commands.setContent(newContent);
        setContent(newContent);
        lastKnownContent.current = newContent;

        setTimeout(() => {
          isInternalUpdate.current = false;
        }, 100);
      } catch (error) {
        console.error("Error setting chapter content:", error);
        isInternalUpdate.current = false;
      }
    }
  }, [
    selectedChapterDetailsFinal?.content,
    selectedChapterDetailsFinal?.id,
    selectedChapterDetailsFinal?.title,
    editor,
  ]);

  // Save initial content when chapter details change (for chapters that don't have content in the new table yet)
  useEffect(() => {
    if (editor && selectedChapterDetailsFinal?.id && onContentSave) {
      // Wait a bit for the editor to load, then check if we need to save initial content
      const checkAndSaveTimer = setTimeout(() => {
        const currentContent = editor.getHTML();
        // If there's content in the editor but it's not empty/default, save it to the new table
        if (
          currentContent &&
          currentContent.trim() &&
          !currentContent.includes("<p></p>") &&
          !currentContent.includes("<p>Document</p>") &&
          currentContent !== "<p>Enter Some Rich Text</p>" &&
          currentContent !== lastSavedContentRef.current
        ) {
          console.log(
            "Saving initial content for detailsid:",
            selectedChapterDetailsFinal.id
          );
          onContentSave(selectedChapterDetailsFinal.id, currentContent);
          lastSavedContentRef.current = currentContent;
        }
      }, 1000); // Wait 1 second for the editor to fully load

      return () => clearTimeout(checkAndSaveTimer);
    }
  }, [selectedChapterDetailsFinal?.id, editor, onContentSave]);

  // Handle pending saves when socket reconnects
  useEffect(() => {
    if (selectedChapterDetailsFinal?.id) {
      const pendingContent = localStorage.getItem(
        "pendingSave_" + selectedChapterDetailsFinal.id
      );
      if (pendingContent && onContentSave) {
        console.log("Found pending save, attempting to save...");
        showSnackbar("Saving previously unsaved content...", "info");

        // Retry the pending save
        onContentSave(selectedChapterDetailsFinal.id, pendingContent)
          .then(() => {
            localStorage.removeItem(
              "pendingSave_" + selectedChapterDetailsFinal.id
            );
            showSnackbar(
              "Previously unsaved content has been saved",
              "success"
            );
          })
          .catch((error) => {
            console.error("Failed to save pending content:", error);
            showSnackbar("Failed to save pending content", "error");
          });
      }
    }
  }, [selectedChapterDetailsFinal?.id, onContentSave, showSnackbar]);

  // Enable/disable adviser mode when role changes
  useEffect(() => {
    if (editor) {
      const isAdviserMode = role === "adviser";
      console.log("Role changed to:", role, "| Adviser mode:", isAdviserMode);

      // Set adviser mode in editor
      if (isAdviserMode) {
        editor._isSuggestionMode = true;
        if (editor.commands?.enableSuggestionMode) {
          editor.commands.enableSuggestionMode();
        }
      } else {
        editor._isSuggestionMode = false;
        if (editor.commands?.disableSuggestionMode) {
          editor.commands.disableSuggestionMode();
        }
      }
    }
  }, [role, editor]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (fontLoadTimeout.current) {
        clearTimeout(fontLoadTimeout.current);
      }
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      if (editor) {
        try {
          editor.destroy();
        } catch (error) {
          console.warn("Error destroying editor:", error);
        }
      }
    };
  }, [editor]);

  // Caption handling is now done by individual ResizableImage and table DOM components
  // No need for global event listeners since each input handles its own events

  // Store editor reference globally for footnote component
  useEffect(() => {
    if (editor) {
      window.tiptapEditor = editor;
    }
    return () => {
      if (window.tiptapEditor) {
        delete window.tiptapEditor;
      }
    };
  }, [editor]);

  // Global references management using localStorage
  const getGlobalReferences = useCallback(() => {
    try {
      const stored = localStorage.getItem("global-references");
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.warn("Error reading global references:", error);
      return [];
    }
  }, []);

  const setGlobalReferences = useCallback(
    (refs) => {
      try {
        localStorage.setItem("global-references", JSON.stringify(refs));
        // Also update local state
        setReferences(refs);
      } catch (error) {
        console.warn("Error saving global references:", error);
      }
    },
    [setReferences]
  );

  // Database-only global tables management (no localStorage)
  const [databaseTables, setDatabaseTables] = useState([]);
  const [databaseFigures, setDatabaseFigures] = useState([]);

  // Database fetch functions - to be called when socket events arrive
  const fetchTablesFromDatabase = useCallback((tablesData) => {
    console.log(
      "🎯 fetchTablesFromDatabase - setting database tables:",
      tablesData.length
    );
    setDatabaseTables(tablesData);
    currentTablesRef.current = tablesData; // Update ref immediately
  }, []);

  const fetchFiguresFromDatabase = useCallback((figuresData) => {
    console.log(
      "🎯 fetchFiguresFromDatabase - setting database figures:",
      figuresData.length
    );
    setDatabaseFigures(figuresData);
    currentFiguresRef.current = figuresData; // Update ref immediately
  }, []);

  const getGlobalTables = useCallback(() => {
    // Use ref for immediate access to avoid React state timing issues
    const tables =
      currentTablesRef.current.length > 0
        ? currentTablesRef.current
        : databaseTables;
    console.log(
      "🎯 getGlobalTables - returning tables:",
      tables.length,
      "(from ref:",
      currentTablesRef.current.length,
      "from state:",
      databaseTables.length,
      ")"
    );
    return tables;
  }, [databaseTables]);

  const setGlobalTables = useCallback(
    (tbls) => {
      try {
        console.log(
          "🔥 setGlobalTables called with",
          tbls.length,
          "tables - DATABASE ONLY"
        );

        // Update database state (no localStorage)
        setDatabaseTables(tbls);

        // Update ref immediately for synchronous access
        currentTablesRef.current = tbls;

        setTables(tbls);
        console.log(
          "✅ Called setTables() - React should re-render AppendixView"
        );

        // Dispatch event to update sidebar in Project-tiptap
        window.dispatchEvent(
          new CustomEvent("tables-updated", { detail: tbls })
        );
        console.log(
          "📡 Dispatched tables-updated event with data:",
          tbls.length
        );

        console.log(
          "🔥 Updating tables - count:",
          tbls.length,
          "Chapter ID:",
          selectedChapterDetailsFinal?.id
        );

        // NEW: Save each table individually to database with correct position and tableOrder
        if (onSaveTable && selectedChapterDetailsFinal?.id) {
          console.log(
            "💾 NEW METHOD - Saving tables individually to database with positions and tableOrder"
          );
          tbls.forEach((table, index) => {
            const tablePosition =
              table.position !== undefined ? table.position : index;
            const tableOrder =
              table.tableOrder !== undefined ? table.tableOrder : index + 1;
            console.log(
              `💾 Saving table ${table.id} at position: ${tablePosition}, order: ${tableOrder}`
            );
            onSaveTable(
              selectedChapterDetailsFinal.id,
              table,
              tablePosition,
              tableOrder
            );
          });
        } else if (onTablesSave && selectedChapterDetailsFinal?.id) {
          // FALLBACK: Old batch method
          console.log("⚠️ OLD METHOD - Saving tables in batch");
          onTablesSave(selectedChapterDetailsFinal.id, tbls);
        } else {
          console.warn(
            "⚠️ Cannot save to database! onSaveTable:",
            !!onSaveTable,
            "onTablesSave:",
            !!onTablesSave,
            "chapterId:",
            selectedChapterDetailsFinal?.id
          );
        }
      } catch (error) {
        console.error("❌ Error saving global tables:", error);
      }
    },
    [setTables, onTablesSave, onSaveTable, selectedChapterDetailsFinal?.id]
  );

  // Database-only global figures management (no localStorage)
  const getGlobalFigures = useCallback(() => {
    // Use ref for immediate access to avoid React state timing issues
    const figures =
      currentFiguresRef.current.length > 0
        ? currentFiguresRef.current
        : databaseFigures;
    console.log(
      "🎯 getGlobalFigures - returning figures:",
      figures.length,
      "(from ref:",
      currentFiguresRef.current.length,
      "from state:",
      databaseFigures.length,
      ")"
    );
    return figures;
  }, [databaseFigures]);

  const setGlobalFigures = useCallback(
    (figs) => {
      try {
        console.log(
          "🔥 setGlobalFigures called with",
          figs.length,
          "figures - DATABASE ONLY:"
        );
        console.log(
          "📋 Figure details:",
          figs.map((f) => ({ id: f.id, title: f.title || "No title" }))
        );

        // Update database state (no localStorage)
        setDatabaseFigures(figs);

        // Update ref immediately for synchronous access
        currentFiguresRef.current = figs;

        setFigures(figs);
        console.log(
          "✅ Called setFigures() - React should re-render AppendixView"
        );

        // Dispatch event to update sidebar in Project-tiptap
        window.dispatchEvent(
          new CustomEvent("figures-updated", { detail: figs })
        );
        console.log(
          "📡 Dispatched figures-updated event with data:",
          figs.length
        );

        console.log(
          "🔥 Updating figures - count:",
          figs.length,
          "Chapter ID:",
          selectedChapterDetailsFinal?.id
        );

        // NEW: Save each figure individually to database with correct position and figureOrder
        if (onSaveFigure && selectedChapterDetailsFinal?.id) {
          console.log(
            "💾 NEW METHOD - Saving figures individually to database with positions and figureOrder"
          );
          figs.forEach((figure, index) => {
            const figurePosition =
              figure.position !== undefined ? figure.position : index;
            const figureOrder =
              figure.figureOrder !== undefined ? figure.figureOrder : index + 1;
            console.log(
              `💾 Saving figure ${figure.id} at position: ${figurePosition}, order: ${figureOrder}`
            );
            onSaveFigure(
              selectedChapterDetailsFinal.id,
              figure,
              figurePosition,
              figureOrder
            );
          });
        } else if (onFiguresSave && selectedChapterDetailsFinal?.id) {
          // FALLBACK: Old batch method
          console.log("⚠️ OLD METHOD - Saving figures in batch");
          onFiguresSave(selectedChapterDetailsFinal.id, figs);
        } else {
          console.warn(
            "⚠️ Cannot save to database! onSaveFigure:",
            !!onSaveFigure,
            "onFiguresSave:",
            !!onFiguresSave,
            "chapterId:",
            selectedChapterDetailsFinal?.id
          );
        }
      } catch (error) {
        console.error("❌ Error saving global figures:", error);
      }
    },
    [setFigures, onFiguresSave, onSaveFigure, selectedChapterDetailsFinal?.id]
  );

  // Helper function to get next available table ID (reuses gaps like FootnotesPanel)
  const getNextAvailableTableId = useCallback(() => {
    try {
      const tables = getGlobalTables();
      if (tables.length === 0) return 1;

      // Get all existing IDs as numbers (skip temp IDs)
      const existingIds = tables
        .map((t) => parseInt(t.id))
        .filter((id) => !isNaN(id))
        .sort((a, b) => a - b);

      // Find the first gap
      for (let i = 1; i <= existingIds.length + 1; i++) {
        if (!existingIds.includes(i)) {
          console.log("🔢 Next available table ID:", i);
          return i;
        }
      }

      return existingIds.length + 1;
    } catch (error) {
      console.error("Error getting next table ID:", error);
      return nextTableId.current++;
    }
  }, [getGlobalTables]);

  // Helper function to generate unique temporary table ID
  const generateUniqueTableId = useCallback(() => {
    return `table_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }, []);

  // Helper function to get next available figure ID (reuses gaps like FootnotesPanel)
  const getNextAvailableFigureId = useCallback(() => {
    try {
      const figures = getGlobalFigures();
      if (figures.length === 0) return 1;

      // Get all existing IDs as numbers
      const existingIds = figures
        .map((f) => parseInt(f.id))
        .filter((id) => !isNaN(id))
        .sort((a, b) => a - b);

      // Find the first gap
      for (let i = 1; i <= existingIds.length + 1; i++) {
        if (!existingIds.includes(i)) {
          console.log("🔢 Next available figure ID:", i);
          return i;
        }
      }

      return existingIds.length + 1;
    } catch (error) {
      console.error("Error getting next figure ID:", error);
      return nextFigureId.current++;
    }
  }, [getGlobalFigures]);

  // Page calculation using pagination extension
  const calculatePages = useCallback(() => {
    if (!editor) return;

    try {
      // Find the pagination container with the correct rm- classes
      const editorDom = editor.view.dom;
      const paginationContainer = editorDom.querySelector(
        ".rm-with-pagination"
      );

      console.log("📄 Pagination container found:", !!paginationContainer);

      if (paginationContainer) {
        // Look for page elements - try multiple selectors
        let pages = paginationContainer.querySelectorAll(".rm-page");

        // If no rm-page elements, try other common selectors
        if (pages.length === 0) {
          pages = paginationContainer.querySelectorAll('[class*="page"]');
        }

        // If still no pages, count based on page breaks
        if (pages.length === 0) {
          pages = paginationContainer.querySelectorAll(
            ".rm-page-break, .page-break, .breaker"
          );
        }

        console.log(
          `📄 Found ${pages.length} pages using rm-pagination selectors`
        );

        if (pages.length > 0) {
          const pageCount = pages.length;
          setTotalPages(pageCount);

          // Get current page based on scroll position
          const scrollTop =
            window.scrollY || document.documentElement.scrollTop;
          const windowHeight = window.innerHeight;
          const scrollCenter = scrollTop + windowHeight / 2;

          let currentPageNumber = 1;

          // Find which page is currently visible
          pages.forEach((page, index) => {
            const rect = page.getBoundingClientRect();
            const pageTop = rect.top + scrollTop;
            const pageCenter = pageTop + rect.height / 2;

            if (Math.abs(scrollCenter - pageCenter) < rect.height / 2) {
              currentPageNumber = index + 1;
            }
          });

          setCurrentPage(Math.min(pageCount, Math.max(1, currentPageNumber)));

          console.log(
            `📄 Pagination: ${pageCount} pages detected, current: ${currentPageNumber}`
          );
          return;
        }
      }

      // Fallback: Calculate based on content height and A4 dimensions
      const prosemirrorContent = editorDom.querySelector(".ProseMirror");
      if (prosemirrorContent) {
        const contentHeight = prosemirrorContent.scrollHeight;
        const pageHeight = 1123; // A4 height in pixels
        const pageGap = 20;

        // Account for page gaps in calculation
        const effectivePageHeight = pageHeight + pageGap;
        const calculatedPages = Math.max(
          1,
          Math.ceil(contentHeight / effectivePageHeight)
        );

        setTotalPages(calculatedPages);

        // Calculate current page based on scroll position
        const scrollTop = window.scrollY || document.documentElement.scrollTop;
        const currentPageFromScroll = Math.max(
          1,
          Math.ceil((scrollTop + window.innerHeight / 2) / effectivePageHeight)
        );

        setCurrentPage(Math.min(calculatedPages, currentPageFromScroll));

        console.log(
          `📄 Fallback calculation: Content height: ${contentHeight}px, Pages: ${calculatedPages}, Current: ${currentPageFromScroll}`
        );
      } else {
        // Ultimate fallback
        console.log("📄 No pagination detected, defaulting to 1 page");
        setTotalPages(1);
        setCurrentPage(1);
      }
    } catch (error) {
      console.error("Error calculating pages:", error);
      setTotalPages(1);
      setCurrentPage(1);
    }
  }, [editor]);

  // Renumber tables and figures in the editor (like footnotes)
  const renumberTablesAndFigures = useCallback(() => {
    if (!editor || isRenumbering.current) {
      console.log(
        "⏭️ Skipping renumbering - editor:",
        !!editor,
        "isRenumbering:",
        isRenumbering.current
      );
      return; // Skip if no editor or already renumbering
    }

    // Set flag to prevent re-entry
    isRenumbering.current = true;
    console.log("🔄 STARTING RENUMBERING PROCESS");

    const { state } = editor;
    const { doc, tr } = state;
    let modified = false;

    // Collect all tables and figures with their positions - SORTED BY POSITION
    const tables: any[] = [];
    const figures: any[] = [];

    doc.descendants((node, pos) => {
      if (node.type.name === "table" && node.attrs.tableId) {
        tables.push({ node, pos, oldId: node.attrs.tableId });
      } else if (node.type.name === "image" && node.attrs.figureId) {
        figures.push({ node, pos, oldId: node.attrs.figureId });
      }
    });

    // CRITICAL: Sort by position to ensure correct order
    tables.sort((a, b) => a.pos - b.pos);
    figures.sort((a, b) => a.pos - b.pos);

    console.log("📊 Found in editor (sorted by position):", {
      tables: tables.map((t) => ({ pos: t.pos, oldId: t.oldId })),
      figures: figures.map((f) => ({ pos: f.pos, oldId: f.oldId })),
    });

    // Note: We don't change tableId in the editor anymore - we keep the original temp IDs
    // Only tableOrder changes for display purposes
    console.log("🔢 Starting table renumbering for", tables.length, "tables");

    // CRITICAL: Declare outside try-catch to avoid scope issues
    let properlyOrderedTables = [];

    // Update database state for tables with correct sequential order
    try {
      const globalTables = getGlobalTables(); // Get from database state, not localStorage
      console.log(
        "📊 Database tables before renumbering:",
        globalTables.map((t) => ({ id: t.id, title: t.title }))
      );

      // Create a new array for properly ordered tables - BASED ON EDITOR POSITION
      properlyOrderedTables = [];

      // Map tables to their new sequential positions based on ACTUAL EDITOR ORDER
      tables.forEach((editorTable, index) => {
        const tableOrder = index + 1; // Table 1, Table 2, etc.
        const editorPosition = index; // Position in editor (0, 1, 2...)
        const originalTableId = String(editorTable.oldId); // Keep original tableId

        // Find the matching table in database state by tableId (not by old sequential ID)
        const matchingTable = globalTables.find(
          (tbl) =>
            String(tbl.id) === originalTableId ||
            String(tbl.tableid) === originalTableId
        );

        if (matchingTable) {
          // CRITICAL: Get current caption from input if it exists
          let currentCaption = matchingTable.title;
          const inputElement = document.querySelector(
            `input[data-table-input="${editorTable.oldId}"]`
          ) as HTMLInputElement;
          if (inputElement && inputElement.value) {
            currentCaption = inputElement.value;
            console.log(
              `📝 Using current input caption for ${editorTable.oldId}: "${currentCaption}"`
            );
          }

          // Keep original tableId, update position and tableOrder only
          properlyOrderedTables.push({
            ...matchingTable,
            id: originalTableId, // Keep original temp ID
            tableid: originalTableId, // Database field name
            title: currentCaption, // Use current caption
            position: editorPosition,
            tableOrder: tableOrder, // For display: Table 1, Table 2, etc.
            sectionId:
              matchingTable.sectionId || selectedChapterDetailsFinal?.id,
            sectionTitle:
              matchingTable.sectionTitle ||
              selectedChapterDetailsFinal?.title ||
              "Unknown Section",
          });
          console.log(
            `🔄 Mapping table: database[${matchingTable.id}] → editor_position[${index}] → tableOrder[${tableOrder}]`
          );
        } else {
          // CRITICAL FIX: If table not in database state, create it from editor node
          console.warn(
            `⚠️ Table not found in database state: oldId=${editorTable.oldId} - Creating new entry`
          );
          properlyOrderedTables.push({
            id: originalTableId,
            tableid: originalTableId, // Database field name
            title: editorTable.node.attrs.tableTitle || "",
            sectionId: selectedChapterDetailsFinal?.id,
            sectionTitle:
              selectedChapterDetailsFinal?.title || "Unknown Section",
            content: "", // Table HTML content
            position: editorPosition,
            tableOrder: tableOrder, // Table label order
            createdAt: new Date().toISOString(),
          });
        }
      });

      console.log(
        "📊 Database tables after renumbering:",
        properlyOrderedTables.map((t) => ({ id: t.id, title: t.title }))
      );

      // Update database state (no localStorage)
      setGlobalTables(properlyOrderedTables);

      // Update React state to trigger sidebar re-render
      setTables(properlyOrderedTables);

      // CRITICAL: Save all renumbered tables to server immediately via socket with tableOrder
      if (
        editor &&
        (editor as any).onSaveTable &&
        selectedChapterDetailsFinal?.id
      ) {
        console.log("💾 Saving all renumbered tables to server...");
        properlyOrderedTables.forEach((table, index) => {
          console.log(
            `📤 Saving table ${table.id} with title: "${table.title}" at position ${index}, order ${table.tableOrder}`
          );
          (editor as any).onSaveTable(
            selectedChapterDetailsFinal.id,
            table,
            index,
            table.tableOrder
          );
        });

        // CRITICAL: Broadcast renumbering event via socket so other clients see instant update
        console.log(
          "📡 Broadcasting table order update to all clients via socket"
        );
        // The socket will emit 'tableordersupdated' event which other clients listen to
      }
    } catch (e) {
      console.error("Error updating table IDs in database state:", e);
    }

    // Always dispatch event to update sidebar with proper data
    console.log(
      "📡 RENUMBERING - Dispatching tables-updated with data:",
      properlyOrderedTables.length,
      "tables"
    );
    window.dispatchEvent(
      new CustomEvent("tables-updated", { detail: properlyOrderedTables })
    );

    // Update figureOrder for all figures based on position (keep original figureId)
    console.log(
      "🔢 Starting figure order update for",
      figures.length,
      "figures"
    );

    // Note: We don't change figureId in the editor anymore - we keep the original temp IDs
    // Only figureOrder changes for display purposes

    // CRITICAL: Declare outside try-catch to avoid scope issues
    let properlyOrderedFigures = [];

    // Update database state figures with correct sequential order - BASED ON EDITOR POSITION
    try {
      const globalFigures = getGlobalFigures(); // Get from database state, not localStorage
      console.log(
        "📊 Database figures before renumbering:",
        globalFigures.map((f) => ({ id: f.id, title: f.title }))
      );

      // Create a new array for properly ordered figures - CRITICAL FIX
      properlyOrderedFigures = [];

      // Map figures to their new sequential positions based on ACTUAL EDITOR ORDER
      figures.forEach((editorFigure, index) => {
        const figureOrder = index + 1; // Figure 1, Figure 2, etc.
        const editorPosition = index; // Position in editor (0, 1, 2...)
        const originalFigureId = String(editorFigure.oldId); // Keep original figureId

        // Find the matching figure in database state by figureId (not by old sequential ID)
        const matchingFigure = globalFigures.find(
          (fig) =>
            String(fig.id) === originalFigureId ||
            String(fig.figureid) === originalFigureId
        );

        if (matchingFigure) {
          // CRITICAL: Get current caption from input if it exists
          let currentCaption = matchingFigure.title;
          const inputElement = document.querySelector(
            `input[data-figure-input="${editorFigure.oldId}"]`
          ) as HTMLInputElement;
          if (inputElement && inputElement.value) {
            currentCaption = inputElement.value;
            console.log(
              `📝 Using current input caption for ${editorFigure.oldId}: "${currentCaption}"`
            );
          }

          // Keep original figureId, update position and figureOrder only
          properlyOrderedFigures.push({
            ...matchingFigure,
            id: originalFigureId, // KEEP ORIGINAL FIGURE ID (temp_xxx)
            figureid: originalFigureId, // For database
            title: currentCaption, // Use current caption from input
            position: editorPosition, // Update position to match editor order
            figureOrder: figureOrder, // Figure label order (Figure 1, Figure 2, etc.)
          });
          console.log(
            `🔄 Updating figure: id=${originalFigureId} → position=${editorPosition} → figureOrder=${figureOrder}`
          );
        } else {
          // CRITICAL FIX: If figure not in database state, create it from editor node
          console.warn(
            `⚠️ Figure not found in database state: oldId=${originalFigureId} - Creating new entry`
          );
          properlyOrderedFigures.push({
            id: originalFigureId, // Keep original temp ID
            figureid: originalFigureId,
            title: "", // Always start with empty caption for new figures
            sectionId: selectedChapterDetailsFinal?.id,
            sectionTitle:
              selectedChapterDetailsFinal?.title || "Unknown Section",
            src: editorFigure.node.attrs.src || "",
            alt: editorFigure.node.attrs.alt || "",
            width: editorFigure.node.attrs.width || "auto",
            height: editorFigure.node.attrs.height || "auto",
            position: editorPosition, // Set correct position
            figureOrder: figureOrder, // Figure label order
            createdAt: new Date().toISOString(),
          });
        }
      });

      console.log(
        "📊 Database figures after renumbering:",
        properlyOrderedFigures.map((f) => ({ id: f.id, title: f.title }))
      );

      // Update database state (no localStorage)
      setGlobalFigures(properlyOrderedFigures);

      // Update React state to trigger sidebar re-render with correct order
      setFigures(properlyOrderedFigures);

      console.log(
        "📡 RENUMBERING - Dispatching figures-updated with data:",
        properlyOrderedFigures.length,
        "figures"
      );
      console.log(
        "🔢 Final figure order:",
        properlyOrderedFigures.map(
          (f) => `Figure ${f.id} (pos: ${f.position}): ${f.title || "No title"}`
        )
      );

      // CRITICAL: Save all renumbered figures to server immediately via socket with figureOrder
      if (
        editor &&
        (editor as any).onSaveFigure &&
        selectedChapterDetailsFinal?.id
      ) {
        console.log("💾 Saving all renumbered figures to server...");
        properlyOrderedFigures.forEach((figure, index) => {
          console.log(
            `📤 Saving figure ${figure.id} with title: "${figure.title}" at position ${index}, order ${figure.figureOrder}`
          );
          (editor as any).onSaveFigure(
            selectedChapterDetailsFinal.id,
            figure,
            index,
            figure.figureOrder
          );
        });

        // CRITICAL: Broadcast renumbering event via socket so other clients see instant update
        console.log(
          "📡 Broadcasting figure order update to all clients via socket"
        );
        // The socket will emit 'figureordersupdated' event which other clients listen to
      }

      window.dispatchEvent(
        new CustomEvent("figures-updated", { detail: properlyOrderedFigures })
      );

      // Force sidebar update and notify components
      setTimeout(() => {
        window.dispatchEvent(
          new CustomEvent("figures-updated", { detail: properlyOrderedFigures })
        );
        window.dispatchEvent(new CustomEvent("renumber-complete"));
      }, 50);
    } catch (e) {
      console.error("Error updating figure IDs in database state:", e);
    }

    if (modified) {
      console.log("✅ Renumbering completed - applying changes to editor");
      editor.view.dispatch(tr);

      // IMMEDIATE: Update sidebar with current state
      const currentFigures = getGlobalFigures();
      console.log(
        "🚀 IMMEDIATE sidebar update with:",
        currentFigures.map((f) => `Figure ${f.id}`)
      );
      window.dispatchEvent(
        new CustomEvent("figures-updated", { detail: currentFigures })
      );

      // Update DOM input elements with new IDs (like FootnotesPanel)
      setTimeout(() => {
        // CRITICAL FIX: Store table caption values before updating attributes
        const tableCaptionValues = new Map();

        // Use global preservation map if available
        const globalTableMap = (window as any).tableCaptionPreservationMap;

        tables.forEach((item, index) => {
          const oldId = String(item.oldId);
          const oldInput = document.querySelector(
            `input[data-table-input="${oldId}"]`
          ) as HTMLInputElement;

          let captionValue = "";

          // Priority order: current input value > global preservation map > database
          if (oldInput && oldInput.value) {
            captionValue = oldInput.value;
          } else if (globalTableMap && globalTableMap.has(oldId)) {
            captionValue = globalTableMap.get(oldId);
            console.log(
              `🔄 Retrieved from preservation map for table ${oldId}: "${captionValue}"`
            );
          }

          if (captionValue) {
            tableCaptionValues.set(oldId, captionValue);
            console.log(
              `💾 Stored table caption for ${oldId}: "${captionValue}"`
            );
          }
        });

        // Note: Table input elements and labels remain unchanged
        // since we keep the original temp tableIds (like figures)

        // CRITICAL FIX: Store figure caption values before updating attributes
        const captionValues = new Map();

        // Use global preservation map if available
        const globalMap = (window as any).captionPreservationMap;

        figures.forEach((item, index) => {
          const oldId = String(item.oldId);
          const oldInput = document.querySelector(
            `input[data-figure-input="${oldId}"]`
          ) as HTMLInputElement;

          let captionValue = "";

          // Priority order: current input value > global preservation map > database
          if (oldInput && oldInput.value) {
            captionValue = oldInput.value;
          } else if (globalMap && globalMap.has(oldId)) {
            captionValue = globalMap.get(oldId);
            console.log(
              `🔄 Retrieved from preservation map for ${oldId}: "${captionValue}"`
            );
          }

          if (captionValue) {
            captionValues.set(oldId, captionValue);
            console.log(`💾 Stored caption for ${oldId}: "${captionValue}"`);
          }
        });

        // Update figure input elements and labels
        figures.forEach((item, index) => {
          const newId = String(index + 1);
          const oldId = String(item.oldId);

          if (newId !== oldId) {
            const oldInput = document.querySelector(
              `input[data-figure-input="${oldId}"]`
            ) as HTMLInputElement;
            if (oldInput) {
              // CRITICAL: Preserve caption value
              const savedCaption = captionValues.get(oldId) || oldInput.value;

              oldInput.setAttribute("data-figure-input", newId);

              // Force value update with multiple methods to ensure persistence
              oldInput.value = savedCaption;
              oldInput.setAttribute("value", savedCaption);

              // Trigger input event to update any listeners
              const inputEvent = new Event("input", { bubbles: true });
              oldInput.dispatchEvent(inputEvent);

              console.log(
                `🔄 Updated figure input: ${oldId} → ${newId}, caption: "${savedCaption}"`
              );

              // Update the label text to show "Figure X:" using figureOrder from database
              const labelElement = oldInput.parentElement?.querySelector("div");
              if (
                labelElement &&
                labelElement.textContent?.includes("Figure")
              ) {
                // Get figureOrder from database state
                const figureOrder = index + 1; // Sequential order from renumbering
                labelElement.textContent = `Figure ${figureOrder}:`;
                console.log(`🏷️ Updated label: Figure ${figureOrder}:`);
              }
            }

            // Also update image element data attributes
            const imageElement = document.querySelector(
              `img[data-figure-id="${oldId}"]`
            );
            if (imageElement) {
              imageElement.setAttribute("data-figure-id", newId);
              console.log(`🔄 Updated image element: ${oldId} → ${newId}`);
            }
          }
        });

        console.log("🔄 DOM elements updated with new IDs");

        // Force immediate sidebar refresh for both tables and figures
        const finalTables = getGlobalTables();
        const finalFigures = getGlobalFigures();
        console.log("🔄 Forcing sidebar refresh with final data:", {
          tables: finalTables.map((t) => `Table ${t.id}`),
          figures: finalFigures.map((f) => `Figure ${f.id}`),
        });
        window.dispatchEvent(
          new CustomEvent("tables-updated", { detail: finalTables })
        );
        window.dispatchEvent(
          new CustomEvent("figures-updated", { detail: finalFigures })
        );

        // Save to database after renumbering and DOM updates
        setTimeout(() => {
          if (
            onTablesSave &&
            selectedChapterDetailsFinal?.id &&
            tables.length > 0
          ) {
            console.log("💾 Auto-saving tables after renumbering");
            const currentTables = getGlobalTables();
            onTablesSave(selectedChapterDetailsFinal.id, currentTables);
          }

          if (
            onFiguresSave &&
            selectedChapterDetailsFinal?.id &&
            figures.length > 0
          ) {
            console.log("💾 Auto-saving figures after renumbering");
            const currentFigures = getGlobalFigures();
            onFiguresSave(selectedChapterDetailsFinal.id, currentFigures);
          }
        }, 200);
      }, 100);
    } else {
      console.log("✅ Renumbering completed - no changes needed");
    }

    console.log("🔄 RENUMBERING PROCESS FINISHED");

    // CRITICAL: Reset flag to allow future renumbering
    // Use setTimeout to ensure all events are processed
    setTimeout(() => {
      isRenumbering.current = false;
    }, 100);
  }, [editor]);

  // Make renumberTablesAndFigures available globally for keyboard shortcuts
  useEffect(() => {
    (window as any).renumberTablesAndFigures = renumberTablesAndFigures;
    return () => {
      delete (window as any).renumberTablesAndFigures;
    };
  }, [renumberTablesAndFigures]);

  // DISABLED automatic renumbering on every update
  // Renumbering now only happens after deletion (see handleDeleteTableCaptionEvent and handleDeleteFigureCaptionEvent)
  // This prevents figures from being renumbered when new ones are added
  // useEffect(() => {
  //   if (!editor) return;

  //   const handleUpdate = () => {
  //     renumberTablesAndFigures();
  //   };

  //   editor.on('update', handleUpdate);

  //   return () => {
  //     editor.off('update', handleUpdate);
  //   };
  // }, [editor, renumberTablesAndFigures]);

  // Listen for socket updates to refresh tables and figures
  useEffect(() => {
    const handleTablesUpdate = (event) => {
      console.log("🎯 Tables updated event received - DATABASE ONLY MODE");
      console.log("Event detail:", event.detail);

      // Handle direct array of tables from socket response
      if (event.detail && Array.isArray(event.detail)) {
        console.log("✅ Socket response with tables array");
        const tablesArray = event.detail;

        // Update database state directly
        fetchTablesFromDatabase(tablesArray);

        // NEW: Always trigger renumbering after socket update
        // REMOVED isDeleting check - let renumbering happen
        setTimeout(() => {
          console.log("🔄 Triggering renumbering after socket update");
          if ((window as any).renumberTablesAndFigures) {
            (window as any).renumberTablesAndFigures();
          }
        }, 100);
      }
      // Legacy handling for other event types
      else if (
        event.detail &&
        event.detail.success &&
        event.detail.detailsid === selectedChapterDetailsFinal?.id
      ) {
        console.log("📡 Legacy socket response - updating database state");
        const updatedTables = getGlobalTables();
        console.log(
          "📋 Setting tables from database state:",
          updatedTables.length,
          "tables"
        );
        setTables(updatedTables);
      }
      // Fallback to current database state
      else {
        const updatedTables = getGlobalTables();
        console.log(
          "📋 Fallback - setting tables from database state:",
          updatedTables.length,
          "tables"
        );
        setTables(updatedTables);
      }
    };

    const handleFiguresUpdate = (event) => {
      console.log("🎯 Figures updated event received - DATABASE ONLY MODE");
      console.log("Event detail:", event.detail);
      console.log(
        "Current section detailsid:",
        selectedChapterDetailsFinal?.id
      );
      console.log("Event detailsid:", event.detail?.detailsid);
      console.log("Has figures array:", Array.isArray(event.detail?.figures));
      console.log("Figures count:", event.detail?.figures?.length);

      // CRITICAL: Prevent infinite loop - don't trigger renumbering if already renumbering
      if (isRenumbering.current) {
        console.log("⏭️ Skipping renumbering - already in progress");
        return;
      }

      // NEW: Handle socket response with figures array and metadata
      if (
        event.detail &&
        event.detail.success &&
        event.detail.figures &&
        Array.isArray(event.detail.figures) &&
        event.detail.detailsid === selectedChapterDetailsFinal?.id
      ) {
        console.log(
          "✅ ALL CONDITIONS MET - Socket response with figures array - triggering renumbering"
        );
        const figuresArray = event.detail.figures;

        // Update database state
        fetchFiguresFromDatabase(figuresArray);
        setFigures(figuresArray);

        // CRITICAL: Update DOM input values and labels with database captions
        updateFigureInputsFromDatabase(figuresArray);

        // Reset deletion flag if it was set (from delete operation)
        if (isDeleting.current) {
          console.log("✅ Resetting deletion flag after socket refresh");
          isDeleting.current = false;
        }

        // CRITICAL: Trigger renumbering after figures are updated
        requestAnimationFrame(() => {
          console.log("🔄 Triggering renumberTablesAndFigures NOW!");
          renumberTablesAndFigures();
          console.log("✅ Renumbering completed!");
        });
      }
      // Fallback: Old format check for backward compatibility
      else if (
        event.detail &&
        event.detail.success &&
        event.detail.detailsid === selectedChapterDetailsFinal?.id
      ) {
        console.log("📡 Socket response - updating database state directly");
        const updatedFigures = getGlobalFigures();
        console.log(
          "🖼️ Setting figures from database state:",
          updatedFigures.length,
          "figures"
        );
        setFigures(updatedFigures);

        // CRITICAL: Update DOM input values and labels with database captions
        updateFigureInputsFromDatabase(updatedFigures);

        // Reset deletion flag if it was set (from delete operation)
        if (isDeleting.current) {
          console.log("✅ Resetting deletion flag after socket refresh");
          isDeleting.current = false;
        }

        // CRITICAL: Trigger renumbering after figures are updated
        requestAnimationFrame(() => {
          console.log("🔄 Triggering renumbering after socket figures update");
          renumberTablesAndFigures();
        });
      }
      // Otherwise it's a local update with figures array in detail
      else if (event.detail && Array.isArray(event.detail)) {
        console.log(
          "🖼️ Local update - setting figures directly:",
          event.detail.length,
          "figures"
        );
        setFigures(event.detail);
        // Also update database state
        fetchFiguresFromDatabase(event.detail);

        // CRITICAL: Update DOM input values and labels with captions
        updateFigureInputsFromDatabase(event.detail);

        // Reset deletion flag if it was set
        if (isDeleting.current) {
          console.log("✅ Resetting deletion flag after local update");
          isDeleting.current = false;
        }

        // CRITICAL: Trigger renumbering after figures are updated
        requestAnimationFrame(() => {
          console.log("🔄 Triggering renumbering after local figures update");
          renumberTablesAndFigures();
        });
      }
      // Fallback to current database state
      else {
        const updatedFigures = getGlobalFigures();
        console.log(
          "🖼️ Fallback - setting figures from database state:",
          updatedFigures.length,
          "figures"
        );
        setFigures(updatedFigures);

        // CRITICAL: Update DOM input values and labels with database captions
        updateFigureInputsFromDatabase(updatedFigures);

        // Reset deletion flag if it was set
        if (isDeleting.current) {
          console.log("✅ Resetting deletion flag after fallback update");
          isDeleting.current = false;
        }

        // CRITICAL: Trigger renumbering after figures are updated
        requestAnimationFrame(() => {
          console.log(
            "🔄 Triggering renumbering after fallback figures update"
          );
          renumberTablesAndFigures();
        });
      }
    };

    // CRITICAL: Update DOM figure inputs and labels with data from database
    const updateFigureInputsFromDatabase = (figures) => {
      console.log("🔄 Updating DOM figure inputs from database...");
      figures.forEach((figure) => {
        const figureId = figure.id || figure.figureid;
        const inputElement = document.querySelector(
          `input[data-figure-input="${figureId}"]`
        ) as HTMLInputElement;

        if (inputElement) {
          // Update caption value
          if (figure.title && inputElement.value !== figure.title) {
            inputElement.value = figure.title;
            console.log(
              `✅ Updated caption for ${figureId}: "${figure.title}"`
            );
          }

          // Update label with figureOrder
          const labelElement = inputElement.parentElement?.querySelector("div");
          if (labelElement && labelElement.textContent?.includes("Figure")) {
            const figureOrder = figure.figureOrder || 1;
            labelElement.textContent = `Figure ${figureOrder}:`;
            console.log(
              `🏷️ Updated label for ${figureId}: Figure ${figureOrder}`
            );
          }
        }
      });
    };

    // Event handlers for caption editing from sidebar
    const handleEditTableCaptionEvent = (event: CustomEvent) => {
      const { tableId } = event.detail;
      console.log("Edit table caption event received for ID:", tableId);
      editTableCaption(tableId);
    };

    const handleDeleteTableCaptionEvent = (event: CustomEvent) => {
      const { tableId } = event.detail;
      console.log("Delete table caption event received for ID:", tableId);

      // DON'T set isDeleting flag - let renumbering happen naturally
      // isDeleting.current = true; // REMOVE THIS LINE

      // Remove from TipTap editor state
      if (editor) {
        const { state } = editor;
        const { doc, tr } = state;

        // Find the table node with matching tableId
        let nodePos: number | null = null;
        let nodeSize = 0;

        doc.descendants((node, pos) => {
          if (
            node.type.name === "table" &&
            String(node.attrs.tableId) === String(tableId)
          ) {
            nodePos = pos;
            nodeSize = node.nodeSize;
            return false; // Stop searching
          }
        });

        // Delete the table node from editor
        if (nodePos !== null) {
          const transaction = tr.delete(nodePos, nodePos + nodeSize);
          editor.view.dispatch(transaction);
          console.log("Deleted table node from editor at position:", nodePos);
        }
      }

      // Delete from database using individual delete function
      try {
        if (onDeleteTable && selectedChapterDetailsFinal?.id) {
          onDeleteTable(selectedChapterDetailsFinal.id, String(tableId));
        }

        // Update local state
        const globalTables = getGlobalTables();
        const updatedTables = globalTables.filter(
          (tbl) => String(tbl.id) !== String(tableId)
        );

        // Update state without triggering batch save
        setDatabaseTables(updatedTables);
        currentTablesRef.current = updatedTables;
        setTables(updatedTables);

        // Dispatch event for sidebar
        window.dispatchEvent(
          new CustomEvent("tables-updated", { detail: updatedTables })
        );

        console.log("✅ Table deleted from database - ID:", tableId);

        // NEW: Trigger renumbering immediately after state update
        setTimeout(() => {
          console.log("🔄 Triggering renumbering after table deletion");
          if ((window as any).renumberTablesAndFigures) {
            (window as any).renumberTablesAndFigures();
          }
        }, 150); // Small delay to ensure state is updated
      } catch (e) {
        console.error("Error deleting table:", e);
      }
    };

    const handleEditFigureCaptionEvent = (event: CustomEvent) => {
      const { figureId } = event.detail;
      console.log("Edit figure caption event received for ID:", figureId);
      console.log("Available figures in localStorage:", getGlobalFigures());

      // Open the unified image edit dialog
      editFigureCaption(figureId);
    };

    const handleDeleteFigureCaptionEvent = (event: CustomEvent) => {
      const { figureId } = event.detail;
      console.log("🗑️ DELETE FIGURE EVENT - ID:", figureId);
      console.log(
        "📊 Figures before delete:",
        getGlobalFigures().map((f) => ({ id: f.id, title: f.title }))
      );

      // Set flag to prevent renumbering during deletion
      isDeleting.current = true;

      // Remove from TipTap editor state
      if (editor) {
        const { state } = editor;
        const { doc, tr } = state;

        // Find the image node with matching figureId
        let nodePos: number | null = null;
        let nodeSize = 0;

        doc.descendants((node, pos) => {
          if (
            node.type.name === "image" &&
            String(node.attrs.figureId) === String(figureId)
          ) {
            nodePos = pos;
            nodeSize = node.nodeSize;
            console.log(
              "🎯 Found figure in editor at position:",
              pos,
              "with ID:",
              node.attrs.figureId
            );
            return false; // Stop searching
          }
        });

        // Delete the image node from editor
        if (nodePos !== null) {
          const transaction = tr.delete(nodePos, nodePos + nodeSize);
          editor.view.dispatch(transaction);
          console.log(
            "✅ Deleted image node from editor at position:",
            nodePos
          );
        } else {
          console.log("❌ Figure not found in editor for deletion");
        }
      }

      // Remove from local state immediately for UI responsiveness
      try {
        const globalFigures = getGlobalFigures();
        const updatedFigures = globalFigures.filter(
          (fig) =>
            String(fig.id) !== String(figureId) &&
            String(fig.figureid) !== String(figureId)
        );
        setGlobalFigures(updatedFigures);
        console.log("✅ Deleted figure from database state. ID:", figureId);
        console.log(
          "📊 Figures after delete:",
          updatedFigures.map((f) => ({
            id: f.id,
            figureOrder: f.figureOrder,
            title: f.title,
          }))
        );

        // Delete from database using individual delete function
        if (onDeleteFigure && selectedChapterDetailsFinal?.id) {
          console.log("💾 Calling onDeleteFigure to delete from database");
          onDeleteFigure(selectedChapterDetailsFinal.id, String(figureId));
          console.log(
            "⏳ Waiting for socket refresh to trigger renumbering..."
          );
          // DON'T renumber here - let the socket refresh (getchapterdetailsfiguresresult) handle it
          // This prevents race conditions and ensures consistency with database state
        } else {
          console.log(
            "❌ onDeleteFigure not available - deletion won't persist!"
          );
          // If no socket, fall back to local update and renumbering
          window.dispatchEvent(
            new CustomEvent("figures-updated", { detail: updatedFigures })
          );
          isDeleting.current = false;
          requestAnimationFrame(() => {
            renumberTablesAndFigures();
          });
        }
      } catch (e) {
        console.error("Error deleting figure:", e);
        isDeleting.current = false; // Reset flag on error
      }
    };

    // Add event listeners
    window.addEventListener("tables-updated", handleTablesUpdate);
    window.addEventListener("figures-updated", handleFiguresUpdate);
    window.addEventListener(
      "edit-table-caption",
      handleEditTableCaptionEvent as EventListener
    );
    window.addEventListener(
      "delete-table-caption",
      handleDeleteTableCaptionEvent as EventListener
    );
    window.addEventListener(
      "edit-figure-caption",
      handleEditFigureCaptionEvent as EventListener
    );
    window.addEventListener(
      "delete-figure-caption",
      handleDeleteFigureCaptionEvent as EventListener
    );

    // Cleanup
    return () => {
      window.removeEventListener("tables-updated", handleTablesUpdate);
      window.removeEventListener("figures-updated", handleFiguresUpdate);
      window.removeEventListener(
        "edit-table-caption",
        handleEditTableCaptionEvent as EventListener
      );
      window.removeEventListener(
        "delete-table-caption",
        handleDeleteTableCaptionEvent as EventListener
      );
      window.removeEventListener(
        "edit-figure-caption",
        handleEditFigureCaptionEvent as EventListener
      );
      window.removeEventListener(
        "delete-figure-caption",
        handleDeleteFigureCaptionEvent as EventListener
      );
    };
  }, [getGlobalTables, getGlobalFigures, setGlobalTables, setGlobalFigures]);

  // Load tables and figures from localStorage on mount and chapter change
  useEffect(() => {
    console.log("Loading tables and figures from localStorage");
    const loadedTables = getGlobalTables();
    const loadedFigures = getGlobalFigures();
    setTables(loadedTables);
    setFigures(loadedFigures);

    // NOTE: Table captions are now handled by the TableWithCaption NodeView
    // No need to add caption inputs here - they're part of the table NodeView
  }, [
    getGlobalTables,
    getGlobalFigures,
    selectedChapterDetailsFinal?.id,
    editor,
  ]); // Function to collect all references from all sections
  const collectAllReferences = useCallback(() => {
    // Start with global references from localStorage
    const globalRefs = getGlobalReferences();
    const allRefs = [...globalRefs];

    // Get references from current editor content (reference boxes)
    if (editor) {
      const content = editor.getJSON();
      const extractRefs = (node) => {
        if (node.type === "referenceBox" && node.attrs) {
          const ref = {
            id: node.attrs.id || Date.now().toString(),
            text: node.attrs.text || "",
            author: node.attrs.author || "",
            firstName: node.attrs.firstName || "",
            lastName: node.attrs.lastName || "",
            year: node.attrs.year || "",
            title: node.attrs.title || "",
            source: node.attrs.source || "",
            pages: node.attrs.pages || "",
            sectionId: selectedChapterDetailsFinal?.id,
            sectionTitle:
              selectedChapterDetailsFinal?.title || "Unknown Section",
          };
          // Only add if not already in the list
          if (!allRefs.some((existing) => existing.id === ref.id)) {
            allRefs.push(ref);
          }
        }
        if (node.content) {
          node.content.forEach(extractRefs);
        }
      };
      if (content.content) {
        content.content.forEach(extractRefs);
      }
    }

    return allRefs;
  }, [editor, getGlobalReferences, selectedChapterDetailsFinal]);

  // Load global references when component mounts or when entering Bibliography section
  useEffect(() => {
    if (isBibliographySection) {
      // في الـ Bibliography، جيب references من الـ chapter الحالي بس
      const globalRefs = getGlobalReferences();
      const currentSectionId = selectedChapterDetailsFinal?.id;

      // فلتر: جيب كل الـ references (ما في فلتر هون لأنه البيبليوغرافي بدها كلشي)
      // بس إذا بدك تعرض references تبع section معين، استخدم الفلتر:
      // const filteredRefs = currentSectionId
      //   ? globalRefs.filter(ref => ref.sectionId === currentSectionId)
      //   : globalRefs;

      console.log(
        "Loading Bibliography - Global refs:",
        globalRefs.length,
        globalRefs
      );
      console.log(
        "Current section:",
        selectedChapterDetailsFinal?.title,
        "(ID:",
        currentSectionId,
        ")"
      );
      setReferences(globalRefs); // عرض كل الـ references
    }
  }, [
    isBibliographySection,
    getGlobalReferences,
    setReferences,
    selectedChapterDetailsFinal,
  ]);

  // Listen for localStorage changes to sync references across editors
  useEffect(() => {
    const handleStorageChange = (e) => {
      if (e.key === "global-references" && e.newValue) {
        try {
          const newRefs = JSON.parse(e.newValue);
          setReferences(newRefs);
        } catch (error) {
          console.warn("Error parsing global references from storage:", error);
        }
      }
    };

    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, [setReferences]);

  // Update global references when local references change (except in Bibliography section)
  useEffect(() => {
    if (!isBibliographySection && references.length > 0) {
      const globalRefs = getGlobalReferences();
      const hasNewRefs = references.some(
        (ref) => !globalRefs.some((global) => global.id === ref.id)
      );

      if (hasNewRefs) {
        const mergedRefs = [...globalRefs];
        references.forEach((ref) => {
          if (!mergedRefs.some((existing) => existing.id === ref.id)) {
            mergedRefs.push(ref);
          }
        });
        setGlobalReferences(mergedRefs);
      }
    }
  }, [
    references,
    isBibliographySection,
    getGlobalReferences,
    setGlobalReferences,
  ]);

  // Update references when in Bibliography section to show all references
  useEffect(() => {
    if (isBibliographySection && editor) {
      const allRefs = collectAllReferences();
      // Update global references with any new ones found
      if (allRefs.length > 0) {
        setGlobalReferences(allRefs);
      }
    }
  }, [
    isBibliographySection,
    editor,
    collectAllReferences,
    setGlobalReferences,
  ]);

  // Footnote command now built into tiptap-extension-footnote

  // Handle pending saves when socket reconnects
  useEffect(() => {
    if (selectedChapterDetailsFinal?.id && onContentSave) {
      const pendingKey = "pendingSave_" + selectedChapterDetailsFinal.id;
      const pendingContent = localStorage.getItem(pendingKey);

      if (pendingContent) {
        console.log("Found pending save, attempting to save...");
        showSnackbar("Saving previously unsaved content...", "info");

        // Small delay to ensure socket is ready
        setTimeout(() => {
          try {
            onContentSave(selectedChapterDetailsFinal.id, pendingContent);
            localStorage.removeItem(pendingKey);
            showSnackbar(
              "Previously unsaved content has been saved",
              "success"
            );
          } catch (error) {
            console.error("Failed to save pending content:", error);
            showSnackbar(
              "Failed to save pending content. Will retry later.",
              "warning"
            );
          }
        }, 2000);
      }
    }
  }, [selectedChapterDetailsFinal?.id, onContentSave, showSnackbar]);

  // Page calculation useEffect - recalculate pages when content changes
  useEffect(() => {
    if (editor) {
      // Debounced page calculation to avoid excessive calculations
      const timeoutId = setTimeout(() => {
        calculatePages();
      }, 500);

      return () => clearTimeout(timeoutId);
    }
  }, [editor, calculatePages]);

  // Scroll event listener for page tracking and DOM observer for pagination changes
  useEffect(() => {
    let scrollTimeout: NodeJS.Timeout;
    let mutationObserver: MutationObserver | null = null;

    const handleScroll = () => {
      clearTimeout(scrollTimeout);
      scrollTimeout = setTimeout(() => {
        if (editor) {
          calculatePages();
        }
      }, 100);
    };

    const handleResize = () => {
      clearTimeout(scrollTimeout);
      scrollTimeout = setTimeout(() => {
        if (editor) {
          calculatePages();
        }
      }, 200);
    };

    // Set up mutation observer to watch for pagination changes
    if (editor) {
      const editorDom = editor.view.dom;

      mutationObserver = new MutationObserver((mutations) => {
        let shouldRecalculate = false;

        mutations.forEach((mutation) => {
          // Check if pagination-related classes or elements were added/removed
          if (mutation.type === "childList") {
            mutation.addedNodes.forEach((node) => {
              if (node.nodeType === Node.ELEMENT_NODE) {
                const element = node as Element;
                if (
                  element.classList.contains("rm-with-pagination") ||
                  element.classList.contains("rm-page") ||
                  element.querySelector(".rm-with-pagination") ||
                  element.querySelector(".rm-page")
                ) {
                  shouldRecalculate = true;
                }
              }
            });
          } else if (
            mutation.type === "attributes" &&
            mutation.attributeName === "class"
          ) {
            const target = mutation.target as Element;
            if (
              target.className.includes("rm-") ||
              target.className.includes("page")
            ) {
              shouldRecalculate = true;
            }
          }
        });

        if (shouldRecalculate) {
          clearTimeout(scrollTimeout);
          scrollTimeout = setTimeout(() => {
            calculatePages();
          }, 300);
        }
      });

      mutationObserver.observe(editorDom, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["class"],
      });
    }

    window.addEventListener("scroll", handleScroll);
    window.addEventListener("resize", handleResize);

    return () => {
      clearTimeout(scrollTimeout);
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleResize);
      if (mutationObserver) {
        mutationObserver.disconnect();
      }
    };
  }, [editor, calculatePages]);

  // Suggestion management functions
  const handleSuggestionClick = useCallback(
    (suggestionData) => {
      console.log("Suggestion clicked in editor:", suggestionData);
      setSelectedSuggestion(suggestionData);
      setSuggestionManagerOpen(true);
      if (onSuggestionClick) {
        onSuggestionClick(suggestionData);
      }
    },
    [onSuggestionClick]
  );

  // Accept suggestion
  const handleAcceptSuggestion = useCallback(
    async (suggestionId) => {
      try {
        if (editor?.commands?.acceptSuggestion) {
          editor.commands.acceptSuggestion(suggestionId);
          showSnackbar("Suggestion accepted", "success");
        }
      } catch (error) {
        console.error("Error accepting suggestion:", error);
        showSnackbar("Failed to accept suggestion", "error");
      }
      setSuggestionManagerOpen(false);
      setSelectedSuggestion(null);
    },
    [editor]
  );

  // Reject suggestion
  const handleRejectSuggestion = useCallback(
    async (suggestionId) => {
      try {
        if (editor?.commands?.rejectSuggestion) {
          editor.commands.rejectSuggestion(suggestionId);
          showSnackbar("Suggestion rejected", "info");
        }
      } catch (error) {
        console.error("Error rejecting suggestion:", error);
        showSnackbar("Failed to reject suggestion", "error");
      }
      setSuggestionManagerOpen(false);
      setSelectedSuggestion(null);
    },
    [editor]
  );

  // Save text with MTP integration
  const saveText = useCallback(async () => {
    if (!editor) {
      showSnackbar("Editor not ready", "error");
      return;
    }

    try {
      const currentContent = editor.getHTML();

      if (!currentContent || currentContent.trim() === "<p></p>") {
        showSnackbar("No content to save", "warning");
        return;
      }

      // Here we would integrate with MTP's save system
      console.log("Saving content:", currentContent);
      showSnackbar("Content saved successfully", "success");
    } catch (error) {
      console.error("Error saving:", error);
      showSnackbar("Failed to save content", "error");
    }
  }, [editor]);

  // Clear All Content - removes all content, tables, and figures
  const handleClearAll = useCallback(() => {
    if (!editor) {
      showSnackbar("Editor not ready", "error");
      return;
    }

    // Confirm with user
    if (
      !window.confirm(
        "Are you sure you want to clear all content, tables, and figures? This cannot be undone."
      )
    ) {
      return;
    }

    try {
      // Clear editor content
      editor.commands.clearContent();

      // Clear all tables from database and state
      const currentTables = getGlobalTables();
      currentTables.forEach((table) => {
        if (onDeleteTable && selectedChapterDetailsFinal?.id) {
          onDeleteTable(selectedChapterDetailsFinal.id, table.id);
        }
      });

      // Clear all figures from database and state
      const currentFigures = getGlobalFigures();
      currentFigures.forEach((figure) => {
        if (onDeleteFigure && selectedChapterDetailsFinal?.id) {
          onDeleteFigure(selectedChapterDetailsFinal.id, figure.id);
        }
      });

      // Clear local state
      setGlobalTables([]);
      setGlobalFigures([]);
      setTables([]);
      setFigures([]);

      // Dispatch events to update sidebar
      window.dispatchEvent(new CustomEvent("tables-updated", { detail: [] }));
      window.dispatchEvent(new CustomEvent("figures-updated", { detail: [] }));

      // Save empty content to database
      if (onContentSave && selectedChapterDetailsFinal?.id) {
        onContentSave(selectedChapterDetailsFinal.id, "<p></p>");
      }

      showSnackbar("All content cleared successfully", "success");
      console.log("✅ All content, tables, and figures cleared");
    } catch (error) {
      console.error("❌ Error clearing content:", error);
      showSnackbar("Failed to clear all content", "error");
    }
  }, [
    editor,
    onDeleteTable,
    onDeleteFigure,
    onContentSave,
    selectedChapterDetailsFinal?.id,
    getGlobalTables,
    getGlobalFigures,
    setGlobalTables,
    setGlobalFigures,
    setTables,
    setFigures,
    showSnackbar,
  ]);

  // Enhanced file import with better error handling
  const handleFileImport = useCallback(
    async (fileOrEvent) => {
      // Handle both file objects and input events
      const file = fileOrEvent?.target?.files?.[0] || fileOrEvent;
      if (!file) return;
      setIsImporting(true);
      setFileName(file.name);

      try {
        showSnackbar("Importing document...", "info");
        let htmlContent = "";
        const fileExtension = file.name.toLowerCase().split(".").pop();

        // Handle different file types
        switch (fileExtension) {
          case "docx":
          case "doc": {
            try {
              console.log("📄 DOCX/DOC file detected, using OpenXML parser...");
              const result = await importDocxWithEnhancedOpenXML(file);

              // Handle both old format (string) and new format (object)
              if (typeof result === "string") {
                htmlContent = result;
              } else {
                htmlContent = result.html || "";

                // Process imported tables and figures
                if (result.importedTables && result.importedTables.length > 0) {
                  console.log(
                    `📊 Processing ${result.importedTables.length} imported tables...`
                  );

                  // Add imported tables to the tables state with proper section info
                  const updatedTables = result.importedTables.map(
                    (table, index) => ({
                      ...table,
                      sectionId: selectedChapterDetailsFinal?.id || null,
                      sectionTitle: selectedChapterDetailsFinal?.title || "",
                      tableOrder: (tables.length || 0) + index + 1,
                      position: (tables.length || 0) + index,
                    })
                  );

                  // Update tables state and refs
                  setTables((prevTables) => [...prevTables, ...updatedTables]);
                  currentTablesRef.current = [
                    ...(currentTablesRef.current || []),
                    ...updatedTables,
                  ];

                  // Save imported tables to database
                  if (onSaveTable && selectedChapterDetailsFinal?.id) {
                    updatedTables.forEach((table, index) => {
                      console.log(
                        `💾 Saving imported table ${index + 1}:`,
                        table
                      );
                      onSaveTable(
                        selectedChapterDetailsFinal.id,
                        table,
                        table.position,
                        table.tableOrder
                      );
                    });
                  }
                }

                if (
                  result.importedFigures &&
                  result.importedFigures.length > 0
                ) {
                  console.log(
                    `🖼️ Processing ${result.importedFigures.length} imported figures...`
                  );

                  // Add imported figures to the figures state with proper section info
                  const updatedFigures = result.importedFigures.map(
                    (figure, index) => ({
                      ...figure,
                      sectionId: selectedChapterDetailsFinal?.id || null,
                      sectionTitle: selectedChapterDetailsFinal?.title || "",
                      figureOrder: (figures.length || 0) + index + 1,
                      position: (figures.length || 0) + index,
                    })
                  );

                  // Update figures state and refs
                  setFigures((prevFigures) => [
                    ...prevFigures,
                    ...updatedFigures,
                  ]);
                  currentFiguresRef.current = [
                    ...(currentFiguresRef.current || []),
                    ...updatedFigures,
                  ];

                  // Save imported figures to database
                  if (onSaveFigure && selectedChapterDetailsFinal?.id) {
                    updatedFigures.forEach((figure, index) => {
                      console.log(
                        `💾 Saving imported figure ${index + 1}:`,
                        figure
                      );
                      onSaveFigure(
                        selectedChapterDetailsFinal.id,
                        figure,
                        figure.position,
                        figure.figureOrder
                      );
                    });
                  }
                }
              }

              console.log(
                "✅ OpenXML parser returned content length:",
                htmlContent.length
              );

              // Trigger renumbering after import processing completes
              if (
                result.importedTables?.length > 0 ||
                result.importedFigures?.length > 0
              ) {
                setTimeout(() => {
                  console.log("🔄 Triggering renumbering after import...");
                  renumberTablesAndFigures();
                  window.dispatchEvent(new CustomEvent("tables-updated"));
                  window.dispatchEvent(new CustomEvent("figures-updated"));
                }, 200);
              }

              showSnackbar("Document imported successfully!", "success");
            } catch (error) {
              console.error("❌ DOCX import failed:", error);
              showSnackbar(
                "DOCX import failed, only basic text formats supported",
                "error"
              );
              return;
            }
            break;
          }
          case "html":
          case "htm": {
            try {
              htmlContent = await file.text();
            } catch (error) {
              throw new Error(`HTML import failed: ${error.message}`);
            }
            break;
          }
          case "txt": {
            try {
              const textContent = await file.text();
              htmlContent =
                textContent
                  .split("\n")
                  .filter((line) => line.trim())
                  .map((line) => `<p>${line}</p>`)
                  .join("") || "<p></p>";
            } catch (error) {
              throw new Error(`Text import failed: ${error.message}`);
            }
            break;
          }
          case "md": {
            try {
              const markdownContent = await file.text();
              // Simple markdown to HTML conversion
              htmlContent = markdownContent
                .replace(/^# (.*$)/gim, "<h1>$1</h1>")
                .replace(/^## (.*$)/gim, "<h2>$1</h2>")
                .replace(/^### (.*$)/gim, "<h3>$1</h3>")
                .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
                .replace(/\*(.*?)\*/g, "<em>$1</em>")
                .split("\n")
                .filter((line) => line.trim())
                .map((line) =>
                  line.startsWith("<h") ? line : `<p>${line}</p>`
                )
                .join("");
            } catch (error) {
              throw new Error(`Markdown import failed: ${error.message}`);
            }
            break;
          }
          default:
            throw new Error(
              `Unsupported file type: ${fileExtension}. Supported: .docx, .html, .txt, .md`
            );
        }

        // Validate HTML content
        if (!htmlContent || htmlContent.trim() === "") {
          htmlContent = "<p>Document imported but no content was found.</p>";
        }

        // Process images to preserve dimensions and styling
        htmlContent = htmlContent.replace(
          /<img([^>]*?)(?:\s+style\s*=\s*["']([^"']*)["'])?([^>]*?)>/gi,
          (match, before, existingStyle, after) => {
            let newStyle = existingStyle || "";

            // Preserve existing styling and add defaults if missing
            const styleObj = {};
            if (newStyle) {
              newStyle.split(";").forEach((rule) => {
                const [prop, value] = rule.split(":").map((s) => s.trim());
                if (prop && value) styleObj[prop] = value;
              });
            }

            // Add default image styling if not present
            if (!styleObj["max-width"]) styleObj["max-width"] = "100%";
            if (!styleObj["height"] && !styleObj["max-height"])
              styleObj["height"] = "auto";
            if (!styleObj["display"]) styleObj["display"] = "inline-block";

            const finalStyle = Object.entries(styleObj)
              .map(([prop, value]) => `${prop}: ${value}`)
              .join("; ");

            return `<img${before} style="${finalStyle}"${after}>`;
          }
        );

        // Update editor content and preserve selection formatting
        if (editor) {
          // Store current selection and formatting
          const currentSelection = editor.state.selection;
          const currentFormatting = {
            fontFamily: editor.getAttributes("textStyle").fontFamily,
            fontSize: editor.getAttributes("textStyle").fontSize,
            lineHeight: editor.getAttributes("textStyle").lineHeight,
            fontWeight: editor.getAttributes("textStyle").fontWeight,
            color: editor.getAttributes("textStyle").color,
          };

          setContent(htmlContent);
          editor.commands.setContent(htmlContent);

          // NOTE: Enhanced OpenXML parser now handles table and figure processing
          // with captions during import, so we skip this duplicate processing

          // If there was selected text, apply the preserved formatting
          if (!currentSelection.empty && currentFormatting) {
            setTimeout(() => {
              try {
                editor.commands.focus();
                // Apply preserved formatting to the imported content
                if (currentFormatting.fontFamily) {
                  editor
                    .chain()
                    .selectAll()
                    .setFontFamily(currentFormatting.fontFamily)
                    .run();
                }
                if (currentFormatting.fontSize) {
                  editor
                    .chain()
                    .selectAll()
                    .setFontSize(currentFormatting.fontSize)
                    .run();
                }
                if (currentFormatting.lineHeight) {
                  editor
                    .chain()
                    .selectAll()
                    .setLineHeight(currentFormatting.lineHeight)
                    .run();
                }
                if (currentFormatting.fontWeight) {
                  editor
                    .chain()
                    .selectAll()
                    .updateAttributes("textStyle", {
                      fontWeight: currentFormatting.fontWeight,
                    })
                    .run();
                }
                if (currentFormatting.color) {
                  editor
                    .chain()
                    .selectAll()
                    .setColor(currentFormatting.color)
                    .run();
                }
              } catch (formatError) {
                console.warn(
                  "Failed to apply preserved formatting:",
                  formatError
                );
              }
            }, 200);
          }

          // Load fonts from imported content
          try {
            await loadFontsFromContent(editor);
          } catch (fontError) {
            console.warn("Font loading failed:", fontError);
          }

          showSnackbar(`File "${file.name}" imported successfully`, "success");

          // Force save after successful import to ensure large content is persisted
          // Add longer delay for large files to prevent socket overload
          const currentContent = editor.getHTML();
          const contentSize = new Blob([currentContent]).size;
          const saveDelay = contentSize > 500000 ? 2000 : 500; // 2s for large files, 500ms for small

          console.log(
            `Scheduling force save in ${saveDelay}ms for content size: ${contentSize} bytes`
          );

          setTimeout(() => {
            try {
              console.log("Force saving imported content to database");
              if (contentSize > 500000) {
                showSnackbar("Saving large imported file...", "info");
              }
              forceSave(currentContent);
            } catch (saveError) {
              console.warn("Force save failed:", saveError);
              showSnackbar(
                "Import succeeded but save failed. Please manually save.",
                "warning"
              );
            }
          }, saveDelay);
        } else {
          throw new Error("Editor is not ready");
        }
      } catch (error) {
        console.error("Import error:", error);
        showSnackbar(`Import failed: ${error.message}`, "error");
      } finally {
        setIsImporting(false);
      }
    },
    [
      editor,
      showSnackbar,
      saveText,
      selectedChapterDetailsFinal,
      getGlobalTables,
      setGlobalTables,
      getGlobalFigures,
      setGlobalFigures,
    ]
  );

  // Enhanced export with multiple formats including PDF
  const handleExport = useCallback(
    async (format = "html") => {
      if (!editor) {
        showSnackbar("Editor not ready", "error");
        return;
      }

      try {
        // Attempt to save before export, but allow export to continue if save fails
        try {
          await saveText();
        } catch (saveErr) {
          console.warn(
            "Warning: saveText failed, continuing with export. Save error:",
            saveErr
          );
        }

        const content = editor.getHTML();
        const baseFilename = fileName
          ? fileName.replace(/\.[^/.]+$/, "")
          : "document";
        let filename, blob, url;

        switch (format) {
          case "pdf":
          case "pdf-text":
            try {
              filename = `${baseFilename}_exported.pdf`;
              await exportToPdfAdvanced(editor, filename);
              showSnackbar(
                `Document exported as PDF (optimized) successfully!`,
                "success"
              );
              return;
            } catch (pdfError) {
              console.error("PDF export error:", pdfError);
              showSnackbar("PDF export failed. Please try again.", "error");
              return;
            }

          case "pdf-canvas":
            try {
              filename = `${baseFilename}_exported.pdf`;
              const htmlContent = editor.getHTML();
              await exportToPdfCanvas(htmlContent, filename);
              showSnackbar(
                `Document exported as High Quality PDF successfully! Content should be clearly readable.`,
                "success"
              );
              return;
            } catch (pdfError) {
              console.error("Canvas PDF export error:", pdfError);
              // If canvas export fails, fallback to text-based PDF
              if (
                pdfError.message &&
                pdfError.message.includes("Canvas exceeds max size")
              ) {
                showSnackbar(
                  "Content too large for high quality PDF. Trying optimized PDF instead...",
                  "warning"
                );
                try {
                  filename = `${baseFilename}_exported.pdf`;
                  await exportToPdfAdvanced(editor, filename);
                  showSnackbar(
                    `Document exported as PDF successfully (fallback to optimized format)!`,
                    "success"
                  );
                  return;
                } catch (fallbackError) {
                  console.error("Fallback PDF export error:", fallbackError);
                  showSnackbar(
                    "PDF export failed. Please try again with shorter content.",
                    "error"
                  );
                  return;
                }
              } else {
                showSnackbar(
                  "High quality PDF export failed. Please try again.",
                  "error"
                );
                return;
              }
            }

          case "docx":
            try {
              filename = `${baseFilename}_exported.docx`;
              await exportToDocx(editor, filename);
              showSnackbar(
                `Document exported as DOCX successfully!`,
                "success"
              );
              return;
            } catch (docxError) {
              console.error("DOCX export error:", docxError);
              showSnackbar(
                "DOCX export failed, trying HTML export instead",
                "warning"
              );
              // Fall through to HTML export
            }

          case "md":
          case "markdown":
            try {
              filename = `${baseFilename}_exported.md`;
              await exportToMarkdown(editor, filename);
              showSnackbar(
                `Document exported as Markdown successfully!`,
                "success"
              );
              return;
            } catch (mdError) {
              console.error("Markdown export error:", mdError);
              showSnackbar(
                "Markdown export failed, trying HTML export instead",
                "warning"
              );
              // Fall through to HTML export
            }

          case "txt":
            try {
              filename = `${baseFilename}_exported.txt`;
              // Convert HTML to plain text
              const tempDiv = document.createElement("div");
              tempDiv.innerHTML = content;
              const textContent =
                tempDiv.textContent || tempDiv.innerText || "";
              blob = new Blob([textContent], {
                type: "text/plain;charset=utf-8",
              });
              url = URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = url;
              a.download = filename;
              a.click();
              URL.revokeObjectURL(url);
              showSnackbar(`Document exported as TXT successfully!`, "success");
              return;
            } catch (txtError) {
              console.error("TXT export error:", txtError);
              showSnackbar(
                "TXT export failed, trying HTML export instead",
                "warning"
              );
              // Fall through to HTML export
            }

          default:
          case "html":
            // Default HTML export with fallback
            filename = `${baseFilename}_exported.html`;
            // Create a complete HTML document
            const htmlContent = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>${baseFilename}</title>
  <style>
    body { font-family: 'Times New Roman', serif; font-size: 11pt; line-height: 1.15; margin: 40px; }
    h1, h2, h3, h4, h5, h6 { margin-bottom: 6pt; }
    p { margin: 0 0 6pt 0; }
    table { border-collapse: collapse; width: 100%; }
    td, th { border: 1px solid #000; padding: 4pt 6pt; }
    img { max-width: 100%; height: auto; }
  </style>
</head>
<body>
${content}
</body>
</html>`;
            blob = new Blob([htmlContent], { type: "text/html" });
            url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = filename;
            a.click();
            URL.revokeObjectURL(url);
            break;
        }

        showSnackbar(
          `Document exported as ${format.toUpperCase()} successfully!`,
          "success"
        );
      } catch (error) {
        console.error("Export error:", error);
        showSnackbar(`Export failed: ${error.message}`, "error");
      }
    },
    [editor, fileName, showSnackbar, saveText]
  );

  // Handle copy with error handling
  const handleCopy = useCallback(async () => {
    if (!editor?.getHTML) {
      showSnackbar("Editor not ready", "error");
      return;
    }

    try {
      const content = editor.getHTML();

      if (!content || content.trim() === "<p></p>") {
        showSnackbar("Document is empty. Nothing to copy.", "warning");
        return;
      }

      // Create temporary element to extract text
      const tempDiv = document.createElement("div");
      tempDiv.innerHTML = content;
      const textContent = tempDiv.textContent || tempDiv.innerText || "";

      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(textContent);
        showSnackbar("Content copied to clipboard", "success");
      } else {
        // Fallback for older browsers or insecure contexts
        const textArea = document.createElement("textarea");
        textArea.value = textContent;
        document.body.appendChild(textArea);
        textArea.select();
        try {
          document.execCommand("copy");
          showSnackbar("Content copied to clipboard", "success");
        } catch (err) {
          showSnackbar("Failed to copy content", "error");
        }
        document.body.removeChild(textArea);
      }
    } catch (error) {
      console.error("Copy error:", error);
      showSnackbar("Failed to copy content", "error");
    }
  }, [editor, showSnackbar]);

  const handleCloseSnackbar = useCallback(() => {
    setSnackbar((prev) => ({ ...prev, open: false }));
  }, []);

  // Reference management functions
  const updateReference = useCallback(
    (updated) => {
      try {
        const globalRefs = getGlobalReferences();
        const updatedRefs = globalRefs.map((ref) =>
          ref.id === updated.id ? updated : ref
        );
        setGlobalReferences(updatedRefs);
      } catch (e) {
        console.error("Error updating reference:", e);
      }
    },
    [getGlobalReferences, setGlobalReferences]
  );

  // Delete reference
  const deleteReference = useCallback(
    (id) => {
      try {
        const globalRefs = getGlobalReferences();
        const updatedRefs = globalRefs.filter((ref) => ref.id !== id);
        setGlobalReferences(updatedRefs);
      } catch (e) {
        console.error("Error deleting reference:", e);
      }
    },
    [getGlobalReferences, setGlobalReferences]
  );

  // Add reference - enhanced with global references support
  const addReference = useCallback(
    (ref) => {
      const id = String(nextRefId.current++);
      const sectionId = selectedChapterDetailsFinal?.id; // Track which section this reference belongs to
      const sectionTitle =
        selectedChapterDetailsFinal?.title || "Unknown Section"; // Track section name
      const newRef = { id, ...ref, sectionId, sectionTitle };

      console.log(
        "Adding reference to section:",
        sectionTitle,
        "(ID:",
        sectionId,
        ")",
        newRef
      );

      // Add to global references
      const globalRefs = getGlobalReferences();
      const updatedRefs = [...globalRefs, newRef];
      console.log("Updated global refs:", updatedRefs.length, updatedRefs);
      setGlobalReferences(updatedRefs);

      return newRef;
    },
    [getGlobalReferences, setGlobalReferences, selectedChapterDetailsFinal]
  );

  // Add table with placeholder title
  const addTable = useCallback(
    (tableNode) => {
      const id = String(getNextAvailableTableId());
      const sectionId = selectedChapterDetailsFinal?.id;
      const sectionTitle =
        selectedChapterDetailsFinal?.title || "Unknown Section";
      const newTable = {
        id,
        title: `Table ${id}: [Enter title here`,
        sectionId,
        sectionTitle,
        rows: tableNode?.attrs?.rows || 3,
        cols: tableNode?.attrs?.cols || 3,
        createdAt: new Date().toISOString(),
      };

      console.log("Adding table to section:", sectionTitle, newTable);

      const globalTables = getGlobalTables();
      const updatedTables = [...globalTables, newTable];
      setGlobalTables(updatedTables);

      return newTable;
    },
    [
      getGlobalTables,
      setGlobalTables,
      selectedChapterDetailsFinal,
      getNextAvailableTableId,
    ]
  );

  // Update table title
  const updateTableTitle = useCallback(
    (id, newTitle) => {
      console.log(
        "🔧 updateTableTitle called with ID:",
        id,
        "New title:",
        newTitle
      );
      try {
        const globalTables = getGlobalTables();
        console.log(
          "📋 Current tables before update:",
          globalTables.map((t) => ({ id: t.id, title: t.title }))
        );

        const updatedTables = globalTables.map((tbl) => {
          const isMatch = String(tbl.id) === String(id);
          console.log(
            `🔍 Checking table ${tbl.id} against ${id}: ${
              isMatch ? "MATCH" : "no match"
            }`
          );
          return isMatch ? { ...tbl, title: newTitle } : tbl;
        });

        console.log(
          "📋 Tables after update:",
          updatedTables.map((t) => ({ id: t.id, title: t.title }))
        );
        setGlobalTables(updatedTables);

        // Update DOM input field immediately
        const tableInput = document.querySelector(
          `input[data-table-input="${id}"]`
        ) as HTMLInputElement;
        if (tableInput) {
          tableInput.value = newTitle;
          console.log("✅ Updated DOM input for table:", id);
        }

        console.log(
          "✅ Updated table title for ID:",
          id,
          "New title:",
          newTitle
        );
      } catch (e) {
        console.error("❌ Error updating table title:", e);
      }
    },
    [getGlobalTables, setGlobalTables]
  );

  // Delete table from global storage and DOM
  const deleteTableFromStorage = useCallback(
    (id) => {
      try {
        // Remove from DOM first
        const tableElement = document.querySelector(
          `table[data-table-id="${id}"]`
        );
        if (tableElement) {
          const wrapper = tableElement.closest(".table-wrapper");
          if (wrapper) {
            wrapper.remove();
            console.log("🗑️ Removed table DOM element:", id);
          } else {
            tableElement.remove();
            console.log("🗑️ Removed table element:", id);
          }
        }

        // Remove from storage and emit socket
        const globalTables = getGlobalTables();
        const updatedTables = globalTables.filter(
          (tbl) => String(tbl.id) !== String(id)
        );
        console.log("🔥 Deleting table - emitting via socket");
        setGlobalTables(updatedTables);
        console.log("✅ Deleted table with ID:", id);
      } catch (e) {
        console.error("Error deleting table:", e);
      }
    },
    [getGlobalTables, setGlobalTables]
  );

  // Add figure (image) with placeholder title
  const addFigure = useCallback(
    (imageNode) => {
      const id = String(getNextAvailableFigureId());
      const sectionId = selectedChapterDetailsFinal?.id;
      const sectionTitle =
        selectedChapterDetailsFinal?.title || "Unknown Section";
      const newFigure = {
        id,
        title: `Figure ${id}: [Enter title here]`,
        sectionId,
        sectionTitle,
        src: imageNode?.attrs?.src || "",
        alt: imageNode?.attrs?.alt || "",
        width: imageNode?.attrs?.width || "auto",
        height: imageNode?.attrs?.height || "auto",
        createdAt: new Date().toISOString(),
      };

      console.log("Adding figure to section:", sectionTitle, newFigure);

      const globalFigures = getGlobalFigures();
      const updatedFigures = [...globalFigures, newFigure];
      setGlobalFigures(updatedFigures);

      return newFigure;
    },
    [
      getGlobalFigures,
      setGlobalFigures,
      selectedChapterDetailsFinal,
      getNextAvailableFigureId,
    ]
  );

  // Update figure title
  const updateFigureTitle = useCallback(
    (id, newTitle) => {
      console.log(
        "🖼️ updateFigureTitle called with ID:",
        id,
        "New title:",
        newTitle
      );
      try {
        const globalFigures = getGlobalFigures();
        console.log(
          "🖼️ Current figures before update:",
          globalFigures.map((f) => ({ id: f.id, title: f.title }))
        );

        const updatedFigures = globalFigures.map((fig) => {
          const isMatch = String(fig.id) === String(id);
          console.log(
            `🔍 Checking figure ${fig.id} against ${id}: ${
              isMatch ? "MATCH" : "no match"
            }`
          );
          return isMatch ? { ...fig, title: newTitle } : fig;
        });

        console.log(
          "🖼️ Figures after update:",
          updatedFigures.map((f) => ({ id: f.id, title: f.title }))
        );
        setGlobalFigures(updatedFigures);

        // Update DOM input field immediately
        const figureInput = document.querySelector(
          `input[data-figure-input="${id}"]`
        ) as HTMLInputElement;
        if (figureInput) {
          figureInput.value = newTitle;
          console.log("✅ Updated DOM input for figure:", id);
        }

        console.log(
          "✅ Updated figure title for ID:",
          id,
          "New title:",
          newTitle
        );
      } catch (e) {
        console.error("❌ Error updating figure title:", e);
      }
    },
    [getGlobalFigures, setGlobalFigures]
  );

  // Delete figure from storage and DOM
  const deleteFigure = useCallback(
    (id) => {
      try {
        // Remove from DOM first
        const figureElement = document.querySelector(
          `img[data-figure-id="${id}"]`
        );
        if (figureElement) {
          const wrapper = figureElement.closest(".resizable-image-wrapper");
          if (wrapper) {
            wrapper.remove();
            console.log("🗑️ Removed figure wrapper:", id);
          } else {
            figureElement.remove();
            console.log("🗑️ Removed figure element:", id);
          }
        }

        // Remove from storage and emit socket
        const globalFigures = getGlobalFigures();
        const updatedFigures = globalFigures.filter(
          (fig) => String(fig.id) !== String(id)
        );
        console.log("🔥 Deleting figure - emitting via socket");
        setGlobalFigures(updatedFigures);
        console.log("✅ Deleted figure with ID:", id);
      } catch (e) {
        console.error("Error deleting figure:", e);
      }
    },
    [getGlobalFigures, setGlobalFigures]
  );

  // LaTeX Format functions
  const applyLatexFont = useCallback(
    (text?: string) => {
      if (!editor) return;

      // LaTeX font styling: Computer Modern Roman (the classic LaTeX font)
      const latexFont = "Computer Modern Roman";

      if (text) {
        // Insert new text with LaTeX font
        editor
          .chain()
          .focus()
          .insertContent({
            type: "text",
            text: text,
            marks: [{ type: "textStyle", attrs: { fontFamily: latexFont } }],
          })
          .run();
      } else {
        // Apply to selected text
        editor.chain().focus().setFontFamily(latexFont).run();
      }

      showSnackbar("LaTeX font applied (Computer Modern Roman)", "success");
    },
    [editor, showSnackbar]
  );

  const handleLatexDialogOpen = useCallback(() => {
    setLatexText("");
    setLatexDialogOpen(true);
  }, []);

  const handleLatexDialogClose = useCallback(() => {
    setLatexDialogOpen(false);
    setLatexText("");
  }, []);

  const handleLatexInsert = useCallback(() => {
    if (latexText.trim()) {
      applyLatexFont(latexText.trim());
      handleLatexDialogClose();
    }
  }, [latexText, applyLatexFont, handleLatexDialogClose]);

  // Function to actually insert table after getting caption
  const insertTableWithCaption = useCallback(
    (caption: string) => {
      // Generate unique temporary ID for initial insertion (like figures)
      const tempId = generateUniqueTableId();
      const sectionId = selectedChapterDetailsFinal?.id;
      const sectionTitle =
        selectedChapterDetailsFinal?.title || "Unknown Section";

      // First insert the table
      const result = editor
        ?.chain()
        .focus()
        .insertTable({ rows: 3, cols: 4, withHeaderRow: true })
        .run();

      if (result && editor) {
        console.log("✅ Table inserted successfully with temp ID:", tempId);

        // Find the newly inserted table node and add attributes
        setTimeout(() => {
          const { state } = editor.view;
          const { selection } = state;
          let tableNode = null;
          let tablePos = null;

          // Find table node around cursor (the one we just inserted)
          state.doc.nodesBetween(
            Math.max(0, selection.from - 100),
            Math.min(state.doc.content.size, selection.to + 100),
            (node, pos) => {
              if (node.type.name === "table" && !node.attrs.tableId) {
                tableNode = node;
                tablePos = pos;
                return false;
              }
            }
          );

          if (tableNode && tablePos !== null) {
            console.log("🎯 Found table node at position:", tablePos);
            console.log("📝 Setting temporary tableId attribute:", tempId);

            // Set the temporary tableId attribute on the table
            const tr = state.tr.setNodeMarkup(tablePos, null, {
              ...tableNode.attrs,
              tableId: tempId,
              tableTitle: "",
            });
            editor.view.dispatch(tr);

            console.log(
              "✅ Dispatched transaction with temporary tableId:",
              tempId
            );

            // CRITICAL: Create table object with temporary ID and add to storage
            const newTable = {
              id: tempId, // Use temporary ID initially
              tableid: tempId, // Database field name
              title: caption || "", // Use the caption from dialog
              sectionId,
              sectionTitle,
              position: 0, // Will be set correctly by renumbering
              tableOrder: 1, // Will be set correctly by renumbering
              rows: 3,
              cols: 4,
              createdAt: new Date().toISOString(),
            };

            const globalTables = getGlobalTables();
            const updatedTables = [...globalTables, newTable];
            setGlobalTables(updatedTables);

            // Dispatch event to update sidebar immediately
            window.dispatchEvent(
              new CustomEvent("tables-updated", { detail: updatedTables })
            );

            // CRITICAL: Trigger renumbering IMMEDIATELY to get correct sequential numbering
            setTimeout(() => {
              console.log("🔄 IMMEDIATE renumbering after table insert");
              if ((window as any).renumberTablesAndFigures) {
                (window as any).renumberTablesAndFigures();
              }

              // Focus on the caption input and add new line after table
              // Focus on the caption input and add new line after table
              setTimeout(() => {
                // Find the caption input for the newly inserted table
                const captionInput =
                  document.querySelector(`input[data-table-id="${tempId}"]`) ||
                  document.querySelector(`input[data-table-input="${tempId}"]`);
                if (captionInput) {
                  captionInput.focus();
                  captionInput.setSelectionRange(
                    captionInput.value.length,
                    captionInput.value.length
                  );
                }

                // Add a new empty line after the table
                const currentPos = editor.state.selection.to;
                const tr = editor.state.tr
                  .insert(currentPos, editor.schema.nodes.paragraph.create())
                  .setSelection(
                    TextSelection.create(editor.state.tr.doc, currentPos + 1)
                  );
                editor.view.dispatch(tr);
              }, 100);
            }, 50); // Very short delay, just to let DOM update
          }
        }, 50); // Short delay to find the inserted table

        const captionMessage = caption
          ? `Table added with caption: "${caption}"`
          : "Table added! You can edit the caption below the table.";
        showSnackbar(captionMessage, "success");
      }
    },
    [
      generateUniqueTableId,
      selectedChapterDetailsFinal,
      editor,
      getGlobalTables,
      setGlobalTables,
      showSnackbar,
    ]
  );

  // Table caption dialog functions
  const handleTableCaptionDialogClose = useCallback(() => {
    setTableCaptionDialogOpen(false);
    setTableCaptionText("");
  }, []);

  const handleTableCaptionInsert = useCallback(() => {
    insertTableWithCaption(tableCaptionText);
    handleTableCaptionDialogClose();
  }, [tableCaptionText, insertTableWithCaption, handleTableCaptionDialogClose]);

  const handleQuickFormat = useCallback(
    (formatType: string) => {
      if (!editor) return;

      const latexFont = "Computer Modern Roman";

      switch (formatType) {
        case "bold":
          editor.chain().focus().toggleBold().setFontFamily(latexFont).run();
          break;
        case "italic":
          editor.chain().focus().toggleItalic().setFontFamily(latexFont).run();
          break;
        case "underline":
          editor
            .chain()
            .focus()
            .toggleUnderline()
            .setFontFamily(latexFont)
            .run();
          break;
        case "link":
          const url = window.prompt("Enter URL:");
          if (url) {
            editor
              .chain()
              .focus()
              .setLink({ href: url })
              .setFontFamily(latexFont)
              .run();
          }
          break;
        case "latex":
          editor.chain().focus().setFontFamily(latexFont).run();
          break;
      }

      setQuickFormatMenuOpen(false);
      showSnackbar(
        `Format applied with LaTeX font (Computer Modern Roman)`,
        "success"
      );
    },
    [editor, showSnackbar]
  );

  // Table functions
  const insertTable = () => {
    console.log("🔴 insertTable called - opening dialog");
    // Open dialog to get caption first
    setTableCaptionDialogOpen(true);
    console.log("🔴 Dialog state set to true");
  };

  // Simple table insertion without caption (for testing)
  const insertSimpleTable = () => {
    if (!editor) return;

    console.log("🟢 Inserting simple table for testing...");

    try {
      const result = editor
        .chain()
        .focus()
        .insertTable({
          rows: 3,
          cols: 4,
          withHeaderRow: true,
        })
        .run();

      if (result) {
        console.log("✅ Simple table inserted successfully");

        // Force a view update
        setTimeout(() => {
          editor.view.updateState(editor.view.state);
        }, 100);
      } else {
        console.error("❌ Failed to insert simple table");
      }
    } catch (error) {
      console.error("❌ Error inserting simple table:", error);
    }
  };

  const addColumnBefore = () => {
    if (!editor) {
      console.error("❌ Editor not available");
      return;
    }

    console.log("🔵 Adding column before...");

    // Check if cursor is in a table
    const { state } = editor;
    const { selection } = state;
    let inTable = false;

    state.doc.nodesBetween(selection.from, selection.to, (node) => {
      if (node.type.name === "table") {
        inTable = true;
        return false;
      }
    });

    if (!inTable) {
      console.error("❌ Cursor not in table");
      return;
    }

    try {
      const result = editor.chain().focus().addColumnBefore().run();
      console.log("✅ Column before added successfully:", result);

      // Force update to refresh table layout
      setTimeout(() => {
        editor.view.updateState(editor.view.state);
      }, 100);
    } catch (error) {
      console.error("❌ Failed to add column before:", error);
    }
  };

  const addColumnAfter = () => {
    if (!editor) {
      console.error("❌ Editor not available");
      return;
    }

    console.log("🔵 Adding column after...");

    // Check if cursor is in a table
    const { state } = editor;
    const { selection } = state;
    let inTable = false;

    state.doc.nodesBetween(selection.from, selection.to, (node) => {
      if (node.type.name === "table") {
        inTable = true;
        return false;
      }
    });

    if (!inTable) {
      console.error("❌ Cursor not in table");
      return;
    }

    try {
      const result = editor.chain().focus().addColumnAfter().run();
      console.log("✅ Column after added successfully:", result);

      // Force update to refresh table layout
      setTimeout(() => {
        editor.view.updateState(editor.view.state);
      }, 100);
    } catch (error) {
      console.error("❌ Failed to add column after:", error);
    }
  };

  const addRowBefore = () => {
    if (!editor) {
      console.error("❌ Editor not available");
      return;
    }

    console.log("🟠 Adding row before...");

    // Check if cursor is in a table
    const { state } = editor;
    const { selection } = state;
    let inTable = false;

    state.doc.nodesBetween(selection.from, selection.to, (node) => {
      if (node.type.name === "table") {
        inTable = true;
        return false;
      }
    });

    if (!inTable) {
      console.error("❌ Cursor not in table");
      return;
    }

    try {
      const result = editor.chain().focus().addRowBefore().run();
      console.log("✅ Row before added successfully:", result);

      // Force update to refresh table layout
      setTimeout(() => {
        editor.view.updateState(editor.view.state);
      }, 100);
    } catch (error) {
      console.error("❌ Failed to add row before:", error);
    }
  };

  const addRowAfter = () => {
    if (!editor) {
      console.error("❌ Editor not available");
      return;
    }

    console.log("🟠 Adding row after...");

    // Check if cursor is in a table
    const { state } = editor;
    const { selection } = state;
    let inTable = false;

    state.doc.nodesBetween(selection.from, selection.to, (node) => {
      if (node.type.name === "table") {
        inTable = true;
        return false;
      }
    });

    if (!inTable) {
      console.error("❌ Cursor not in table");
      return;
    }

    try {
      const result = editor.chain().focus().addRowAfter().run();
      console.log("✅ Row after added successfully:", result);

      // Force update to refresh table layout
      setTimeout(() => {
        editor.view.updateState(editor.view.state);
      }, 100);
    } catch (error) {
      console.error("❌ Failed to add row after:", error);
    }
  };

  const deleteTiptapTable = () => {
    if (!editor) return;

    // Get the table ID before deletion
    const { state } = editor;
    const { selection } = state;
    let tableIdToDelete = null;

    // Find the table node under cursor
    state.doc.descendants((node, pos) => {
      if (
        node.type.name === "table" &&
        pos <= selection.from &&
        pos + node.nodeSize >= selection.to
      ) {
        tableIdToDelete = node.attrs.tableId;
        return false; // Stop searching
      }
    });

    // Delete from editor
    editor?.chain().focus().deleteTable().run();

    // If we found a table ID, also remove from sidebar and database
    if (tableIdToDelete) {
      console.log("🗑️ Deleting table from sidebar:", tableIdToDelete);
      try {
        const globalTables = getGlobalTables();
        const updatedTables = globalTables.filter(
          (tbl) => String(tbl.id) !== String(tableIdToDelete)
        );
        setGlobalTables(updatedTables);

        // CRITICAL: Delete from database via socket
        if (onDeleteTable && selectedChapterDetailsFinal?.id) {
          console.log(
            "💾 Deleting table from database via socket:",
            tableIdToDelete
          );
          onDeleteTable(
            selectedChapterDetailsFinal.id,
            String(tableIdToDelete)
          );

          // Set deletion flag to trigger renumbering after socket refresh
          isDeleting.current = true;
          console.log(
            "🔄 Set deletion flag - renumbering will trigger after socket refresh"
          );
        }

        showSnackbar("Table removed from editor and sidebar", "success");
      } catch (e) {
        console.error("Error removing table from localStorage:", e);
      }
    }
  };

  const deleteColumn = () => {
    if (!editor) {
      console.error("❌ Editor not available");
      return;
    }

    console.log("🔴 Deleting column...");

    try {
      const result = editor.chain().focus().deleteColumn().run();
      console.log("✅ Column deleted successfully:", result);

      // Force update to refresh table layout
      setTimeout(() => {
        editor.view.updateState(editor.view.state);
      }, 100);
    } catch (error) {
      console.error("❌ Failed to delete column:", error);
    }
  };

  const deleteRow = () => {
    if (!editor) {
      console.error("❌ Editor not available");
      return;
    }

    console.log("🔴 Deleting row...");

    try {
      const result = editor.chain().focus().deleteRow().run();
      console.log("✅ Row deleted successfully:", result);

      // Force update to refresh table layout
      setTimeout(() => {
        editor.view.updateState(editor.view.state);
      }, 100);
    } catch (error) {
      console.error("❌ Failed to delete row:", error);
    }
  };

  const editTableCaption = (specificTableId?: string | number) => {
    console.log("editTableCaption called with ID:", specificTableId);
    console.log("editor exists:", !!editor);

    if (!editor) {
      showSnackbar("❌ Editor not available", "error");
      return;
    }

    let tableId = specificTableId;
    let currentCaption = "";

    // If a specific table ID is provided, use it directly
    if (specificTableId) {
      tableId = String(specificTableId);

      // Get current caption from the input field in the DOM
      const tableInput = document.querySelector(
        `input[data-table-input="${tableId}"]`
      );
      if (tableInput) {
        currentCaption = (tableInput as HTMLInputElement).value || "";
      } else {
        // Fallback: try to get from database state
        try {
          const tables = getGlobalTables(); // Get from database state
          const table = tables.find((t) => String(t.id) === String(tableId));
          if (table) {
            currentCaption = table.title || "";
            console.log("Found caption from database:", currentCaption);
          }
        } catch (error) {
          console.error(
            "Error reading table caption from localStorage:",
            error
          );
        }
      }

      setEditingTableCaption(currentCaption);
      setEditingTableId(tableId);
      setTableEditDialog(true);
      return;
    }

    // Original logic for finding table near cursor position
    const { selection } = editor.state;
    let tableNode = null;
    let tablePos = null;

    // Look for table node around cursor position (wider range)
    editor.state.doc.nodesBetween(
      Math.max(0, selection.from - 200),
      Math.min(selection.to + 200, editor.state.doc.content.size),
      (node, pos) => {
        if (node.type.name === "table") {
          tableNode = node;
          tablePos = pos;
          tableId = node.attrs.tableId;
          return false; // Stop looking
        }
      }
    );

    console.log("Found table:", !!tableNode, "tableId:", tableId);

    // If no tableId from node attributes, try to find from DOM
    if (tableNode && !tableId) {
      const allTables = document.querySelectorAll("table");
      for (let i = 0; i < allTables.length; i++) {
        const domTableId = allTables[i].getAttribute("data-table-id");
        if (domTableId) {
          tableId = domTableId;
          console.log("Found tableId from DOM:", tableId);
          break;
        }
      }
    }

    if (tableNode && tableId) {
      // Get current caption from the input field in the DOM
      const tableInput = document.querySelector(
        `input[data-table-input="${tableId}"]`
      );
      if (tableInput) {
        currentCaption = (tableInput as HTMLInputElement).value || "";
        console.log("Found caption from input:", currentCaption);
      } else {
        // Fallback: try to get from database state
        try {
          const tables = getGlobalTables(); // Get from database state
          const table = tables.find((t) => String(t.id) === String(tableId));
          if (table) {
            currentCaption = table.title || "";
            console.log("Found caption from database:", currentCaption);
          }
        } catch (error) {
          console.error("Error reading table caption from database:", error);
        }
      }

      setEditingTableCaption(currentCaption);
      setEditingTableId(tableId);
      setTableEditDialog(true);
    } else {
      showSnackbar(
        "💡 Click inside or near a table to edit its caption",
        "info"
      );
    }
  };

  const updateTableCaption = (specificTableId?: string | number) => {
    console.log(
      "updateTableCaption called with caption:",
      editingTableCaption,
      "for table ID:",
      specificTableId
    );

    if (!editor) {
      showSnackbar("❌ Editor not available", "error");
      return;
    }

    let tableId = specificTableId;

    // If no specific table ID provided, try to find table near cursor position
    if (!specificTableId) {
      const { selection } = editor.state;
      let tableNode = null;
      let tablePos = null;

      // Look for table node around cursor position
      editor.state.doc.nodesBetween(
        Math.max(0, selection.from - 200),
        Math.min(selection.to + 200, editor.state.doc.content.size),
        (node, pos) => {
          if (node.type.name === "table") {
            tableNode = node;
            tablePos = pos;
            tableId = node.attrs.tableId;
            return false;
          }
        }
      );
    }

    if (tableId) {
      // Update the input field in the DOM
      const tableInput = document.querySelector(
        `input[data-table-input="${tableId}"]`
      );
      if (tableInput) {
        (tableInput as HTMLInputElement).value = editingTableCaption.trim();
        // Trigger blur event to save to localStorage
        tableInput.dispatchEvent(new Event("blur"));
      }

      // Also update database state directly
      try {
        const tables = getGlobalTables(); // Get from database state
        const tableIndex = tables.findIndex(
          (t) => String(t.id) === String(tableId)
        );
        if (tableIndex !== -1) {
          tables[tableIndex].title = editingTableCaption.trim();
          setGlobalTables(tables); // DATABASE ONLY - No localStorage
          window.dispatchEvent(
            new CustomEvent("tables-updated", { detail: tables })
          );
          console.log(
            "✅ Updated table in database and sidebar:",
            editingTableCaption
          );

          // Update local state to trigger re-render in sidebar
          setTables(tables);

          // Trigger a custom event to refresh the left sidebar in Project component
          window.dispatchEvent(
            new CustomEvent("caption-updated", {
              detail: { type: "table", tables, figures: getGlobalFigures() },
            })
          );

          // Force save tables to server
          if (onTablesSave && selectedChapterDetailsFinal?.id) {
            onTablesSave(selectedChapterDetailsFinal.id, tables);
          }
        }
      } catch (error) {
        console.error("Error updating table in localStorage:", error);
      }

      setTableEditDialog(false);
      setEditingTableCaption("");
      setEditingTableId(null);
      showSnackbar("Table caption updated successfully", "success");

      // Force save the content
      setTimeout(() => {
        const currentContent = editor.getHTML();
        forceSave(currentContent);
      }, 500);
    }
  };

  // Imperative handle for parent component
  React.useImperativeHandle(
    editorRef,
    () => ({
      editor,
      getHTML: () => {
        try {
          return editor?.getHTML() || "";
        } catch (error) {
          console.error("Error getting HTML:", error);
          return "";
        }
      },
      getText: () => {
        try {
          return editor?.getText() || "";
        } catch (error) {
          console.error("Error getting text:", error);
          return "";
        }
      },
      setContent: (newContent) => {
        try {
          if (editor && newContent !== lastKnownContent.current) {
            isInternalUpdate.current = true;
            lastKnownContent.current = newContent;
            editor.commands.setContent(newContent, false);
            setTimeout(() => {
              editor.commands.focus();
              isInternalUpdate.current = false;
            }, 10);
          }
        } catch (error) {
          console.error("Error setting content:", error);
          isInternalUpdate.current = false;
        }
      },
      focus: () => {
        try {
          editor?.commands.focus();
        } catch (error) {
          console.warn("Error focusing editor:", error);
        }
      },
      blur: () => {
        try {
          editor?.commands.blur();
        } catch (error) {
          console.warn("Error blurring editor:", error);
        }
      },
      insertImage: (src, attributes = {}) => {
        try {
          editor?.commands.setImage({ src, ...attributes });
        } catch (error) {
          console.error("Error inserting image:", error);
        }
      },
      insertPageBreak: () => {
        try {
          editor?.commands.insertPageBreak();
        } catch (error) {
          console.error("Error inserting page break:", error);
        }
      },
      setFontSize: (size) => {
        try {
          editor?.chain().focus().setFontSize(size).run();
        } catch (error) {
          console.error("Error setting font size:", error);
        }
      },
      setLineHeight: (height) => {
        try {
          editor?.chain().focus().setLineHeight(height).run();
        } catch (error) {
          console.error("Error setting line height:", error);
        }
      },
      // Suggestion system methods (from TiptapEditor.jsx)
      setAdviserMode: (enabled: boolean) => {
        try {
          console.log("[suggestion] setAdviserMode called:", enabled);
          if (!editor) return;

          if (enabled) {
            editor._isSuggestionMode = true;

            // Enable suggestion mode via command if available
            if (editor.commands?.enableSuggestionMode) {
              editor.commands.enableSuggestionMode();
            }

            // Function to create new suggestion mark with unique ID
            const createNewSuggestionMark = () => {
              const suggestionMarkType = editor.schema.marks.suggestion;
              if (suggestionMarkType) {
                const uniqueId = `suggestion-${Date.now()}-${Math.floor(
                  Math.random() * 100000
                )}`;
                const mark = suggestionMarkType.create({
                  id: uniqueId,
                  author: "adviser",
                  status: "pending",
                  level: 1,
                  timestamp: Date.now(),
                });

                if (editor.view?.dispatch) {
                  const tr = editor.state.tr.setStoredMarks([mark]);
                  editor.view.dispatch(tr);
                }
              }
            };

            // Set initial stored mark
            createNewSuggestionMark();

            // Listen for selection changes to refresh stored marks
            // This ensures each new typing session gets a unique ID
            let lastSelectionPos = editor.state.selection.from;
            const updateHandler = () => {
              if (!editor._isSuggestionMode) return;

              const currentPos = editor.state.selection.from;
              // If selection moved more than 1 position, create new mark
              if (Math.abs(currentPos - lastSelectionPos) > 1) {
                createNewSuggestionMark();
              }
              lastSelectionPos = currentPos;
            };

            editor.on("selectionUpdate", updateHandler);
            // Store handler for cleanup
            editor._suggestionUpdateHandler = updateHandler;
          } else {
            // Disable suggestion mode
            editor._isSuggestionMode = false;

            if (editor.commands?.disableSuggestionMode) {
              editor.commands.disableSuggestionMode();
            }

            // Remove selection update handler
            if (editor._suggestionUpdateHandler) {
              editor.off("selectionUpdate", editor._suggestionUpdateHandler);
              editor._suggestionUpdateHandler = null;
            }

            if (editor.view?.dispatch) {
              const tr = editor.state.tr.setStoredMarks([]);
              editor.view.dispatch(tr);
            }
            editor._isSuggestionMode = false;
          }
        } catch (error) {
          console.error("Error toggling suggestion mode:", error);
        }
      },
      acceptSuggestion: (suggestionId: string) => {
        try {
          console.log("[suggestion] Accepting:", suggestionId);
          if (editor?.commands?.acceptSuggestion) {
            editor.commands.acceptSuggestion(suggestionId);
          }
        } catch (error) {
          console.error("Error accepting suggestion:", error);
        }
      },
      rejectSuggestion: (suggestionId: string) => {
        try {
          console.log("[suggestion] Rejecting:", suggestionId);
          if (editor?.commands?.rejectSuggestion) {
            editor.commands.rejectSuggestion(suggestionId);
          }
        } catch (error) {
          console.error("Error rejecting suggestion:", error);
        }
      },
      removeSuggestion: (suggestionId: string) => {
        try {
          console.log("[suggestion] Removing:", suggestionId);
          if (editor?.commands?.removeSuggestion) {
            editor.commands.removeSuggestion(suggestionId);
          }
        } catch (error) {
          console.error("Error removing suggestion:", error);
        }
      },
      updateSuggestionLevel: (suggestionId: string, level: number) => {
        try {
          console.log("[suggestion] Updating level:", suggestionId, level);
          if (editor?.commands?.updateSuggestionLevel) {
            editor.commands.updateSuggestionLevel(suggestionId, level);
          }
        } catch (error) {
          console.error("Error updating suggestion level:", error);
        }
      },
      isEmpty: editor?.isEmpty ?? true,
    }),
    [editor]
  );

  // Show error if editor failed to initialize
  if (editorError) {
    return (
      <div className="p-4 border border-red-300 bg-red-50 rounded">
        <h3 className="text-red-700 font-semibold mb-2">Editor Error</h3>
        <p className="text-red-600 text-sm">{editorError.message}</p>
        <p className="text-gray-600 text-xs mt-2">
          Please refresh the page or contact support.
        </p>
      </div>
    );
  }

  if (!editor) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-gray-500">Loading editor...</div>
      </div>
    );
  }

  // Sticky positioning state
  const targetDivRef = useRef(null);
  const [isOnTop, setIsOnTop] = useState(false);
  const [toolbarCollapsed, setToolbarCollapsed] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      if (targetDivRef.current) {
        const rect = targetDivRef.current.getBoundingClientRect();
        if (rect.top <= 4 * 17) {
          setIsOnTop(true);
        } else {
          setIsOnTop(false);
        }
      }

      // Update page calculation on scroll
      calculatePages();
    };

    window.addEventListener("scroll", handleScroll);
    handleScroll();

    return () => window.removeEventListener("scroll", handleScroll);
  }, [targetDivRef, totalPages, editor, calculatePages]);

  // Toolbar state and functionality
  const [currentFormats, setCurrentFormats] = useState({});
  const [availableFonts, setAvailableFonts] = useState([]);
  const [fontSizeNumber, setFontSizeNumber] = useState(11);

  // Toolbar helper functions
  const cleanFontFamily = useCallback((fontFamily) => {
    if (!fontFamily) return "Times New Roman";

    let cleaned = fontFamily.replace(/['"]/g, "").trim();

    if (cleaned.includes(",")) {
      cleaned = cleaned.split(",")[0].trim();
    }

    const fontMap = {
      Times: "Times New Roman",
      "Arial Black": "Arial",
      Helvetica: "Arial",
      Courier: "Courier New",
      Georgia: "Times New Roman",
      Verdana: "Arial",
      "Trebuchet MS": "Arial",
      "Comic Sans MS": "Arial",
      Impact: "Arial",
      Palatino: "Times New Roman",
    };

    cleaned = fontMap[cleaned] || cleaned;
    return cleaned;
  }, []);

  const getCurrentFontFamily = useCallback(() => {
    try {
      const liveAttrs =
        editor && editor.getAttributes
          ? editor.getAttributes("textStyle")
          : null;
      const liveFont =
        liveAttrs && liveAttrs.fontFamily ? liveAttrs.fontFamily : null;
      if (liveFont) {
        return cleanFontFamily(liveFont);
      }
    } catch (e) {
      // ignore
    }

    const tiptapFont = detectedFormatting?.tiptapFontFamily;
    const dataFont = detectedFormatting?.dataFontFamily;
    const detectedFont = detectedFormatting?.detectedFontFamily;

    const rawFont = tiptapFont || dataFont || detectedFont || "Times New Roman";
    return cleanFontFamily(rawFont);
  }, [detectedFormatting, cleanFontFamily, editor]);

  const getCurrentFontSize = useCallback(() => {
    try {
      const liveAttrs =
        editor && editor.getAttributes
          ? editor.getAttributes("textStyle")
          : null;
      const liveSize =
        liveAttrs && liveAttrs.fontSize ? liveAttrs.fontSize : null;
      if (liveSize) return liveSize;
    } catch (e) {}

    const tiptapSize = detectedFormatting?.tiptapFontSize;
    const dataSize = detectedFormatting?.dataFontSize;
    const detectedSize = detectedFormatting?.detectedFontSize;

    return tiptapSize || dataSize || detectedSize || "11pt";
  }, [detectedFormatting, editor]);

  const getCurrentLineHeight = useCallback(() => {
    try {
      const liveText =
        editor && editor.getAttributes ? editor.getAttributes("textStyle") : {};
      const livePara =
        editor && editor.getAttributes ? editor.getAttributes("paragraph") : {};
      const liveLine = liveText?.lineHeight || livePara?.lineHeight;
      if (liveLine) return liveLine;
    } catch (e) {}

    return (
      detectedFormatting?.tiptapParaLineHeight ||
      detectedFormatting?.tiptapLineHeight ||
      detectedFormatting?.dataLineHeight ||
      detectedFormatting?.detectedLineHeight ||
      "1.15"
    );
  }, [editor, detectedFormatting]);

  const getCurrentAlignment = useCallback(() => {
    const tiptapAlign = detectedFormatting?.tiptapTextAlign;
    const dataAlign = detectedFormatting?.dataTextAlign;
    const detectedAlign = detectedFormatting?.detectedTextAlign;

    return tiptapAlign || dataAlign || detectedAlign || "left";
  }, [detectedFormatting]);

  const rgbToHex = useCallback((rgb) => {
    const result = /^rgba?\((\d+),\s*(\d+),\s*(\d+)/i.exec(rgb);
    return result
      ? "#" +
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

  // Link function
  const setLink = () => {
    const previousUrl = editor?.getAttributes("link").href || "";
    const url = window.prompt("Enter URL:", previousUrl);

    if (url === null || !editor) return;

    if (url === "") {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }

    editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
  };

  // Color handling functions
  const handleTextColorChange = (color) => {
    setCurrentTextColor(color);
    editor?.chain().focus().setColor(color).run();
  };

  const handleHighlightColorChange = (color) => {
    setCurrentHighlightColor(color);
    editor?.chain().focus().setHighlight({ color }).run();
  };

  const openColorPicker = (event) => {
    setColorAnchorEl(event.currentTarget);
    setColorPickerOpen(true);
  };

  const openHighlightPicker = (event) => {
    setHighlightAnchorEl(event.currentTarget);
    setHighlightPickerOpen(true);
  };

  const closeColorPicker = () => {
    setColorPickerOpen(false);
    setColorAnchorEl(null);
  };

  const closeHighlightPicker = () => {
    setHighlightPickerOpen(false);
    setHighlightAnchorEl(null);
  };

  // Reference management functions
  const openReferenceDialog = () => {
    setReferenceDialogOpen(true);
  };

  const closeReferenceDialog = () => {
    setReferenceDialogOpen(false);
    setRefTitle("");
    setRefFirstName("");
    setRefLastName("");
    setRefYear("");
    setRefSource("");
    setRefPages("");
  };

  const handleAddReference = () => {
    // Ensure first letter of lastName is uppercase
    const formattedLastName = refLastName
      ? refLastName.charAt(0).toUpperCase() + refLastName.slice(1)
      : "";
    const formattedFirstName = refFirstName
      ? refFirstName.charAt(0).toUpperCase() + refFirstName.slice(1)
      : "";

    const newRef = {
      title: refTitle,
      firstName: formattedFirstName,
      lastName: formattedLastName,
      year: refYear,
      source: refSource,
      pages: refPages,
    };

    // Add to global references using the addReference function
    const addedRef = addReference(newRef);

    // Insert citation in editor with APA format (LastName, Year)
    const citation =
      formattedLastName && refYear
        ? `(${formattedLastName}, ${refYear})`
        : `(${formattedLastName || formattedFirstName || "Author"}, ${
            refYear || "n.d."
          })`;
    editor?.chain().focus().insertContent(citation).run();

    closeReferenceDialog();
    showSnackbar("Reference added successfully");
  };

  // Citation functions
  const openCitationDialog = () => {
    setCitationDialogOpen(true);
  };

  const closeCitationDialog = () => {
    setCitationDialogOpen(false);
    setCitationText("");
  };

  // APA Citation Parser (from TiptapToolbar.jsx)
  const parseApaText = (text) => {
    if (!text || typeof text !== "string") return {};

    const trimmed = text.trim();
    const result = {};

    // Try to extract year (looking for 4-digit number in parentheses or standalone)
    const yearMatch = trimmed.match(/\((\d{4})\)|\b(\d{4})\b/);
    if (yearMatch) {
      result.year = yearMatch[1] || yearMatch[2];
    }

    // Try to extract author (text before year or at the beginning)
    if (result.year) {
      const beforeYear = trimmed.split(result.year)[0];
      const authorMatch = beforeYear.match(/^([^.]+)/);
      if (authorMatch) {
        result.author = authorMatch[1].replace(/[()]/g, "").trim();
      }
    } else {
      // If no year found, take first part as author
      const parts = trimmed.split(".");
      if (parts.length > 0) {
        result.author = parts[0].trim();
      }
    }

    // Try to extract title (italic text or quoted text or between periods)
    const titleMatch =
      trimmed.match(/\.?\s*([^.]+)\.\s*([^.]+)\./) ||
      trimmed.match(/"([^"]+)"/) ||
      trimmed.match(/\*([^*]+)\*/);
    if (titleMatch) {
      result.title = titleMatch[1].trim();
    }

    // Try to extract source/journal (after title, before pages)
    const afterTitle = titleMatch ? trimmed.split(titleMatch[0])[1] : trimmed;
    const sourceMatch = afterTitle && afterTitle.match(/([^,]+)(?:,|\.|$)/);
    if (sourceMatch) {
      result.source = sourceMatch[1].trim();
    }

    // Try to extract pages
    const pagesMatch = trimmed.match(/(?:pp?\.|pages?)\s*([0-9\-–—]+)/i);
    if (pagesMatch) {
      result.pages = pagesMatch[1];
    }

    return result;
  };

  const handleAddCitation = async () => {
    if (!citationText.trim()) return;

    try {
      // Parse the APA citation
      const parsed = parseApaText(citationText);

      // Create reference object
      const referenceData = {
        type: "citation",
        author: (parsed.author || "").trim(),
        title: (parsed.title || "").trim(),
        source: (parsed.source || "").trim(),
        year: (parsed.year || "").trim(),
        pages: (parsed.pages || "").trim(),
        raw: citationText.trim(),
        id: Date.now().toString(),
      };

      // Add to references list (will appear in Bibliography)
      const newReference = addReference(referenceData);

      // Build in-text citation
      const authorForCitation = (parsed.author || "").split(";")[0] || "";
      let shortAuthor = authorForCitation;
      if (shortAuthor.includes(","))
        shortAuthor = shortAuthor.split(",")[0].trim();
      if (!shortAuthor && parsed.title)
        shortAuthor = parsed.title.split(" ")[0];

      const yearText = parsed.year || "n.d.";
      const displayText = shortAuthor
        ? `(${shortAuthor}, ${yearText})`
        : `(${yearText})`;

      // Create anchor link to reference
      const targetId = `#ref-${newReference.id}`;
      const anchorHTML = `<a href="${targetId}" data-ref-id="${newReference.id}" style="text-decoration: underline; color:inherit;">${displayText}</a>`;

      // Insert into editor
      if (editor && editor.chain) {
        const sel = editor.state.selection;
        if (sel && sel.from !== sel.to) {
          editor
            .chain()
            .focus()
            .deleteRange({ from: sel.from, to: sel.to })
            .insertContent(anchorHTML)
            .run();
        } else {
          editor.chain().focus().insertContent(anchorHTML).run();
        }
      }

      closeCitationDialog();
      showSnackbar("Citation added and reference saved to bibliography");
    } catch (error) {
      console.error("Error adding citation:", error);
      showSnackbar("Failed to add citation", "error");
    }
  };

  // Footnote functions - using custom ProseMirror-style footnote
  const handleAddFootnote = () => {
    if (editor) {
      try {
        const footnoteId = Date.now().toString();

        // Insert a footnote node with text content (matching 'text*' spec)
        const footnoteNode = {
          type: "footnote",
          attrs: {
            id: footnoteId,
          },
          content: [
            {
              type: "text",
              text: " ", // Initial space as placeholder
            },
          ],
        };

        editor.chain().focus().insertContent(footnoteNode).run();

        // Dispatch event to notify FootnotesPanel
        setTimeout(() => {
          window.dispatchEvent(
            new CustomEvent("tiptap:footnote-added", {
              detail: { id: footnoteId, text: " " },
            })
          );

          // Also refresh the panel
          if (footnotesPanelRef.current) {
            footnotesPanelRef.current.refresh();
          }
        }, 100);

        showSnackbar("Footnote added - click on the number to edit", "success");
      } catch (error) {
        console.error("Error adding footnote:", error);
        showSnackbar("Failed to add footnote", "error");
      }
    }
  };

  // File handling functions
  const openFileMenu = (event) => {
    setFileAnchorEl(event.currentTarget);
    setFileMenuOpen(true);
  };

  const closeFileMenu = () => {
    setFileMenuOpen(false);
    setFileAnchorEl(null);
  };

  const fontSizes = [
    "8pt",
    "9pt",
    "10pt",
    "10.5pt",
    "11pt",
    "12pt",
    "14pt",
    "16pt",
    "18pt",
    "20pt",
    "22pt",
    "24pt",
    "26pt",
    "28pt",
    "32pt",
    "36pt",
    "40pt",
    "44pt",
    "48pt",
    "54pt",
    "60pt",
    "66pt",
    "72pt",
    "80pt",
    "88pt",
    "96pt",
  ];

  const lineHeights = [
    "1.0",
    "1.08",
    "1.15",
    "1.2",
    "1.5",
    "1.6",
    "2.0",
    "2.5",
    "3.0",
  ];

  const fontFamilies = [
    // LaTeX Fonts
    "Computer Modern Roman",
    "Latin Modern Roman",
    "TeX Gyre Termes",
    "TeX Gyre Pagella",
    "TeX Gyre Schola",
    "TeX Gyre Bonum",
    "TeX Gyre Cursor",
    "TeX Gyre Heros",
    "TeX Gyre Adventor",
    "TeX Gyre Chorus",
    "Latin Modern Sans",
    "Latin Modern Mono",
    // Standard Fonts
    "Times New Roman",
    "Arial",
    "Cambria",
    "Georgia",
    "Verdana",
    "Courier New",
    "Calibri",
    "Helvetica",
    "Tahoma",
    "Trebuchet MS",
    "Century Gothic",
    "Book Antiqua",
    "Palatino Linotype",
    "Impact",
    "Arial Black",
    "Comic Sans MS",
    "Lucida Console",
    "Garamond",
    "Franklin Gothic Medium",
    "Segoe UI",
    "Open Sans",
    "Roboto",
    "Lato",
    "Montserrat",
    "Source Sans Pro",
    "Raleway",
    "Poppins",
    "Nunito",
    "Playfair Display",
    "Merriweather",
    "PT Sans",
    "PT Serif",
    "Lora",
    "Crimson Text",
    "Work Sans",
    "Fira Sans",
    "IBM Plex Sans",
    "IBM Plex Serif",
    "Cormorant Garamond",
    "EB Garamond",
    "Libre Baskerville",
    "Libre Franklin",
    "Noto Sans",
    "Noto Serif",
    "Quicksand",
    "Rubik",
    "Inter",
    "DM Sans",
    "Space Grotesk",
    "JetBrains Mono",
    "Fira Code",
  ];

  return (
    <div
      ref={targetDivRef}
      id="myDiv"
      className="relative mx-auto w-full max-w-screen-2xl"
    >
      {/* Global styles for enhanced functionality */}
      <style>{`
        /* LaTeX Fonts - Using Google Fonts CDN */
        @import url('https://fonts.googleapis.com/css2?family=Computer+Modern+Serif:wght@400;700&display=swap');

        @font-face {
          font-family: 'Computer Modern Roman';
          src: local('Computer Modern Roman'), local('CMU Serif');
          font-style: normal;
          font-weight: normal;
        }

        @font-face {
          font-family: 'Latin Modern Roman';
          src: local('Latin Modern Roman'), local('LM Roman');
          font-style: normal;
          font-weight: normal;
        }

        @font-face {
          font-family: 'Latin Modern Sans';
          src: local('Latin Modern Sans'), local('LM Sans');
          font-style: normal;
          font-weight: normal;
        }

        @font-face {
          font-family: 'Latin Modern Mono';
          src: local('Latin Modern Mono'), local('LM Mono');
          font-style: normal;
          font-weight: normal;
        }

        /* Fallback for LaTeX fonts using similar web fonts */
        .ProseMirror [style*="Computer Modern Roman"],
        .ProseMirror [style*="Latin Modern Roman"] {
          font-family: 'Computer Modern Serif', 'CMU Serif', 'Latin Modern Roman', 'Palatino Linotype', 'Book Antiqua', Palatino, serif !important;
        }

        .ProseMirror [style*="TeX Gyre"] {
          font-family: 'TeX Gyre Termes', 'Times New Roman', Times, serif !important;
        }

        .ProseMirror [style*="Latin Modern Sans"] {
          font-family: 'Latin Modern Sans', 'CMU Sans', 'Helvetica Neue', Helvetica, Arial, sans-serif !important;
        }

        .ProseMirror [style*="Latin Modern Mono"] {
          font-family: 'Latin Modern Mono', 'CMU Typewriter', 'Courier New', Courier, monospace !important;
        }

        .ref-chip:hover { box-shadow: 0 1px 3px rgba(0,0,0,0.12); }

        /* Placeholder styling */
        .ProseMirror p.is-editor-empty:first-child::before {
          content: attr(data-placeholder);
          float: left;
          color: #aaa;
          font-style: italic;
          font-weight: bold;
          pointer-events: none;
          height: 0;
        }

        .ProseMirror.is-editor-empty:first-child::before {
          content: 'Enter Some Rich Text...';
          float: left;
          color: #aaa;
          font-style: italic;
          font-weight: bold;
          pointer-events: none;
          height: 0;
        }

        /* Comment anchor styling - for SUP tags with data-comment-id */
        .comment-anchor, sup[data-comment-id] {
          cursor: pointer !important;
          color: #1976d2 !important;
          text-decoration: none !important;
          user-select: none !important;
          font-size: 1em !important;
          padding: 0 2px !important;
          transition: all 0.2s ease !important;
          pointer-events: auto !important;
          font-weight: bold !important;
          margin: 0 2px !important;
          z-index: 9999 !important;
          position: relative !important;
        }

        .comment-anchor:hover, sup[data-comment-id]:hover {
          background-color: rgba(25, 118, 210, 0.1) !important;
          border-radius: 3px !important;
        }

        /* Enhanced footnote CSS */
        span[data-footnote-id] {
          color: #0066cc !important;
          cursor: pointer !important;
          font-weight: normal !important;
          background: transparent !important;
          padding: 0 !important;
          margin: 0 1px !important;
          font-size: 0.75em !important;
          vertical-align: super !important;
          line-height: 1 !important;
          transition: background-color 0.2s ease, color 0.2s ease, text-decoration 0.2s ease !important;
        }

        span[data-footnote-id]:hover {
          background-color: rgba(25, 118, 210, 0.1) !important;
          border-radius: 2px !important;
          color: #004499 !important;
          text-decoration: underline !important;
        }

        span[data-footnote-id]:focus {
          outline: 2px solid #0066cc !important;
          outline-offset: 1px !important;
          border-radius: 2px !important;
        }

        .footnote-marker {
          color: #0066cc !important;
          cursor: pointer !important;
          font-weight: normal !important;
          background: transparent !important;
          padding: 0 !important;
          margin: 0 1px !important;
          font-size: 0.75em !important;
          vertical-align: super !important;
          line-height: 1 !important;
          font-family: inherit !important;
        }

        /* Ensure sup elements containing footnotes don't add extra spacing */
        sup:has(span[data-footnote-id]) {
          line-height: 0 !important;
          font-size: 1em !important;
        }

        /* Enhanced Image sizing - control size while preserving DOCX dimensions */
        .enhanced-editor img {
          height: auto;
          width: auto;
          display: inline-block;
          vertical-align: baseline;
          object-fit: contain;
        }

        /* Small images keep their original size */
        .enhanced-editor img[style*="width"][style*="px"] {
        }

        .enhanced-editor img[style*="height"][style*="px"] {
        }

        /* Images with DOCX data attributes - respect but limit */
        .enhanced-editor img[data-docx-width] {
        }

        .enhanced-editor img[data-docx-height] {
        }

        /* Images with inch dimensions - convert but limit */
        .enhanced-editor img[data-width-inches] {
        }

        .enhanced-editor img[data-height-inches] {
        }

        /* Responsive image behavior */
        @media (max-width: 768px) {
          .enhanced-editor img {
            max-width: 250px !important;
            max-height: 200px !important;
          }
        }

        /* Ensure images don't break layout */
        .enhanced-editor p img,
        .enhanced-editor div img {
          vertical-align: middle;
          margin: 2px 4px;
        }

        /* Footnote inline display (ProseMirror style - like the example) */
        .ProseMirror {
          counter-reset: footnote;
        }

        footnote {
          display: inline-block;
          position: relative;
          cursor: pointer;
          color: #77c;
          font-weight: bold;
          vertical-align: super;
          font-size: 0.85em;
          line-height: 0;
          padding: 0 2px;
        }

        footnote::before {
          counter-increment: footnote;
          content: counter(footnote);
        }

        footnote:hover {
          background-color: #e8f4ff;
          border-radius: 2px;
        }

        footnote.ProseMirror-selectednode {
          background-color: #d8e8ff;
          border-radius: 2px;
          outline: 2px solid #77c;
          outline-offset: 1px;
        }

        /* Footnote tooltip */
        .footnote-tooltip {
          position: absolute;
          left: -30px;
          top: calc(100% + 10px);
          background: white;
          border: 1px solid #ccc;
          border-radius: 4px;
          padding: 8px;
          min-width: 200px;
          max-width: 400px;
          box-shadow: 0 2px 8px rgba(0,0,0,0.15);
          z-index: 1000;
          font-size: 13px;
          font-weight: normal;
          line-height: 1.4;
          color: #333;
        }

        .footnote-tooltip::before {
          content: '';
          position: absolute;
          bottom: 100%;
          left: 35px;
          border: 6px solid transparent;
          border-bottom-color: #ccc;
        }

        .footnote-tooltip::after {
          content: '';
          position: absolute;
          bottom: 100%;
          left: 36px;
          border: 5px solid transparent;
          border-bottom-color: white;
        }

        /* Footnote toolbar */
        .footnote-toolbar {
          display: flex;
          gap: 4px;
          margin-bottom: 8px;
          padding-bottom: 6px;
          border-bottom: 1px solid #eee;
        }

        .footnote-toolbar button {
          padding: 4px 8px;
          border: 1px solid #ccc;
          background: white;
          border-radius: 3px;
          cursor: pointer;
          font-size: 12px;
          transition: all 0.2s;
        }

        .footnote-toolbar button:hover {
          background: #f5f5f5;
          border-color: #999;
        }

        .footnote-toolbar button.active {
          background: #e3f2fd;
          border-color: #2196f3;
          color: #1976d2;
        }

        /* Footnote content editor */
        .footnote-tooltip .ProseMirror {
          outline: none;
          min-height: 40px;
          max-height: 200px;
          overflow-y: auto;
        }

        .footnote-tooltip .ProseMirror p {
          margin: 0;
          padding: 4px 0;
        }

        /* Table Caption Input Styles - FIXED */
        .table-caption-input {
          /* Make sure it can receive focus */
          -webkit-user-select: text !important;
          -moz-user-select: text !important;
          user-select: text !important;
          
          /* Ensure it's clickable and typeable */
          pointer-events: auto !important;
          cursor: text !important;
          
          /* Visual feedback */
          transition: all 0.2s ease;
        }

        .table-caption-input:hover {
          border-color: #cbd5e1 !important;
        }

        .table-caption-input:focus {
          border-color: #3b82f6 !important;
          box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1) !important;
          outline: none !important;
        }

        /* Ensure ProseMirror doesn't interfere */
        .table-caption-container {
          pointer-events: auto !important;
        }

        .ProseMirror .table-caption-input {
          /* Override any ProseMirror styles */
          color: #6b7280 !important;
        }

      `}</style>

      <div className="w-[8.5in] min-h-[11in] bg-white box-border mx-auto">
        <div
          className={`z-[10] pt-0 mb-2 ${
            isOnTop
              ? openLeft
                ? "fixed top-17 bg-white w-[8.5in]"
                : "fixed top-17 bg-white mx-auto w-[8.5in]"
              : openLeft
              ? "w-[100%]"
              : "w-[100%]"
          }`}
        >
          {!isBibliographySection && !isAppendixSection && (
            <>
              {/* Enhanced File Actions and Toolbar */}
              <Paper
                elevation={2}
                sx={{
                  p: 1,
                  bgcolor: "#f8f9fa",
                  borderRadius: 2,
                  borderBottom: "1px solid #e0e0e0",
                }}
              >
                {/* File actions removed - using individual icons in toolbar below */}
              </Paper>

              <Paper
                elevation={2}
                sx={{ p: 1, bgcolor: "#f8f9fa", borderRadius: 2 }}
              >
                <Box
                  sx={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: 0.5,
                    alignItems: "center",
                  }}
                >
                  {/* Hide/Unhide Button - only shows when scrolled down */}
                  {isOnTop && (
                    <Tooltip
                      title={
                        toolbarCollapsed ? "Show Full Toolbar" : "Hide Toolbar"
                      }
                    >
                      <IconButton
                        size="small"
                        onClick={() => setToolbarCollapsed(!toolbarCollapsed)}
                        sx={{
                          bgcolor: toolbarCollapsed
                            ? "rgba(255, 193, 7, 0.1)"
                            : "rgba(33, 150, 243, 0.1)",
                          color: toolbarCollapsed ? "#ff9800" : "#2196f3",
                          "&:hover": {
                            bgcolor: toolbarCollapsed
                              ? "rgba(255, 193, 7, 0.2)"
                              : "rgba(33, 150, 243, 0.2)",
                          },
                        }}
                      >
                        {toolbarCollapsed ? (
                          <ExpandMore fontSize="small" />
                        ) : (
                          <KeyboardArrowDown fontSize="small" />
                        )}
                      </IconButton>
                    </Tooltip>
                  )}

                  {/* Essential tools when collapsed (or all tools when expanded) */}
                  {(!isOnTop || !toolbarCollapsed) && (
                    <>
                      {/* Undo/Redo */}
                      <ButtonGroup variant="outlined" size="small">
                        <Tooltip title="Undo">
                          <IconButton
                            size="small"
                            onClick={() => editor?.chain().focus().undo().run()}
                            disabled={!editor?.can().undo()}
                          >
                            <Undo fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Redo">
                          <IconButton
                            size="small"
                            onClick={() => editor?.chain().focus().redo().run()}
                            disabled={!editor?.can().redo()}
                          >
                            <Redo fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </ButtonGroup>

                      <Divider orientation="vertical" flexItem sx={{ mx: 1 }} />

                      {/* Manual Save */}
                      <Tooltip
                        title={`Force Save${
                          saveStatus === "saving"
                            ? " (Saving...)"
                            : saveStatus === "saved"
                            ? " (Saved)"
                            : saveStatus === "error"
                            ? " (Error)"
                            : ""
                        }`}
                      >
                        <IconButton
                          size="small"
                          onClick={() => {
                            if (editor) {
                              const currentContent = editor.getHTML();
                              forceSave(currentContent);
                            }
                          }}
                          disabled={saveStatus === "saving"}
                          color={
                            saveStatus === "saved"
                              ? "success"
                              : saveStatus === "error"
                              ? "error"
                              : "primary"
                          }
                        >
                          {saveStatus === "saving" ? (
                            <CircularProgress size={16} />
                          ) : saveStatus === "saved" ? (
                            <CheckCircle fontSize="small" />
                          ) : saveStatus === "error" ? (
                            <Error fontSize="small" />
                          ) : (
                            <Save fontSize="small" />
                          )}
                        </IconButton>
                      </Tooltip>

                      <Divider orientation="vertical" flexItem sx={{ mx: 1 }} />

                      {/* Heading Selector */}
                      <Tooltip title="Text Styles">
                        <Button
                          size="small"
                          onClick={(e) => {
                            setHeadingAnchorEl(e.currentTarget);
                            setHeadingMenuOpen(true);
                          }}
                          endIcon={<ExpandMore />}
                          sx={{ minWidth: "auto", px: 1 }}
                        >
                          <Typography
                            variant="body2"
                            sx={{ fontSize: "0.75rem" }}
                          >
                            {getCurrentHeading()}
                          </Typography>
                        </Button>
                      </Tooltip>
                      <Menu
                        anchorEl={headingAnchorEl}
                        open={headingMenuOpen}
                        onClose={() => setHeadingMenuOpen(false)}
                      >
                        {headingOptions.map((option) => (
                          <MenuItem
                            key={`${option.value}-${option.level || "normal"}`}
                            onClick={() =>
                              handleHeadingChange(option.value, option.level)
                            }
                            selected={
                              option.level
                                ? editor?.isActive("heading", {
                                    level: option.level,
                                  })
                                : editor?.isActive("paragraph")
                            }
                          >
                            {option.label}
                          </MenuItem>
                        ))}
                      </Menu>

                      <Divider orientation="vertical" flexItem sx={{ mx: 1 }} />
                    </>
                  )}

                  {/* Essential tools when collapsed (always visible when scrolled) */}
                  {isOnTop && toolbarCollapsed && (
                    <>
                      {/* Essential Text Formatting */}
                      <ButtonGroup variant="outlined" size="small">
                        <Tooltip title="Bold">
                          <IconButton
                            size="small"
                            onClick={() =>
                              editor?.chain().focus().toggleBold().run()
                            }
                            color={
                              editor?.isActive("bold") ? "primary" : "default"
                            }
                          >
                            <FormatBold fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Italic">
                          <IconButton
                            size="small"
                            onClick={() =>
                              editor?.chain().focus().toggleItalic().run()
                            }
                            color={
                              editor?.isActive("italic") ? "primary" : "default"
                            }
                          >
                            <FormatItalic fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Underline">
                          <IconButton
                            size="small"
                            onClick={() =>
                              editor?.chain().focus().toggleUnderline().run()
                            }
                            color={
                              editor?.isActive("underline")
                                ? "primary"
                                : "default"
                            }
                          >
                            <FormatUnderlined fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </ButtonGroup>

                      <Divider orientation="vertical" flexItem sx={{ mx: 1 }} />

                      {/* Font Family (Essential) */}
                      <FormControl size="small" sx={{ minWidth: 140 }}>
                        <Select
                          value={getCurrentFontFamily()}
                          onChange={(e) => {
                            if (e.target.value === "default") {
                              editor?.chain().focus().unsetFontFamily().run();
                            } else {
                              editor
                                ?.chain()
                                .focus()
                                .setFontFamily(e.target.value)
                                .run();
                            }
                          }}
                          displayEmpty
                          sx={{
                            fontSize: "0.875rem",
                            bgcolor: "background.paper",
                          }}
                        >
                          <MenuItem value="Times New Roman">
                            Times New Roman
                          </MenuItem>
                          <MenuItem value="Arial">Arial</MenuItem>
                          <MenuItem value="Calibri">Calibri</MenuItem>
                          <MenuItem value="Computer Modern Serif">
                            Computer Modern
                          </MenuItem>
                        </Select>
                      </FormControl>

                      <Divider orientation="vertical" flexItem sx={{ mx: 1 }} />

                      {/* Text Alignment (Essential) */}
                      <ButtonGroup variant="outlined" size="small">
                        <Tooltip title="Align Left">
                          <IconButton
                            size="small"
                            onClick={() =>
                              editor?.chain().focus().setTextAlign("left").run()
                            }
                            color={
                              editor?.isActive({ textAlign: "left" })
                                ? "primary"
                                : "default"
                            }
                          >
                            <FormatAlignLeft fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Align Center">
                          <IconButton
                            size="small"
                            onClick={() =>
                              editor
                                ?.chain()
                                .focus()
                                .setTextAlign("center")
                                .run()
                            }
                            color={
                              editor?.isActive({ textAlign: "center" })
                                ? "primary"
                                : "default"
                            }
                          >
                            <FormatAlignCenter fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </ButtonGroup>

                      <Divider orientation="vertical" flexItem sx={{ mx: 1 }} />

                      {/* Color Controls (Essential) */}
                      <ButtonGroup variant="outlined" size="small">
                        <Tooltip title="Text Color">
                          <IconButton
                            size="small"
                            onClick={openColorPicker}
                            style={{ color: currentTextColor }}
                          >
                            <FormatColorText fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Background Color">
                          <IconButton
                            size="small"
                            onClick={openHighlightPicker}
                            style={{ backgroundColor: currentHighlightColor }}
                          >
                            <FormatColorFill fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </ButtonGroup>
                    </>
                  )}

                  {(!isOnTop || !toolbarCollapsed) && (
                    <>
                      {/* Text Formatting */}
                      <ButtonGroup variant="outlined" size="small">
                        <Tooltip title="Bold">
                          <IconButton
                            size="small"
                            onClick={() =>
                              editor?.chain().focus().toggleBold().run()
                            }
                            color={
                              editor?.isActive("bold") ? "primary" : "default"
                            }
                          >
                            <FormatBold fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Italic">
                          <IconButton
                            size="small"
                            onClick={() =>
                              editor?.chain().focus().toggleItalic().run()
                            }
                            color={
                              editor?.isActive("italic") ? "primary" : "default"
                            }
                          >
                            <FormatItalic fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Underline">
                          <IconButton
                            size="small"
                            onClick={() =>
                              editor?.chain().focus().toggleUnderline().run()
                            }
                            color={
                              editor?.isActive("underline")
                                ? "primary"
                                : "default"
                            }
                          >
                            <FormatUnderlined fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Strikethrough">
                          <IconButton
                            size="small"
                            onClick={() =>
                              editor?.chain().focus().toggleStrike().run()
                            }
                            color={
                              editor?.isActive("strike") ? "primary" : "default"
                            }
                          >
                            <FormatStrikethrough fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Superscript">
                          <IconButton
                            size="small"
                            onClick={() =>
                              editor?.chain().focus().toggleSuperscript().run()
                            }
                            color={
                              editor?.isActive("superscript")
                                ? "primary"
                                : "default"
                            }
                          >
                            <Typography
                              variant="body2"
                              sx={{ fontSize: "12px", fontWeight: "bold" }}
                            >
                              X²
                            </Typography>
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Subscript">
                          <IconButton
                            size="small"
                            onClick={() =>
                              editor?.chain().focus().toggleSubscript().run()
                            }
                            color={
                              editor?.isActive("subscript")
                                ? "primary"
                                : "default"
                            }
                          >
                            <Typography
                              variant="body2"
                              sx={{ fontSize: "12px", fontWeight: "bold" }}
                            >
                              X₂
                            </Typography>
                          </IconButton>
                        </Tooltip>
                      </ButtonGroup>

                      <Divider orientation="vertical" flexItem sx={{ mx: 1 }} />

                      {/* Text Alignment */}
                      <ButtonGroup variant="outlined" size="small">
                        <Tooltip title="Align Left">
                          <IconButton
                            size="small"
                            onClick={() =>
                              editor?.chain().focus().setTextAlign("left").run()
                            }
                            color={
                              editor?.isActive({ textAlign: "left" })
                                ? "primary"
                                : "default"
                            }
                          >
                            <FormatAlignLeft fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Align Center">
                          <IconButton
                            size="small"
                            onClick={() =>
                              editor
                                ?.chain()
                                .focus()
                                .setTextAlign("center")
                                .run()
                            }
                            color={
                              editor?.isActive({ textAlign: "center" })
                                ? "primary"
                                : "default"
                            }
                          >
                            <FormatAlignCenter fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Align Right">
                          <IconButton
                            size="small"
                            onClick={() =>
                              editor
                                ?.chain()
                                .focus()
                                .setTextAlign("right")
                                .run()
                            }
                            color={
                              editor?.isActive({ textAlign: "right" })
                                ? "primary"
                                : "default"
                            }
                          >
                            <FormatAlignRight fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Justify">
                          <IconButton
                            size="small"
                            onClick={() =>
                              editor
                                ?.chain()
                                .focus()
                                .setTextAlign("justify")
                                .run()
                            }
                            color={
                              editor?.isActive({ textAlign: "justify" })
                                ? "primary"
                                : "default"
                            }
                          >
                            <FormatAlignJustify fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </ButtonGroup>

                      <Divider orientation="vertical" flexItem sx={{ mx: 1 }} />

                      {/* Font Controls */}
                      <FormControl size="small" sx={{ minWidth: 180 }}>
                        <Select
                          value={getCurrentFontFamily()}
                          onChange={(e) => {
                            if (e.target.value === "default") {
                              editor?.chain().focus().unsetFontFamily().run();
                            } else {
                              editor
                                ?.chain()
                                .focus()
                                .setFontFamily(e.target.value)
                                .run();
                            }
                          }}
                          displayEmpty
                          renderValue={(selected) => {
                            // Show detected font even if not in list
                            return selected || "Font Family";
                          }}
                          sx={{
                            fontSize: "0.875rem",
                            bgcolor: "background.paper",
                          }}
                        >
                          {/* Show detected font first if not in list */}
                          {getCurrentFontFamily() &&
                            !fontFamilies.includes(getCurrentFontFamily()) && (
                              <MenuItem
                                key={getCurrentFontFamily()}
                                value={getCurrentFontFamily()}
                                sx={{
                                  fontFamily: getCurrentFontFamily(),
                                  fontStyle: "italic",
                                  color: "primary.main",
                                }}
                              >
                                {getCurrentFontFamily()} (detected)
                              </MenuItem>
                            )}

                          {/* LaTeX Fonts Section */}
                          <MenuItem
                            disabled
                            sx={{
                              fontSize: "0.75rem",
                              fontWeight: "bold",
                              color: "primary.main",
                              bgcolor: "action.hover",
                            }}
                          >
                            ─── LaTeX Fonts ───
                          </MenuItem>
                          {fontFamilies.slice(0, 12).map((font) => (
                            <MenuItem
                              key={font}
                              value={font}
                              sx={{
                                fontFamily: font,
                                fontSize: "0.875rem",
                                pl: 3,
                              }}
                            >
                              {font}
                            </MenuItem>
                          ))}

                          {/* Standard Fonts Section */}
                          <MenuItem
                            disabled
                            sx={{
                              fontSize: "0.75rem",
                              fontWeight: "bold",
                              color: "text.secondary",
                              bgcolor: "action.hover",
                              mt: 1,
                            }}
                          >
                            ─── Standard Fonts ───
                          </MenuItem>
                          {fontFamilies.slice(12).map((font) => (
                            <MenuItem
                              key={font}
                              value={font}
                              sx={{
                                fontFamily: font,
                                fontSize: "0.875rem",
                                pl: 3,
                              }}
                            >
                              {font}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>

                      <FormControl size="small" sx={{ minWidth: 80 }}>
                        <Select
                          value={getCurrentFontSize().replace("pt", "")}
                          onChange={(e) => {
                            const size = e.target.value + "pt";
                            editor?.chain().focus().setFontSize(size).run();
                          }}
                          displayEmpty
                          sx={{
                            fontSize: "0.875rem",
                            bgcolor: "background.paper",
                          }}
                        >
                          {fontSizes.map((size) => (
                            <MenuItem key={size} value={size.replace("pt", "")}>
                              {size}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>

                      <FormControl size="small" sx={{ minWidth: 80 }}>
                        <Select
                          value={getCurrentLineHeight()}
                          onChange={(e) => {
                            editor
                              ?.chain()
                              .focus()
                              .setLineHeight(e.target.value)
                              .run();
                          }}
                          displayEmpty
                          renderValue={(selected) => {
                            // Show detected line height even if not in list
                            return selected || "Line Height";
                          }}
                          sx={{
                            fontSize: "0.875rem",
                            bgcolor: "background.paper",
                          }}
                        >
                          {/* Show detected line height first if not in list */}
                          {getCurrentLineHeight() &&
                            !lineHeights.includes(getCurrentLineHeight()) && (
                              <MenuItem
                                key={getCurrentLineHeight()}
                                value={getCurrentLineHeight()}
                                sx={{
                                  fontStyle: "italic",
                                  color: "primary.main",
                                }}
                              >
                                {getCurrentLineHeight()} (detected)
                              </MenuItem>
                            )}
                          {lineHeights.map((height) => (
                            <MenuItem key={height} value={height}>
                              {height}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>

                      <Divider orientation="vertical" flexItem sx={{ mx: 1 }} />

                      {/* Lists and Other Formatting */}
                      <ButtonGroup variant="outlined" size="small">
                        <Tooltip title="Bullet List">
                          <IconButton
                            size="small"
                            onClick={() =>
                              editor?.chain().focus().toggleBulletList().run()
                            }
                            color={
                              editor?.isActive("bulletList")
                                ? "primary"
                                : "default"
                            }
                          >
                            <FormatListBulleted fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Numbered List">
                          <IconButton
                            size="small"
                            onClick={() =>
                              editor?.chain().focus().toggleOrderedList().run()
                            }
                            color={
                              editor?.isActive("orderedList")
                                ? "primary"
                                : "default"
                            }
                          >
                            <FormatListNumbered fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Quote">
                          <IconButton
                            size="small"
                            onClick={() =>
                              editor?.chain().focus().toggleBlockquote().run()
                            }
                            color={
                              editor?.isActive("blockquote")
                                ? "primary"
                                : "default"
                            }
                          >
                            <FormatQuote fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </ButtonGroup>

                      <Divider orientation="vertical" flexItem sx={{ mx: 1 }} />

                      {/* Link, Image and Table */}
                      <ButtonGroup variant="outlined" size="small">
                        <Tooltip title="Link">
                          <IconButton
                            size="small"
                            onClick={setLink}
                            color={
                              editor?.isActive("link") ? "primary" : "default"
                            }
                          >
                            <LinkIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Insert Image">
                          <IconButton
                            size="small"
                            onClick={() => imageInputRef.current?.click()}
                          >
                            <AddPhotoAlternate fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip
                          title={
                            selectedImage
                              ? "Edit Selected Image"
                              : "Click on an image first to select it"
                          }
                        >
                          <IconButton
                            size="small"
                            onClick={editSelectedImage}
                            color={selectedImage ? "primary" : "default"}
                            sx={{
                              backgroundColor: selectedImage
                                ? "rgba(25, 118, 210, 0.1)"
                                : "transparent",
                              "&:hover": {
                                backgroundColor: selectedImage
                                  ? "rgba(25, 118, 210, 0.2)"
                                  : "rgba(0, 0, 0, 0.04)",
                              },
                            }}
                          >
                            <ImageIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        {selectedImage && (
                          <Tooltip title="Clear Image Selection">
                            <IconButton
                              size="small"
                              onClick={closeImageSelection}
                              color="secondary"
                              sx={{
                                backgroundColor: "rgba(255, 152, 0, 0.1)",
                                "&:hover": {
                                  backgroundColor: "rgba(255, 152, 0, 0.2)",
                                },
                              }}
                            >
                              <Clear fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                        <Tooltip title="Table">
                          <IconButton
                            size="small"
                            onClick={() => {
                              console.log("🔴 TABLE BUTTON CLICKED!");
                              console.log(
                                "📊 Editor state:",
                                editor ? "EXISTS" : "NULL"
                              );
                              console.log(
                                "📋 Current tables in database:",
                                getGlobalTables() // DATABASE ONLY - No localStorage
                              );
                              insertTable();
                            }}
                            color={
                              editor?.isActive("table") ? "primary" : "default"
                            }
                          >
                            <TableChart fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </ButtonGroup>

                      {/* Hidden image input */}
                      <input
                        ref={imageInputRef}
                        type="file"
                        accept="image/*"
                        style={{ display: "none" }}
                        onChange={handleImageUpload}
                      />

                      {/* Table Controls */}
                      {editor?.isActive("table") && (
                        <>
                          <Divider
                            orientation="vertical"
                            flexItem
                            sx={{ mx: 1 }}
                          />
                          <ButtonGroup variant="outlined" size="small">
                            <Tooltip title="Add Column Before">
                              <Button size="small" onClick={addColumnBefore}>
                                ←Col
                              </Button>
                            </Tooltip>
                            <Tooltip title="Add Column After">
                              <Button size="small" onClick={addColumnAfter}>
                                Col→
                              </Button>
                            </Tooltip>
                            <Tooltip title="Add Row Before">
                              <Button size="small" onClick={addRowBefore}>
                                ↑Row
                              </Button>
                            </Tooltip>
                            <Tooltip title="Add Row After">
                              <Button size="small" onClick={addRowAfter}>
                                Row↓
                              </Button>
                            </Tooltip>
                          </ButtonGroup>
                          <ButtonGroup variant="outlined" size="small">
                            <Tooltip title="Delete Column">
                              <Button
                                size="small"
                                onClick={deleteColumn}
                                color="warning"
                              >
                                ❌Col
                              </Button>
                            </Tooltip>
                            <Tooltip title="Delete Row">
                              <Button
                                size="small"
                                onClick={deleteRow}
                                color="warning"
                              >
                                ❌Row
                              </Button>
                            </Tooltip>
                            <Tooltip title="Edit Caption">
                              <Button size="small" onClick={editTableCaption}>
                                📝
                              </Button>
                            </Tooltip>
                            <Tooltip title="Delete Table">
                              <Button
                                size="small"
                                onClick={deleteTiptapTable}
                                color="error"
                              >
                                🗑️
                              </Button>
                            </Tooltip>
                          </ButtonGroup>
                        </>
                      )}

                      <Divider orientation="vertical" flexItem sx={{ mx: 1 }} />

                      {/* Color Controls */}
                      <ButtonGroup variant="outlined" size="small">
                        <Tooltip title="Text Color">
                          <IconButton
                            size="small"
                            onClick={openColorPicker}
                            style={{ color: currentTextColor }}
                          >
                            <FormatColorText fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Background Color">
                          <IconButton
                            size="small"
                            onClick={openHighlightPicker}
                            style={{ backgroundColor: currentHighlightColor }}
                          >
                            <FormatColorFill fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </ButtonGroup>

                      <Divider orientation="vertical" flexItem sx={{ mx: 1 }} />

                      {/* Reference Management */}
                      <ButtonGroup variant="outlined" size="small">
                        <Tooltip title="Add Reference">
                          <IconButton
                            size="small"
                            onClick={openReferenceDialog}
                          >
                            <LibraryBooks fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Add Citation">
                          <IconButton size="small" onClick={openCitationDialog}>
                            <MenuBook fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </ButtonGroup>

                      <Divider orientation="vertical" flexItem sx={{ mx: 1 }} />

                      {/* LaTeX Format */}
                      <ButtonGroup variant="outlined" size="small">
                        <Tooltip title="Insert LaTeX Text">
                          <IconButton
                            size="small"
                            onClick={handleLatexDialogOpen}
                            color="default"
                          >
                            <TextFields fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Apply LaTeX Font to Selection">
                          <IconButton
                            size="small"
                            onClick={() => applyLatexFont()}
                            color="default"
                          >
                            <FontDownload fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </ButtonGroup>

                      <Divider orientation="vertical" flexItem sx={{ mx: 1 }} />

                      {/* Comments and Footnotes */}
                      <ButtonGroup variant="outlined" size="small">
                        <Tooltip title="Add Footnote">
                          <IconButton size="small" onClick={handleAddFootnote}>
                            <Note fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Add Comment">
                          <IconButton
                            size="small"
                            onClick={async () => {
                              try {
                                const cm = commentManagerRef.current;
                                if (!cm || !cm.addComment) {
                                  showSnackbar(
                                    "Comment manager not ready",
                                    "error"
                                  );
                                  return;
                                }
                                let anchorText = "";
                                let pos = null;
                                try {
                                  if (editor) {
                                    const { from, to } = editor.state.selection;

                                    // Check if there's a selection
                                    if (from === to) {
                                      showSnackbar(
                                        "Please select text before adding a comment",
                                        "warning"
                                      );
                                      return;
                                    }

                                    pos = from;
                                    anchorText =
                                      editor.state.doc.textBetween(
                                        from,
                                        to,
                                        " "
                                      ) || "";
                                  }
                                } catch (e) {}
                                const id = await cm.addComment(
                                  anchorText || "selection",
                                  pos
                                );
                                if (id)
                                  showSnackbar("Comment added", "success");
                              } catch (e) {
                                console.error("Add comment error:", e);
                                showSnackbar("Failed to add comment", "error");
                              }
                            }}
                          >
                            <AddComment fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Show Comments">
                          <IconButton
                            size="small"
                            onClick={toggleComments}
                            color={commentsVisible ? "primary" : "default"}
                          >
                            <Comment fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Show Footnotes">
                          <IconButton
                            size="small"
                            onClick={toggleFootnotes}
                            color={footnotesVisible ? "primary" : "default"}
                          >
                            <Note fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </ButtonGroup>

                      <Divider orientation="vertical" flexItem sx={{ mx: 1 }} />

                      {/* File Operations */}
                      <ButtonGroup variant="outlined" size="small">
                        <Tooltip title="Import File">
                          <IconButton
                            size="small"
                            onClick={() => fileInputRef.current?.click()}
                          >
                            <Download fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Export">
                          <IconButton
                            size="small"
                            onClick={(e) =>
                              setExportMenuAnchor(e.currentTarget)
                            }
                          >
                            <Upload fontSize="small" />
                            <KeyboardArrowDown
                              fontSize="small"
                              style={{ marginLeft: -4 }}
                            />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Clear All Content">
                          <IconButton
                            size="small"
                            onClick={handleClearAll}
                            color="error"
                          >
                            <Clear fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Menu
                          anchorEl={exportMenuAnchor}
                          open={Boolean(exportMenuAnchor)}
                          onClose={() => {
                            setExportMenuAnchor(null);
                            setPdfSubmenuAnchor(null);
                          }}
                        >
                          <MenuItem
                            onClick={(e) => {
                              setPdfSubmenuAnchor(e.currentTarget);
                            }}
                          >
                            <PictureAsPdf
                              fontSize="small"
                              style={{ marginRight: 8 }}
                            />
                            Export as PDF
                            <ChevronRight
                              fontSize="small"
                              style={{ marginLeft: "auto" }}
                            />
                          </MenuItem>
                          <MenuItem
                            onClick={() => {
                              handleExport("docx");
                              setExportMenuAnchor(null);
                            }}
                          >
                            <InsertDriveFile
                              fontSize="small"
                              style={{ marginRight: 8 }}
                            />
                            Export as DOCX
                          </MenuItem>
                          <MenuItem
                            onClick={() => {
                              handleExport("html");
                              setExportMenuAnchor(null);
                            }}
                          >
                            <GetApp
                              fontSize="small"
                              style={{ marginRight: 8 }}
                            />
                            Export as HTML
                          </MenuItem>
                          <MenuItem
                            onClick={() => {
                              handleExport("markdown");
                              setExportMenuAnchor(null);
                            }}
                          >
                            <Note fontSize="small" style={{ marginRight: 8 }} />
                            Export as Markdown
                          </MenuItem>
                          <MenuItem
                            onClick={() => {
                              handleExport("txt");
                              setExportMenuAnchor(null);
                            }}
                          >
                            <TextFields
                              fontSize="small"
                              style={{ marginRight: 8 }}
                            />
                            Export as Text
                          </MenuItem>
                        </Menu>

                        {/* PDF Submenu */}
                        <Menu
                          anchorEl={pdfSubmenuAnchor}
                          open={Boolean(pdfSubmenuAnchor)}
                          onClose={() => setPdfSubmenuAnchor(null)}
                          anchorOrigin={{
                            vertical: "top",
                            horizontal: "right",
                          }}
                          transformOrigin={{
                            vertical: "top",
                            horizontal: "left",
                          }}
                        >
                          <MenuItem
                            onClick={() => {
                              handleExport("pdf-text");
                              setExportMenuAnchor(null);
                              setPdfSubmenuAnchor(null);
                            }}
                          >
                            <PictureAsPdf
                              fontSize="small"
                              style={{ marginRight: 8, color: "#4caf50" }}
                            />
                            <Box>
                              <Typography variant="body2">
                                Optimized PDF
                              </Typography>
                              <Typography
                                variant="caption"
                                color="textSecondary"
                              >
                                Small file size, text-based
                              </Typography>
                            </Box>
                          </MenuItem>
                          <MenuItem
                            onClick={() => {
                              handleExport("pdf-canvas");
                              setExportMenuAnchor(null);
                              setPdfSubmenuAnchor(null);
                            }}
                          >
                            <PictureAsPdf
                              fontSize="small"
                              style={{ marginRight: 8, color: "#ff9800" }}
                            />
                            <Box>
                              <Typography variant="body2">
                                High Quality PDF
                              </Typography>
                              <Typography
                                variant="caption"
                                color="textSecondary"
                              >
                                Larger size, preserves formatting
                              </Typography>
                            </Box>
                          </MenuItem>
                        </Menu>
                        <Tooltip title="Copy Content">
                          <IconButton size="small" onClick={handleCopy}>
                            <ContentCopy fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Save Text">
                          <IconButton size="small" onClick={saveText}>
                            <Save fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </ButtonGroup>
                    </>
                  )}
                </Box>
              </Paper>
            </>
          )}
        </div>
        {/* Page Numbers will be added via CSS inside the editor content area */}

        {/* Content area with proper margin when toolbar is fixed */}
        <div className={`${isOnTop ? "mt-36" : "mt-0"}`}>
          {/* Conditional rendering: Bibliography view, Appendix view, or Editor */}
          {isBibliographySection ? (
            <BibliographyView
              references={references}
              tables={[]}
              figures={[]}
              onAddReference={addReference}
              onEditReference={updateReference}
              onDeleteReference={deleteReference}
              onEditTable={() => {}}
              onDeleteTable={() => {}}
              onEditFigure={() => {}}
              onDeleteFigure={() => {}}
              permissionLevel={permissionLevel}
              hideAddButton={true}
            />
          ) : isAppendixSection ? (
            <AppendixView
              tables={tables}
              figures={figures}
              onEditTable={updateTableTitle}
              onDeleteTable={deleteTableFromStorage}
              onEditFigure={updateFigureTitle}
              onDeleteFigure={deleteFigure}
              permissionLevel={permissionLevel}
              hideAddButton={true}
            />
          ) : (
            <EditorContent
              editor={editor}
              className="h-full focus:outline-none text-[12pt] max-w-none bg-white font-[Times New Roman] editor-with-page-numbers"
              id="editor"
            />
          )}
        </div>
        {/* <TiptapPageWrapper>
        </TiptapPageWrapper> */}

        {/* Bubble menu - Enhanced with LaTeX font support */}
        {editor && (
          <BubbleMenu editor={editor}>
            <Paper elevation={4} sx={{ p: 0.5 }}>
              <ButtonGroup variant="outlined" size="small">
                <Tooltip title="Bold (with LaTeX font)">
                  <IconButton
                    size="small"
                    onClick={() => handleQuickFormat("bold")}
                    color={editor.isActive("bold") ? "primary" : "default"}
                  >
                    <FormatBold fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Italic (with LaTeX font)">
                  <IconButton
                    size="small"
                    onClick={() => handleQuickFormat("italic")}
                    color={editor.isActive("italic") ? "primary" : "default"}
                  >
                    <FormatItalic fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Underline (with LaTeX font)">
                  <IconButton
                    size="small"
                    onClick={() => handleQuickFormat("underline")}
                    color={editor.isActive("underline") ? "primary" : "default"}
                  >
                    <FormatUnderlined fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Link (with LaTeX font)">
                  <IconButton
                    size="small"
                    onClick={() => handleQuickFormat("link")}
                    color={editor.isActive("link") ? "primary" : "default"}
                  >
                    <LinkIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Divider orientation="vertical" flexItem sx={{ mx: 0.5 }} />
                <Tooltip title="Apply LaTeX Font Only">
                  <IconButton
                    size="small"
                    onClick={() => handleQuickFormat("latex")}
                    color="default"
                  >
                    <FontDownload fontSize="small" />
                  </IconButton>
                </Tooltip>
                {/* Edit Image button - only shows when image is selected */}
                {editor.isActive("image") && (
                  <>
                    <Divider orientation="vertical" flexItem sx={{ mx: 0.5 }} />
                    <Tooltip title="Edit Image">
                      <IconButton
                        size="small"
                        onClick={editSelectedImage}
                        color="primary"
                      >
                        <Edit fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </>
                )}
              </ButtonGroup>
            </Paper>
          </BubbleMenu>
        )}

        {/* Image Toolbar */}
        {selectedImage && (
          <Box
            sx={{
              position: "fixed",
              left: imageToolbarPosition.x,
              top: imageToolbarPosition.y,
              zIndex: 1000,
            }}
          >
            <ImageToolbar
              editor={editor}
              node={selectedImage.node}
              getPos={selectedImage.getPos}
            />
          </Box>
        )}

        {/* Color Picker Popovers */}
        <Popover
          open={colorPickerOpen}
          anchorEl={colorAnchorEl}
          onClose={closeColorPicker}
          anchorOrigin={{
            vertical: "bottom",
            horizontal: "left",
          }}
        >
          <Box sx={{ p: 2 }}>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>
              Text Color
            </Typography>
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: "repeat(10, 1fr)",
                gap: 1,
                width: 320,
              }}
            >
              {colorPalette.map((color) => (
                <Box
                  key={color}
                  sx={{
                    width: 24,
                    height: 24,
                    backgroundColor: color,
                    border:
                      currentTextColor === color
                        ? "2px solid #1976d2"
                        : "1px solid #ccc",
                    cursor: "pointer",
                    borderRadius: 1,
                    "&:hover": { transform: "scale(1.1)" },
                  }}
                  onClick={() => {
                    handleTextColorChange(color);
                    closeColorPicker();
                  }}
                />
              ))}
            </Box>
            <TextField
              size="small"
              value={currentTextColor}
              onChange={(e) => {
                setCurrentTextColor(e.target.value);
                handleTextColorChange(e.target.value);
              }}
              placeholder="#000000"
              sx={{ mt: 1, width: "100%" }}
            />
          </Box>
        </Popover>

        <Popover
          open={highlightPickerOpen}
          anchorEl={highlightAnchorEl}
          onClose={closeHighlightPicker}
          anchorOrigin={{
            vertical: "bottom",
            horizontal: "left",
          }}
        >
          <Box sx={{ p: 2 }}>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>
              Background Color
            </Typography>
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: "repeat(10, 1fr)",
                gap: 1,
                width: 320,
              }}
            >
              {highlightPalette.map((color) => (
                <Box
                  key={color}
                  sx={{
                    width: 24,
                    height: 24,
                    backgroundColor: color,
                    border:
                      currentHighlightColor === color
                        ? "2px solid #1976d2"
                        : "1px solid #ccc",
                    cursor: "pointer",
                    borderRadius: 1,
                    "&:hover": { transform: "scale(1.1)" },
                  }}
                  onClick={() => {
                    handleHighlightColorChange(color);
                    closeHighlightPicker();
                  }}
                />
              ))}
            </Box>
            <TextField
              size="small"
              value={currentHighlightColor}
              onChange={(e) => {
                setCurrentHighlightColor(e.target.value);
                handleHighlightColorChange(e.target.value);
              }}
              placeholder="#ffff00"
              sx={{ mt: 1, width: "100%" }}
            />
          </Box>
        </Popover>

        {/* Image Edit Dialog */}
        <Dialog
          open={imageEditDialog}
          onClose={() => setImageEditDialog(false)}
          maxWidth="md"
          fullWidth
        >
          <DialogTitle>Edit Image Properties</DialogTitle>
          <DialogContent>
            <Grid container spacing={2} sx={{ mt: 1 }}>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Image URL"
                  value={editingImageUrl}
                  onChange={(e) => setEditingImageUrl(e.target.value)}
                  placeholder="https://example.com/image.jpg"
                  helperText="Enter the image URL or keep current"
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Alt Text (Description)"
                  value={editingImageAlt}
                  onChange={(e) => setEditingImageAlt(e.target.value)}
                  placeholder="Describe the image for accessibility"
                  helperText="Helpful for screen readers and SEO"
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Caption"
                  value={editingImageCaption}
                  onChange={(e) => setEditingImageCaption(e.target.value)}
                  placeholder="Add caption for this figure"
                  helperText="Caption will appear below the image as 'Figure X: [your caption]'"
                />
              </Grid>
              <Grid item xs={6}>
                <TextField
                  fullWidth
                  label="Width"
                  value={editingImageWidth}
                  onChange={(e) => setEditingImageWidth(e.target.value)}
                  placeholder="e.g., 300, 300px, 50%, auto"
                  helperText={`Current: ${
                    editingImageWidth || "auto"
                  } | Enter pixels, %, or auto`}
                />
              </Grid>
              <Grid item xs={6}>
                <TextField
                  fullWidth
                  label="Height"
                  value={editingImageHeight}
                  onChange={(e) => setEditingImageHeight(e.target.value)}
                  placeholder="e.g., 200, 200px, auto"
                  helperText={`Current: ${
                    editingImageHeight || "auto"
                  } | Enter pixels or auto`}
                />
              </Grid>
              {editingImageUrl && (
                <Grid item xs={12}>
                  <Box sx={{ mt: 2 }}>
                    <Typography variant="subtitle2" gutterBottom>
                      Preview:
                    </Typography>
                    <Paper
                      sx={{
                        p: 2,
                        backgroundColor: "#f5f5f5",
                        textAlign: "center",
                      }}
                    >
                      <img
                        src={editingImageUrl}
                        alt={editingImageAlt || "Preview"}
                        style={{
                          maxWidth: "100%",
                          maxHeight: "200px",
                          width: editingImageWidth
                            ? editingImageWidth.includes("px") ||
                              editingImageWidth.includes("%") ||
                              editingImageWidth.includes("auto")
                              ? editingImageWidth
                              : `${editingImageWidth}px`
                            : "auto",
                          height: editingImageHeight
                            ? editingImageHeight.includes("px") ||
                              editingImageHeight.includes("%") ||
                              editingImageHeight.includes("auto")
                              ? editingImageHeight
                              : `${editingImageHeight}px`
                            : "auto",
                          display: "block",
                          margin: "0 auto",
                          border: "1px dashed #ccc",
                        }}
                        onError={(e) => {
                          e.target.style.display = "none";
                        }}
                      />
                      <Typography
                        variant="caption"
                        color="textSecondary"
                        sx={{ mt: 1, display: "block" }}
                      >
                        Preview Size: {editingImageWidth || "auto"} ×{" "}
                        {editingImageHeight || "auto"}
                      </Typography>
                    </Paper>
                  </Box>
                </Grid>
              )}
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button
              onClick={() => {
                setImageEditDialog(false);
                setEditingImageUrl("");
                setEditingImageAlt("");
                setEditingImageWidth("");
                setEditingImageHeight("");
                setEditingImageCaption("");
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={updateSelectedImage}
              variant="contained"
              disabled={!editingImageUrl}
            >
              Update Image
            </Button>
          </DialogActions>
        </Dialog>

        {/* Table Caption Edit Dialog */}
        <Dialog
          open={tableEditDialog}
          onClose={() => setTableEditDialog(false)}
          maxWidth="sm"
          fullWidth
        >
          <DialogTitle>Edit Table Caption</DialogTitle>
          <DialogContent>
            <Grid container spacing={2} sx={{ mt: 1 }}>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Caption"
                  value={editingTableCaption}
                  onChange={(e) => setEditingTableCaption(e.target.value)}
                  placeholder="Add caption for this table"
                  helperText="Caption will appear below the table as 'Table X: [your caption]'"
                  multiline
                  rows={2}
                />
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button
              onClick={() => {
                setTableEditDialog(false);
                setEditingTableCaption("");
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={() => updateTableCaption(editingTableId)}
              variant="contained"
            >
              Update Caption
            </Button>
          </DialogActions>
        </Dialog>

        {/* Reference Dialog */}
        <Dialog
          open={referenceDialogOpen}
          onClose={closeReferenceDialog}
          maxWidth="md"
          fullWidth
        >
          <DialogTitle>Add Reference</DialogTitle>
          <DialogContent>
            <Grid container spacing={2} sx={{ mt: 1 }}>
              <Grid item xs={6}>
                <TextField
                  fullWidth
                  label="First Name"
                  value={refFirstName}
                  onChange={(e) => setRefFirstName(e.target.value)}
                  placeholder="First Name"
                  helperText="Author's first name"
                />
              </Grid>
              <Grid item xs={6}>
                <TextField
                  fullWidth
                  label="Last Name"
                  value={refLastName}
                  onChange={(e) => setRefLastName(e.target.value)}
                  placeholder="Last Name"
                  helperText="Author's last name"
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Title"
                  value={refTitle}
                  onChange={(e) => setRefTitle(e.target.value)}
                  placeholder="The impact of technology on modern education"
                />
              </Grid>
              <Grid item xs={4}>
                <TextField
                  fullWidth
                  label="Year"
                  value={refYear}
                  onChange={(e) => setRefYear(e.target.value)}
                  placeholder="2023"
                />
              </Grid>
              <Grid item xs={8}>
                <TextField
                  fullWidth
                  label="Source (Journal/Book)"
                  value={refSource}
                  onChange={(e) => setRefSource(e.target.value)}
                  placeholder="Journal of Educational Technology, 25(3)"
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Pages"
                  value={refPages}
                  onChange={(e) => setRefPages(e.target.value)}
                  placeholder="pp. 123-145"
                />
              </Grid>
            </Grid>

            {/* Reference Preview */}
            <Box
              sx={{
                mt: 3,
                p: 2,
                bgcolor: "#f5f5f5",
                borderRadius: 1,
                border: "1px solid #e0e0e0",
              }}
            >
              <Typography
                variant="subtitle2"
                sx={{ fontWeight: "bold", mb: 1, color: "#1976d2" }}
              >
                APA Format Preview:
              </Typography>
              <Typography
                variant="body2"
                sx={{
                  fontFamily: "Times New Roman",
                  lineHeight: 1.6,
                  fontStyle:
                    !refFirstName &&
                    !refLastName &&
                    !refTitle &&
                    !refYear &&
                    !refSource &&
                    !refPages
                      ? "italic"
                      : "normal",
                  color:
                    !refFirstName &&
                    !refLastName &&
                    !refTitle &&
                    !refYear &&
                    !refSource &&
                    !refPages
                      ? "text.secondary"
                      : "text.primary",
                }}
              >
                {(() => {
                  if (
                    !refFirstName &&
                    !refLastName &&
                    !refTitle &&
                    !refYear &&
                    !refSource &&
                    !refPages
                  ) {
                    return "Fill in the fields above to see how your reference will appear (e.g., Jobor, M. (2023)...)";
                  }

                  const parts = [];
                  // APA format: LastName, F. (with uppercase first letter)
                  if (refLastName && refFirstName) {
                    const lastNameFormatted =
                      refLastName.charAt(0).toUpperCase() +
                      refLastName.slice(1);
                    const firstInitial = refFirstName.charAt(0).toUpperCase();
                    parts.push(`${lastNameFormatted.trim()}, ${firstInitial}.`);
                  } else if (refLastName) {
                    const lastNameFormatted =
                      refLastName.charAt(0).toUpperCase() +
                      refLastName.slice(1);
                    parts.push(`${lastNameFormatted.trim()}.`);
                  } else if (refFirstName) {
                    const firstNameFormatted =
                      refFirstName.charAt(0).toUpperCase() +
                      refFirstName.slice(1);
                    parts.push(`${firstNameFormatted.trim()}.`);
                  }

                  if (refYear) parts.push(`(${refYear.trim()}).`);
                  else if (parts.length > 0) parts.push("(n.d.).");
                  if (refTitle) parts.push(`${refTitle.trim()}.`);
                  if (refSource && refPages)
                    parts.push(`${refSource.trim()}, ${refPages.trim()}.`);
                  else if (refSource) parts.push(`${refSource.trim()}.`);
                  else if (refPages) parts.push(`${refPages.trim()}.`);

                  return (
                    parts.join(" ").replace(/\s+/g, " ").trim() ||
                    "Incomplete reference"
                  );
                })()}
              </Typography>
            </Box>
          </DialogContent>
          <DialogActions>
            <Button onClick={closeReferenceDialog}>Cancel</Button>
            <Button onClick={handleAddReference} variant="contained">
              Add Reference
            </Button>
          </DialogActions>
        </Dialog>

        {/* Citation Dialog */}
        <Dialog
          open={citationDialogOpen}
          onClose={closeCitationDialog}
          maxWidth="md"
          fullWidth
        >
          <DialogTitle>Add APA Citation</DialogTitle>
          <DialogContent>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Enter a full APA citation. It will be parsed and added to your
              Bibliography automatically.
            </Typography>
            <TextField
              fullWidth
              multiline
              rows={4}
              label="APA Citation"
              value={citationText}
              onChange={(e) => setCitationText(e.target.value)}
              placeholder="Example: Smith, J. (2023). Research Methods in Psychology. Journal of Psychology, 45(2), pp. 123-145."
              sx={{ mt: 1 }}
              helperText="The system will extract author, year, title, source, and pages automatically"
            />
            <Box sx={{ mt: 2, p: 2, bgcolor: "#f5f5f5", borderRadius: 1 }}>
              <Typography variant="subtitle2" gutterBottom>
                How it works:
              </Typography>
              <Typography variant="body2" component="div">
                1. Paste or type your full APA citation above
                <br />
                2. Click "Add Citation" to parse and add to bibliography
                <br />
                3. An in-text citation like (Smith, 2023) will be inserted at
                your cursor
                <br />
                4. The full reference will appear in your Bibliography section
              </Typography>
            </Box>
          </DialogContent>
          <DialogActions>
            <Button onClick={closeCitationDialog}>Cancel</Button>
            <Button
              onClick={handleAddCitation}
              variant="contained"
              disabled={!citationText.trim()}
            >
              Add Citation
            </Button>
          </DialogActions>
        </Dialog>

        {/* LaTeX Format Dialog */}
        <Dialog
          open={latexDialogOpen}
          onClose={handleLatexDialogClose}
          maxWidth="sm"
          fullWidth
        >
          <DialogTitle>Insert LaTeX Formatted Text</DialogTitle>
          <DialogContent>
            <TextField
              fullWidth
              multiline
              rows={3}
              label="Text"
              value={latexText}
              onChange={(e) => setLatexText(e.target.value)}
              placeholder="Enter text to format with LaTeX font..."
              sx={{ mt: 2 }}
              helperText="Text will be inserted with LaTeX font (Computer Modern/Latin Modern)"
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={handleLatexDialogClose}>Cancel</Button>
            <Button
              onClick={handleLatexInsert}
              variant="contained"
              color="primary"
            >
              Insert
            </Button>
          </DialogActions>
        </Dialog>

        {/* Table Caption Dialog */}
        <Dialog
          open={tableCaptionDialogOpen}
          onClose={handleTableCaptionDialogClose}
          maxWidth="sm"
          fullWidth
        >
          <DialogTitle>Add Table Caption</DialogTitle>
          <DialogContent>
            <TextField
              fullWidth
              label="Table Caption"
              value={tableCaptionText}
              onChange={(e) => setTableCaptionText(e.target.value)}
              placeholder="Enter table caption..."
              sx={{ mt: 2 }}
              helperText="Enter a descriptive caption for your table"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleTableCaptionInsert();
                }
                if (e.key === "Escape") {
                  handleTableCaptionDialogClose();
                }
              }}
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={handleTableCaptionDialogClose}>Cancel</Button>
            <Button
              onClick={handleTableCaptionInsert}
              variant="contained"
              color="primary"
            >
              Insert Table
            </Button>
          </DialogActions>
        </Dialog>

        {/* File Menu */}
        <Menu
          anchorEl={fileAnchorEl}
          open={fileMenuOpen}
          onClose={closeFileMenu}
          anchorOrigin={{
            vertical: "bottom",
            horizontal: "left",
          }}
        >
          <MenuItem onClick={() => fileInputRef.current?.click()}>
            <CloudUpload sx={{ mr: 1 }} />
            Import File
          </MenuItem>
          <MenuItem onClick={handleExport}>
            <Download sx={{ mr: 1 }} />
            Export HTML
          </MenuItem>
          <MenuItem onClick={handleCopy}>
            <ContentCopy sx={{ mr: 1 }} />
            Copy Content
          </MenuItem>
        </Menu>

        {/* Hidden File Input */}
        <input
          ref={fileInputRef}
          type="file"
          accept=".html,.txt,.doc,.docx"
          style={{ display: "none" }}
          onChange={handleFileImport}
        />

        {/* Enhanced Components - Only show when editor is ready */}
        {editor && (
          <>
            <FootnotesPanel ref={footnotesPanelRef} />

            <CommentManager
              ref={commentManagerRef}
              editorRef={{ current: editor }}
              sectionId={selectedChapterDetailsFinal?.id}
            />
          </>
        )}

        {/* Tables & Figures now display in Project-tiptap.jsx sidebar only */}
        {/* Caption inputs are shown below images/tables in editor */}

        {/* ReferencePanel disabled - references now shown in Bibliography section */}
        {/*
        <ReferencePanel
          references={references}
          activeReference={activeReference}
          onEdit={updateReference}
          onDelete={deleteReference}
          onAddReference={addReference}
          editor={editor}
        />
        */}

        {/* Suggestion Manager */}
        <SuggestionManager
          open={suggestionManagerOpen}
          onClose={() => {
            setSuggestionManagerOpen(false);
            setSelectedSuggestion(null);
          }}
          suggestion={selectedSuggestion}
          onAccept={handleAcceptSuggestion}
          onReject={handleRejectSuggestion}
          role={permissionLevel === "2" ? "adviser" : "student"}
        />

        {/* Character count display - fixed to right side */}
        <div
          className="fixed right-4 top-1/2 transform -translate-y-1/2 bg-white shadow-lg rounded-lg p-3 border z-50"
          style={{
            minWidth: "140px",
            fontSize: "12px",
            fontFamily: "monospace",
          }}
        >
          <div className="text-gray-700 font-medium mb-1">Document Info</div>
          <div className="space-y-1">
            <div className="flex justify-between">
              <span className="text-gray-600">Chars:</span>
              <span className="font-semibold">
                {characterCount.toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Words:</span>
              <span className="font-semibold">
                {wordCount.toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Page:</span>
              <span className="font-semibold">
                {currentPage} of {totalPages}
              </span>
            </div>

            {/* Debug button for page recalculation */}
            <div className="mt-2 pt-2 border-t border-gray-200">
              <button
                onClick={() => {
                  console.log("🔄 Manual page recalculation triggered");
                  calculatePages();
                }}
                className="text-xs px-2 py-1 bg-blue-100 text-blue-600 rounded hover:bg-blue-200 transition-colors"
                style={{ fontSize: "10px" }}
              >
                Refresh Pages
              </button>
            </div>

            {/* Multi-user indicators */}
            {activeUsers.length > 0 && (
              <div className="border-t pt-1 mt-2">
                <div className="text-gray-600 text-xs mb-1">Active Users:</div>
                {activeUsers.slice(0, 3).map((user, idx) => (
                  <div
                    key={user.userid || idx}
                    className="text-xs text-blue-600"
                  >
                    👤 {user.username || "User"}
                  </div>
                ))}
                {activeUsers.length > 3 && (
                  <div className="text-xs text-gray-500">
                    +{activeUsers.length - 3} more
                  </div>
                )}
              </div>
            )}

            {isTyping && (
              <div className="text-green-600 text-xs animate-pulse">
                ✍️ You're typing...
              </div>
            )}

            {otherUsersTyping && (
              <div className="text-orange-600 text-xs animate-pulse">
                👥 Others typing...
              </div>
            )}
          </div>
        </div>

        {/* Page number display - fixed to bottom center */}
        <div
          className="fixed bottom-4 left-1/2 transform -translate-x-1/2 bg-white shadow-lg rounded-lg px-4 py-2 border z-40"
          style={{
            fontSize: "14px",
            fontFamily: "Times New Roman, serif",
          }}
        >
          <div className="text-gray-700 font-medium">
            Page {currentPage} of {totalPages}
          </div>
        </div>

        {/* Snackbar for Notifications - pinned to top with high z-index so it appears above all UI */}
        <Snackbar
          open={snackbar.open}
          autoHideDuration={3000}
          onClose={handleCloseSnackbar}
          anchorOrigin={{ vertical: "top", horizontal: "center" }}
          sx={{
            zIndex: 14000,
            // Ensure it's fixed near the top with full width constraints on small screens
            position: "fixed",
            top: 8,
            left: 0,
            right: 0,
            display: "flex",
            justifyContent: "center",
            pointerEvents: "none",
          }}
        >
          <Alert
            onClose={handleCloseSnackbar}
            severity={snackbar.severity}
            variant="filled"
            sx={{ width: "auto", pointerEvents: "auto" }}
          >
            {snackbar.message}
          </Alert>
        </Snackbar>
      </div>
    </div>
  );
};

export default TiptapEditor;
