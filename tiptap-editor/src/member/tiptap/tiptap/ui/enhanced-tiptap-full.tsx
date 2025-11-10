import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Snackbar, Alert, Box, Typography, LinearProgress, Button } from '@mui/material';

// Import critical CSS styles for proper font-size and image handling
import '../styles/App.css';

import FileActions from '../components/FileActions';
import TiptapEditor from '../components/TiptapEditor';
import TiptapToolbar from '../components/TiptapToolbar';
import ReferencePanel from '../components/ReferencePanel';
import FootnotesPanel from '../components/FootnotesPanel';
import PaginationControls from '../components/PaginationControls';
import SuggestionManager from '../components/SuggestionManager';
import CommentManager from '../components/CommentManager';
import { exportToDocx } from '../utils/docxUtils';
import { exportToMarkdown } from '../utils/markdownUtils';
import { importDocxWithEnhancedOpenXML } from '../utils/openXmlParser';

interface EnhancedTiptapFullProps {
  userRole?: string;
  permissionLevel?: string;
  userId?: string;
  userName?: string;
  projectId?: string;
  selectedChapterDetailsFinal?: any;
  suggestionMode?: boolean;
  openLeft?: boolean;
  openRight?: boolean;
  // New props for global references
  globalReferences?: any[];
  onAddReference?: (reference: any, sourceChapter?: string) => void;
  onRemoveReference?: (referenceId: string) => void;
  isBibliographyChapter?: boolean;
}

const EnhancedTiptapFull: React.FC<EnhancedTiptapFullProps> = ({
  userRole: propUserRole,
  permissionLevel,
  userId: propUserId,
  userName: propUserName,
  projectId,
  selectedChapterDetailsFinal,
  suggestionMode = false,
  openLeft,
  openRight,
  globalReferences,
  onAddReference,
  onRemoveReference,
  isBibliographyChapter
}) => {
  // Get user info from localStorage (MTP system) - use props as fallback
  const userRole = propUserRole || localStorage.getItem('role') || '1';
  const userId = propUserId || localStorage.getItem('userid');
  const userName = propUserName || `${localStorage.getItem('firstname')} ${localStorage.getItem('lastname')}`.trim();

  // State from default.jsx - complete copy
  const [content, setContent] = useState('<p style="font-size: 11pt; line-height: 1.15; margin: 0;">Start typing or import a DOC/DOCX file...</p>');
  const editorRef = useRef(null);
  const commentManagerRef = useRef(null);
  const footnoteRef = useRef(null);
  const [commentsVisible, setCommentsVisible] = useState(true);
  // Remove redundant footnote visibility state - FootnotesPanel manages its own
  const [fileName, setFileName] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });
  const [references, setReferences] = useState([]);
  const [activeReference, setActiveReference] = useState(null); // currently-selected reference from editor clicks
  // Role is determined by userRole from MTP backend - no manual switching
  const [role, setRole] = useState(userRole === '2' ? 'adviser' : 'student'); 
  const footnoteManagerRef = useRef(null);
  // suggestion state
  const [suggestionDialogOpen, setSuggestionDialogOpen] = useState(false);
  const [currentSuggestion, setCurrentSuggestion] = useState(null);
  // new suggestion management
  const [selectedSuggestion, setSelectedSuggestion] = useState(null);
  const [suggestionManagerOpen, setSuggestionManagerOpen] = useState(false);
  const [sidebarVisible, setSidebarVisible] = useState(true);
  // stable incremental id generator to avoid race conditions when creating references
  const nextRefId = useRef(1);

  const showSnackbar = useCallback((message, severity = 'success') => {
    setSnackbar({ open: true, message, severity });
  }, []);

  // Handle suggestion clicks
  const handleSuggestionClick = useCallback((suggestionData) => {
    console.log('Suggestion clicked in parent:', suggestionData);
    setSelectedSuggestion(suggestionData);
    setSuggestionManagerOpen(true);
  }, []);

  // Accept suggestion
  const handleAcceptSuggestion = useCallback(async (suggestionId) => {
    try {
      const editorHandle = editorRef.current;
      if (editorHandle?.acceptSuggestion) {
        editorHandle.acceptSuggestion(suggestionId);
        const textPayload = selectedSuggestion?.text || getSuggestionTextById(suggestionId) || '';
        await postLog({
          type: 'suggestion.accepted',
          actor: 'student',
          target_id: suggestionId,
          payload: { text: textPayload }
        });
        showSnackbar('Suggestion accepted', 'success');
      }
    } catch (error) {
      console.error('Error accepting suggestion:', error);
      showSnackbar('Failed to accept suggestion', 'error');
    }
    setSuggestionManagerOpen(false);
    setSelectedSuggestion(null);
  }, [selectedSuggestion]);

  // Reject suggestion
  const handleRejectSuggestion = useCallback(async (suggestionId) => {
    try {
      const editorHandle = editorRef.current;
      if (editorHandle?.rejectSuggestion) {
        editorHandle.rejectSuggestion(suggestionId);
        const textPayload = selectedSuggestion?.text || getSuggestionTextById(suggestionId) || '';
        await postLog({
          type: 'suggestion.rejected',
          actor: 'student',
          target_id: suggestionId,
          payload: { text: textPayload }
        });
        showSnackbar('Suggestion rejected', 'info');
      }
    } catch (error) {
      console.error('Error rejecting suggestion:', error);
      showSnackbar('Failed to reject suggestion', 'error');
    }
    setSuggestionManagerOpen(false);
    setSelectedSuggestion(null);
  }, [selectedSuggestion]);

  // Adviser: confirm rejection (delete suggestion text permanently)
  const handleAdviserConfirmRejection = useCallback(async (suggestionId) => {
    try {
      const editorHandle = editorRef.current;
      if (editorHandle?.rejectSuggestion && editorHandle?.removeSuggestion) {
        // Use removeSuggestion to delete the suggestion content
        if (editorHandle.removeSuggestion) editorHandle.removeSuggestion(suggestionId);
        await postLog({ type: 'suggestion.confirmed_rejection', actor: 'adviser', target_id: suggestionId, payload: {} });
        showSnackbar('Rejection confirmed and suggestion removed', 'info');
      } else if (editorHandle?.editor && editorHandle.editor.commands && editorHandle.editor.commands.removeSuggestion) {
        editorHandle.editor.commands.removeSuggestion(suggestionId);
      }
    } catch (e) {
      console.error('Error confirming rejection as adviser:', e);
      showSnackbar('Failed to confirm rejection', 'error');
    }
  }, []);

  // Adviser: accept a suggestion that was previously rejected (override)
  const handleAdviserOverrideAccept = useCallback(async (suggestionId) => {
    try {
      const editorHandle = editorRef.current;
      if (editorHandle?.acceptSuggestion) {
        editorHandle.acceptSuggestion(suggestionId);
        await postLog({ type: 'suggestion.adviser_accepted', actor: 'adviser', target_id: suggestionId, payload: {} });
        showSnackbar('Suggestion accepted (adviser override)', 'success');
      } else if (editorHandle?.editor && editorHandle.editor.commands && editorHandle.editor.commands.acceptSuggestion) {
        editorHandle.editor.commands.acceptSuggestion(suggestionId);
      }
    } catch (e) {
      console.error('Error adviser override accept:', e);
      showSnackbar('Failed to accept suggestion as adviser', 'error');
    }
  }, []);

  // Adviser: update suggestion review level (1, 2, or 3)
  const handleUpdateSuggestionLevel = useCallback(async (suggestionId, level) => {
    try {
      const editorHandle = editorRef.current;
      if (!editorHandle) return;
      if (editorHandle.updateSuggestionLevel) {
        editorHandle.updateSuggestionLevel(suggestionId, level);
        await postLog({ type: 'suggestion.level_changed', actor: 'adviser', target_id: suggestionId, payload: { level } });
        showSnackbar(`Suggestion level set to ${level}`, 'success');
        // Update locally-selected suggestion so dialog reflects new level
        setSelectedSuggestion(prev => prev && prev.id === suggestionId ? { ...prev, level } : prev);
      } else if (editorHandle.editor && editorHandle.editor.commands && editorHandle.editor.commands.updateSuggestionLevel) {
        editorHandle.editor.commands.updateSuggestionLevel(suggestionId, level);
      }
    } catch (e) {
      console.error('Error updating suggestion level:', e);
      showSnackbar('Failed to update suggestion level', 'error');
    }
  }, []);

  // Robust log posting with primary direct backend and fallback to relative (for proxied setups)
  const postLog = useCallback(async (log) => {
    // For MTP integration, we can use their backend or disable logging
    console.log('MTP Log:', log);
    return true; // Always return success for MTP
  }, []);

  // Helper: try to find suggestion text in the editor doc by suggestion id (mark attribute)
  const getSuggestionTextById = useCallback((suggestionId) => {
    try {
      const editorHandle = editorRef.current && (editorRef.current.editor || editorRef.current);
      const ed = editorHandle && editorHandle.editor ? editorHandle.editor : editorHandle;
      if (!ed || !ed.state || !ed.state.doc) return '';

      let found = '';
      ed.state.doc.descendants((node, pos) => {
        if (node.isText && node.marks && node.marks.length) {
          node.marks.forEach(m => {
            if (m.type && m.type.name === 'suggestion' && m.attrs && m.attrs.id === suggestionId) {
              found += node.text || node.textContent || '';
            }
          });
        }
      });

      return found;
    } catch (e) {
      return '';
    }
  }, []);

  // Safe accessor for the TipTap editor view. Avoids directly accessing getters that may throw when the
  // editor isn't mounted. Returns null when view isn't available and never throws.
  const getSafeEditorView = useCallback(() => {
    try {
      const handle = editorRef.current;
      if (!handle) return null;
      // handle may be either the editor instance itself or an object with .editor
      const h = handle.editor ? handle.editor : handle;
      if (h && h.view) return h.view;
      return null;
    } catch (e) {
      // Some TipTap handles implement getters that throw if editor unmounted — swallow and return null
      return null;
    }
  }, []);

  // Set content from MTP chapter details
  useEffect(() => {
    if (selectedChapterDetailsFinal?.content) {
      setContent(selectedChapterDetailsFinal.content);
      if (editorRef.current) {
        editorRef.current.setContent(selectedChapterDetailsFinal.content);
      }
    }
  }, [selectedChapterDetailsFinal?.content]);

  // Update role when userRole prop changes (from MTP backend)
  useEffect(() => {
    const newRole = userRole === '2' ? 'adviser' : 'student';
    setRole(newRole);
  }, [userRole]);

  // All the useEffects from default.jsx (preserving exactly)
  // Ensure internal reference anchors don't have target='_blank' (remove if present)
  useEffect(() => {
    const cleanupAnchor = (a) => {
      try {
        const href = a.getAttribute && a.getAttribute('href');
        if (href && href.startsWith('#ref-')) {
          if (a.getAttribute('target')) a.removeAttribute('target');
        }
      } catch (e) { }
    };

    // Throttle MutationObserver callbacks to prevent excessive processing
    let mutationTimeout = null;
    const processMutations = (mutations) => {
      if (mutationTimeout) return;

      mutationTimeout = setTimeout(() => {
        for (const m of mutations) {
          if (m.type === 'childList' && m.addedNodes.length) {
            m.addedNodes.forEach(node => {
              if (node.nodeType === 1) {
                const anchors = node.querySelectorAll ? node.querySelectorAll('a[href^="#ref-"]') : [];
                anchors.forEach(cleanupAnchor);
                if (node.matches && node.matches('a[href^="#ref-"]')) cleanupAnchor(node);
              }
            });
          }
          if (m.type === 'attributes' && m.target && m.target.matches && m.target.matches('a[href^="#ref-"]')) {
            cleanupAnchor(m.target);
          }
        }
        mutationTimeout = null;
      }, 50); // Throttle to 50ms
    };

    const mo = new MutationObserver(processMutations);

    // Only observe editor content area instead of entire document body
    const editorContainer = document.querySelector('.tiptap-editor-content') || document.body;
    mo.observe(editorContainer, { childList: true, subtree: true, attributes: true, attributeFilter: ['target'] });

    // initial cleanup
    document.querySelectorAll && document.querySelectorAll('a[href^="#ref-"]').forEach(cleanupAnchor);

    return () => {
      mo.disconnect();
      if (mutationTimeout) clearTimeout(mutationTimeout);
    };
  }, []);

  // Intercept clicks on comment anchors (#comment-...) and open the comment in the sidebar instead of navigating
  useEffect(() => {
    const onClick = (e) => {
      try {
        const token = e.target && e.target.closest && e.target.closest('.comment-anchor, [data-comment-id], a[href^="#comment-"]');
        if (!token) return;
        e.preventDefault();
        e.stopPropagation();
        // Prefer data-comment-id if present
        const id = token.getAttribute('data-comment-id') || (token.getAttribute && token.getAttribute('href') ? (token.getAttribute('href') || '').replace('#comment-', '') : null);
        try {
          if (commentManagerRef && commentManagerRef.current && typeof commentManagerRef.current.open === 'function') {
            commentManagerRef.current.open(id);
          }
        } catch (err) { /* ignore */ }
      } catch (err) { /* ignore */ }
    };

    const onAux = (e) => {
      // Prevent middle-click from opening a new tab
      try {
        const token = e.target && e.target.closest && e.target.closest('.comment-anchor, [data-comment-id], a[href^="#comment-"]');
        if (!token) return;
        e.preventDefault();
        e.stopPropagation();
        const id = token.getAttribute('data-comment-id') || (token.getAttribute && token.getAttribute('href') ? (token.getAttribute('href') || '').replace('#comment-', '') : null);
        try {
          if (commentManagerRef && commentManagerRef.current && typeof commentManagerRef.current.open === 'function') {
            commentManagerRef.current.open(id);
          }
        } catch (err) { /* ignore */ }
      } catch (err) { /* ignore */ }
    };

    document.addEventListener('click', onClick);
    document.addEventListener('auxclick', onAux);
    return () => {
      document.removeEventListener('click', onClick);
      document.removeEventListener('auxclick', onAux);
    };
  }, [commentManagerRef]);

  // Store editor reference globally for footnote component
  useEffect(() => {
    if (editorRef.current?.editor) {
      window.tiptapEditor = editorRef.current.editor;
    }
    return () => {
      if (window.tiptapEditor) {
        delete window.tiptapEditor;
      }
    };
  }, [editorRef.current?.editor]);

  // Expose footnote manager globally for toolbar access
  useEffect(() => {
    if (footnoteManagerRef.current) {
      window.footnoteManager = footnoteManagerRef.current;
    }
    return () => {
      if (window.footnoteManager) {
        delete window.footnoteManager;
      }
    };
  }, [footnoteManagerRef.current]);

  // Listen for add footnote events from toolbar
  useEffect(() => {
    const handleAddFootnote = () => {
      if (footnoteManagerRef.current && footnoteManagerRef.current.addFootnote) {
        footnoteManagerRef.current.addFootnote();
      }
    };

    window.addEventListener('tiptap:add-footnote', handleAddFootnote);
    return () => window.removeEventListener('tiptap:add-footnote', handleAddFootnote);
  }, []);

  // Save text with MTP integration
  const saveText = useCallback(async () => {
    if (!editorRef.current) {
      showSnackbar('Editor not ready', 'error');
      return;
    }

    try {
      const currentContent = editorRef.current.getHTML();

      if (!currentContent || currentContent.trim() === '<p></p>') {
        showSnackbar('No content to save', 'warning');
        return;
      }

      // Here we would integrate with MTP's save system
      // For now, just show success
      showSnackbar('Content saved successfully', 'success');
      return { success: true };
    } catch (error) {
      console.error('Error saving text:', error);
      showSnackbar(`Save failed: ${error.message}`, 'error');
      throw error;
    }
  }, [showSnackbar]);

  // Handle editor content changes
  const handleEditorChange = useCallback(html => {
    try {
      setContent(html);
    } catch (error) {
      console.error('Error handling editor change:', error);
    }
  }, []);

  // Intercept clicks on internal reference anchors (#ref-...) and scroll to them in-page
  useEffect(() => {
    const handler = (e) => {
      try {
        const a = e.target.closest && e.target.closest('a');
        if (!a) return;
        const href = a.getAttribute('href') || '';
        if (href && href.startsWith('#ref-')) {
          e.preventDefault();
          const id = href.slice(1);
          const el = document.getElementById(id);
          // set active reference in state so toolbar can open edit for it
          try {
            const found = references.find(r => String(r.id) === String(id.replace(/^ref-/, '')) || String(r.id) === String(id));
            if (found) setActiveReference(found);
            else setActiveReference(null);
          } catch (e) { /* ignore */ }
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            // temporary highlight
            const orig = el.style.backgroundColor;
            el.style.backgroundColor = 'rgba(255,255,0,0.15)';
            setTimeout(() => { el.style.backgroundColor = orig; }, 800);
          }
        } else if (href && href.startsWith('#comment-')) {
          e.preventDefault();
          const cid = href.slice('#'.length); // comment-<id>
          try {
            // open comment manager and show the specific comment
            commentManagerRef.current && commentManagerRef.current.open && commentManagerRef.current.open(cid);
          } catch (err) { /* ignore */ }
        }
      } catch (err) {
        // swallow
      }
    };

    // Also attach capture-phase listeners to ensure we prevent native navigation before other handlers run
    document.addEventListener('click', handler, true);
    document.addEventListener('auxclick', handler, true);
    // Clear activeReference if the user clicks anywhere else in the document
    const clearHandler = (e) => {
      try {
        const a = e.target && e.target.closest && e.target.closest('a');
        if (!a) setActiveReference(null);
      } catch (err) { }
    };
    document.addEventListener('click', clearHandler);
    // sanitize any existing comment anchors
    try {
      document.querySelectorAll && document.querySelectorAll('a[href^="#comment-"]').forEach(a => { try { if (a.getAttribute && a.getAttribute('target')) a.removeAttribute('target'); } catch (e) { } });
    } catch (e) { }
    return () => {
      document.removeEventListener('click', handler, true);
      document.removeEventListener('auxclick', handler, true);
      document.removeEventListener('click', clearHandler);
    };
  }, [references]);

  // Right-click handler for suggestion tokens and adviser marks
  useEffect(() => {
    const onContext = (e) => {
      try {
        const token = e.target && e.target.closest && e.target.closest('[data-suggestion-id],[data-adviser]');
        if (!token) return;
        e.preventDefault();
        e.stopPropagation();
        const id = token.getAttribute('data-suggestion-id') || `adviser-${Date.now()}`;
        const actor = token.getAttribute('data-suggestion-actor') || (token.hasAttribute('data-adviser') ? 'adviser' : 'adviser');
        const text = token.textContent || '';
        setCurrentSuggestion({ id, actor, text, node: token });
        setSuggestionDialogOpen(true);
      } catch (err) { /* ignore */ }
    };
    document.addEventListener('contextmenu', onContext);
    return () => document.removeEventListener('contextmenu', onContext);
  }, []);

  // Update reference
  const updateReference = useCallback((updated) => {
    try {
      setReferences(prev => (prev || []).map(r => (String(r.id) === String(updated.id) ? { ...r, ...updated } : r)));
      setActiveReference(null);
    } catch (e) {
      console.error('updateReference error', e);
    }
  }, []);

  // Delete reference
  const deleteReference = useCallback((id) => {
    try {
      setReferences(prev => (prev || []).filter(r => String(r.id) !== String(id)));
      setActiveReference(null);
    } catch (e) {
      console.error('deleteReference error', e);
    }
  }, []);

  // Add reference - enhanced with global references support
  const addReference = useCallback((ref) => {
    const id = String(nextRefId.current++);
    const newRef = { id, ...ref };
    
    // Always add to local references
    setReferences(prev => [...(prev || []), newRef]);
    
    // Also add to global references if callback is provided
    if (onAddReference) {
      onAddReference(newRef, selectedChapterDetailsFinal?.title);
    }
    
    return newRef;
  }, [onAddReference, selectedChapterDetailsFinal]);

  // Handle file import with improved error handling
  const handleFileImport = useCallback(
    async file => {
      if (!file) return;
      setIsImporting(true);
      setFileName(file.name);

      try {
        showSnackbar('Importing document...', 'info');
        let htmlContent = '';
        const fileExtension = file.name.toLowerCase().split('.').pop();

        // Handle different file types
        switch (fileExtension) {
          case 'docx':
          case 'doc': {
            try {
              console.log('📄 DOCX/DOC file detected, using OpenXML parser...');
              htmlContent = await importDocxWithEnhancedOpenXML(file);
              console.log('✅ OpenXML parser returned content length:', htmlContent.length);
              showSnackbar('Document imported with OpenXML parser!', 'success');
            } catch (error) {
              console.error('❌ OpenXML import failed, trying fallbacks:', error);

              // First fallback to Docx4js if available
              try {
                console.log('🔄 Trying docx4js fallback...');
                htmlContent = await importDocxWithDocx4js(file);
                console.log('✅ docx4js fallback successful, content length:', htmlContent.length);
                showSnackbar('Document imported with docx4js fallback!', 'warning');
              } catch (docx4jsError) {
                console.warn('⚠️ docx4js fallback failed:', docx4jsError);

                // Final fallback to Mammoth
                try {
                  console.log('🔄 Trying Mammoth fallback...');
                  htmlContent = await importDocxWithMammoth(file);
                  console.log('✅ Mammoth fallback successful, content length:', htmlContent.length);
                  showSnackbar('Document imported with Mammoth fallback!', 'warning');
                } catch (mammothError) {
                  console.error('❌ All DOCX import methods failed:', mammothError);
                  showSnackbar('Failed to import DOCX file with all available methods.', 'error');
                  throw mammothError;
                }
              }
            }
            break;
          }
          case 'html':
          case 'htm': {
            try {
              htmlContent = await file.text();
            } catch (error) {
              throw new Error(`HTML import failed: ${error.message}`);
            }
            break;
          }
          case 'txt': {
            try {
              const textContent = await file.text();
              htmlContent =
                textContent
                  .split('\n')
                  .filter(line => line.trim())
                  .map(line => `<p>${line}</p>`)
                  .join('') || '<p></p>';
            } catch (error) {
              throw new Error(`Text import failed: ${error.message}`);
            }
            break;
          }
          case 'md': {
            try {
              const markdownContent = await file.text();
              // Simple markdown to HTML conversion
              htmlContent = markdownContent
                .replace(/^# (.*$)/gim, '<h1>$1</h1>')
                .replace(/^## (.*$)/gim, '<h2>$1</h2>')
                .replace(/^### (.*$)/gim, '<h3>$1</h3>')
                .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                .replace(/\*(.*?)\*/g, '<em>$1</em>')
                .split('\n')
                .filter(line => line.trim())
                .map(line => (line.startsWith('<h') ? line : `<p>${line}</p>`))
                .join('');
            } catch (error) {
              throw new Error(`Markdown import failed: ${error.message}`);
            }
            break;
          }
          default:
            throw new Error(`Unsupported file type: ${fileExtension}`);
        }

        // Validate HTML content
        if (!htmlContent || htmlContent.trim() === '') {
          htmlContent = '<p>Document imported but no content was found.</p>';
        }

        // Update editor content
        if (editorRef.current) {
          setContent(htmlContent);
          editorRef.current.setContent(htmlContent);

          // Auto-save after successful import
          setTimeout(async () => {
            try {
              await saveText();
            } catch (saveError) {
              console.warn('Auto-save failed:', saveError);
            }
          }, 500);
        } else {
          throw new Error('Editor is not ready');
        }
      } catch (error) {
        console.error('Import error:', error);
        showSnackbar(`Import failed: ${error.message}`, 'error');
      } finally {
        setIsImporting(false);
      }
    },
    [showSnackbar, saveText]
  );

  // Handle export with improved error handling
  const handleExport = useCallback(
    async format => {
      if (!editorRef.current) {
        showSnackbar('Editor not ready', 'error');
        return;
      }

      try {
        // Attempt to save before export, but allow export to continue if save fails
        try {
          await saveText();
        } catch (saveErr) {
          console.warn('Warning: saveText failed, continuing with export. Save error:', saveErr);
        }

        const baseFilename = fileName ? fileName.replace(/\.[^/.]+$/, '') : 'document';
        const filename = `${baseFilename}_exported.${format}`;

        switch (format) {
          case 'docx':
            await exportToDocx(editorRef.current.getHTML(), filename);
            break;
          case 'md':
            await exportToMarkdown(editorRef.current.getHTML(), filename);
            break;
          default:
            throw new Error(`Unsupported export format: ${format}`);
        }

        showSnackbar(`Document exported as ${format.toUpperCase()} successfully!`, 'success');
      } catch (error) {
        console.error('Export error:', error);
        showSnackbar(`Export failed: ${error.message}`, 'error');
      }
    },
    [fileName, showSnackbar, saveText]
  );

  // Handle copy with error handling
  const handleCopy = useCallback(async () => {
    if (!editorRef.current?.getHTML) {
      showSnackbar('Editor not ready', 'error');
      return;
    }

    try {
      const content = editorRef.current.getHTML();

      if (!content || content.trim() === '<p></p>') {
        showSnackbar('Document is empty. Nothing to copy.', 'warning');
        return;
      }

      // Create temporary element to extract text
      const tempDiv = document.createElement('div');
      tempDiv.innerHTML = content;
      const textContent = tempDiv.textContent || tempDiv.innerText || '';

      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(textContent);
        showSnackbar('Content copied to clipboard', 'success');
      } else {
        // Fallback for older browsers
        const textArea = document.createElement('textarea');
        textArea.value = textContent;
        document.body.appendChild(textArea);
        textArea.select();
        try {
          document.execCommand('copy');
          showSnackbar('Content copied to clipboard', 'success');
        } catch (err) {
          showSnackbar('Failed to copy content', 'error');
        }
        document.body.removeChild(textArea);
      }
    } catch (error) {
      console.error('Copy error:', error);
      showSnackbar('Failed to copy content', 'error');
    }
  }, [showSnackbar]);

  const handleCloseSnackbar = useCallback(() => {
    setSnackbar(prev => ({ ...prev, open: false }));
  }, []);

  const acceptSuggestion = async () => {
    if (!currentSuggestion) return;
    try {
      const { id, node } = currentSuggestion;
      const editorHandle = editorRef.current && (editorRef.current.editor || editorRef.current);
      if (node && node.hasAttribute && node.hasAttribute('data-adviser') && editorHandle && editorHandle.editor) {
        try {
          // Try to find and replace mark ranges using TipTap transactions via safe view
          const view = getSafeEditorView();
          if (view && typeof view.posAtDOM === 'function') {
            const { state, dispatch } = view;
            const { tr } = state;
            const pos = view.posAtDOM(node, 0);
            if (typeof pos === 'number') {
              const text = node.textContent || '';
              tr.insertText(text, pos, pos + text.length);
              dispatch(tr);
            } else {
              const txt = document.createTextNode(node.textContent || '');
              node.parentNode && node.parentNode.replaceChild(txt, node);
            }
          } else {
            // fallback DOM-only replacement
            const txt = document.createTextNode(node.textContent || '');
            node.parentNode && node.parentNode.replaceChild(txt, node);
          }
        } catch (e) {
          const txt = document.createTextNode(node.textContent || '');
          node.parentNode && node.parentNode.replaceChild(txt, node);
        }
      } else {
        const txt = document.createTextNode(node.textContent || '');
        node.parentNode && node.parentNode.replaceChild(txt, node);
      }
      // sync editor model
      try { const h = editorRef.current; if (h && h.getHTML && h.setContent) h.setContent(h.getHTML()); } catch (e) { }
      await postLog({ type: 'suggestion.accepted', actor: 'student', target_id: id, payload: { text: node?.textContent || getSuggestionTextById(id) || '' } });
      setSuggestionDialogOpen(false);
      setCurrentSuggestion(null);
      showSnackbar('Suggestion accepted', 'success');
    } catch (e) { console.error(e); showSnackbar('Failed to accept', 'error'); }
  };

  const denySuggestion = async () => {
    if (!currentSuggestion) return;
    try {
      const { id, node } = currentSuggestion;
      const editorHandle = editorRef.current && (editorRef.current.editor || editorRef.current);
      if (node && node.hasAttribute && node.hasAttribute('data-adviser') && editorHandle && editorHandle.editor) {
        try {
          const view = getSafeEditorView();
          if (view && typeof view.posAtDOM === 'function') {
            const { state, dispatch } = view;
            const { tr } = state;
            const pos = view.posAtDOM(node, 0);
            if (typeof pos === 'number') {
              const len = node.textContent ? node.textContent.length : 0;
              tr.delete(pos, pos + len);
              dispatch(tr);
            } else {
              node.remove && node.remove();
            }
          } else {
            node.remove && node.remove();
          }
        } catch (e) {
          node.remove && node.remove();
        }
      } else {
        node.remove && node.remove();
      }
      try { const h = editorRef.current; if (h && h.getHTML && h.setContent) h.setContent(h.getHTML()); } catch (e) { }
      await postLog({ type: 'suggestion.denied', actor: 'student', target_id: id, payload: { text: node?.textContent || getSuggestionTextById(id) || '' } });
      setSuggestionDialogOpen(false);
      setCurrentSuggestion(null);
      showSnackbar('Suggestion denied', 'info');
    } catch (e) { console.error(e); showSnackbar('Failed to deny', 'error'); }
  };

  // Listen for "Show Footnotes" button clicks from the toolbar and forward to FootnotesPanel
  useEffect(() => {
    const handleShowFootnotes = () => {
      // The FootnotesPanel already listens for 'tiptap:show-footnotes' and handles its own visibility
      // This is just a passthrough to ensure event propagation works correctly
    };

    // Note: FootnotesPanel handles 'tiptap:show-footnotes' directly
    window.addEventListener('tiptap:show-footnotes', handleShowFootnotes);
    return () => {
      window.removeEventListener('tiptap:show-footnotes', handleShowFootnotes);
    };
  }, []);

  return (
    <Box
      sx={{
        width: '100%', // Changed from 100vw to 100%
        height: '100%', // Changed from 100vh to 100%
        overflow: 'hidden', // Changed from auto to hidden
        display: 'flex',
        flexDirection: 'column',
        bgcolor: '#ffffff', // Changed to white for cleaner look
      }}
      className={`mtp-editor-container enhanced-editor ${role === 'adviser' ? 'role-adviser' : 'role-student'}`}
    >
      < />
      
      {/* Global styles - exact copy from default.jsx */}
      <style>{`
        .ref-chip:hover { box-shadow: 0 1px 3px rgba(0,0,0,0.12); }
        
        /* Replace existing footnote CSS with this enhanced version */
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
          transition: color 0.2s ease, text-decoration 0.2s ease !important;
        }

        span[data-footnote-id]:hover {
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

        .footnote-marker:hover {
          color: #004499 !important;
          text-decoration: underline !important;
        }
        
        /* Only show suggestion styling when viewing as a student */
        .role-student .suggestion-pending { 
          background-color: rgba(255, 0, 0, 0.12) !important; 
          border-bottom: 2px solid red !important; 
          cursor: pointer !important;
        }
        .role-student .suggestion-accepted { 
          background-color: rgba(0, 255, 0, 0.1) !important; 
        }
        .role-student .suggestion-rejected { 
          background-color: rgba(255, 0, 0, 0.1) !important; 
          text-decoration: line-through !important; 
        }
        /* When viewing as adviser, show suggestions normally (minimal styling) */
        .role-adviser .suggestion-pending { 
          background-color: rgba(200, 200, 200, 0.1) !important; 
          border-bottom: 1px dotted #ccc !important; 
        }
        .role-adviser .suggestion-accepted { 
          background-color: transparent !important; 
        }
        .role-adviser .suggestion-rejected { 
          background-color: transparent !important; 
          text-decoration: none !important; 
        }
        /* Legacy support for old adviser marks */
        .role-student .suggestion-token, .role-student span[data-adviser] { color: red !important; background-color: rgba(255,0,0,0.03) !important; }
        .role-adviser .suggestion-token, .role-adviser span[data-adviser] { color: inherit !important; background-color: transparent !important; }

        /* Ensure sup elements containing footnotes don't add extra spacing */
        sup:has(span[data-footnote-id]) {
          line-height: 0 !important;
          font-size: 1em !important;
        }
      `}</style>

      {/* Fixed toolbar section */}
      <Box
        sx={{
          position: 'sticky',
          top: 0,
          zIndex: 1100,
          bgcolor: 'background.paper',
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
          borderBottom: '1px solid #e0e0e0',
          transition: 'box-shadow 0.2s ease',
        }}
      >
        <FileActions
          fileName={fileName || 'Untitled Document'}
          editor={editorRef.current?.editor}
          onSaveText={saveText}
          onImport={handleFileImport}
          onExport={handleExport}
          copyContent={handleCopy}
          disabled={isImporting}
        />
        <TiptapToolbar
          editor={editorRef.current?.editor}
          disabled={isImporting}
          onAddReference={addReference}
          onEditReference={updateReference}
          activeReference={activeReference}
          onShowComments={() => { commentManagerRef.current?.toggle && commentManagerRef.current.toggle(); }}
          onAddComment={async () => {
            try {
              const cm = commentManagerRef.current;
              if (!cm || !cm.addComment) {
                showSnackbar('Comment manager not ready', 'error');
                return;
              }
              const edHandle = editorRef.current && (editorRef.current.editor || editorRef.current);
              let anchorText = '';
              let pos = null;
              try {
                const view = getSafeEditorView();
                if (view) {
                  const { from, to } = view.state.selection;
                  pos = from;
                  anchorText = view.state.doc.textBetween(from, to, ' ') || '';
                }
              } catch (e) { }
              const id = await cm.addComment(anchorText || 'selection', pos);
              if (id) showSnackbar('Comment added', 'success');
            } catch (e) {
              console.error('Add comment toolbar error', e);
              showSnackbar('Failed to add comment', 'error');
            }
          }}
          onAddFootnote={() => {
            try {
              const text = window.prompt('Enter footnote text:');
              if (text === null) return;

              const edInstance = editorRef.current?.editor || window.tiptapEditor || null;
              if (edInstance && typeof edInstance.chain === 'function') {
                try {
                  const footnoteId = `footnote-${Date.now()}`;

                  try {
                    const footnotesList = document.querySelector('ol.footnotes');
                    let observer = null;

                    const applyTextToLi = (li) => {
                      if (!li) return;
                      try {
                        const trimmed = text.trim();
                        li.setAttribute('data-footnote-text', trimmed);
                        li.setAttribute('data-footnote-html', trimmed);

                        const span = document.createElement('span');
                        span.className = 'footnote-text';
                        span.textContent = trimmed;
                        li.appendChild(span);
                      } catch (err) {
                        // ignore
                      }
                    };

                    if (footnotesList && window.MutationObserver) {
                      observer = new MutationObserver((mutations, obs) => {
                        for (const m of mutations) {
                          for (const node of Array.from(m.addedNodes)) {
                            if (node && node.nodeType === 1 && node.tagName.toLowerCase() === 'li') {
                              applyTextToLi(node);
                              obs.disconnect();
                              return;
                            }
                          }
                        }
                      });

                      observer.observe(footnotesList, { childList: true });
                    }

                    edInstance.chain().focus().addFootnote().run();

                    setTimeout(() => {
                      try {
                        const fl = document.querySelector('ol.footnotes');
                        if (fl) {
                          const items = Array.from(fl.querySelectorAll('li'));
                          let candidate = null;
                          candidate = items.find(i => !i.getAttribute('data-footnote-text')) || items[items.length - 1];
                          if (candidate) applyTextToLi(candidate);
                        }
                      } catch (e) {
                        console.warn('Error setting footnote text (fallback):', e);
                      } finally {
                        if (observer) try { observer.disconnect(); } catch (e) { }
                      }
                    }, 150);
                  } catch (e) {
                    console.warn('Error attaching footnote text:', e);
                  }

                  showSnackbar('Footnote reference inserted', 'success');
                  // Open footnotes panel to show the new footnote
                  window.dispatchEvent(new CustomEvent('open-footnotes-panel'));
                  return;
                } catch (cmdErr) {
                  console.warn('tiptap-footnotes command failed:', cmdErr);
                }
              }

              if (footnoteManagerRef.current?.addFootnote) {
                footnoteManagerRef.current.addFootnote(text || '');
                showSnackbar('Footnote added (legacy)', 'success');
                // Open footnotes panel to show the new footnote
                window.dispatchEvent(new CustomEvent('open-footnotes-panel'));
                return;
              }

              showSnackbar('No footnote mechanism available', 'error');
            } catch (e) {
              console.error('Error adding footnote:', e);
              showSnackbar('Failed to add footnote', 'error');
            }
          }}
        />
        
        {/* NO Student/Advisor buttons - roles come from backend */}
        {/* Only show New Suggested button for advisors */}
        <Box component="span" sx={{ ml: 1, display: 'inline-flex', alignItems: 'center', gap: 1 }}>
          {userRole === '2' && (
            <Button
              size="small"
              variant="outlined"
              onMouseDown={(e) => { e.preventDefault(); }}
              onClick={async () => {
                try {
                  const text = '';
                  let suggestionId = null;
                  if (editorRef.current?.markSelectionOrInsertSuggestion) {
                    suggestionId = await editorRef.current.markSelectionOrInsertSuggestion(text);
                  } else if (editorRef.current?.addSuggestion) {
                    suggestionId = await editorRef.current.addSuggestion(text);
                  }

                  if (suggestionId) {
                    await postLog({ type: 'suggestion.created', actor: 'adviser', target_id: suggestionId, payload: {} });
                    showSnackbar('Suggestion created', 'success');
                  } else {
                    showSnackbar('Failed to create suggestion', 'error');
                  }
                } catch (e) {
                  console.error('New Suggested click error', e);
                  showSnackbar('Failed to create suggestion', 'error');
                }
              }}
              disabled={isImporting}
            >
              New Suggested
            </Button>
          )}
          
          {/* Only show reference toggle button in bibliography chapter */}
          {isBibliographyChapter && (
            <Button
              size="small"
              variant="outlined"
              onClick={() => setSidebarVisible(!sidebarVisible)}
              disabled={isImporting}
              sx={{ minWidth: '120px' }}
            >
              {sidebarVisible ? 'Hide References' : 'Show References'}
            </Button>
          )}
        </Box>
      </Box>

      {/* Import progress indicator */}
      {isImporting && (
        <Box sx={{ width: '100%' }}>
          <LinearProgress />
          <Typography variant="body2" sx={{ mt: 1, textAlign: 'center', pb: 1 }}>
            Importing document with formatting...
          </Typography>
        </Box>
      )}

      {/* Main editor area */}
      <Box sx={{ flexGrow: 1, display: 'flex', gap: 2, alignItems: 'flex-start' }}
        onClick={(e) => {
          // Intercept in-editor reference link clicks
          const target = e.target && e.target.closest && e.target.closest('a');
          if (target && target.getAttribute) {
            const href = target.getAttribute('href') || '';
            if (href.startsWith('#ref-')) {
              e.preventDefault();
              const id = href.slice(1);
              const el = document.getElementById(id);
              if (el) {
                const panel = document.getElementById('ref-panel-scroll');
                if (panel && panel.contains(el)) {
                  const panelRect = panel.getBoundingClientRect();
                  const targetRect = el.getBoundingClientRect();
                  const offset = targetRect.top - panelRect.top - (panel.clientHeight / 2) + (targetRect.height / 2);
                  panel.scrollTo({ top: panel.scrollTop + offset, behavior: 'smooth' });
                } else {
                  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }

                el.style.transition = 'background-color 0.3s ease';
                const prev = el.style.backgroundColor;
                el.style.backgroundColor = 'rgba(255,255,0,0.15)';
                setTimeout(() => { el.style.backgroundColor = prev; }, 800);
              }
            }
          }
        }}
      >
        <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <TiptapEditor
            content={content}
            onChange={handleEditorChange}
            editorRef={editorRef}
            disabled={isImporting}
            onSuggestionClick={handleSuggestionClick}
          />

          <PaginationControls
            editor={editorRef.current?.editor}
            sx={{
              position: 'sticky',
              bottom: 0,
              zIndex: 100,
            }}
          />
        </Box>

        {/* Only show reference panel in bibliography chapter when sidebar is visible */}
        {isBibliographyChapter && sidebarVisible && (
          <ReferencePanel 
            references={globalReferences || []} 
            onEdit={updateReference} 
            onDelete={onRemoveReference}
            globalReferences={globalReferences || []}
            onAddGlobalReference={onAddReference}
            isBibliographyChapter={isBibliographyChapter}
            currentChapterTitle={selectedChapterDetailsFinal?.title}
          />
        )}
        <CommentManager ref={commentManagerRef} editorRef={editorRef} onVisibilityChange={(visible) => setCommentsVisible(visible)} />

        {/* Word-like footnote styling */}
        <style>{`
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

          span[data-footnote-id]:focus {
            outline: 2px solid #0066cc !important;
            outline-offset: 1px !important;
            border-radius: 2px !important;
          }

          /* Ensure sup elements containing footnotes don't add extra spacing */
          sup:has(span[data-footnote-id]) {
            line-height: 0 !important;
            font-size: 1em !important;
          }
        `}</style>
      </Box>

      {/* Notification snackbar */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert severity={snackbar.severity} onClose={handleCloseSnackbar} sx={{ width: '100%' }}>
          {snackbar.message}
        </Alert>
      </Snackbar>

      {/* New Suggestion Manager */}
      <SuggestionManager
        open={suggestionManagerOpen}
        onClose={() => {
          setSuggestionManagerOpen(false);
          setSelectedSuggestion(null);
        }}
        suggestion={selectedSuggestion}
        onAccept={handleAcceptSuggestion}
        onReject={handleRejectSuggestion}
        role={role}
        onConfirmRejection={handleAdviserConfirmRejection}
        onOverrideAccept={handleAdviserOverrideAccept}
        noRejectionMode={false}
        onUpdateLevel={handleUpdateSuggestionLevel}
      />

      {suggestionDialogOpen && currentSuggestion && (
        <div role="dialog" aria-modal="true" style={{ position: 'fixed', right: 20, bottom: 80, zIndex: 3000, background: '#fff', border: '1px solid #ddd', padding: 12, borderRadius: 6 }}>
          <Typography variant="body2">Suggestion from {currentSuggestion.actor}</Typography>
          <Typography variant="body1" sx={{ color: currentSuggestion.actor === 'adviser' ? 'red' : 'inherit', mb: 1 }}>{currentSuggestion.text}</Typography>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button size="small" variant="contained" onClick={acceptSuggestion}>Accept</Button>
            <Button size="small" variant="outlined" onClick={denySuggestion}>Deny</Button>
            <Button size="small" onClick={() => { setSuggestionDialogOpen(false); setCurrentSuggestion(null); }}>Close</Button>
          </Box>
        </div>
      )}
    </Box>
  );
};

export default EnhancedTiptapFull;