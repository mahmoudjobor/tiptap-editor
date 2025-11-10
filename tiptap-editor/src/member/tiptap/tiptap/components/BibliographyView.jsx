import React, { useState, useEffect } from 'react';
import {
    Paper,
    Typography,
    Box,
    List,
    ListItem,
    ListItemText,
    IconButton,
    Button,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    TextField,
    Divider
} from '@mui/material';
import { Edit, Delete, Add } from '@mui/icons-material';

const BibliographyView = ({
    references = [],
    tables = [],
    figures = [],
    onAddReference,
    onEditReference,
    onDeleteReference,
    onEditTable,
    onDeleteTable,
    onEditFigure,
    onDeleteFigure,
    permissionLevel,
    hideAddButton = false
}) => {
    const [editDialog, setEditDialog] = useState({ open: false, reference: null });
    const [addDialog, setAddDialog] = useState(false);
    const [newReference, setNewReference] = useState({
        firstName: '',
        lastName: '',
        year: '',
        title: '',
        source: '',
        pages: ''
    });

    // Format reference in APA style with firstName and lastName
    const formatAPA = (ref) => {
        const { firstName, lastName, year, title, source, pages, author } = ref;
        let apa = '';

        // Handle new format (firstName, lastName) or legacy format (author)
        if (lastName && firstName) {
            // APA format: LastName, F.
            const firstInitial = firstName.charAt(0).toUpperCase();
            apa += `${lastName}, ${firstInitial}.`;
        } else if (author) {
            // Legacy support for old references
            apa += `${author}`;
        }
        
        if (year) apa += ` (${year})`;
        if (title) apa += `. ${title}`;
        if (source) apa += `. ${source}`;
        if (pages) apa += `, ${pages}`;

        return apa || 'Incomplete reference';
    };

    const handleEditOpen = (reference) => {
        setEditDialog({ open: true, reference: { ...reference } });
    };

    const handleEditSave = () => {
        if (editDialog.reference && onEditReference) {
            onEditReference(editDialog.reference);
        }
        setEditDialog({ open: false, reference: null });
    };

    const handleAddSave = () => {
        if (onAddReference) {
            onAddReference({ ...newReference, id: Date.now().toString() });
        }
        setNewReference({ firstName: '', lastName: '', year: '', title: '', source: '', pages: '' });
        setAddDialog(false);
    };

    const handleDelete = (id) => {
        if (onDeleteReference && window.confirm('Are you sure you want to delete this reference?')) {
            onDeleteReference(id);
        }
    };

    const canEdit = permissionLevel === '1' || permissionLevel === '2' || permissionLevel === '3';

    return (
        <Paper
            elevation={0}
            sx={{
                height: '100%',
                p: 3,
                bgcolor: 'white',
                overflow: 'auto'
            }}
        >
            {/* Header */}
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                <Box>
                    <Typography variant="h4" component="h1" sx={{ fontWeight: 'bold', color: '#1976d2' }}>
                        Bibliography
                    </Typography>
                    <Typography variant="subtitle1" sx={{ color: 'text.secondary', mt: 0.5 }}>
                        {references.length} {references.length === 1 ? 'reference' : 'references'} found
                    </Typography>
                </Box>
                {canEdit && !hideAddButton && (
                    <Button
                        variant="contained"
                        startIcon={<Add />}
                        onClick={() => setAddDialog(true)}
                        sx={{ bgcolor: '#1976d2' }}
                    >
                        Add Reference
                    </Button>
                )}
            </Box>

            <Divider sx={{ mb: 3 }} />

            {/* References List */}
            {references.length === 0 ? (
                <Box sx={{ textAlign: 'center', py: 8 }}>
                    <Typography variant="h6" color="text.secondary" gutterBottom>
                        No references yet
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                        Add citations in your document to populate the bibliography automatically,
                        or add references manually using the "Add Reference" button.
                    </Typography>
                </Box>
            ) : (
                <List sx={{ '& .MuiListItem-root': { mb: 2 } }}>
                    {references.map((ref, index) => (
                        <ListItem
                            key={ref.id || index}
                            sx={{
                                border: '1px solid #e0e0e0',
                                borderRadius: 2,
                                bgcolor: '#fafafa',
                                flexDirection: 'column',
                                alignItems: 'stretch',
                                p: 2,
                                '&:hover': {
                                    bgcolor: '#f5f5f5',
                                    boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
                                }
                            }}
                        >
                            {/* Section Badge and Actions Row */}
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
                                {ref.sectionTitle ? (
                                    <Box sx={{ 
                                        bgcolor: '#1976d2', 
                                        color: 'white', 
                                        px: 2, 
                                        py: 0.75, 
                                        borderRadius: 1,
                                        fontWeight: 'bold',
                                        fontSize: '0.75rem',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: 0.5
                                    }}>
                                        <span>{ref.sectionTitle}</span>
                                    </Box>
                                ) : (
                                    <Box sx={{ 
                                        bgcolor: '#9e9e9e', 
                                        color: 'white', 
                                        px: 2, 
                                        py: 0.75, 
                                        borderRadius: 1,
                                        fontWeight: 'bold',
                                        fontSize: '0.75rem'
                                    }}>
                                        Unknown Section
                                    </Box>
                                )}
                                
                                {canEdit && (
                                    <Box sx={{ display: 'flex', gap: 0.5 }}>
                                        <IconButton
                                            size="small"
                                            onClick={() => handleEditOpen(ref)}
                                            sx={{ 
                                                bgcolor: 'white',
                                                '&:hover': { bgcolor: '#e3f2fd' }
                                            }}
                                        >
                                            <Edit fontSize="small" />
                                        </IconButton>
                                        <IconButton
                                            size="small"
                                            onClick={() => handleDelete(ref.id)}
                                            sx={{ 
                                                bgcolor: 'white',
                                                color: '#d32f2f',
                                                '&:hover': { bgcolor: '#ffebee' }
                                            }}
                                        >
                                            <Delete fontSize="small" />
                                        </IconButton>
                                    </Box>
                                )}
                            </Box>
                            
                            {/* Reference Text */}
                            <Box>
                                <Typography variant="body1" sx={{ fontFamily: 'Times New Roman', lineHeight: 1.6 }}>
                                    <strong>{index + 1}.</strong> {formatAPA(ref)}
                                </Typography>
                            </Box>
                        </ListItem>
                    ))}
                </List>
            )}

            {/* Tables Section */}
            {tables && tables.length > 0 && (
                <>
                    <Divider sx={{ my: 4 }} />
                    <Box sx={{ mb: 3 }}>
                        <Typography variant="h5" component="h2" sx={{ fontWeight: 'bold', color: '#ff9800', mb: 1 }}>
                            Tables
                        </Typography>
                        <Typography variant="subtitle1" sx={{ color: 'text.secondary' }}>
                            {tables.length} {tables.length === 1 ? 'table' : 'tables'} found
                        </Typography>
                    </Box>
                    <List sx={{ '& .MuiListItem-root': { mb: 2 } }}>
                        {tables.map((table, index) => (
                            <ListItem
                                key={table.id || index}
                                sx={{
                                    border: '2px solid #ff9800',
                                    borderRadius: 2,
                                    bgcolor: '#fff9e6',
                                    flexDirection: 'column',
                                    alignItems: 'stretch',
                                    p: 2,
                                    '&:hover': {
                                        bgcolor: '#fff3e0',
                                        boxShadow: '0 2px 8px rgba(255,152,0,0.3)'
                                    }
                                }}
                            >
                                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
                                    {table.sectionTitle ? (
                                        <Box sx={{ 
                                            bgcolor: '#ff9800', 
                                            color: 'white', 
                                            px: 2, 
                                            py: 0.75, 
                                            borderRadius: 1,
                                            fontWeight: 'bold',
                                            fontSize: '0.75rem'
                                        }}>
                                            📊 {table.sectionTitle}
                                        </Box>
                                    ) : (
                                        <Box sx={{ bgcolor: '#9e9e9e', color: 'white', px: 2, py: 0.75, borderRadius: 1, fontWeight: 'bold', fontSize: '0.75rem' }}>
                                            Unknown Section
                                        </Box>
                                    )}
                                    {canEdit && (
                                        <Box sx={{ display: 'flex', gap: 0.5 }}>
                                            <IconButton size="small" onClick={() => onEditTable && onEditTable(table.id, table.title)} sx={{ bgcolor: 'white', '&:hover': { bgcolor: '#ffe0b2' } }}>
                                                <Edit fontSize="small" />
                                            </IconButton>
                                            <IconButton size="small" onClick={() => onDeleteTable && onDeleteTable(table.id)} sx={{ bgcolor: 'white', color: '#d32f2f', '&:hover': { bgcolor: '#ffccbc' } }}>
                                                <Delete fontSize="small" />
                                            </IconButton>
                                        </Box>
                                    )}
                                </Box>
                                <Box>
                                    <Typography variant="body1" sx={{ fontFamily: 'Times New Roman', lineHeight: 1.6, fontWeight: 600 }}>
                                        {table.title || `Table ${table.id}: [Enter title here]`}
                                    </Typography>
                                    <Typography variant="caption" sx={{ color: 'text.secondary', mt: 0.5, display: 'block' }}>
                                        Size: {table.rows}×{table.cols}
                                    </Typography>
                                </Box>
                            </ListItem>
                        ))}
                    </List>
                </>
            )}

            {/* Figures Section */}
            {figures && figures.length > 0 && (
                <>
                    <Divider sx={{ my: 4 }} />
                    <Box sx={{ mb: 3 }}>
                        <Typography variant="h5" component="h2" sx={{ fontWeight: 'bold', color: '#4caf50', mb: 1 }}>
                            Figures
                        </Typography>
                        <Typography variant="subtitle1" sx={{ color: 'text.secondary' }}>
                            {figures.length} {figures.length === 1 ? 'figure' : 'figures'} found
                        </Typography>
                    </Box>
                    <List sx={{ '& .MuiListItem-root': { mb: 2 } }}>
                        {figures.map((figure, index) => (
                            <ListItem
                                key={figure.id || index}
                                sx={{
                                    border: '2px solid #4caf50',
                                    borderRadius: 2,
                                    bgcolor: '#e8f5e9',
                                    flexDirection: 'column',
                                    alignItems: 'stretch',
                                    p: 2,
                                    '&:hover': {
                                        bgcolor: '#c8e6c9',
                                        boxShadow: '0 2px 8px rgba(76,175,80,0.3)'
                                    }
                                }}
                            >
                                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
                                    {figure.sectionTitle ? (
                                        <Box sx={{ 
                                            bgcolor: '#4caf50', 
                                            color: 'white', 
                                            px: 2, 
                                            py: 0.75, 
                                            borderRadius: 1,
                                            fontWeight: 'bold',
                                            fontSize: '0.75rem'
                                        }}>
                                            🖼️ {figure.sectionTitle}
                                        </Box>
                                    ) : (
                                        <Box sx={{ bgcolor: '#9e9e9e', color: 'white', px: 2, py: 0.75, borderRadius: 1, fontWeight: 'bold', fontSize: '0.75rem' }}>
                                            Unknown Section
                                        </Box>
                                    )}
                                    {canEdit && (
                                        <Box sx={{ display: 'flex', gap: 0.5 }}>
                                            <IconButton size="small" onClick={() => onEditFigure && onEditFigure(figure.id, figure.title)} sx={{ bgcolor: 'white', '&:hover': { bgcolor: '#c8e6c9' } }}>
                                                <Edit fontSize="small" />
                                            </IconButton>
                                            <IconButton size="small" onClick={() => onDeleteFigure && onDeleteFigure(figure.id)} sx={{ bgcolor: 'white', color: '#d32f2f', '&:hover': { bgcolor: '#ffcdd2' } }}>
                                                <Delete fontSize="small" />
                                            </IconButton>
                                        </Box>
                                    )}
                                </Box>
                                <Box>
                                    <Typography variant="body1" sx={{ fontFamily: 'Times New Roman', lineHeight: 1.6, fontWeight: 600 }}>
                                        {figure.title || `Figure ${figure.id}: [Enter title here]`}
                                    </Typography>
                                    <Typography variant="caption" sx={{ color: 'text.secondary', mt: 0.5, display: 'block' }}>
                                        {figure.alt || 'Image'} • {figure.width} × {figure.height}
                                    </Typography>
                                </Box>
                            </ListItem>
                        ))}
                    </List>
                </>
            )}

            {/* Add Reference Dialog */}
            <Dialog open={addDialog} onClose={() => setAddDialog(false)} maxWidth="md" fullWidth>
                <DialogTitle>Add New Reference</DialogTitle>
                <DialogContent>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}>
                        <Box sx={{ display: 'flex', gap: 2 }}>
                            <TextField
                                label="First Name"
                                value={newReference.firstName}
                                onChange={(e) => setNewReference(prev => ({ ...prev, firstName: e.target.value }))}
                                placeholder="Mahmoud"
                                fullWidth
                                helperText="Author's first name"
                            />
                            <TextField
                                label="Last Name"
                                value={newReference.lastName}
                                onChange={(e) => setNewReference(prev => ({ ...prev, lastName: e.target.value }))}
                                placeholder="Jobor"
                                fullWidth
                                helperText="Author's last name"
                            />
                        </Box>
                        <TextField
                            label="Year"
                            value={newReference.year}
                            onChange={(e) => setNewReference(prev => ({ ...prev, year: e.target.value }))}
                            placeholder="2023"
                            fullWidth
                            helperText="Publication year"
                        />
                        <TextField
                            label="Title"
                            value={newReference.title}
                            onChange={(e) => setNewReference(prev => ({ ...prev, title: e.target.value }))}
                            placeholder="The impact of technology on modern education"
                            fullWidth
                            helperText="Full title of the article or book"
                        />
                        <TextField
                            label="Source"
                            value={newReference.source}
                            onChange={(e) => setNewReference(prev => ({ ...prev, source: e.target.value }))}
                            placeholder="Journal of Educational Technology, 25(3)"
                            fullWidth
                            helperText="Publication name and volume/issue if applicable"
                        />
                        <TextField
                            label="Pages"
                            value={newReference.pages}
                            onChange={(e) => setNewReference(prev => ({ ...prev, pages: e.target.value }))}
                            placeholder="pp. 123-145"
                            fullWidth
                            helperText="Page numbers (if applicable)"
                        />
                    </Box>

                    {/* Reference Preview */}
                    <Box sx={{ mt: 3, p: 2, bgcolor: '#f5f5f5', borderRadius: 1, border: '1px solid #e0e0e0' }}>
                        <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 1, color: '#1976d2' }}>
                            APA Format Preview:
                        </Typography>
                        <Typography
                            variant="body2"
                            sx={{
                                fontFamily: 'Times New Roman',
                                lineHeight: 1.6,
                                fontStyle: !newReference.firstName && !newReference.lastName && !newReference.title && !newReference.year && !newReference.source && !newReference.pages ? 'italic' : 'normal',
                                color: !newReference.firstName && !newReference.lastName && !newReference.title && !newReference.year && !newReference.source && !newReference.pages ? 'text.secondary' : 'text.primary'
                            }}
                        >
                            {formatAPA(newReference) || 'Fill in the fields above to see how your reference will appear (e.g., Jobor, M. (2023)...)'}
                        </Typography>
                    </Box>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setAddDialog(false)}>Cancel</Button>
                    <Button onClick={handleAddSave} variant="contained">Add Reference</Button>
                </DialogActions>
            </Dialog>

            {/* Edit Reference Dialog */}
            <Dialog
                open={editDialog.open}
                onClose={() => setEditDialog({ open: false, reference: null })}
                maxWidth="md"
                fullWidth
            >
                <DialogTitle>Edit Reference</DialogTitle>
                <DialogContent>
                    {editDialog.reference && (
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}>
                            <Box sx={{ display: 'flex', gap: 2 }}>
                                <TextField
                                    label="First Name"
                                    value={editDialog.reference.firstName || ''}
                                    onChange={(e) => setEditDialog(prev => ({
                                        ...prev,
                                        reference: { ...prev.reference, firstName: e.target.value }
                                    }))}
                                    placeholder="Mahmoud"
                                    fullWidth
                                    helperText="Author's first name"
                                />
                                <TextField
                                    label="Last Name"
                                    value={editDialog.reference.lastName || ''}
                                    onChange={(e) => setEditDialog(prev => ({
                                        ...prev,
                                        reference: { ...prev.reference, lastName: e.target.value }
                                    }))}
                                    placeholder="Jobor"
                                    fullWidth
                                    helperText="Author's last name"
                                />
                            </Box>
                            <TextField
                                label="Year"
                                value={editDialog.reference.year || ''}
                                onChange={(e) => setEditDialog(prev => ({
                                    ...prev,
                                    reference: { ...prev.reference, year: e.target.value }
                                }))}
                                placeholder="2023"
                                fullWidth
                                helperText="Publication year"
                            />
                            <TextField
                                label="Title"
                                value={editDialog.reference.title || ''}
                                onChange={(e) => setEditDialog(prev => ({
                                    ...prev,
                                    reference: { ...prev.reference, title: e.target.value }
                                }))}
                                placeholder="The impact of technology on modern education"
                                fullWidth
                                helperText="Full title of the article or book"
                            />
                            <TextField
                                label="Source"
                                value={editDialog.reference.source || ''}
                                onChange={(e) => setEditDialog(prev => ({
                                    ...prev,
                                    reference: { ...prev.reference, source: e.target.value }
                                }))}
                                placeholder="Journal of Educational Technology, 25(3)"
                                fullWidth
                                helperText="Publication name and volume/issue if applicable"
                            />
                            <TextField
                                label="Pages"
                                value={editDialog.reference.pages || ''}
                                onChange={(e) => setEditDialog(prev => ({
                                    ...prev,
                                    reference: { ...prev.reference, pages: e.target.value }
                                }))}
                                placeholder="pp. 123-145"
                                fullWidth
                                helperText="Page numbers (if applicable)"
                            />

                            {/* Reference Preview */}
                            <Box sx={{ mt: 2, p: 2, bgcolor: '#f5f5f5', borderRadius: 1, border: '1px solid #e0e0e0' }}>
                                <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 1, color: '#1976d2' }}>
                                    APA Format Preview:
                                </Typography>
                                <Typography
                                    variant="body2"
                                    sx={{
                                        fontFamily: 'Times New Roman',
                                        lineHeight: 1.6
                                    }}
                                >
                                    {formatAPA(editDialog.reference)}
                                </Typography>
                            </Box>
                        </Box>
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setEditDialog({ open: false, reference: null })}>Cancel</Button>
                    <Button onClick={handleEditSave} variant="contained">Save Changes</Button>
                </DialogActions>
            </Dialog>
        </Paper>
    );
};

export default BibliographyView;