import React, { useState, useRef, useEffect, useCallback, useImperativeHandle, forwardRef } from 'react';
import {
    Box, Paper, Typography, TextField, Button, List, ListItem, ListItemText,
    Collapse, Fade, IconButton, Tooltip, Zoom, Chip, Avatar, Divider
} from '@mui/material';
import {
    Close, ChatBubbleOutline, Comment, Add, Reply, Edit, Delete, Check, Cancel
} from '@mui/icons-material';

// Helper functions to create section-specific storage key
const getStorageKey = (sectionId) => {
    return sectionId ? `tiptap_comments_section_${sectionId}` : 'tiptap_comments_v1';
};

const loadComments = (sectionId) => {
    try {
        const raw = localStorage.getItem(getStorageKey(sectionId));
        return raw ? JSON.parse(raw) : [];
    } catch (e) {
        return [];
    }
};

const saveComments = (comments, sectionId) => {
    try {
        localStorage.setItem(getStorageKey(sectionId), JSON.stringify(comments));
    } catch (e) {
        console.error('Error saving comments:', e);
    }
};

/**
 * Enhanced Comment Box Component with Reply Thread
 */
const CommentBox = ({
    comment,
    onClose,
    onReply,
    onSaveTitle,
    onEditReply,
    onDeleteReply,
    autoFocusMain = false,
}) => {
    const [reply, setReply] = useState('');
    const [mainText, setMainText] = useState('');
    const [title, setTitle] = useState(comment.anchorText || '');
    const [editingTitle, setEditingTitle] = useState(false);
    const [editingMain, setEditingMain] = useState(!!comment.isNew);
    const [editingReplyId, setEditingReplyId] = useState(null);
    const [editingReplyText, setEditingReplyText] = useState('');
    const inputRef = useRef(null);
    const boxRef = useRef(null);

    useEffect(() => {
        if (autoFocusMain && inputRef.current) {
            setTimeout(() => inputRef.current?.focus(), 100);
        }
    }, [autoFocusMain]);

    // Auto-scroll into view when mounted
    useEffect(() => {
        if (boxRef.current) {
            boxRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    }, []);

    return (
        <Paper
            ref={boxRef}
            data-comment-detail-id={comment.id}
            sx={{
                p: 2,
                width: '100%',
                position: 'relative',
                border: '2px solid #1976d2',
                boxShadow: '0 0 20px rgba(25, 118, 210, 0.3)',
                borderRadius: 2,
                animation: 'pulse 0.5s ease-in-out',
                '@keyframes pulse': {
                    '0%': { transform: 'scale(1)' },
                    '50%': { transform: 'scale(1.02)' },
                    '100%': { transform: 'scale(1)' }
                }
            }}
            elevation={3}
        >
            <IconButton
                size="small"
                onClick={onClose}
                sx={{
                    position: 'absolute',
                    right: 4,
                    top: 4,
                    zIndex: 1
                }}
            >
                <Close />
            </IconButton>

            {/* Comment Title Section */}
            <Box sx={{ mb: 2 }}>
                <Typography
                    variant="subtitle2"
                    sx={{
                        mb: 1,
                        color: '#1976d2',
                        fontWeight: 'bold',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 1
                    }}
                >
                    <Comment fontSize="small" />
                    Comment on: <Chip label={title} size="small" color="primary" variant="outlined" />
                </Typography>

                {editingTitle ? (
                    <Box>
                        <TextField
                            size="small"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="Comment title"
                            fullWidth
                            sx={{ mt: 1 }}
                        />
                        <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end', mt: 1 }}>
                            <IconButton
                                size="small"
                                onClick={() => {
                                    setTitle(comment.anchorText || '');
                                    setEditingTitle(false);
                                }}
                            >
                                <Cancel fontSize="small" />
                            </IconButton>
                            <IconButton
                                size="small"
                                color="primary"
                                onClick={() => {
                                    onSaveTitle && onSaveTitle(title);
                                    setEditingTitle(false);
                                }}
                            >
                                <Check fontSize="small" />
                            </IconButton>
                        </Box>
                    </Box>
                ) : (
                    <Button
                        size="small"
                        startIcon={<Edit fontSize="small" />}
                        onClick={() => setEditingTitle(true)}
                    >
                        Edit Title
                    </Button>
                )}
            </Box>

            <Divider sx={{ mb: 2 }} />

            {/* Main Comment Input (for new comments) */}
            {editingMain && (
                <Box sx={{ mt: 1, mb: 2 }}>
                    <TextField
                        inputRef={inputRef}
                        size="small"
                        value={mainText}
                        onChange={(e) => setMainText(e.target.value)}
                        placeholder="Write your question..."
                        fullWidth
                        multiline
                        minRows={2}
                        autoFocus
                    />
                    <Box sx={{ display: 'flex', gap: 1, mt: 1, justifyContent: 'flex-end' }}>
                        <Button
                            size="small"
                            variant="outlined"
                            startIcon={<Cancel />}
                            onClick={() => {
                                setMainText('');
                                setEditingMain(false);
                            }}
                        >
                            Cancel
                        </Button>
                        <Button
                            size="small"
                            variant="contained"
                            startIcon={<Check />}
                            onClick={() => {
                                if (!mainText) return;
                                onReply && onReply(mainText);
                                setMainText('');
                                setEditingMain(false);
                            }}
                        >
                            Save
                        </Button>
                    </Box>
                </Box>
            )}

            {/* Replies Section */}
            <Box sx={{ mb: 2 }}>
                <Typography variant="subtitle2" sx={{ mb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Reply fontSize="small" />
                    Replies ({comment.replies?.length || 0})
                </Typography>

                <List dense sx={{ maxHeight: '200px', overflow: 'auto', bgcolor: 'grey.50', borderRadius: 1, p: 1 }}>
                    {comment.replies && comment.replies.length > 0 ? (
                        comment.replies.map((r, index) => (
                            <ListItem
                                key={r.id}
                                sx={{
                                    alignItems: 'flex-start',
                                    bgcolor: 'white',
                                    mb: 1,
                                    borderRadius: 1,
                                    border: '1px solid',
                                    borderColor: 'grey.300',
                                    flexDirection: 'column'
                                }}
                            >
                                {editingReplyId === r.id ? (
                                    <Box sx={{ width: '100%' }}>
                                        <TextField
                                            size="small"
                                            fullWidth
                                            multiline
                                            minRows={2}
                                            value={editingReplyText}
                                            onChange={(e) => setEditingReplyText(e.target.value)}
                                        />
                                        <Box sx={{ display: 'flex', gap: 1, mt: 1, justifyContent: 'flex-end' }}>
                                            <IconButton
                                                size="small"
                                                onClick={() => {
                                                    setEditingReplyId(null);
                                                    setEditingReplyText('');
                                                }}
                                            >
                                                <Cancel fontSize="small" />
                                            </IconButton>
                                            <IconButton
                                                size="small"
                                                color="primary"
                                                onClick={() => {
                                                    onEditReply && onEditReply(comment.id, r.id, editingReplyText);
                                                    setEditingReplyId(null);
                                                    setEditingReplyText('');
                                                }}
                                            >
                                                <Check fontSize="small" />
                                            </IconButton>
                                        </Box>
                                    </Box>
                                ) : (
                                    <Box sx={{ width: '100%' }}>
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                                            <Avatar sx={{ width: 24, height: 24, fontSize: '0.8rem' }}>
                                                {r.author?.[0]?.toUpperCase() || 'U'}
                                            </Avatar>
                                            <Typography variant="caption" sx={{ fontWeight: 'bold' }}>
                                                {r.author || 'User'}
                                            </Typography>
                                            <Typography variant="caption" color="text.secondary">
                                                {new Date(r.timestamp).toLocaleString()}
                                            </Typography>
                                        </Box>
                                        <Typography variant="body2" sx={{ mb: 1, pl: 4 }}>
                                            {r.text}
                                        </Typography>
                                        <Box sx={{ display: 'flex', gap: 1, pl: 4 }}>
                                            <Button
                                                size="small"
                                                startIcon={<Edit fontSize="small" />}
                                                onClick={() => {
                                                    setEditingReplyId(r.id);
                                                    setEditingReplyText(r.text);
                                                }}
                                            >
                                                Edit
                                            </Button>
                                            <Button
                                                size="small"
                                                color="error"
                                                startIcon={<Delete fontSize="small" />}
                                                onClick={() => onDeleteReply && onDeleteReply(comment.id, r.id)}
                                            >
                                                Delete
                                            </Button>
                                        </Box>
                                    </Box>
                                )}
                            </ListItem>
                        ))
                    ) : (
                        <Typography variant="body2" color="text.secondary" sx={{ p: 2, textAlign: 'center' }}>
                            No replies yet. Be the first to reply!
                        </Typography>
                    )}
                </List>
            </Box>

            {/* Add Reply Section */}
            <Box>
                <TextField
                    size="small"
                    value={reply}
                    onChange={(e) => setReply(e.target.value)}
                    placeholder="Write a reply..."
                    fullWidth
                    multiline
                    rows={2}
                    sx={{ mb: 1 }}
                />
                <Button
                    variant="contained"
                    size="small"
                    startIcon={<Reply />}
                    disabled={!reply.trim()}
                    onClick={() => {
                        if (!reply.trim()) return;
                        onReply && onReply(reply);
                        setReply('');
                    }}
                >
                    Add Reply
                </Button>
            </Box>
        </Paper>
    );
};

/**
 * Enhanced Comment Manager with Marker-based Comments
 * Now supports section-specific comments like FootnotesPanel
 */
const CommentManager = forwardRef(({ editorRef, sectionId }, ref) => {
    const [comments, setComments] = useState(() => loadComments(sectionId));
    const [activeCommentId, setActiveCommentId] = useState(null);
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [contextMenu, setContextMenu] = useState(null);
    const commentBoxRef = useRef(null);
    const sidebarRef = useRef(null);

    // Selection-based comment states
    const [selectionBubble, setSelectionBubble] = useState({ visible: false, x: 0, y: 0, text: '' });
    const [hasSelection, setHasSelection] = useState(false);
    const selectionTimeoutRef = useRef(null);

    // Reload comments when section changes (like footnotes)
    useEffect(() => {
        console.log('📝 Loading comments for section:', sectionId);
        setComments(loadComments(sectionId));
        setActiveCommentId(null); // Clear active comment when switching sections
    }, [sectionId]);

    useEffect(() => {
        saveComments(comments, sectionId);
    }, [comments, sectionId]);

    /**
     * Enhanced text selection handler for comment bubble - DISABLED
     * User requested to remove the blue popup on text selection
     */
    // const handleTextSelection = useCallback(() => {
    //     if (!editorRef?.current) return;

    //     clearTimeout(selectionTimeoutRef.current);
    //     selectionTimeoutRef.current = setTimeout(() => {
    //         const selection = window.getSelection();
    //         const selectedText = selection.toString().trim();

    //         if (selectedText && selectedText.length > 0) {
    //             const range = selection.getRangeAt(0);
    //             const rect = range.getBoundingClientRect();

    //             // Check if selection is inside the editor
    //             const editorElement = document.querySelector('.enhanced-editor') || document.querySelector('.ProseMirror');
    //             if (editorElement && editorElement.contains(range.commonAncestorContainer)) {
    //                 setSelectionBubble({
    //                     visible: true,
    //                     x: rect.left + (rect.width / 2),
    //                     y: rect.top - 50,
    //                     text: selectedText
    //                 });
    //                 setHasSelection(true);
    //             } else {
    //                 setSelectionBubble({ visible: false, x: 0, y: 0, text: '' });
    //                 setHasSelection(false);
    //             }
    //         } else {
    //             setSelectionBubble({ visible: false, x: 0, y: 0, text: '' });
    //             setHasSelection(false);
    //         }
    //     }, 100);
    // }, [editorRef]);

    /**
     * Focus comment by ID
     */
    const focusCommentById = useCallback((id) => {
        setSidebarOpen(true);

        setTimeout(() => {
            setActiveCommentId(id);

            setTimeout(() => {
                const box = document.querySelector(`[data-comment-list-id="${id}"]`);
                const commentDetail = document.querySelector(`[data-comment-id="${id}"]`);

                if (box) {
                    box.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    box.style.boxShadow = '0 0 12px rgba(255,0,0,0.5)';
                    box.style.transition = 'box-shadow 0.3s ease';
                    setTimeout(() => (box.style.boxShadow = ''), 1000);
                }

                if (commentDetail) {
                    commentDetail.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }
            }, 200);
        }, 100);
    }, []);

    /**
     * Add a new comment with marker highlighting
     */
    const addComment = useCallback((anchorText, pos) => {
        const id = `c-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        let title = anchorText && anchorText.trim() && anchorText !== 'selection' ? anchorText : '';

        if (!title) {
            title = `Comment ${comments.length + 1}`;
        }

        const c = {
            id,
            anchorId: id,
            anchorText: title,
            pos: pos || null,
            text: '',
            author: 'adviser',
            replies: [],
            timestamp: Date.now(),
            open: true,
            isNew: true
        };

        setComments(prev => [c, ...prev]);

        // Open sidebar immediately
        setSidebarOpen(true);
        setActiveCommentId(id);

        // Apply comment marker to selected text
        try {
            const editorHandle = editorRef?.current?.editor || editorRef?.current;

            // Debug logging
            console.log('Editor handle:', editorHandle);
            console.log('Has chain?', !!editorHandle?.chain);
            console.log('Has setCommentMark?', typeof editorHandle?.chain()?.focus()?.setCommentMark);
            console.log('Available commands:', editorHandle?.commands ? Object.keys(editorHandle.commands) : 'none');

            if (editorHandle?.commands?.setCommentMark) {
                const { from, to } = editorHandle.state.selection;

                if (from !== to) {
                    // Apply the comment mark to the selected text
                    const success = editorHandle
                        .chain()
                        .focus()
                        .setCommentMark({ commentId: id, commentUser: 'adviser' })
                        .run();

                    console.log('Comment mark applied:', success);
                } else {
                    console.warn('No text selected (from === to)');
                }
            } else {
                console.error('setCommentMark command not available. Available commands:',
                    editorHandle?.commands ? Object.keys(editorHandle.commands).filter(cmd => cmd.toLowerCase().includes('comment')) : 'none');
            }
        } catch (e) {
            console.error('Error applying comment marker:', e);
            console.error('Stack:', e.stack);
        }

        return id;
    }, [editorRef, comments.length]);

    /**
     * Handle selection bubble comment creation
     */
    const handleSelectionComment = useCallback(() => {
        if (!selectionBubble.text || !hasSelection) return;

        const commentId = addComment(selectionBubble.text, null);

        // Clear selection and hide bubble
        window.getSelection().removeAllRanges();
        setSelectionBubble({ visible: false, x: 0, y: 0, text: '' });
        setHasSelection(false);

        // Focus the new comment
        setTimeout(() => {
            focusCommentById(commentId);
        }, 100);
    }, [selectionBubble.text, hasSelection, addComment, focusCommentById]);

    /**
     * Expose methods via ref
     */
    useImperativeHandle(ref, () => ({
        show: () => setSidebarOpen(true),
        hide: () => {
            setSidebarOpen(false);
            setActiveCommentId(null);
            setContextMenu(null);
        },
        toggle: () => setSidebarOpen(s => !s),
        addComment: (anchorText, pos) => addComment(anchorText, pos),
        open: (id) => focusCommentById(id),
        focusComment: (id) => focusCommentById(id),
        isOpen: () => sidebarOpen
    }));

    /**
     * Delete comment and remove marker
     */
    const handleDeleteComment = (commentId) => {
        setComments(prev => prev.filter(c => c.id !== commentId));

        // Remove comment mark from editor
        try {
            const editorHandle = editorRef?.current?.editor || editorRef?.current;
            if (editorHandle) {
                // Find and remove all marks with this comment ID
                const { doc } = editorHandle.state;
                const tr = editorHandle.state.tr;

                doc.descendants((node, pos) => {
                    if (node.marks) {
                        node.marks.forEach(mark => {
                            if (mark.type.name === 'commentMark' && mark.attrs.commentId === commentId) {
                                tr.removeMark(pos, pos + node.nodeSize, mark.type);
                            }
                        });
                    }
                });

                editorHandle.view.dispatch(tr);
            }
        } catch (e) {
            console.error('Error removing comment marker:', e);
        }

        if (activeCommentId === commentId) setActiveCommentId(null);
    };

    const saveTitle = useCallback((commentId, newTitle) => {
        setComments(prev => prev.map(c =>
            c.id === commentId ? { ...c, anchorText: newTitle } : c
        ));
    }, []);

    const editReply = useCallback((commentId, replyId, newText) => {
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
    }, []);

    const deleteReply = useCallback((commentId, replyId) => {
        setComments(prev => prev.map(c =>
            c.id === commentId
                ? {
                    ...c,
                    replies: (c.replies || []).filter(r => r.id !== replyId)
                }
                : c
        ));
    }, []);

    const onReply = (commentId, text) => {
        setComments(prev => prev.map(c =>
            c.id === commentId
                ? {
                    ...c,
                    replies: [
                        ...(c.replies || []),
                        {
                            id: `r-${Date.now()}`,
                            text,
                            author: 'You',
                            timestamp: Date.now()
                        }
                    ],
                    isNew: false
                }
                : c
        ));
    };

    /**
     * Enhanced selection listener - DISABLED (removed blue popup)
     */
    // useEffect(() => {
    //     const handleSelectionChange = () => {
    //         handleTextSelection();
    //     };

    //     const handleMouseUp = () => {
    //         setTimeout(handleTextSelection, 50);
    //     };

    //     const handleClick = (e) => {
    //         if (!e.target.closest('.selection-comment-bubble')) {
    //             const selection = window.getSelection();
    //             if (!selection.toString().trim()) {
    //                 setSelectionBubble({ visible: false, x: 0, y: 0, text: '' });
    //                 setHasSelection(false);
    //             }
    //         }
    //     };

    //     document.addEventListener('selectionchange', handleSelectionChange);
    //     document.addEventListener('mouseup', handleMouseUp);
    //     document.addEventListener('click', handleClick);

    //     return () => {
    //         document.removeEventListener('selectionchange', handleSelectionChange);
    //         document.removeEventListener('mouseup', handleMouseUp);
    //         document.removeEventListener('click', handleClick);
    //         clearTimeout(selectionTimeoutRef.current);
    //     };
    // }, [handleTextSelection]);

    /**
     * Context menu for right-click comments
     */
    useEffect(() => {
        const onContext = (e) => {
            try {
                const editorRoot = document.querySelector('.enhanced-editor') || document.querySelector('.ProseMirror');
                if (!editorRoot || !editorRoot.contains(e.target)) return;

                e.preventDefault();
                e.stopPropagation();

                const editorHandle = editorRef?.current?.editor || editorRef?.current;
                let anchorText = '';
                let pos = null;

                if (editorHandle?.view) {
                    const { from, to } = editorHandle.view.state.selection;
                    pos = from;
                    anchorText = editorHandle.view.state.doc.textBetween(from, to, ' ') || '';
                }

                setContextMenu({ x: e.clientX, y: e.clientY, anchorText, pos });
            } catch (err) {
                console.error('Context menu error:', err);
            }
        };

        const onClick = () => {
            if (contextMenu) setContextMenu(null);
        };

        document.addEventListener('contextmenu', onContext);
        document.addEventListener('click', onClick);

        return () => {
            document.removeEventListener('contextmenu', onContext);
            document.removeEventListener('click', onClick);
        };
    }, [editorRef, contextMenu]);

    /**
     * Handle clicks on comment markers
     */
    useEffect(() => {
        const handleCommentClick = (e) => {
            const commentMark = e.target.closest('mark[data-comment-id]');

            if (commentMark) {
                const commentId = commentMark.getAttribute('data-comment-id');

                if (commentId) {
                    e.preventDefault();
                    e.stopPropagation();

                    console.log('🎯 Marker clicked! Opening comment:', commentId);

                    // Open sidebar
                    setSidebarOpen(true);

                    // Directly open the comment detail view (not just focus in list)
                    setTimeout(() => {
                        setActiveCommentId(commentId);

                        // Scroll to the comment detail view
                        setTimeout(() => {
                            const commentDetail = document.querySelector('[data-comment-detail-id]');
                            if (commentDetail) {
                                commentDetail.scrollIntoView({ behavior: 'smooth', block: 'start' });
                            }
                        }, 300);
                    }, 100);
                }
            }
        };

        const editorRoot = document.querySelector('.ProseMirror') || document.querySelector('.enhanced-editor');
        if (editorRoot) {
            editorRoot.addEventListener('click', handleCommentClick, true);
            return () => {
                editorRoot.removeEventListener('click', handleCommentClick, true);
            };
        }
    }, []);

    /**
     * Add CSS for comment markers
     */
    useEffect(() => {
        const styleId = 'comment-marker-styles';
        if (!document.getElementById(styleId)) {
            const style = document.createElement('style');
            style.id = styleId;
            style.textContent = `
                .comment-highlight {
                    background-color: rgba(255, 215, 0, 0.3);
                    cursor: pointer;
                    border-bottom: 2px solid #ffd700;
                    position: relative;
                    transition: all 0.2s ease;
                }
                
                .comment-highlight:hover {
                    background-color: rgba(255, 215, 0, 0.5);
                    border-bottom-color: #ff9800;
                }
                
                .comment-highlight::after {
                    content: '💬';
                    position: absolute;
                    right: -18px;
                    top: -5px;
                    font-size: 14px;
                    opacity: 0.7;
                }
            `;
            document.head.appendChild(style);
        }
    }, []);

    return (
        <>
            {/* Comment Sidebar */}
            <Box
                sx={{
                    position: 'fixed',
                    left: 'calc(50% + 20px)',
                    right: 20,
                    bottom: 0,
                    width: 'calc(50% - 40px)',
                    height: sidebarOpen ? '400px' : '48px',
                    zIndex: 3500,
                    transition: 'height 0.3s ease'
                }}
            >
                <Paper
                    sx={{
                        p: 1,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        borderRadius: '8px 8px 0 0',
                        backgroundColor: sidebarOpen ? '#fff3e0' : 'grey.50',
                        borderBottom: sidebarOpen ? '2px solid #ff9800' : 'none'
                    }}
                    elevation={3}
                >
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <ChatBubbleOutline fontSize="small" color="primary" />
                        <Typography variant="subtitle2">
                            Comments {comments.length > 0 && `(${comments.length})`}
                        </Typography>
                    </Box>
                    <Button
                        size="small"
                        variant={sidebarOpen ? 'contained' : 'outlined'}
                        onClick={() => setSidebarOpen(s => !s)}
                    >
                        {sidebarOpen ? 'Hide' : 'Show'}
                    </Button>
                </Paper>

                <Collapse in={sidebarOpen}>
                    <Paper
                        ref={sidebarRef}
                        sx={{
                            p: 2,
                            height: '350px',
                            overflow: 'auto',
                            bgcolor: '#fafafa'
                        }}
                        elevation={3}
                    >
                        {comments.length === 0 && (
                            <Typography
                                variant="body2"
                                color="text.secondary"
                                sx={{ textAlign: 'center', mt: 4 }}
                            >
                                No comments yet. Select text and click the 💬 icon, or right-click to add a comment.
                            </Typography>
                        )}

                        {!activeCommentId && comments.map(c => (
                            <Fade key={c.id} in timeout={300}>
                                <Box
                                    data-comment-list-id={c.id}
                                    sx={{
                                        mb: 1,
                                        p: 1.5,
                                        border: '1px solid',
                                        borderColor: 'grey.300',
                                        borderRadius: 1,
                                        bgcolor: 'white',
                                        cursor: 'pointer',
                                        transition: 'all 0.2s',
                                        '&:hover': {
                                            borderColor: '#1976d2',
                                            boxShadow: '0 2px 8px rgba(25, 118, 210, 0.2)'
                                        }
                                    }}
                                    onClick={(e) => {
                                        if (e.target.closest('button')) return;

                                        // Open the comment detail view directly
                                        setActiveCommentId(c.id);
                                    }}
                                >
                                    <Typography
                                        variant="caption"
                                        sx={{ fontWeight: 600, display: 'block', mb: 0.5 }}
                                    >
                                        💬 "{c.anchorText}"
                                    </Typography>
                                    <Typography
                                        variant="caption"
                                        color="text.secondary"
                                        sx={{ display: 'block', mb: 1 }}
                                    >
                                        {c.replies?.length || 0} replies
                                    </Typography>
                                    <Box sx={{ display: 'flex', gap: 1 }}>
                                        <Button
                                            size="small"
                                            variant="contained"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setActiveCommentId(c.id);
                                            }}
                                        >
                                            Open
                                        </Button>
                                        <Button
                                            size="small"
                                            color="error"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleDeleteComment(c.id);
                                            }}
                                        >
                                            Delete
                                        </Button>
                                    </Box>
                                </Box>
                            </Fade>
                        ))}

                        {activeCommentId && (() => {
                            const comment = comments.find(c => c.id === activeCommentId);
                            if (!comment) return null;
                            return (
                                <Fade in timeout={500}>
                                    <Box>
                                        <CommentBox
                                            comment={comment}
                                            onClose={() => setActiveCommentId(null)}
                                            onReply={(t) => onReply(comment.id, t)}
                                            onSaveTitle={(newTitle) => saveTitle(comment.id, newTitle)}
                                            onEditReply={(cid, rid, txt) => editReply(cid, rid, txt)}
                                            onDeleteReply={(cid, rid) => deleteReply(cid, rid)}
                                            autoFocusMain={!!comment.isNew}
                                        />
                                    </Box>
                                </Fade>
                            );
                        })()}
                    </Paper>
                </Collapse>
            </Box>

            {/* Context Menu */}
            {contextMenu && (
                <Paper
                    elevation={8}
                    sx={{
                        position: 'fixed',
                        left: contextMenu.x,
                        top: contextMenu.y,
                        zIndex: 5000,
                        p: 1
                    }}
                >
                    <Button
                        size="small"
                        variant="contained"
                        startIcon={<Add />}
                        onClick={() => {
                            const id = addComment(contextMenu.anchorText || 'selection', contextMenu.pos);
                            setContextMenu(null);
                        }}
                    >
                        Add comment
                    </Button>
                    <Button
                        size="small"
                        onClick={() => setContextMenu(null)}
                        sx={{ ml: 1 }}
                    >
                        Close
                    </Button>
                </Paper>
            )}
        </>
    );
});

export default CommentManager;
