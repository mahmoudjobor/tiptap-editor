import React, { useState } from 'react';
import {
    Typography,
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
    Box,
    Divider,
    Chip
} from '@mui/material';
import { Edit as EditIcon, Delete as DeleteIcon, Add as AddIcon } from '@mui/icons-material';

const AppendixView = ({
    tables = [],
    figures = [],
    onEditTable,
    onDeleteTable,
    onEditFigure,
    onDeleteFigure,
    permissionLevel,
    hideAddButton = false
}) => {
    const [editTableDialog, setEditTableDialog] = useState({ open: false, table: null });
    const [editFigureDialog, setEditFigureDialog] = useState({ open: false, figure: null });
    const [editingTableTitle, setEditingTableTitle] = useState('');
    const [editingFigureTitle, setEditingFigureTitle] = useState('');

    // Debug: Log figures data to see what's actually being displayed
    React.useEffect(() => {
        console.log('📋 AppendixView - Received figures:', figures.map(f => ({
            id: f.id,
            figureid: f.figureid,
            title: f.title,
            figureOrder: f.figureOrder
        })));
    }, [figures]);

    const handleEditTableOpen = (table) => {
        console.log('🔧 AppendixView: Opening table edit dialog for table:', table);
        console.log('🔧 Table ID type:', typeof table.id, 'Table ID value:', table.id);
        setEditTableDialog({ open: true, table });
        setEditingTableTitle(table.title || '');
    };

    const handleEditTableSave = () => {
        console.log('💾 AppendixView: Saving table edit for table:', editTableDialog.table);
        if (editTableDialog.table && onEditTable) {
            console.log('💾 Calling onEditTable with ID:', editTableDialog.table.id, 'Title:', editingTableTitle);
            onEditTable(editTableDialog.table.id, editingTableTitle);
        }
        setEditTableDialog({ open: false, table: null });
        setEditingTableTitle('');
    };

    const handleEditFigureOpen = (figure) => {
        console.log('🖼️ AppendixView: Opening figure edit dialog for figure:', figure);
        console.log('🖼️ Figure ID type:', typeof figure.id, 'Figure ID value:', figure.id);
        console.log('🖼️ Current figure title:', figure.title);
        setEditFigureDialog({ open: true, figure });
        setEditingFigureTitle(figure.title || ''); // Set current caption value
    };

    const handleEditFigureSave = () => {
        console.log('💾 AppendixView: Saving figure edit for figure:', editFigureDialog.figure);
        if (editFigureDialog.figure && onEditFigure) {
            console.log('💾 Calling onEditFigure with ID:', editFigureDialog.figure.id, 'Title:', editingFigureTitle);
            onEditFigure(editFigureDialog.figure.id, editingFigureTitle);
        }
        setEditFigureDialog({ open: false, figure: null });
        setEditingFigureTitle('');
    };

    const handleDeleteTable = (table) => {
        console.log('Attempting to delete table:', table);
        if (window.confirm(`Are you sure you want to delete Table ${table.id}?`)) {
            console.log('Confirmed delete for table ID:', table.id);
            onDeleteTable && onDeleteTable(table.id);
        }
    };

    const handleDeleteFigure = (figure) => {
        console.log('Attempting to delete figure:', figure);
        if (window.confirm(`Are you sure you want to delete Figure ${figure.figureOrder}?`)) {
            console.log('Confirmed delete for figure ID:', figure.id);
            onDeleteFigure && onDeleteFigure(figure.id);
        }
    };

    const canEdit = permissionLevel === '1' || permissionLevel === '2' || permissionLevel === '3';

    return (
        <Box sx={{ p: 2 }}>
            <Typography variant="h4" component="h1" gutterBottom sx={{ textAlign: 'center', mb: 4, fontWeight: 'bold' }}>
                Appendix
            </Typography>

            {/* Tables Section */}
            <Box sx={{ mb: 4 }}>
                <Typography variant="h5" component="h2" gutterBottom sx={{ fontWeight: 'bold', color: '#1976d2' }}>
                    Tables
                </Typography>

                {tables.length === 0 ? (
                    <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic', p: 2 }}>
                        No tables found in this document.
                    </Typography>
                ) : (
                    <List>
                        {tables.map((table, index) => (
                            <ListItem key={`table-${table.id}`} sx={{
                                border: '1px solid #e0e0e0',
                                borderRadius: 1,
                                mb: 1,
                                '&:hover': { backgroundColor: '#f5f5f5' }
                            }}>
                                <ListItemText
                                    primary={
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                            <Chip
                                                label={`Table ${table.tableOrder || table.id || index + 1}`}
                                                size="small"
                                                color="primary"
                                                variant="outlined"
                                            />
                                            <Typography variant="body1" sx={{ fontWeight: 'medium' }}>
                                                {table.title || 'Untitled Table'}
                                            </Typography>
                                        </Box>
                                    }
                                    secondary={
                                        <Box sx={{ mt: 1 }}>
                                            <Typography variant="body2" color="text.secondary">
                                                Section: {table.sectionTitle || 'Unknown Section'}
                                            </Typography>
                                            {table.rows && table.cols && (
                                                <Typography variant="body2" color="text.secondary">
                                                    Size: {table.rows} rows × {table.cols} columns
                                                </Typography>
                                            )}
                                            {table.createdAt && (
                                                <Typography variant="body2" color="text.secondary">
                                                    Created: {new Date(table.createdAt).toLocaleDateString()}
                                                </Typography>
                                            )}
                                        </Box>
                                    }
                                />
                                {canEdit && (
                                    <Box>
                                        <IconButton
                                            onClick={() => handleEditTableOpen(table)}
                                            size="small"
                                            sx={{ color: '#1976d2' }}
                                        >
                                            <EditIcon />
                                        </IconButton>
                                        <IconButton
                                            onClick={() => handleDeleteTable(table)}
                                            size="small"
                                            sx={{ color: '#d32f2f' }}
                                        >
                                            <DeleteIcon />
                                        </IconButton>
                                    </Box>
                                )}
                            </ListItem>
                        ))}
                    </List>
                )}
            </Box>

            <Divider sx={{ my: 3 }} />

            {/* Figures Section */}
            <Box sx={{ mb: 4 }}>
                <Typography variant="h5" component="h2" gutterBottom sx={{ fontWeight: 'bold', color: '#1976d2' }}>
                    Figures
                </Typography>

                {figures.length === 0 ? (
                    <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic', p: 2 }}>
                        No figures found in this document.
                    </Typography>
                ) : (
                    <List>
                        {figures.map((figure, index) => (
                            <ListItem key={`figure-${figure.id}`} sx={{
                                border: '1px solid #e0e0e0',
                                borderRadius: 1,
                                mb: 1,
                                '&:hover': { backgroundColor: '#f5f5f5' }
                            }}>
                                <ListItemText
                                    primary={
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                            <Chip
                                                label={`Figure ${figure.figureOrder || index + 1}`}
                                                size="small"
                                                color="secondary"
                                                variant="outlined"
                                            />
                                            <Typography variant="body1" sx={{ fontWeight: 'medium' }}>
                                                {figure.title || 'Untitled Figure'}
                                            </Typography>
                                        </Box>
                                    }
                                    secondary={
                                        <Box sx={{ mt: 1 }}>
                                            <Typography variant="body2" color="text.secondary">
                                                Section: {figure.sectionTitle || 'Unknown Section'}
                                            </Typography>
                                            {figure.alt && (
                                                <Typography variant="body2" color="text.secondary">
                                                    Alt text: {figure.alt}
                                                </Typography>
                                            )}
                                            {figure.width && figure.height && (
                                                <Typography variant="body2" color="text.secondary">
                                                    Dimensions: {figure.width} × {figure.height}
                                                </Typography>
                                            )}
                                            {figure.createdAt && (
                                                <Typography variant="body2" color="text.secondary">
                                                    Created: {new Date(figure.createdAt).toLocaleDateString()}
                                                </Typography>
                                            )}
                                        </Box>
                                    }
                                />
                                {canEdit && (
                                    <Box>
                                        <IconButton
                                            onClick={() => handleEditFigureOpen(figure)}
                                            size="small"
                                            sx={{ color: '#1976d2' }}
                                        >
                                            <EditIcon />
                                        </IconButton>
                                        <IconButton
                                            onClick={() => handleDeleteFigure(figure)}
                                            size="small"
                                            sx={{ color: '#d32f2f' }}
                                        >
                                            <DeleteIcon />
                                        </IconButton>
                                    </Box>
                                )}
                            </ListItem>
                        ))}
                    </List>
                )}
            </Box>

            {/* Edit Table Dialog */}
            <Dialog open={editTableDialog.open} onClose={() => setEditTableDialog({ open: false, table: null })} maxWidth="sm" fullWidth>
                <DialogTitle>Edit Table Caption</DialogTitle>
                <DialogContent>
                    <TextField
                        autoFocus
                        margin="dense"
                        label="Table Caption"
                        fullWidth
                        variant="outlined"
                        value={editingTableTitle}
                        onChange={(e) => setEditingTableTitle(e.target.value)}
                        placeholder="Enter table caption..."
                    />
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setEditTableDialog({ open: false, table: null })}>
                        Cancel
                    </Button>
                    <Button onClick={handleEditTableSave} variant="contained">
                        Save
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Edit Figure Dialog */}
            <Dialog open={editFigureDialog.open} onClose={() => setEditFigureDialog({ open: false, figure: null })} maxWidth="sm" fullWidth>
                <DialogTitle>Edit Figure Caption</DialogTitle>
                <DialogContent>
                    <TextField
                        autoFocus
                        margin="dense"
                        label="Figure Caption"
                        fullWidth
                        variant="outlined"
                        value={editingFigureTitle}
                        onChange={(e) => setEditingFigureTitle(e.target.value)}
                        placeholder="Enter figure caption..."
                    />
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setEditFigureDialog({ open: false, figure: null })}>
                        Cancel
                    </Button>
                    <Button onClick={handleEditFigureSave} variant="contained">
                        Save
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
};

export default AppendixView;