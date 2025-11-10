import React, { useState, useEffect } from 'react';
import { Box, Fab, Tooltip } from '@mui/material';
import { Edit, Note, Feedback } from '@mui/icons-material';
import TiptapEditor from './ui/tiptap-editor';
import EnhancedTiptapEditor from './components/TiptapEditor';
import FootnotesPanel from './components/FootnotesPanel';
import SuggestionManager from './components/SuggestionManager';

/**
 * MTP Enhanced Tiptap Integration
 * 
 * This component integrates the advanced text-editor-tiptap features
 * with the existing MTP tiptap editor while preserving all existing functionality.
 */
const MTPEnhancedEditor = ({
    content = '',
    onChange = () => { },
    useEnhanced = false,
    role = 'student',
    suggestionMode = false,
    ...props
}) => {
    const [editorMode, setEditorMode] = useState(useEnhanced ? 'enhanced' : 'basic');
    const [footnotesOpen, setFootnotesOpen] = useState(false);
    const [suggestionDialog, setSuggestionDialog] = useState({ open: false, suggestion: null });

    // Listen for footnote panel events
    useEffect(() => {
        const handleFootnoteToggle = (e) => {
            setFootnotesOpen(e.detail.open);
        };

        window.addEventListener('footnotesPanelToggle', handleFootnoteToggle);
        return () => {
            window.removeEventListener('footnotesPanelToggle', handleFootnoteToggle);
        };
    }, []);

    // Handle suggestion interactions
    const handleSuggestionOpen = (suggestion) => {
        setSuggestionDialog({ open: true, suggestion });
    };

    const handleSuggestionClose = () => {
        setSuggestionDialog({ open: false, suggestion: null });
    };

    const handleSuggestionAccept = async (id) => {
        // Implementation for accepting suggestion
        console.log('Accepting suggestion:', id);
        // You can add your suggestion handling logic here
    };

    const handleSuggestionReject = async (id) => {
        // Implementation for rejecting suggestion  
        console.log('Rejecting suggestion:', id);
        // You can add your suggestion handling logic here
    };

    return (
        <Box sx={{ position: 'relative', minHeight: '400px' }}>
            {/* Mode Toggle Buttons */}
            <Box sx={{ position: 'absolute', top: 8, right: 8, zIndex: 10, display: 'flex', gap: 1 }}>
                <Tooltip title={editorMode === 'basic' ? 'Switch to Enhanced Editor' : 'Switch to Basic Editor'}>
                    <Fab
                        size="small"
                        color={editorMode === 'enhanced' ? 'primary' : 'default'}
                        onClick={() => setEditorMode(editorMode === 'basic' ? 'enhanced' : 'basic')}
                    >
                        <Edit />
                    </Fab>
                </Tooltip>

                {editorMode === 'enhanced' && (
                    <Tooltip title="Toggle Footnotes Panel">
                        <Fab
                            size="small"
                            color={footnotesOpen ? 'secondary' : 'default'}
                            onClick={() => window.dispatchEvent(new CustomEvent('toggle-footnotes'))}
                        >
                            <Note />
                        </Fab>
                    </Tooltip>
                )}

                {suggestionMode && (
                    <Tooltip title="Suggestion Mode Active">
                        <Fab size="small" color="warning">
                            <Feedback />
                        </Fab>
                    </Tooltip>
                )}
            </Box>

            {/* Editor Selection */}
            {editorMode === 'basic' ? (
                <TiptapEditor
                    content={content}
                    onChange={onChange}
                    {...props}
                />
            ) : (
                <EnhancedTiptapEditor
                    content={content}
                    onChange={onChange}
                    role={role}
                    suggestionMode={suggestionMode}
                    onSuggestionClick={handleSuggestionOpen}
                    {...props}
                />
            )}

            {/* Enhanced Features Panels */}
            {editorMode === 'enhanced' && (
                <>
                    <FootnotesPanel />

                    <SuggestionManager
                        open={suggestionDialog.open}
                        onClose={handleSuggestionClose}
                        suggestion={suggestionDialog.suggestion}
                        onAccept={handleSuggestionAccept}
                        onReject={handleSuggestionReject}
                        role={role}
                    />
                </>
            )}

            {/* Usage Instructions */}
            <Box sx={{
                position: 'absolute',
                bottom: 8,
                left: 8,
                fontSize: '0.75rem',
                color: 'text.secondary',
                backgroundColor: 'background.paper',
                padding: '4px 8px',
                borderRadius: 1,
                boxShadow: 1,
                opacity: 0.7
            }}>
                Mode: {editorMode === 'basic' ? 'Basic MTP Editor' : 'Enhanced Editor'}
                {editorMode === 'enhanced' && ` | Role: ${role}`}
            </Box>
        </Box>
    );
};

export default MTPEnhancedEditor;