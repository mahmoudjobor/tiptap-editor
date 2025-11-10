import React, { useState, useEffect } from 'react';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    Typography,
    Box,
    Chip,
    IconButton,
    Tooltip
} from '@mui/material';
import { Check, Close, Visibility } from '@mui/icons-material';

const SuggestionManager = ({
    open,
    onClose,
    suggestion,
    onAccept,
    onReject,
    // Adviser-only callbacks
    onConfirmRejection,
    onOverrideAccept,
    // Adviser can change suggestion review level (1,2,3)
    onUpdateLevel,
    // If true, students may not reject suggestions (accept-only)
    noRejectionMode = false,
    role = 'student'
}) => {
    if (!suggestion) return null;

    console.log('🔍 SuggestionManager: role =', role);
    console.log('🔍 SuggestionManager: suggestion =', suggestion);

    const [processing, setProcessing] = useState(false);
    const [localLevel, setLocalLevel] = useState(Number(suggestion.level || 1));
    
    // Initialize localLevel when dialog opens OR when suggestion changes
    useEffect(() => {
        console.log('🔄 SuggestionManager: Updating localLevel from suggestion:', suggestion.level);
        setLocalLevel(Number(suggestion.level || 1));
    }, [open, suggestion.id, suggestion.level]);

    const { id, author, text, timestamp, status } = suggestion;
    const levelToShow = Number(localLevel || suggestion.level || 1);
    const formattedDate = timestamp ? new Date(timestamp).toLocaleString() : 'Unknown';

    return (
        <Dialog
            open={open}
            onClose={onClose}
            maxWidth="sm"
            fullWidth
        >
            <DialogTitle>
                <Box display="flex" alignItems="center" gap={1}>
                    <Typography variant="h6">Suggestion</Typography>
                    <Chip
                        label={status}
                        size="small"
                        color={
                            status === 'accepted' ? 'success' :
                                status === 'rejected' ? 'error' :
                                    'warning'
                        }
                    />
                    <Box sx={{ ml: 1 }}>
                        <Typography variant="caption">Level {levelToShow}</Typography>
                    </Box>
                </Box>
            </DialogTitle>

            <DialogContent>
                <Box sx={{ mb: 2 }}>
                    <Typography variant="body2" color="text.secondary">
                        By {author} • {formattedDate}
                    </Typography>
                </Box>

                <Box
                    sx={{
                        p: 2,
                        bgcolor: 'grey.50',
                        borderRadius: 1,
                        border: '1px solid',
                        borderColor: 'grey.200'
                    }}
                >
                    <Typography variant="body1">
                        "{text}"
                    </Typography>
                </Box>

                {role === 'student' && status === 'pending' && (
                    <Typography variant="body2" sx={{ mt: 2, color: 'text.secondary' }}>
                        This suggestion is waiting for your review. You can accept{!noRejectionMode && levelToShow !== 3 ? ' or reject' : ''} it.
                    </Typography>
                )}
                {role === 'student' && status === 'rejected' && (
                    <Typography variant="body2" sx={{ mt: 2, color: 'text.secondary' }}>
                        This suggestion was rejected. You may still accept it if you change your mind.
                    </Typography>
                )}
                {role === 'adviser' && status === 'rejected' && (
                    <Typography variant="body2" sx={{ mt: 2, color: 'text.secondary' }}>
                        Student has rejected this suggestion. As the adviser you can either confirm the rejection (remove the text) or accept the rejection (restore/accept the text).
                    </Typography>
                )}

                {/* Level buttons - ONLY for pending suggestions */}
                {role === 'adviser' && status === 'pending' && (
                    <Box sx={{ mt: 2 }}>
                        <Typography variant="caption">Review Level</Typography>
                        <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
                            {[1, 2, 3].map(l => (
                                <Button
                                    key={l}
                                    variant={levelToShow === l ? 'contained' : 'outlined'}
                                    color={levelToShow === l ? 'primary' : 'inherit'}
                                    onClick={async () => {
                                        // optimistic UI: allow switching levels while saving
                                        setLocalLevel(l);
                                        try {
                                            if (onUpdateLevel) await onUpdateLevel(id, l);
                                        } catch (e) {
                                            // revert optimistic update on failure
                                            setLocalLevel(suggestion.level || 1);
                                        }
                                    }}
                                >
                                    {`Level ${l}`}
                                </Button>
                            ))}
                        </Box>
                    </Box>
                )}
            </DialogContent>

            <DialogActions>
                {(() => {
                    console.log('🔍 DialogActions Check:', { role, status, levelToShow });
                    console.log('🔍 Should show Student Accept/Reject?', role === 'student' && status === 'pending');
                    console.log('🔍 Should show Student Accept only?', role === 'student' && status === 'rejected');
                    return null;
                })()}
                
                {role === 'student' && status === 'pending' && (
                    <>
                        {!noRejectionMode && levelToShow !== 3 && (
                            <Button
                                onClick={async () => {
                                    if (processing) return;
                                    setProcessing(true);
                                    try { onClose && onClose(); } catch (e) { /* ignore */ }
                                    try { if (onReject) await onReject(id); } catch (e) { /* ignore */ }
                                    finally { setProcessing(false); }
                                }}
                                startIcon={<Close />}
                                color="error"
                                variant="outlined"
                                disabled={processing}
                            >
                                Reject
                            </Button>
                        )}
                        <Button
                            onClick={async () => {
                                if (processing) return;
                                setProcessing(true);
                                try { onClose && onClose(); } catch (e) { /* ignore */ }
                                try { if (onAccept) await onAccept(id); } catch (e) { /* ignore */ }
                                finally { setProcessing(false); }
                            }}
                            startIcon={<Check />}
                            color="success"
                            variant="contained"
                            disabled={processing}
                        >
                            Accept
                        </Button>
                    </>
                )}

                {/* Student viewing a rejected suggestion: allow accept to reinstate */}
                {role === 'student' && status === 'rejected' && (
                    <>
                        <Button
                            onClick={async () => {
                                if (processing) return;
                                setProcessing(true);
                                try { onClose && onClose(); } catch (e) { /* ignore */ }
                                try { if (onAccept) await onAccept(id); } catch (e) { /* ignore */ }
                                finally { setProcessing(false); }
                            }}
                            startIcon={<Check />}
                            color="success"
                            variant="contained"
                            disabled={processing}
                        >
                            Accept
                        </Button>
                    </>
                )}

                {/* Adviser controls for rejected suggestions - Confirm or Override */}
                {role === 'adviser' && status === 'rejected' && (
                    <>
                        <Button
                            onClick={async () => {
                                if (processing) return;
                                setProcessing(true);
                                try { onClose && onClose(); } catch (e) { /* ignore */ }
                                try { if (onConfirmRejection) await onConfirmRejection(id); } catch (e) { /* ignore */ }
                                finally { setProcessing(false); }
                            }}
                            startIcon={<Close />}
                            color="error"
                            variant="outlined"
                            disabled={processing}
                        >
                            Confirm Rejection (Delete)
                        </Button>
                        <Button
                            onClick={async () => {
                                if (processing) return;
                                setProcessing(true);
                                try { onClose && onClose(); } catch (e) { /* ignore */ }
                                try { if (onOverrideAccept) await onOverrideAccept(id); } catch (e) { /* ignore */ }
                                finally { setProcessing(false); }
                            }}
                            startIcon={<Check />}
                            color="success"
                            variant="contained"
                            disabled={processing}
                        >
                            Override & Accept
                        </Button>
                    </>
                )}

                <Button onClick={onClose}>
                    Close
                </Button>
            </DialogActions>
        </Dialog>
    );
};

export default SuggestionManager;
