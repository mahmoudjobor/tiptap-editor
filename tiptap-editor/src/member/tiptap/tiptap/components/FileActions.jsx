// FileActions.jsx - Fixed version with better error handling and network fixes
'use client';
import { Box, Button, Typography, Menu, MenuItem, Snackbar, Alert } from '@mui/material';
import {
  Upload as UploadIcon,
  Download as DownloadIcon,
  ContentCopy as CopyIcon,
  ArrowDropDown as ArrowDropDownIcon,
  Save as SaveIcon,
  CloudOff as CloudOffIcon,
} from '@mui/icons-material';
import { useState, useRef } from 'react';

const FileActions = ({
  fileName,
  handleFileChange,
  copyContent,
  onExportDocx,
  onExportMarkdown,
  editor,
  onSaveText,
  disabled,
  onImport,
  onExport,
}) => {
  const [anchorEl, setAnchorEl] = useState(null);
  const [notification, setNotification] = useState({
    open: false,
    message: '',
    severity: 'success',
  });
  const [isOfflineMode, setIsOfflineMode] = useState(false);
  const fileInputRef = useRef(null);
  const open = Boolean(anchorEl);

  // Get API base URL with fallback
  const getApiBaseUrl = () => {
    // Try different possible API endpoints
    const possibleUrls = [
      'http://localhost:3001',
      'http://127.0.0.1:3001',
      '/api', // Relative path for same-origin
    ];
    return possibleUrls[0]; // Use first one by default
  };

  const saveToDatabase = async (content, filename) => {
    try {
      // Check content size before sending
      const contentSize = new Blob([content]).size;
      const maxSize = 5 * 1024 * 1024; // 5MB limit to avoid 413 errors

      if (contentSize > maxSize) {
        throw new Error('Document too large for database storage (max 5MB)');
      }

      const apiBase = getApiBaseUrl();
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 120000); // 120 second timeout (2 minutes)

      const response = await fetch(`${apiBase}/api/content`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'omit', // Remove credentials to avoid CORS issues
        signal: controller.signal,
        body: JSON.stringify({
          content: content,
          filename: filename || 'Untitled Document',
          type: 'imported',
        }),
      });

      clearTimeout(timeoutId);

      if (response.ok) {
        const result = await response.json();
        setNotification({
          open: true,
          message: `Document saved to database successfully!`,
          severity: 'success',
        });
        setIsOfflineMode(false);
        return result;
      } else {
        // Handle specific HTTP errors
        if (response.status === 413) {
          throw new Error('Document too large - please reduce content size');
        } else if (response.status === 0 || response.status >= 500) {
          throw new Error('Server unavailable');
        }
        throw new Error(`Server error: ${response.status}`);
      }
    } catch (error) {
      console.error('Database save error:', error);

      if (error.name === 'AbortError') {
        setNotification({
          open: true,
          message: 'Database save timeout - working offline',
          severity: 'warning',
        });
      } else if (error.message.includes('too large')) {
        setNotification({
          open: true,
          message: error.message,
          severity: 'error',
        });
      } else if (error.message.includes('NetworkError') || error.message.includes('fetch')) {
        setNotification({
          open: true,
          message: 'Network error - working in offline mode',
          severity: 'warning',
        });
        setIsOfflineMode(true);
      } else {
        setNotification({
          open: true,
          message: `Database save failed: ${error.message}`,
          severity: 'error',
        });
        setIsOfflineMode(true);
      }
      return null;
    }
  };

  const validateFile = file => {
    if (!file) {
      throw new Error('No file selected');
    }

    // Check file size (20MB limit to accommodate larger documents)
    const maxSize = 20 * 1024 * 1024;
    if (file.size > maxSize) {
      throw new Error('File too large. Please select a file smaller than 20MB.');
    }

    // Check file type
    const allowedExtensions = ['.docx', '.doc', '.md', '.html', '.htm', '.txt'];
    const fileExtension = file.name.toLowerCase().substring(file.name.lastIndexOf('.'));

    if (!allowedExtensions.includes(fileExtension)) {
      throw new Error(`Unsupported file type. Allowed types: ${allowedExtensions.join(', ')}`);
    }

    // Additional DOCX validation
    if (fileExtension === '.docx' || fileExtension === '.doc') {
      const validMimeTypes = [
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/msword', // Traditional .doc files
        'application/octet-stream', // Some browsers use this for .docx/.doc
        'application/zip', // DOCX files are ZIP archives
      ];

      if (file.type && !validMimeTypes.includes(file.type)) {
        console.warn('DOC/DOCX file has unexpected MIME type:', file.type);
        // Don't throw error, just warn
      }
    }

    return true;
  };

  const handleFileChangeWithDB = async event => {
    const file = event.target.files[0];
    console.log('💾💾💾 FILEACTIONS: handleFileChangeWithDB called!');
    console.log('💾 File from input:', {
      name: file?.name,
      size: file?.size,
      type: file?.type
    });

    // Reset file input immediately to allow re-uploading same file
    event.target.value = '';

    if (!file) return;

    try {
      // Validate file before processing
      validateFile(file);

      setNotification({
        open: true,
        message: `Processing ${file.name}...`,
        severity: 'info',
      });

      // Use the onImport prop if provided, otherwise fall back to handleFileChange
      console.log('💾 FILEACTIONS: About to call onImport with file:', file.name);
      console.log('💾 FILEACTIONS: onImport function exists?', !!onImport);
      console.log('💾 FILEACTIONS: handleFileChange function exists?', !!handleFileChange);
      
      if (onImport) {
        console.log('💾 FILEACTIONS: Calling onImport...');
        await onImport(file);
        console.log('💾 FILEACTIONS: onImport completed!');
      } else if (handleFileChange) {
        await handleFileChange(event);
      } else {
        throw new Error('No import handler available');
      }

      // After file is processed, optionally save to database if editor is available
      if (editor && editor.getHTML && !isOfflineMode) {
        try {
          const content = editor.getHTML();
          if (content && content.trim() !== '<p></p>') {
            await saveToDatabase(content, file.name);
          }
        } catch (dbError) {
          console.warn('Database save failed after import:', dbError);
          // Don't throw here - file import was successful
          setNotification({
            open: true,
            message: 'File imported successfully (database save failed)',
            severity: 'warning',
          });
        }
      }
    } catch (error) {
      console.error('File import error:', error);
      setNotification({
        open: true,
        message: `Import failed: ${error.message}`,
        severity: 'error',
      });
    }
  };

  const handleManualSave = async () => {
    if (!editor || !editor.getHTML) {
      setNotification({
        open: true,
        message: 'Editor not ready',
        severity: 'error',
      });
      return;
    }

    try {
      const content = editor.getHTML();
      if (!content || content.trim() === '<p></p>') {
        setNotification({
          open: true,
          message: 'No content to save',
          severity: 'warning',
        });
        return;
      }

      if (isOfflineMode) {
        setNotification({
          open: true,
          message: 'Cannot save to database - working offline',
          severity: 'warning',
        });
        return;
      }

      const filename = fileName || `Document_${new Date().toISOString().split('T')[0]}`;
      await saveToDatabase(content, filename);
    } catch (error) {
      console.error('Manual save error:', error);
      setNotification({
        open: true,
        message: `Save failed: ${error.message}`,
        severity: 'error',
      });
    }
  };

  const handleExportMenu = event => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleExportDocx = async () => {
    try {
      if (onExportDocx) {
        await onExportDocx();
      } else if (onExport) {
        await onExport('docx');
      } else {
        throw new Error('No DOCX export handler available');
      }
      setNotification({
        open: true,
        message: 'DOCX export completed successfully',
        severity: 'success',
      });
    } catch (error) {
      console.error('DOCX export error:', error);
      setNotification({
        open: true,
        message: `DOCX export failed: ${error.message}`,
        severity: 'error',
      });
    }
    handleClose();
  };

  const handleExportMarkdown = async () => {
    try {
      if (onExportMarkdown) {
        await onExportMarkdown();
      } else if (onExport) {
        await onExport('md');
      } else {
        throw new Error('No Markdown export handler available');
      }
      setNotification({
        open: true,
        message: 'Markdown export completed successfully',
        severity: 'success',
      });
    } catch (error) {
      console.error('Markdown export error:', error);
      setNotification({
        open: true,
        message: `Markdown export failed: ${error.message}`,
        severity: 'error',
      });
    }
    handleClose();
  };

  const handleExportHtml = async () => {
    if (!editor || !editor.getHTML) {
      setNotification({
        open: true,
        message: 'Editor not ready',
        severity: 'error',
      });
      handleClose();
      return;
    }

    try {
      const html = editor.getHTML();
      if (!html || html.trim() === '<p></p>') {
        setNotification({
          open: true,
          message: 'No content to export',
          severity: 'warning',
        });
        handleClose();
        return;
      }

      // Create a complete HTML document
      const completeHtml = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${fileName ? fileName.replace(/\.[^/.]+$/, '') : 'Document'}</title>
    <style>
        body {
            font-family: 'Times New Roman', serif;
            font-size: 12pt;
            line-height: 1.5;
            margin: 1in;
            color: #000;
        }
    </style>
</head>
<body>
${html}
</body>
</html>`;

      const blob = new Blob([completeHtml], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName ? fileName.replace(/\.[^/.]+$/, '') + '.html' : 'document.html';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setNotification({
        open: true,
        message: 'HTML export completed successfully',
        severity: 'success',
      });
    } catch (error) {
      console.error('HTML export error:', error);
      setNotification({
        open: true,
        message: `HTML export failed: ${error.message}`,
        severity: 'error',
      });
    }

    handleClose();
  };

  const handleExportText = async () => {
    if (!editor || !editor.getText) {
      setNotification({
        open: true,
        message: 'Editor not ready',
        severity: 'error',
      });
      handleClose();
      return;
    }

    try {
      const text = editor.getText();
      if (!text || text.trim() === '') {
        setNotification({
          open: true,
          message: 'No content to export',
          severity: 'warning',
        });
        handleClose();
        return;
      }

      const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName ? fileName.replace(/\.[^/.]+$/, '') + '.txt' : 'document.txt';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setNotification({
        open: true,
        message: 'Text export completed successfully',
        severity: 'success',
      });
    } catch (error) {
      console.error('Text export error:', error);
      setNotification({
        open: true,
        message: `Text export failed: ${error.message}`,
        severity: 'error',
      });
    }

    handleClose();
  };

  const handleCopyClick = async () => {
    try {
      await copyContent();
    } catch (error) {
      console.error('Copy error:', error);
      setNotification({
        open: true,
        message: `Copy failed: ${error.message}`,
        severity: 'error',
      });
    }
  };

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 2,
        pb: 1,
        borderBottom: '1px solid #eee',
        mb: 1,
        flexWrap: 'wrap',
      }}
    >
      {/* File Upload */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".docx,.doc,.md,.html,.htm,.txt"
        onChange={handleFileChangeWithDB}
        style={{ display: 'none' }}
        disabled={disabled}
      />
      <Button
        component="span"
        startIcon={<UploadIcon />}
        variant="contained"
        disabled={disabled}
        onClick={() => fileInputRef.current?.click()}
        color={isOfflineMode ? 'warning' : 'primary'}
      >
        {isOfflineMode ? 'Import (Offline)' : 'Import & Save'}
      </Button>

      {/* Save Buttons */}
      <Button
        variant="outlined"
        startIcon={isOfflineMode ? <CloudOffIcon /> : <SaveIcon />}
        onClick={handleManualSave}
        disabled={!editor || disabled || isOfflineMode}
        color={isOfflineMode ? 'warning' : 'primary'}
      >
        {isOfflineMode ? 'Offline Mode' : 'Save to DB'}
      </Button>

      <Button
        variant="contained"
        startIcon={<SaveIcon />}
        onClick={onSaveText}
        disabled={disabled || !editor}
      >
        Save Text
      </Button>

      {/* Export Menu */}
      <Box>
        <Button
          variant="contained"
          startIcon={<DownloadIcon />}
          endIcon={<ArrowDropDownIcon />}
          onClick={handleExportMenu}
          disabled={!editor || disabled}
        >
          Export
        </Button>
        <Menu
          anchorEl={anchorEl}
          open={open}
          onClose={handleClose}
          anchorOrigin={{
            vertical: 'bottom',
            horizontal: 'right',
          }}
          transformOrigin={{
            vertical: 'top',
            horizontal: 'right',
          }}
        >
          <MenuItem onClick={handleExportDocx}>Export as DOCX</MenuItem>
          <MenuItem onClick={handleExportMarkdown}>Export as Markdown</MenuItem>
          <MenuItem onClick={handleExportHtml}>Export as HTML</MenuItem>
          <MenuItem onClick={handleExportText}>Export as Text</MenuItem>
        </Menu>
      </Box>

      {/* Copy Button */}
      <Button
        variant="outlined"
        startIcon={<CopyIcon />}
        onClick={handleCopyClick}
        disabled={disabled || !editor}
      >
        Copy
      </Button>

      {/* File Name Display */}
      <Typography
        variant="body2"
        sx={{
          ml: 'auto',
          minWidth: 0,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          maxWidth: '200px',
        }}
        title={fileName || 'No file selected'}
      >
        {fileName || 'No file selected'}
      </Typography>

      {/* Notification Snackbar */}
      <Snackbar
        open={notification.open}
        autoHideDuration={4000}
        onClose={() => setNotification({ ...notification, open: false })}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert
          onClose={() => setNotification({ ...notification, open: false })}
          severity={notification.severity}
          sx={{ width: '100%' }}
        >
          {notification.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default FileActions;
