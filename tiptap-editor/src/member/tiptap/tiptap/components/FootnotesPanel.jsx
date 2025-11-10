import React, { useEffect, useState, useRef, useCallback } from 'react';
import { Paper, Toolbar, IconButton, Typography, Box, Button, TextField, Dialog, DialogTitle, DialogContent, DialogActions, Collapse } from '@mui/material';
import { Close } from '@mui/icons-material';

const FootnotesPanel = React.forwardRef((props, ref) => {
    const [open, setOpen] = useState(false);
    const [footnotes, setFootnotes] = useState([]);
    const [editDialog, setEditDialog] = useState({ open: false, id: null, value: '' });
    const [highlighted, setHighlighted] = useState(null);

    // Collect footnotes from the editor
    const collectFootnotes = useCallback(() => {
        try {
            console.log('🔍 Collecting footnotes...');

            // Method 1: Get from TipTap editor directly
            if (window.tiptapEditor && window.tiptapEditor.state) {
                const footnoteNodes = [];
                const doc = window.tiptapEditor.state.doc;

                doc.descendants((node, pos) => {
                    if (node.type.name === 'footnote') {
                        const text = node.textContent || '';
                        const id = node.attrs.id || `footnote-${footnoteNodes.length + 1}`;

                        footnoteNodes.push({
                            id: id,
                            number: footnoteNodes.length + 1,
                            text: text.trim() || ''
                        });
                    }
                });

                console.log('✅ Found footnotes from editor:', footnoteNodes);
                if (footnoteNodes.length > 0) {
                    setFootnotes(footnoteNodes);
                    return;
                }
            }

            // Method 2: Check DOM for footnote elements
            const footnoteElements = document.querySelectorAll('span[data-footnote-id]');
            console.log('📋 Found footnote elements in DOM:', footnoteElements.length);

            if (footnoteElements.length > 0) {
                const domFootnotes = Array.from(footnoteElements).map((el, index) => {
                    const id = el.getAttribute('data-footnote-id') || `footnote-${index + 1}`;
                    const text = el.textContent.replace(/^\[\d+\]\s*/, '').trim();

                    return {
                        id: id,
                        number: index + 1,
                        text: text || ''
                    };
                });

                console.log('✅ Found footnotes from DOM:', domFootnotes);
                setFootnotes(domFootnotes);
                return;
            }

            // If no footnotes found
            console.log('No footnotes found');
            setFootnotes([]);

        } catch (error) {
            console.error('Error collecting footnotes:', error);
            setFootnotes([]);
        }
    }, []);

    // Update footnote text
    const updateFootnoteText = useCallback((id, newText) => {
        try {
            // Update local state
            setFootnotes(prev => prev.map(fn =>
                fn.id === id ? { ...fn, text: newText } : fn
            ));

            // Update DOM
            const footnoteElement = document.querySelector(`li[data-footnote-id="${id}"]`) ||
                document.querySelector(`li[data-footnote-panel-id="${id}"]`);

            if (footnoteElement) {
                footnoteElement.setAttribute('data-footnote-text', newText);
                // Update text content while preserving number
                const number = footnoteElement.textContent?.match(/^\d+\.?\s*/)?.[0] || '';
                footnoteElement.textContent = number + newText;
            }

            // Update editor if available
            if (window.tiptapEditor && window.tiptapEditor.commands.updateFootnote) {
                window.tiptapEditor.commands.updateFootnote(id, newText);
            }

            // Update footnote manager
            if (window.footnoteManager && window.footnoteManager.updateFootnote) {
                window.footnoteManager.updateFootnote(id, newText);
            }

            console.log('Updated footnote:', id, newText);

        } catch (error) {
            console.error('Error updating footnote:', error);
        }
    }, []);

    // Delete footnote
    const deleteFootnote = useCallback((id, number) => {
        try {
            console.log('Deleting footnote:', id, number);

            // Remove from local state
            setFootnotes(prev => prev.filter(fn => fn.id !== id));

            // Remove superscript markers from editor
            const markers = document.querySelectorAll(`span[data-footnote-id="${id}"]`);
            markers.forEach(marker => marker.remove());

            // Remove from footnotes list
            const footnoteElement = document.querySelector(`li[data-footnote-id="${id}"]`) ||
                document.querySelector(`li[data-footnote-panel-id="${id}"]`);
            if (footnoteElement) {
                footnoteElement.remove();
            }

            // Renumber remaining footnotes with proper ID updates
            const remainingFootnotes = document.querySelectorAll('ol.footnotes > li');
            const allMarkers = document.querySelectorAll('span[data-footnote-id]');

            remainingFootnotes.forEach((li, index) => {
                const newNumber = index + 1;
                const newId = `footnote-${newNumber}`;
                const text = li.getAttribute('data-footnote-text') || '';

                // Update list item
                li.textContent = `${newNumber}. ${text}`;
                li.setAttribute('data-footnote-id', newId);
                li.setAttribute('data-footnote-text', text);

                // Update corresponding marker
                if (allMarkers[index]) {
                    allMarkers[index].textContent = newNumber;
                    allMarkers[index].setAttribute('data-footnote-id', newId);
                }
            });

            // Update footnote manager
            if (window.footnoteManager && window.footnoteManager.deleteFootnote) {
                window.footnoteManager.deleteFootnote(id);
            }

            // Refresh collection
            setTimeout(() => collectFootnotes(), 100);

        } catch (error) {
            console.error('Error deleting footnote:', error);
        }
    }, [collectFootnotes]);

    // Handle footnote marker clicks
    useEffect(() => {
        const handleFootnoteClick = (e) => {
            const marker = e.target.closest('span[data-footnote-id]');
            if (!marker) return;

            e.preventDefault();
            const footnoteId = marker.getAttribute('data-footnote-id');

            console.log('Footnote marker clicked:', footnoteId);

            // Open panel and highlight footnote
            setOpen(true);
            setHighlighted(footnoteId);

            // Clear highlight after 2 seconds
            setTimeout(() => setHighlighted(null), 2000);
        };

        document.addEventListener('click', handleFootnoteClick);
        return () => document.removeEventListener('click', handleFootnoteClick);
    }, []);

    // Event listeners for footnote updates
    useEffect(() => {
        const handleFootnoteAdded = (event) => {
            console.log('Footnote added event received:', event.detail);
            setOpen(true);
            setTimeout(() => collectFootnotes(), 200);
        };

        const handleFootnotesUpdated = () => {
            console.log('Footnotes updated event received');
            setTimeout(() => collectFootnotes(), 100);
        };

        const handleShowFootnotes = () => {
            console.log('Show footnotes event received');
            setOpen(true);
            collectFootnotes();
        };

        const handleToggleFootnotes = () => {
            setOpen(prev => !prev);
            if (!open) {
                collectFootnotes();
            }
        };

        // Listen for events
        window.addEventListener('tiptap:footnote-added', handleFootnoteAdded);
        window.addEventListener('tiptap:footnotes-updated', handleFootnotesUpdated);
        window.addEventListener('tiptap:show-footnotes', handleShowFootnotes);
        window.addEventListener('toggle-footnotes', handleToggleFootnotes);

        return () => {
            window.removeEventListener('tiptap:footnote-added', handleFootnoteAdded);
            window.removeEventListener('tiptap:footnotes-updated', handleFootnotesUpdated);
            window.removeEventListener('tiptap:show-footnotes', handleShowFootnotes);
            window.removeEventListener('toggle-footnotes', handleToggleFootnotes);
        };
    }, [open, collectFootnotes]);

    // Collect footnotes when panel opens
    useEffect(() => {
        if (open) {
            collectFootnotes();
        }
    }, [open, collectFootnotes]);

    // Expose methods via ref
    React.useImperativeHandle(ref, () => ({
        toggleVisibility: () => setOpen(prev => !prev),
        show: () => setOpen(true),
        hide: () => setOpen(false),
        refresh: collectFootnotes
    }));

    return (
        <Box sx={{
            position: 'fixed',
            left: 20,
            right: 'calc(50% + 20px)', // Take left half of screen
            bottom: 0,
            width: 'calc(50% - 40px)',
            height: open ? '350px' : '48px',
            zIndex: 3500,
            transition: 'height 0.3s ease'
        }}>
            <Paper sx={{
                p: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                borderRadius: '8px 8px 0 0',
                backgroundColor: open ? '#ffebee' : 'grey.50',
                borderBottom: open ? '2px solid #ff0000' : 'none'
            }} elevation={3}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Typography variant="subtitle2" sx={{ color: open ? '#d32f2f' : 'inherit', fontWeight: open ? 'bold' : 'normal' }}>
                        📝 Footnotes {footnotes.length > 0 && `(${footnotes.length})`}
                    </Typography>
                </Box>
                <Button size="small" variant={open ? 'contained' : 'outlined'} onClick={() => setOpen(s => !s)} sx={{
                    ...(open && {
                        bgcolor: '#d32f2f',
                        color: 'white',
                        '&:hover': { bgcolor: '#b71c1c' }
                    })
                }}>
                    {open ? 'Hide' : 'Show'}
                </Button>
            </Paper>

            <Collapse in={open}>
                <Paper sx={{ p: 2, height: '300px', overflow: 'auto', bgcolor: '#fff5f5' }} elevation={3}>
                    {footnotes.length === 0 ? (
                        <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 4 }}>
                            No footnotes in the document.
                        </Typography>
                    ) : (
                        footnotes.map(footnote => (
                            <Box
                                key={footnote.id}
                                sx={{
                                    display: 'flex',
                                    gap: 1,
                                    alignItems: 'flex-start',
                                    mb: 2,
                                    p: 1.5,
                                    borderRadius: 1,
                                    backgroundColor: highlighted === footnote.id ? 'rgba(25,118,210,0.08)' : 'grey.50',
                                    border: '1px solid',
                                    borderColor: highlighted === footnote.id ? 'primary.main' : 'grey.200',
                                    transition: 'all 0.2s ease',
                                }}
                            >
                                {/* Footnote number */}
                                <Box sx={{
                                    flex: '0 0 auto',
                                    fontWeight: 600,
                                    mt: '6px',
                                    color: 'primary.main',
                                    fontSize: '0.875rem'
                                }}>
                                    {footnote.number}.
                                </Box>

                                {/* Footnote text */}
                                <Box sx={{ flex: '1 1 auto' }}>
                                    <TextField
                                        fullWidth
                                        multiline
                                        size="small"
                                        rows={2}
                                        value={footnote.text || ''}
                                        onChange={(e) => {
                                            const newValue = e.target.value;
                                            updateFootnoteText(footnote.id, newValue);
                                        }}
                                        placeholder={`Enter footnote ${footnote.number} text...`}
                                        variant="outlined"
                                        sx={{
                                            '& .MuiInputBase-input': {
                                                fontSize: '0.875rem',
                                                lineHeight: 1.5,
                                            },
                                            '& .MuiOutlinedInput-root': {
                                                backgroundColor: 'background.paper',
                                            }
                                        }}
                                    />
                                </Box>

                                {/* Action buttons */}
                                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                                    <Button
                                        size="small"
                                        variant="outlined"
                                        onClick={() => {
                                            setEditDialog({
                                                open: true,
                                                id: footnote.id,
                                                value: footnote.text || ''
                                            });
                                        }}
                                        sx={{ minWidth: 'auto', px: 1 }}
                                    >
                                        Edit
                                    </Button>
                                    <Button
                                        size="small"
                                        variant="outlined"
                                        color="error"
                                        onClick={() => deleteFootnote(footnote.id, footnote.number)}
                                        sx={{ minWidth: 'auto', px: 1 }}
                                    >
                                        Delete
                                    </Button>
                                </Box>
                            </Box>
                        ))
                    )}
                </Paper>
            </Collapse>

            {/* Edit Dialog */}
            <Dialog
                open={editDialog.open}
                onClose={() => setEditDialog({ open: false, id: null, value: '' })}
                maxWidth="sm"
                fullWidth
            >
                <DialogTitle>Edit Footnote</DialogTitle>
                <DialogContent>
                    <TextField
                        fullWidth
                        multiline
                        rows={4}
                        value={editDialog.value}
                        onChange={(e) => setEditDialog(prev => ({ ...prev, value: e.target.value }))}
                        placeholder="Enter footnote text..."
                        variant="outlined"
                        sx={{ mt: 1 }}
                    />
                </DialogContent>
                <DialogActions>
                    <Button
                        onClick={() => setEditDialog({ open: false, id: null, value: '' })}
                        color="inherit"
                    >
                        Cancel
                    </Button>
                    <Button
                        onClick={() => {
                            updateFootnoteText(editDialog.id, editDialog.value);
                            setEditDialog({ open: false, id: null, value: '' });
                        }}
                        variant="contained"
                    >
                        Save
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
});

FootnotesPanel.displayName = 'FootnotesPanel';

export default FootnotesPanel;