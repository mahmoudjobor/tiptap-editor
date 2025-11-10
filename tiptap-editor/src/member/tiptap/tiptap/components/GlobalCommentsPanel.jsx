import React, { useEffect, useState, useRef, useCallback, forwardRef, useImperativeHandle } from 'react';
import {
    Paper, Toolbar, IconButton, Typography, Box, Button, TextField,
    Collapse, List, ListItem, ListItemText, Chip, Avatar, Divider, Fade
} from '@mui/material';
import {
    Close, ChatBubbleOutline, Add, Reply, Edit, Delete, Check, Cancel
} from '@mui/icons-material';
import { useSocket } from '../../../context/SocketContext';

/**
 * Global Comments Panel - Shared across all editors in the project
 * Uses database storage via Socket.io for persistence
 */
const GlobalCommentsPanel = forwardRef(({ projectId }, ref) => {
    console.log('🎬 GlobalCommentsPanel RENDER - projectId:', projectId);

    const socket = useSocket();
    const [open, setOpen] = useState(false);
    const [comments, setComments] = useState([]);
    const [newCommentText, setNewCommentText] = useState('');
    const [newCommentTitle, setNewCommentTitle] = useState('');
    const [activeCommentId, setActiveCommentId] = useState(null);
    const [replyText, setReplyText] = useState('');
    const [editingCommentId, setEditingCommentId] = useState(null);
    const [editingReplyId, setEditingReplyId] = useState(null);
    const [editText, setEditText] = useState('');

    // Track if initial load has happened
    const hasLoadedRef = useRef(false);

    console.log('🎬 GlobalCommentsPanel STATE - comments count:', comments.length, '| hasLoaded:', hasLoadedRef.current);

    // Load comments from database via socket
    const loadComments = useCallback(() => {
        if (!socket || !projectId) {
            console.warn('⚠️ Cannot load: socket or projectId missing');
            return;
        }

        console.log('📥 Loading global comments from database for project:', projectId);
        socket.emit('getglobalcomments', { projectId });
    }, [socket, projectId]);

    // Load comments on mount and when projectId changes
    useEffect(() => {
        if (!socket || !projectId) {
            console.warn('⚠️ ProjectId or socket not ready');
            return;
        }

        console.log('🚀 GlobalCommentsPanel loading from database...');

        // Listen for load result
        const handleLoadResult = (result) => {
            console.log('📥 Load result received:', result);
            if (result.success) {
                const commentsData = result.data || [];
                console.log('✅ Loaded', commentsData.length, 'comments from database');
                setComments(commentsData);
                hasLoadedRef.current = true;
            } else {
                console.error('❌ Failed to load comments:', result.message);
                setComments([]);
                hasLoadedRef.current = true;
            }
        };

        socket.on('getglobalcommentsresult', handleLoadResult);

        // Load comments
        loadComments();

        return () => {
            socket.off('getglobalcommentsresult', handleLoadResult);
        };
    }, [socket, projectId, loadComments]);

    // Save comments when they change
    useEffect(() => {
        // Don't save until initial load is complete
        if (!hasLoadedRef.current) {
            console.log('⏭️ Skipping save: Initial load not complete yet');
            return;
        }
        // Now using database storage via socket.io - no localStorage save needed
    }, [socket, projectId, loadComments]);

    // Add new comment
    const handleAddComment = useCallback(() => {
        if (!newCommentText.trim()) return;

        // Get user name from localStorage (firstname + lastname)
        const firstname = localStorage.getItem('firstname') || '';
        const lastname = localStorage.getItem('lastname') || '';
        const fullName = `${firstname} ${lastname}`.trim() || localStorage.getItem('email') || 'Anonymous';

        // Use title from input field, or default to "General Comment" if empty
        const commentTitle = newCommentTitle.trim() || 'General Comment';

        const newComment = {
            id: `gc-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            title: commentTitle,
            text: newCommentText.trim(),
            author: fullName,
            timestamp: Date.now(),
            replies: []
        };

        console.log('➕ Adding new comment:', newComment);
        console.log('📝 Title:', commentTitle, '| Author:', fullName);

        // Add to database via socket
        if (socket) {
            socket.emit('addglobalcomment', {
                projectId,
                id: newComment.id,
                title: newComment.title,
                text: newComment.text,
                author: newComment.author,
                timestamp: newComment.timestamp
            });
        }

        // Update local state immediately
        setComments(prev => [newComment, ...prev]);
        setNewCommentText('');
        setNewCommentTitle('');
        setActiveCommentId(newComment.id);
    }, [newCommentText, newCommentTitle, projectId, socket]);

    // Add reply to comment
    const handleAddReply = useCallback((commentId) => {
        if (!replyText.trim()) return;

        // Get user name from localStorage (firstname + lastname)
        const firstname = localStorage.getItem('firstname') || '';
        const lastname = localStorage.getItem('lastname') || '';
        const fullName = `${firstname} ${lastname}`.trim() || localStorage.getItem('email') || 'Anonymous';

        const newReply = {
            id: `r-${Date.now()}`,
            text: replyText.trim(),
            author: fullName,
            timestamp: Date.now()
        };

        // Save to database
        if (socket) {
            socket.emit('addglobalcommentreply', {
                projectId,
                commentId,
                replyId: newReply.id,
                text: newReply.text,
                author: newReply.author,
                timestamp: newReply.timestamp
            });
        }

        // Optimistic local update
        setComments(prev => prev.map(c =>
            c.id === commentId
                ? { ...c, replies: [...(c.replies || []), newReply] }
                : c
        ));
        setReplyText('');
    }, [replyText, projectId, socket]);

    // Edit comment
    const handleEditComment = useCallback((commentId, newText) => {
        // Save to database
        if (socket) {
            socket.emit('updateglobalcomment', {
                projectId,
                commentId,
                text: newText
            });
        }

        // Optimistic local update
        setComments(prev => prev.map(c =>
            c.id === commentId ? { ...c, text: newText } : c
        ));
        setEditingCommentId(null);
        setEditText('');
    }, [projectId, socket]);

    // Edit reply
    const handleEditReply = useCallback((commentId, replyId, newText) => {
        // Save to database
        if (socket) {
            socket.emit('updateglobalcommentreply', {
                projectId,
                commentId,
                replyId,
                text: newText
            });
        }

        // Optimistic local update
        setComments(prev => prev.map(c =>
            c.id === commentId
                ? {
                    ...c,
                    replies: (c.replies || []).map(r =>
                        r.id === replyId ? { ...r, text: newText } : r
                    )
                }
                : c
        ));
        setEditingReplyId(null);
        setEditText('');
    }, [projectId, socket]);

    // Delete comment
    const handleDeleteComment = useCallback((commentId) => {
        if (window.confirm('Delete this comment and all its replies?')) {
            // Save to database
            if (socket) {
                socket.emit('deleteglobalcomment', {
                    projectId,
                    commentId
                });
            }

            // Optimistic local update
            setComments(prev => prev.filter(c => c.id !== commentId));
            if (activeCommentId === commentId) {
                setActiveCommentId(null);
            }
        }
    }, [activeCommentId, projectId, socket]);

    // Delete reply
    const handleDeleteReply = useCallback((commentId, replyId) => {
        // Save to database
        if (socket) {
            socket.emit('deleteglobalcommentreply', {
                projectId,
                commentId,
                replyId
            });
        }

        // Optimistic local update
        setComments(prev => prev.map(c =>
            c.id === commentId
                ? {
                    ...c,
                    replies: (c.replies || []).filter(r => r.id !== replyId)
                }
                : c
        ));
    }, [projectId, socket]);

    // Expose methods via ref
    useImperativeHandle(ref, () => ({
        toggleVisibility: () => setOpen(prev => !prev),
        show: () => setOpen(true),
        hide: () => setOpen(false),
        refresh: loadComments,
        addComment: (title, text) => {
            setNewCommentTitle(title || '');
            setNewCommentText(text || '');
            setOpen(true);
        }
    }));

    return (
        <Box
            sx={{
                position: 'fixed',
                top: 80,
                left: open ? 0 : -400,
                width: 380,
                height: 'calc(100vh - 80px)',
                transition: 'left 0.3s ease',
                zIndex: 1200,
                boxShadow: '2px 0 10px rgba(0,0,0,0.1)'
            }}
        >
            <Paper
                elevation={3}
                sx={{
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    bgcolor: '#f8f9fa'
                }}
            >
                {/* Header */}
                <Toolbar
                    sx={{
                        bgcolor: '#ff9800',
                        color: 'white',
                        minHeight: '56px !important',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                    }}
                >
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <ChatBubbleOutline />
                        <Typography variant="h6" sx={{ fontWeight: 600 }}>
                            Global Comments
                        </Typography>
                        <Chip
                            label={comments.length}
                            size="small"
                            sx={{ bgcolor: 'white', color: '#ff9800', fontWeight: 'bold' }}
                        />
                    </Box>
                    <IconButton
                        size="small"
                        onClick={() => setOpen(false)}
                        sx={{ color: 'white' }}
                    >
                        <Close />
                    </IconButton>
                </Toolbar>

                {/* New Comment Form */}
                <Box sx={{ p: 2, borderBottom: '2px solid #e0e0e0', bgcolor: 'white' }}>
                    {/* Title field */}
                    <TextField
                        size="small"
                        fullWidth
                        placeholder="Comment title..."
                        value={newCommentTitle}
                        onChange={(e) => setNewCommentTitle(e.target.value)}
                        sx={{ mb: 1 }}
                    />
                    <TextField
                        size="small"
                        fullWidth
                        multiline
                        rows={3}
                        placeholder="Add a new global comment..."
                        value={newCommentText}
                        onChange={(e) => setNewCommentText(e.target.value)}
                        onKeyPress={(e) => {
                            if (e.key === 'Enter' && e.ctrlKey) {
                                handleAddComment();
                            }
                        }}
                    />
                    <Button
                        variant="contained"
                        size="small"
                        startIcon={<Add />}
                        onClick={handleAddComment}
                        disabled={!newCommentText.trim()}
                        sx={{
                            mt: 1,
                            bgcolor: '#ff9800',
                            '&:hover': { bgcolor: '#f57c00' }
                        }}
                    >
                        Add Comment
                    </Button>
                </Box>

                {/* Comments List */}
                <Box sx={{ flex: 1, overflow: 'auto', p: 2 }}>
                    {comments.length === 0 ? (
                        <Box sx={{ textAlign: 'center', py: 4 }}>
                            <ChatBubbleOutline sx={{ fontSize: 48, color: '#ccc', mb: 1 }} />
                            <Typography variant="body2" color="text.secondary">
                                No global comments yet.
                                <br />
                                Add one above to get started!
                            </Typography>
                        </Box>
                    ) : (
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                            {/* List View - when no active comment */}
                            {!activeCommentId && comments.map((comment) => (
                                <Fade key={comment.id} in timeout={300}>
                                    <Paper
                                        elevation={1}
                                        sx={{
                                            p: 1.5,
                                            cursor: 'pointer',
                                            transition: 'all 0.2s',
                                            border: '1px solid #e0e0e0',
                                            '&:hover': {
                                                borderColor: '#ff9800',
                                                boxShadow: '0 2px 8px rgba(255, 152, 0, 0.2)'
                                            }
                                        }}
                                        onClick={() => setActiveCommentId(comment.id)}
                                    >
                                        <Typography
                                            variant="subtitle2"
                                            sx={{
                                                fontWeight: 600,
                                                color: '#ff9800',
                                                mb: 0.5,
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: 1
                                            }}
                                        >
                                            <ChatBubbleOutline fontSize="small" />
                                            {comment.title}
                                        </Typography>
                                        <Typography
                                            variant="caption"
                                            sx={{
                                                color: 'text.disabled',
                                                mb: 1,
                                                fontStyle: 'italic',
                                                display: 'block'
                                            }}
                                        >
                                            By: {comment.author}
                                        </Typography>
                                        <Typography
                                            variant="body2"
                                            sx={{
                                                color: 'text.secondary',
                                                mb: 1,
                                                overflow: 'hidden',
                                                textOverflow: 'ellipsis',
                                                display: '-webkit-box',
                                                WebkitLineClamp: 2,
                                                WebkitBoxOrient: 'vertical'
                                            }}
                                        >
                                            {comment.text}
                                        </Typography>
                                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <Typography variant="caption" color="text.secondary">
                                                {comment.replies?.length || 0} replies
                                            </Typography>
                                            <Button size="small" variant="outlined">
                                                Open
                                            </Button>
                                        </Box>
                                    </Paper>
                                </Fade>
                            ))}

                            {/* Detail View - when comment is active */}
                            {activeCommentId && (() => {
                                const comment = comments.find(c => c.id === activeCommentId);
                                if (!comment) return null;

                                return (
                                    <Fade in timeout={500}>
                                        <Paper
                                            elevation={3}
                                            sx={{
                                                p: 2,
                                                border: '2px solid #ff9800',
                                                boxShadow: '0 0 20px rgba(255, 152, 0, 0.3)'
                                            }}
                                        >
                                            {/* Back button */}
                                            <Button
                                                size="small"
                                                startIcon={<Close />}
                                                onClick={() => setActiveCommentId(null)}
                                                sx={{ mb: 2 }}
                                            >
                                                Back to All
                                            </Button>

                                            {/* Comment Title */}
                                            <Typography
                                                variant="h6"
                                                sx={{ fontWeight: 600, color: '#ff9800', mb: 0.5 }}
                                            >
                                                {comment.title}
                                            </Typography>

                                            {/* Comment Author */}
                                            <Typography
                                                variant="caption"
                                                sx={{
                                                    color: 'text.disabled',
                                                    fontStyle: 'italic',
                                                    display: 'block',
                                                    mb: 2
                                                }}
                                            >
                                                By: {comment.author}
                                            </Typography>

                                            {/* Comment Text */}
                                            {editingCommentId === comment.id ? (
                                                <Box sx={{ mb: 2 }}>
                                                    <TextField
                                                        fullWidth
                                                        multiline
                                                        rows={3}
                                                        value={editText}
                                                        onChange={(e) => setEditText(e.target.value)}
                                                        size="small"
                                                    />
                                                    <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
                                                        <IconButton
                                                            size="small"
                                                            onClick={() => {
                                                                setEditingCommentId(null);
                                                                setEditText('');
                                                            }}
                                                        >
                                                            <Cancel />
                                                        </IconButton>
                                                        <IconButton
                                                            size="small"
                                                            color="primary"
                                                            onClick={() => handleEditComment(comment.id, editText)}
                                                        >
                                                            <Check />
                                                        </IconButton>
                                                    </Box>
                                                </Box>
                                            ) : (
                                                <Box sx={{ mb: 2, p: 1, bgcolor: '#f5f5f5', borderRadius: 1 }}>
                                                    <Typography variant="body2">
                                                        {comment.text}
                                                    </Typography>
                                                    <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
                                                        <IconButton
                                                            size="small"
                                                            onClick={() => {
                                                                setEditingCommentId(comment.id);
                                                                setEditText(comment.text);
                                                            }}
                                                        >
                                                            <Edit fontSize="small" />
                                                        </IconButton>
                                                        <IconButton
                                                            size="small"
                                                            color="error"
                                                            onClick={() => handleDeleteComment(comment.id)}
                                                        >
                                                            <Delete fontSize="small" />
                                                        </IconButton>
                                                    </Box>
                                                </Box>
                                            )}

                                            <Divider sx={{ my: 2 }} />

                                            {/* Replies */}
                                            <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
                                                Replies ({comment.replies?.length || 0})
                                            </Typography>

                                            <List dense sx={{ mb: 2 }}>
                                                {comment.replies?.map((reply) => (
                                                    <ListItem
                                                        key={reply.id}
                                                        sx={{
                                                            bgcolor: '#e3f2fd',
                                                            borderRadius: 1,
                                                            mb: 1,
                                                            borderLeft: '3px solid #2196f3'
                                                        }}
                                                    >
                                                        {editingReplyId === reply.id ? (
                                                            <Box sx={{ width: '100%' }}>
                                                                <TextField
                                                                    fullWidth
                                                                    size="small"
                                                                    value={editText}
                                                                    onChange={(e) => setEditText(e.target.value)}
                                                                />
                                                                <Box sx={{ display: 'flex', gap: 1, mt: 0.5 }}>
                                                                    <IconButton
                                                                        size="small"
                                                                        onClick={() => {
                                                                            setEditingReplyId(null);
                                                                            setEditText('');
                                                                        }}
                                                                    >
                                                                        <Cancel fontSize="small" />
                                                                    </IconButton>
                                                                    <IconButton
                                                                        size="small"
                                                                        color="primary"
                                                                        onClick={() => handleEditReply(comment.id, reply.id, editText)}
                                                                    >
                                                                        <Check fontSize="small" />
                                                                    </IconButton>
                                                                </Box>
                                                            </Box>
                                                        ) : (
                                                            <Box sx={{ width: '100%' }}>
                                                                <ListItemText
                                                                    primary={reply.text}
                                                                    secondary={reply.author}
                                                                />
                                                                <Box sx={{ display: 'flex', gap: 1 }}>
                                                                    <IconButton
                                                                        size="small"
                                                                        onClick={() => {
                                                                            setEditingReplyId(reply.id);
                                                                            setEditText(reply.text);
                                                                        }}
                                                                    >
                                                                        <Edit fontSize="small" />
                                                                    </IconButton>
                                                                    <IconButton
                                                                        size="small"
                                                                        color="error"
                                                                        onClick={() => handleDeleteReply(comment.id, reply.id)}
                                                                    >
                                                                        <Delete fontSize="small" />
                                                                    </IconButton>
                                                                </Box>
                                                            </Box>
                                                        )}
                                                    </ListItem>
                                                ))}
                                            </List>

                                            {/* Add Reply */}
                                            <Box>
                                                <TextField
                                                    fullWidth
                                                    size="small"
                                                    placeholder="Write a reply..."
                                                    value={replyText}
                                                    onChange={(e) => setReplyText(e.target.value)}
                                                    multiline
                                                    rows={2}
                                                    sx={{ mb: 1 }}
                                                />
                                                <Button
                                                    size="small"
                                                    variant="contained"
                                                    startIcon={<Reply />}
                                                    disabled={!replyText.trim()}
                                                    onClick={() => handleAddReply(comment.id)}
                                                    sx={{
                                                        bgcolor: '#2196f3',
                                                        '&:hover': { bgcolor: '#1976d2' }
                                                    }}
                                                >
                                                    Add Reply
                                                </Button>
                                            </Box>
                                        </Paper>
                                    </Fade>
                                );
                            })()}
                        </Box>
                    )}
                </Box>

                {/* Helper text */}
                <Box sx={{ p: 1, borderTop: '1px solid #e0e0e0', bgcolor: '#fff3e0' }}>
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', textAlign: 'center' }}>
                        💡 Global comments are visible across all sections
                    </Typography>
                </Box>
            </Paper>

            {/* Toggle Button */}
            <IconButton
                onClick={() => setOpen(prev => !prev)}
                sx={{
                    position: 'absolute',
                    right: -40,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    bgcolor: '#ff9800',
                    color: 'white',
                    '&:hover': {
                        bgcolor: '#f57c00'
                    },
                    boxShadow: '2px 2px 8px rgba(0,0,0,0.2)'
                }}
            >
                <ChatBubbleOutline />
            </IconButton>
        </Box>
    );
});

GlobalCommentsPanel.displayName = 'GlobalCommentsPanel';

export default GlobalCommentsPanel;
