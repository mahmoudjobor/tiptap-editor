import React, { useState, useRef, useEffect, useCallback, useImperativeHandle, forwardRef } from 'react';
import {
    Box, Paper, Typography, TextField, Button, List, ListItem, ListItemText,
    Collapse, Fade, IconButton, Tooltip, Zoom
} from '@mui/material';
import { Close, ChatBubbleOutline, Comment, Add } from '@mui/icons-material';

const STORAGE_KEY = 'tiptap_comments_v1';

const loadComments = () => {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        return raw ? JSON.parse(raw) : [];
    } catch (e) { return []; }
};

const saveComments = (comments) => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(comments)); } catch (e) { }
};

const CommentBox = ({ comment, onClose, onReply, onSaveTitle, onEditReply, autoFocusMain = false }) => {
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
            sx={{
                p: 2,
                width: '100%',
                position: 'relative',
                border: '2px solid #1976d2',
                boxShadow: '0 0 20px rgba(25, 118, 210, 0.3)',
                animation: 'pulse 0.5s ease-in-out',
                '@keyframes pulse': {
                    '0%': { transform: 'scale(1)' },
                    '50%': { transform: 'scale(1.02)' },
                    '100%': { transform: 'scale(1)' }
                }
            }}
            elevation={3}
        >
            <IconButton size="small" onClick={onClose} sx={{ position: 'absolute', right: 4, top: 4 }}>
                <Close />
            </IconButton>

            <Box sx={{ mb: 2 }}>
                <Typography variant="subtitle2" sx={{ mb: 1, color: '#1976d2', fontWeight: 'bold' }}>
                    💬 Comment: <strong>{title}</strong>
                </Typography>
                {editingTitle ? (
                    <Box>
                        <TextField size="small" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Comment title" fullWidth sx={{ mt: 1 }} />
                        <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end', mt: 1 }}>
                            <Button size="small" variant="outlined" onClick={() => { setTitle(comment.anchorText || ''); setEditingTitle(false); }}>Cancel</Button>
                            <Button size="small" variant="contained" onClick={() => { onSaveTitle && onSaveTitle(title); setEditingTitle(false); }}>Save</Button>
                        </Box>
                    </Box>
                ) : (
                    <Button size="small" onClick={() => setEditingTitle(true)}>Edit Title</Button>
                )}
            </Box>

            {editingMain && (
                <Box sx={{ mt: 1 }}>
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
                        <Button size="small" variant="outlined" onClick={() => { setMainText(''); setEditingMain(false); }}>Cancel</Button>
                        <Button size="small" variant="contained" onClick={() => { if (!mainText) return; onReply && onReply(mainText); setMainText(''); setEditingMain(false); }}>Save</Button>
                    </Box>
                </Box>
            )}

            <Box sx={{ mb: 2 }}>
                <Typography variant="subtitle2" sx={{ mb: 1 }}>Replies:</Typography>
                <List dense sx={{ maxHeight: '150px', overflow: 'auto' }}>
                    {comment.replies && comment.replies.length > 0 ? (
                        comment.replies.map(r => (
                            <ListItem key={r.id} sx={{ alignItems: 'flex-start', bgcolor: 'grey.50', mb: 0.5, borderRadius: 1 }}>
                                {editingReplyId === r.id ? (
                                    <Box sx={{ width: '100%' }}>
                                        <TextField size="small" fullWidth value={editingReplyText} onChange={(e) => setEditingReplyText(e.target.value)} />
                                        <Box sx={{ display: 'flex', gap: 1, mt: 0.5 }}>
                                            <Button size="small" variant="outlined" onClick={() => { setEditingReplyId(null); setEditingReplyText(''); }}>Cancel</Button>
                                            <Button size="small" variant="contained" onClick={() => { onEditReply && onEditReply(comment.id, r.id, editingReplyText); setEditingReplyId(null); setEditingReplyText(''); }}>Save</Button>
                                        </Box>
                                    </Box>
                                ) : (
                                    <Box sx={{ width: '100%' }}>
                                        <ListItemText primary={r.text} secondary={r.author || 'You'} />
                                        <Button size="small" onClick={() => { setEditingReplyId(r.id); setEditingReplyText(r.text); }}>Edit</Button>
                                    </Box>
                                )}
                            </ListItem>
                        ))
                    ) : (
                        <Typography variant="body2" color="text.secondary" sx={{ p: 1 }}>No replies yet.</Typography>
                    )}
                </List>
            </Box>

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

const CommentManager = forwardRef(({ editorRef }, ref) => {
    const [comments, setComments] = useState(loadComments());
    const [activeCommentId, setActiveCommentId] = useState(null);
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [contextMenu, setContextMenu] = useState(null);
    const commentBoxRef = useRef(null);
    const sidebarRef = useRef(null);

    // Selection-based comment states
    const [selectionBubble, setSelectionBubble] = useState({ visible: false, x: 0, y: 0, text: '' });
    const [hasSelection, setHasSelection] = useState(false);
    const selectionTimeoutRef = useRef(null);

    useEffect(() => { saveComments(comments); }, [comments]);

    // Enhanced text selection handler for comment bubble
    const handleTextSelection = useCallback(() => {
        if (!editorRef?.current) return;

        clearTimeout(selectionTimeoutRef.current);
        selectionTimeoutRef.current = setTimeout(() => {
            const selection = window.getSelection();
            const selectedText = selection.toString().trim();

            if (selectedText && selectedText.length > 0) {
                const range = selection.getRangeAt(0);
                const rect = range.getBoundingClientRect();

                // Check if selection is inside the editor
                const editorElement = document.querySelector('.enhanced-editor') || document.querySelector('.ProseMirror');
                if (editorElement && editorElement.contains(range.commonAncestorContainer)) {
                    // Text selected for comment

                    setSelectionBubble({
                        visible: true,
                        x: rect.left + (rect.width / 2),
                        y: rect.top - 50, // Position above selection
                        text: selectedText
                    });
                    setHasSelection(true);
                } else {
                    setSelectionBubble({ visible: false, x: 0, y: 0, text: '' });
                    setHasSelection(false);
                }
            } else {
                setSelectionBubble({ visible: false, x: 0, y: 0, text: '' });
                setHasSelection(false);
            }
        }, 100); // Small delay to allow selection to complete
    }, [editorRef]);

    const focusCommentById = useCallback((id) => {
        // Focus comment by ID called

        // افتح الـ sidebar أولاً
        setSidebarOpen(true);
        // Sidebar opened

        // انتظر شوية لضمان فتح الـ sidebar ثم افتح الـ comment
        setTimeout(() => {
            setActiveCommentId(id);
            // Comment activated

            // بعد ما يفتح الكومنت، مرّكز عليه أو اعمل scroll إذا box موجود
            setTimeout(() => {
                // Scroll داخل قائمة الكومنتات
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

        const anchorHtml = `<span class="comment-icon" data-comment-id="${id}" contenteditable="false" style="cursor: pointer; color: #1976d2; background: #e3f2fd; border-radius: 3px; padding: 2px 4px; margin: 0 2px; font-size: 0.8em; user-select: none; display: inline-block;">💬</span>`;

        try {
            const editorHandle = editorRef?.current?.editor || editorRef?.current;
            if (editorHandle?.chain) {
                const sel = editorHandle.state.selection;
                if (sel && sel.from !== sel.to) {
                    editorHandle.chain().focus().setTextSelection({ from: sel.to, to: sel.to }).insertContent(anchorHtml).run();
                } else {
                    editorHandle.chain().focus().insertContent(anchorHtml).run();
                }

                setTimeout(() => {
                    const anchors = document.querySelectorAll(`span[data-comment-id="${id}"]`);
                    // Found anchors for comment

                    anchors.forEach((span, index) => {
                        // Process each comment anchor

                        span.classList.add('comment-icon');
                        span.textContent = '💬';
                        span.setAttribute('contenteditable', 'false');
                        span.style.cursor = 'pointer';
                        span.style.color = '#1976d2';
                        span.style.background = '#e3f2fd';
                        span.style.borderRadius = '3px';
                        span.style.padding = '2px 4px';
                        span.style.margin = '0 2px';
                        span.style.fontSize = '0.8em';
                        span.style.userSelect = 'none';
                        span.style.display = 'inline-block';
                        span.style.pointerEvents = 'auto';

                        // Comment icon configured
                    });
                }, 100);
            }
        } catch (e) {
            console.error('Error inserting comment icon:', e);
        }

        return id;
    }, [editorRef, comments.length]);

    // Handle selection bubble comment creation
    const handleSelectionComment = useCallback(() => {
        if (!selectionBubble.text || !hasSelection) return;

        // Creating comment from selection

        // Create comment with selected text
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

    useImperativeHandle(ref, () => ({
        show: () => setSidebarOpen(true),
        hide: () => { setSidebarOpen(false); setActiveCommentId(null); setContextMenu(null); },
        toggle: () => setSidebarOpen(s => !s),
        addComment: (anchorText, pos) => addComment(anchorText, pos),
        open: (id) => focusCommentById(id),
        focusComment: (id) => focusCommentById(id),
        isOpen: () => sidebarOpen
    }));

    const handleDeleteComment = (commentId) => {
        setComments(prev => prev.filter(c => c.id !== commentId));
        try {
            document.querySelectorAll(`span[data-comment-id="${commentId}"]`).forEach(icon => icon.remove());
        } catch (e) { }
        if (activeCommentId === commentId) setActiveCommentId(null);
    };

    const saveTitle = useCallback((commentId, newTitle) => {
        setComments(prev => prev.map(c => c.id === commentId ? { ...c, anchorText: newTitle } : c));
    }, []);

    const editReply = useCallback((commentId, replyId, newText) => {
        setComments(prev => prev.map(c => c.id === commentId ? { ...c, replies: (c.replies || []).map(r => r.id === replyId ? { ...r, text: newText } : r) } : c));
    }, []);

    const onReply = (commentId, text) => {
        setComments(prev => prev.map(c => c.id === commentId ? { ...c, replies: [...(c.replies || []), { id: `r-${Date.now()}`, text, author: 'You', timestamp: Date.now() }], isNew: false } : c));
    };

    // Enhanced selection listener for Tiptap Pro-like functionality
    useEffect(() => {
        const handleSelectionChange = () => {
            handleTextSelection();
        };

        const handleMouseUp = () => {
            // Small delay to allow selection to be processed
            setTimeout(handleTextSelection, 50);
        };

        const handleClick = (e) => {
            // Hide bubble if clicking outside selection
            if (!e.target.closest('.selection-comment-bubble')) {
                const selection = window.getSelection();
                if (!selection.toString().trim()) {
                    setSelectionBubble({ visible: false, x: 0, y: 0, text: '' });
                    setHasSelection(false);
                }
            }
        };

        // Add listeners
        document.addEventListener('selectionchange', handleSelectionChange);
        document.addEventListener('mouseup', handleMouseUp);
        document.addEventListener('click', handleClick);

        return () => {
            document.removeEventListener('selectionchange', handleSelectionChange);
            document.removeEventListener('mouseup', handleMouseUp);
            document.removeEventListener('click', handleClick);
            clearTimeout(selectionTimeoutRef.current);
        };
    }, [handleTextSelection]);

    // Context menu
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
            } catch (err) { }
        };

        const onClick = () => { if (contextMenu) setContextMenu(null); };

        document.addEventListener('contextmenu', onContext);
        document.addEventListener('click', onClick);
        return () => {
            document.removeEventListener('contextmenu', onContext);
            document.removeEventListener('click', onClick);
        };
    }, [editorRef, contextMenu]);

    // Global click handler for comment icons using event delegation
    useEffect(() => {
        const handleCommentClick = (e) => {
            // Click detected, checking path

            // تحقق من كل العناصر في path الضغطة
            const path = e.composedPath ? e.composedPath() : [e.target];
            // Path length check

            for (const element of path) {
                if (element.nodeType !== 1) continue; // تجاهل non-element nodes

                // تحقق إذا العنصر أو أي parent إلو data-comment-id
                const commentIcon = element.getAttribute && element.getAttribute('data-comment-id')
                    ? element
                    : element.closest && element.closest('span[data-comment-id]');

                if (commentIcon) {
                    const commentId = commentIcon.getAttribute('data-comment-id');
                    // Comment icon clicked

                    e.preventDefault();
                    e.stopPropagation();
                    e.stopImmediatePropagation();

                    // افتح الـ sidebar فوراً (أولوية قصوى!)
                    // Opening comment sidebar first
                    setSidebarOpen(true);

                    // ثم ركز على الـ comment
                    setTimeout(() => {
                        // Calling focusCommentById after delay
                        focusCommentById(commentId);
                    }, 50);
                    return;
                }
            }
        };

        // انتظر شوية لضمان إنو الـ editor موجود في الـ DOM
        const attachHandlers = () => {
            const editorRoot = document.querySelector('.ProseMirror') || document.querySelector('.enhanced-editor');
            const editorContent = document.getElementById('editor');

            // Attaching comment click handlers

            // استخدم capture phase عشان نمسك الـ click قبل أي handler تاني
            if (editorRoot) {
                console.log('   ✓ Attaching to ProseMirror element');
                editorRoot.addEventListener('click', handleCommentClick, true);
                editorRoot.addEventListener('mousedown', handleCommentClick, true);
            }

            if (editorContent && editorContent !== editorRoot) {
                console.log('   ✓ Attaching to editor content element');
                editorContent.addEventListener('click', handleCommentClick, true);
                editorContent.addEventListener('mousedown', handleCommentClick, true);
            }

            // كمان على الـ document level
            console.log('   ✓ Attaching to document');
            document.addEventListener('click', handleCommentClick, true);

            return { editorRoot, editorContent };
        };

        // أول محاولة فورية
        let attached = attachHandlers();

        // لو ما لقينا الـ editor، جرب مرة تانية بعد 500ms
        const retryTimeout = setTimeout(() => {
            if (!attached.editorRoot) {
                console.log('🔄 Retrying handler attachment...');
                attached = attachHandlers();
            }
        }, 500);

        return () => {
            clearTimeout(retryTimeout);
            if (attached.editorRoot) {
                attached.editorRoot.removeEventListener('click', handleCommentClick, true);
                attached.editorRoot.removeEventListener('mousedown', handleCommentClick, true);
            }
            if (attached.editorContent && attached.editorContent !== attached.editorRoot) {
                attached.editorContent.removeEventListener('click', handleCommentClick, true);
                attached.editorContent.removeEventListener('mousedown', handleCommentClick, true);
            }
            document.removeEventListener('click', handleCommentClick, true);
        };
    }, [focusCommentById, setSidebarOpen]);

    // MutationObserver for anchors
    useEffect(() => {
        const styleId = 'comment-icon-styles';
        if (!document.getElementById(styleId)) {
            const style = document.createElement('style');
            style.id = styleId;
            style.textContent = `
                .comment-icon { 
                    transition: all 0.2s ease;
                    pointer-events: auto !important;
                    cursor: pointer !important;
                    z-index: 9999 !important;
                    position: relative;
                    display: inline-block !important;
                }
                .comment-icon:hover {
                    background-color: #1976d2 !important;
                    color: white !important;
                    transform: scale(1.1);
                    box-shadow: 0 2px 8px rgba(25, 118, 210, 0.3);
                }
            `;
            document.head.appendChild(style);
        }

        const processIcon = (span) => {
            try {
                span.classList.add('comment-icon');
                if (span.hasAttribute('data-comment-id')) {
                    if (!span.textContent || span.textContent === '�' || span.textContent.trim() === '') span.textContent = '💬';
                    span.setAttribute('contenteditable', 'false');
                    span.style.cursor = 'pointer';
                    span.style.color = '#1976d2';
                    span.style.background = '#e3f2fd';
                    span.style.borderRadius = '3px';
                    span.style.padding = '2px 4px';
                    span.style.margin = '0 2px';
                    span.style.fontSize = '0.8em';
                    span.style.userSelect = 'none';
                    span.style.display = 'inline-block';
                    span.style.pointerEvents = 'auto';

                    // Add direct click handler as backup
                    span.onclick = (e) => {
                        console.log('📌 Direct icon click handler fired!', span.getAttribute('data-comment-id'));
                        e.preventDefault();
                        e.stopPropagation();
                        const id = span.getAttribute('data-comment-id');
                        if (id) {
                            setSidebarOpen(true);
                            setTimeout(() => focusCommentById(id), 50);
                        }
                    };
                }
            } catch (e) { }
        };

        const mo = new MutationObserver((mutations) => {
            mutations.forEach(m => {
                if (m.type === 'childList' && m.addedNodes) {
                    m.addedNodes.forEach(n => {
                        if (n.nodeType === 1) {
                            if (n.matches?.('span[data-comment-id]')) processIcon(n);
                            n.querySelectorAll?.('span[data-comment-id]')?.forEach(processIcon);
                        }
                    });
                }
            });
        });

        const root = document.querySelector('.enhanced-editor') || document.querySelector('.ProseMirror') || document.body;
        mo.observe(root, { childList: true, subtree: true });
        document.querySelectorAll('span[data-comment-id]').forEach(processIcon);

        return () => mo.disconnect();
    }, [focusCommentById, setSidebarOpen]);

    return (
        <>
            {/* Selection Comment Bubble - Tiptap Pro Style */}
            {selectionBubble.visible && (
                <Box
                    className="selection-comment-bubble"
                    sx={{
                        position: 'fixed',
                        left: selectionBubble.x,
                        top: selectionBubble.y,
                        transform: 'translateX(-50%)',
                        zIndex: 10000,
                        pointerEvents: 'auto'
                    }}
                >
                    <Zoom in={selectionBubble.visible} timeout={200}>
                        <Paper
                            sx={{
                                p: 1,
                                display: 'flex',
                                alignItems: 'center',
                                gap: 1,
                                backgroundColor: '#1976d2',
                                color: 'white',
                                borderRadius: '20px',
                                boxShadow: '0 4px 20px rgba(25, 118, 210, 0.4)',
                                animation: 'slideUp 0.2s ease-out',
                                '@keyframes slideUp': {
                                    '0%': { transform: 'translateY(10px)', opacity: 0 },
                                    '100%': { transform: 'translateY(0)', opacity: 1 }
                                }
                            }}
                            elevation={8}
                        >
                            <Tooltip title="Add comment to selection" placement="top">
                                <IconButton
                                    size="small"
                                    onClick={handleSelectionComment}
                                    sx={{
                                        color: 'white',
                                        '&:hover': {
                                            backgroundColor: 'rgba(255, 255, 255, 0.1)'
                                        }
                                    }}
                                >
                                    <Comment fontSize="small" />
                                </IconButton>
                            </Tooltip>
                            <Typography variant="caption" sx={{ fontWeight: 'bold', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                Comment on: "{selectionBubble.text.substring(0, 30)}{selectionBubble.text.length > 30 ? '...' : ''}"
                            </Typography>
                        </Paper>
                    </Zoom>
                </Box>
            )}

            {/* Comment Sidebar */}
            <Box sx={{
                position: 'fixed',
                left: 'calc(50% + 20px)', // Take right half of screen
                right: 20,
                bottom: 0,
                width: 'calc(50% - 40px)',
                height: sidebarOpen ? '350px' : '48px',
                zIndex: 3500,
                transition: 'height 0.3s ease'
            }}>
                <Paper sx={{
                    p: 1,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    borderRadius: '8px 8px 0 0',
                    backgroundColor: sidebarOpen ? '#fff3e0' : 'grey.50',
                    borderBottom: sidebarOpen ? '2px solid #ff9800' : 'none'
                }} elevation={3}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <ChatBubbleOutline fontSize="small" color="primary" />
                        <Typography variant="subtitle2">Comments {comments.length > 0 && `(${comments.length})`}</Typography>
                    </Box>
                    <Button size="small" variant={sidebarOpen ? 'contained' : 'outlined'} onClick={() => setSidebarOpen(s => !s)}>
                        {sidebarOpen ? 'Hide' : 'Show'}
                    </Button>
                </Paper>

                <Collapse in={sidebarOpen}>
                    <Paper ref={sidebarRef} sx={{ p: 2, height: '300px', overflow: 'auto', bgcolor: '#fafafa' }} elevation={3}>
                        {comments.length === 0 && (
                            <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', mt: 4 }}>
                                No comments yet. Right-click inside editor to add a comment.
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
                                        // إذا كان الضغط على الـ box نفسو (مش الـ buttons)
                                        if (e.target.closest('button')) return; // تجنب الضغط على الأزرار

                                        // Clicked on comment box

                                        // Scroll to icon in editor and highlight it
                                        const commentIcon = document.querySelector(`span[data-comment-id="${c.id}"]`);
                                        if (commentIcon) {
                                            // Found comment icon, scrolling to it
                                            // Scroll into view
                                            commentIcon.scrollIntoView({ behavior: 'smooth', block: 'center' });

                                            // Highlight the icon with a pulsing effect for 1.5s
                                            const originalBackground = commentIcon.style.background;
                                            const originalTransform = commentIcon.style.transform;
                                            const originalBoxShadow = commentIcon.style.boxShadow;

                                            // Apply highlight effect: red background with pulsing animation
                                            commentIcon.style.background = '#ff0000';
                                            commentIcon.style.color = 'white';
                                            commentIcon.style.transform = 'scale(1.2)';
                                            commentIcon.style.boxShadow = '0 0 12px rgba(255, 0, 0, 0.6)';
                                            commentIcon.style.transition = 'all 0.3s ease';

                                            setTimeout(() => {
                                                commentIcon.style.background = originalBackground;
                                                commentIcon.style.color = '#1976d2';
                                                commentIcon.style.transform = originalTransform;
                                                commentIcon.style.boxShadow = originalBoxShadow;
                                            }, 1500);
                                        } else {
                                            // Comment icon not found
                                        }
                                    }}
                                >
                                    <Typography variant="caption" sx={{ fontWeight: 600, display: 'block', mb: 0.5 }}>
                                        💬 "{c.anchorText}"
                                    </Typography>
                                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
                                        {c.replies?.length || 0} replies
                                    </Typography>
                                    <Box sx={{ display: 'flex', gap: 1 }}>
                                        <Button
                                            size="small"
                                            variant="contained"
                                            onClick={(e) => {
                                                e.stopPropagation(); // Prevent box click
                                                setActiveCommentId(c.id);
                                            }}
                                        >
                                            Open
                                        </Button>
                                        <Button
                                            size="small"
                                            color="error"
                                            onClick={(e) => {
                                                e.stopPropagation(); // Prevent box click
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
                                            autoFocusMain={!!comment.isNew}
                                        />
                                    </Box>
                                </Fade>
                            );
                        })()}
                    </Paper>
                </Collapse>
            </Box>

            {contextMenu && (
                <Paper elevation={8} sx={{ position: 'fixed', left: contextMenu.x, top: contextMenu.y, zIndex: 5000, p: 1 }}>
                    <Button size="small" variant="contained" onClick={() => {
                        const id = addComment(contextMenu.anchorText || 'selection', contextMenu.pos);
                        setContextMenu(null);
                    }}>Add comment</Button>
                    <Button size="small" onClick={() => setContextMenu(null)} sx={{ ml: 1 }}>Close</Button>
                </Paper>
            )}
        </>
    );
});

export default CommentManager;