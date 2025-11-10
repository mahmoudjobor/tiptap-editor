import React, { useState } from 'react';
import { Box, Typography, Paper, Button, Grid, Switch, FormControlLabel } from '@mui/material';
import MTPEnhancedEditor from './MTPEnhancedEditor';

/**
 * Example Component: Demonstrating MTP Enhanced Editor Integration
 * 
 * This shows how to integrate the enhanced editor features
 * with existing MTP functionality without breaking anything.
 */
const MTPEditorExample = () => {
    const [content, setContent] = useState(`
    <h1>Enhanced Tiptap Editor for MTP</h1>
    
    <p>This enhanced editor integrates advanced features from the text-editor-tiptap project:</p>
    
    <ul>
      <li><strong>Advanced Formatting:</strong> Font selection, colors, highlights, and more</li>
      <li><strong>Footnotes:</strong> Add and manage footnotes with a dedicated panel</li>
      <li><strong>Suggestions:</strong> Collaborative editing with suggestion system</li>
      <li><strong>DOCX Support:</strong> Import and export Word documents</li>
      <li><strong>Enhanced Tables:</strong> Advanced table editing capabilities</li>
      <li><strong>Page Breaks:</strong> Professional document formatting</li>
    </ul>
    
    <p>Click the edit icon to switch between basic and enhanced modes.</p>
    
    <blockquote>
      <p>"The enhanced editor preserves all existing functionality while adding powerful new features."</p>
    </blockquote>
  `);

    const [settings, setSettings] = useState({
        useEnhanced: true,
        role: 'student',
        suggestionMode: false
    });

    const handleContentChange = (newContent) => {
        setContent(newContent);
        console.log('Content updated:', newContent);
    };

    const handleSettingChange = (setting) => (event) => {
        setSettings(prev => ({
            ...prev,
            [setting]: event.target.checked
        }));
    };

    return (
        <Box sx={{ p: 3, maxWidth: 1200, mx: 'auto' }}>
            <Typography variant="h4" gutterBottom>
                MTP Enhanced Tiptap Editor Integration
            </Typography>

            <Typography variant="body1" color="text.secondary" paragraph>
                This demonstrates the enhanced editor integration with your existing MTP project.
                All existing functionality is preserved while new features are available.
            </Typography>

            <Grid container spacing={3}>
                {/* Settings Panel */}
                <Grid item xs={12} md={3}>
                    <Paper sx={{ p: 2 }}>
                        <Typography variant="h6" gutterBottom>
                            Settings
                        </Typography>

                        <FormControlLabel
                            control={
                                <Switch
                                    checked={settings.useEnhanced}
                                    onChange={handleSettingChange('useEnhanced')}
                                />
                            }
                            label="Use Enhanced Editor"
                        />

                        <FormControlLabel
                            control={
                                <Switch
                                    checked={settings.suggestionMode}
                                    onChange={handleSettingChange('suggestionMode')}
                                />
                            }
                            label="Suggestion Mode"
                        />

                        <Box sx={{ mt: 2 }}>
                            <Typography variant="body2" gutterBottom>
                                Role:
                            </Typography>
                            <Button
                                variant={settings.role === 'student' ? 'contained' : 'outlined'}
                                size="small"
                                onClick={() => setSettings(prev => ({ ...prev, role: 'student' }))}
                                sx={{ mr: 1 }}
                            >
                                Student
                            </Button>
                            <Button
                                variant={settings.role === 'adviser' ? 'contained' : 'outlined'}
                                size="small"
                                onClick={() => setSettings(prev => ({ ...prev, role: 'adviser' }))}
                            >
                                Adviser
                            </Button>
                        </Box>

                        <Box sx={{ mt: 3 }}>
                            <Typography variant="body2" color="text.secondary">
                                <strong>Features Available:</strong>
                                <br />• Font selection & colors
                                <br />• Footnotes panel
                                <br />• Suggestion system
                                <br />• DOCX import/export
                                <br />• Advanced tables
                                <br />• Page breaks
                            </Typography>
                        </Box>
                    </Paper>
                </Grid>

                {/* Editor Panel */}
                <Grid item xs={12} md={9}>
                    <Paper sx={{ p: 0, minHeight: 600 }}>
                        <MTPEnhancedEditor
                            content={content}
                            onChange={handleContentChange}
                            useEnhanced={settings.useEnhanced}
                            role={settings.role}
                            suggestionMode={settings.suggestionMode}
                        />
                    </Paper>
                </Grid>
            </Grid>

            {/* Instructions */}
            <Paper sx={{ p: 2, mt: 3, bgcolor: 'grey.50' }}>
                <Typography variant="h6" gutterBottom>
                    Integration Instructions
                </Typography>
                <Typography variant="body2" component="div">
                    <strong>To use the enhanced editor in your existing MTP project:</strong>
                    <ol>
                        <li>Import: <code>import MTPEnhancedEditor from './member/tiptap/MTPEnhancedEditor';</code></li>
                        <li>Replace your existing editor with: <code>&lt;MTPEnhancedEditor ... /&gt;</code></li>
                        <li>The editor automatically falls back to basic mode to preserve existing functionality</li>
                        <li>Users can toggle between basic and enhanced modes using the edit button</li>
                        <li>All new dependencies have been added to package.json</li>
                    </ol>

                    <strong>Key Features:</strong>
                    <ul>
                        <li><strong>Backwards Compatible:</strong> Your existing TiptapEditor continues to work</li>
                        <li><strong>Progressive Enhancement:</strong> New features are opt-in</li>
                        <li><strong>Role-based:</strong> Different capabilities for students vs advisers</li>
                        <li><strong>Modular:</strong> Features can be enabled/disabled as needed</li>
                    </ul>
                </Typography>
            </Paper>
        </Box>
    );
};

export default MTPEditorExample;