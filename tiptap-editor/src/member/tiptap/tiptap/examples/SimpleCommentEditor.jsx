/**
 * COMPLETE EXAMPLE: Comment System with Text Markers
 * 
 * This is a minimal working example showing how to implement
 * the comment system with visual text markers
 */

import React, { useState, useRef, useEffect } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { CommentMark } from './extensions/CommentExtension';
import CommentManagerEnhanced from './components/CommentManagerEnhanced';
import { Button, Box, Toolbar, IconButton, Tooltip } from '@mui/material';
import { ChatBubbleOutline, FormatBold, FormatItalic } from '@mui/icons-material';

function SimpleCommentEditor() {
    const editorRef = useRef(null);
    const commentManagerRef = useRef(null);

    const editor = useEditor({
        extensions: [
            StarterKit,
            CommentMark,  // Add comment marker support
        ],
        content: '<p>Select some text and add a comment!</p>',
    });

    // Store editor ref for comment manager
    useEffect(() => {
        if (editor) {
            editorRef.current = editor;
        }
    }, [editor]);

    const handleAddComment = () => {
        if (!editor) return;

        const { from, to } = editor.state.selection;

        if (from === to) {
            // No selection - just toggle sidebar
            commentManagerRef.current?.toggle();
            return;
        }

        // Get selected text
        const text = editor.state.doc.textBetween(from, to, ' ');

        // Create comment ID
        const commentId = `c-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

        // Apply comment marker to selection
        editor
            .chain()
            .focus()
            .setCommentMark({
                commentId,
                commentUser: 'current-user'
            })
            .run();

        // Open comment manager
        commentManagerRef.current?.addComment(text, from);
    };

    return (
        <Box sx={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
            {/* Toolbar */}
            <Toolbar sx={{ borderBottom: '1px solid #ddd', gap: 1 }}>
                <Tooltip title="Bold">
                    <IconButton
                        onClick={() => editor?.chain().focus().toggleBold().run()}
                        color={editor?.isActive('bold') ? 'primary' : 'default'}
                    >
                        <FormatBold />
                    </IconButton>
                </Tooltip>

                <Tooltip title="Italic">
                    <IconButton
                        onClick={() => editor?.chain().focus().toggleItalic().run()}
                        color={editor?.isActive('italic') ? 'primary' : 'default'}
                    >
                        <FormatItalic />
                    </IconButton>
                </Tooltip>

                <Tooltip title="Add Comment (Ctrl+Shift+M)">
                    <IconButton
                        onClick={handleAddComment}
                        color={commentManagerRef.current?.isOpen() ? 'primary' : 'default'}
                    >
                        <ChatBubbleOutline />
                    </IconButton>
                </Tooltip>

                <Button
                    variant="outlined"
                    size="small"
                    onClick={() => commentManagerRef.current?.toggle()}
                >
                    {commentManagerRef.current?.isOpen() ? 'Hide' : 'Show'} Comments
                </Button>
            </Toolbar>

            {/* Editor */}
            <Box sx={{
                flex: 1,
                overflow: 'auto',
                p: 4,
                '& .ProseMirror': {
                    minHeight: '400px',
                    outline: 'none',
                }
            }}>
                <EditorContent editor={editor} />
            </Box>

            {/* Comment Manager */}
            <CommentManagerEnhanced
                ref={commentManagerRef}
                editorRef={editorRef}
            />
        </Box>
    );
}

export default SimpleCommentEditor;


/**
 * HOW TO USE THIS EXAMPLE:
 * 
 * 1. Copy this file to your project
 * 2. Make sure you have:
 *    - CommentExtension.js in extensions folder
 *    - CommentManagerEnhanced.jsx in components folder
 * 3. Import and use in your app:
 *    
 *    import SimpleCommentEditor from './SimpleCommentEditor';
 *    
 *    function App() {
 *      return <SimpleCommentEditor />;
 *    }
 * 
 * FEATURES:
 * - Select text and click comment button
 * - Selected text gets yellow highlight marker
 * - Click marker to open comment sidebar
 * - Add replies to comments
 * - Edit/delete replies
 * - Keyboard shortcut: Ctrl+Shift+M
 * 
 * CUSTOMIZATION:
 * - Change marker color in CommentExtension.js
 * - Modify sidebar position in CommentManagerEnhanced.jsx
 * - Add more toolbar buttons as needed
 * - Integrate with your backend for persistence
 */
