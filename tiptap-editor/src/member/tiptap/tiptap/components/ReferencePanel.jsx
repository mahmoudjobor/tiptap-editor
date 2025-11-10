import React, { useState } from 'react';
import { Box, Typography, Chip, IconButton, Dialog, DialogTitle, DialogContent, DialogActions, TextField, Button } from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
// We intentionally use a small inline dialog for editing references (title/description/links)

const ReferencePanel = ({ references = [], onEdit, onDelete }) => {
    if (!references || references.length === 0) return null;

    // Fixed right-side reference panel with its own scrollbar.
    const [editingCitation, setEditingCitation] = useState(null);
    const [dialogOpen, setDialogOpen] = useState(false);

    const [editFirstName, setEditFirstName] = useState('');
    const [editLastName, setEditLastName] = useState('');
    const [editTitle, setEditTitle] = useState('');
    const [editSource, setEditSource] = useState('');
    const [editYear, setEditYear] = useState('');
    const [editPages, setEditPages] = useState('');

    const openEditDialog = (citation) => {
        setEditingCitation(citation);
        setEditFirstName(citation.firstName || '');
        setEditLastName(citation.lastName || '');
        setEditTitle(citation.title || '');
        setEditSource(citation.source || '');
        setEditYear(citation.year || '');
        setEditPages(citation.pages || '');
        setDialogOpen(true);
    };

    const handleDialogClose = () => {
        setDialogOpen(false);
        setEditingCitation(null);
    };

    const handleSave = () => {
        if (!editingCitation) return handleDialogClose();
        const updated = {
            ...editingCitation,
            firstName: editFirstName || editingCitation.firstName,
            lastName: editLastName || editingCitation.lastName,
            title: editTitle || editingCitation.title,
            source: editSource || editingCitation.source,
            year: editYear || editingCitation.year,
            pages: editPages || editingCitation.pages,
        };
        if (onEdit) onEdit(updated);
        handleDialogClose();
    };

    const formatApa = (ref) => {
        if (!ref) return '';
        if (ref.raw) return ref.raw;
        const parts = [];
        
        // Handle new format (firstName, lastName) or legacy format (author)
        if (ref.lastName && ref.firstName) {
            const firstInitial = ref.firstName.charAt(0).toUpperCase();
            parts.push(`${ref.lastName.trim()}, ${firstInitial}.`);
        } else if (ref.author) {
            parts.push(ref.author.trim());
        }
        
        if (ref.year) parts.push(`(${ref.year.trim()}).`);
        else parts.push('(n.d.).');
        if (ref.title) parts.push(`${ref.title.trim()}.`);
        const src = ref.source ? ref.source.trim() : '';
        const pages = ref.pages ? ref.pages.trim() : '';
        if (src && pages) parts.push(`${src}, ${pages}.`);
        else if (src) parts.push(`${src}.`);
        else if (pages) parts.push(`${pages}.`);
        return parts.join(' ').replace(/\s+/g, ' ').trim();
    };

    return (
        <Box
            sx={{
                position: 'fixed',
                left: '90%',
                top: '50%',
                transform: 'translate(-50%, -50%)',
                // Use a fixed shorter height so the panel is compact
                height: { xs: '60vh', sm: '44vh' },
                width: { xs: '92%', sm: 260 },
                maxWidth: 340,
                zIndex: 1400,
                display: 'block',
                pointerEvents: 'auto',
            }}
        >
            <Box
                id="ref-panel-scroll"
                data-ref-panel="true"
                sx={{
                    height: '100%',
                    overflowY: 'auto',
                    pr: 1,
                    bgcolor: 'background.paper',
                    boxShadow: 2,
                    borderRadius: 1,
                    p: 1,
                }}
            >
                <Box component="div" sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
                    {references.map(ref => (
                        <Box key={ref.id} id={`ref-${ref.id}`} sx={{ color: '#000', borderBottom: '1px solid #eee', pb: 1 }}>
                            {/* Section badge */}
                            {ref.sectionTitle && (
                                <Typography 
                                    variant="caption" 
                                    sx={{ 
                                        bgcolor: '#1976d2', 
                                        color: 'white', 
                                        px: 1, 
                                        py: 0.25, 
                                        borderRadius: 0.5,
                                        fontWeight: 'bold',
                                        fontSize: '0.6rem',
                                        display: 'inline-block',
                                        mb: 0.5
                                    }}
                                >
                                    📍 {ref.sectionTitle}
                                </Typography>
                            )}
                            
                            <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, justifyContent: 'space-between' }}>
                                <Box>
                                    <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>{ref.title || (ref.raw ? ref.raw.substring(0, 60) + (ref.raw.length > 60 ? '...' : '') : `Reference ${ref.id}`)}</Typography>
                                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>— {ref.id}</Typography>
                                </Box>
                                <Box>
                                    <IconButton size="small" aria-label="edit" onClick={() => openEditDialog(ref)}>
                                        <EditIcon fontSize="small" />
                                    </IconButton>
                                    <IconButton size="small" aria-label="delete" onClick={() => onDelete && onDelete(ref.id)}>
                                        <DeleteIcon fontSize="small" />
                                    </IconButton>
                                </Box>
                            </Box>
                            <Typography variant="body2" sx={{ mt: 1, color: '#000', fontSize: '0.75rem' }}>
                                {formatApa(ref)}
                            </Typography>
                        </Box>
                    ))}
                </Box>
            </Box>

            {editingCitation && (
                <Dialog open={dialogOpen} onClose={handleDialogClose} maxWidth="sm" fullWidth>
                    <DialogTitle>Edit Reference</DialogTitle>
                    <DialogContent>
                        <Box sx={{ display: 'flex', gap: 2, mb: 2, mt: 1 }}>
                            <TextField
                                fullWidth
                                label="First Name"
                                placeholder="First Name"
                                value={editFirstName}
                                onChange={e => setEditFirstName(e.target.value)}
                                helperText="Author's first name"
                            />
                            <TextField
                                fullWidth
                                label="Last Name"
                                placeholder="Last Name"
                                value={editLastName}
                                onChange={e => setEditLastName(e.target.value)}
                                helperText="Author's last name"
                            />
                        </Box>
                        <TextField
                            fullWidth
                            label="Title"
                            value={editTitle}
                            onChange={e => setEditTitle(e.target.value)}
                            sx={{ mb: 2 }}
                        />
                        <TextField
                            fullWidth
                            label="Journal / Book"
                            value={editSource}
                            onChange={e => setEditSource(e.target.value)}
                            sx={{ mb: 2 }}
                        />
                        <TextField
                            sx={{ mr: 1, width: '30%' }}
                            label="Year"
                            value={editYear}
                            onChange={e => setEditYear(e.target.value)}
                        />
                        <TextField
                            sx={{ ml: 1, width: '65%' }}
                            label="Pages"
                            value={editPages}
                            onChange={e => setEditPages(e.target.value)}
                        />
                        
                        {/* APA Preview */}
                        <Box sx={{ mt: 3, p: 2, bgcolor: '#f5f5f5', borderRadius: 1, border: '1px solid #e0e0e0' }}>
                            <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 1, color: '#1976d2' }}>
                                APA Format Preview:
                            </Typography>
                            <Typography variant="body2" sx={{ fontFamily: 'Times New Roman', lineHeight: 1.6 }}>
                                {formatApa({
                                    firstName: editFirstName,
                                    lastName: editLastName,
                                    title: editTitle,
                                    source: editSource,
                                    year: editYear,
                                    pages: editPages
                                })}
                            </Typography>
                        </Box>
                    </DialogContent>
                    <DialogActions>
                        <Button onClick={handleDialogClose}>Cancel</Button>
                        <Button variant="contained" onClick={handleSave}>Update Reference</Button>
                    </DialogActions>
                </Dialog>
            )}
        </Box>
    );
};

export default ReferencePanel;
