/**
 * ALTERNATIVE: Using @sereneinserenade/tiptap-comment-extension
 * 
 * This shows how to use the npm package you installed instead of
 * our custom CommentExtension
 */

import React, { useState, useRef, useEffect } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { Comment as CommentExtension } from '@sereneinserenade/tiptap-comment-extension';
import CommentManagerEnhanced from '../components/CommentManagerEnhanced';
import { Box, IconButton, Tooltip } from '@mui/material';
import { ChatBubbleOutline } from '@mui/icons-material';

/**
 * Using the NPM Package Approach
 * 
 * The @sereneinserenade package provides a comment extension
 * but you still need to build your own UI for displaying comments
 * 
 * Our CommentManagerEnhanced works with both:
 * 1. Our custom CommentMark extension
 * 2. The @sereneinserenade/tiptap-comment-extension
 */

function CommentEditorWithPackage() {
    const editorRef = useRef(null);
    const commentManagerRef = useRef(null);
    const [comments, setComments] = useState([]);

    const editor = useEditor({
        extensions: [
            StarterKit,

            // Using the installed package
            CommentExtension.configure({
                // Configuration options
                HTMLAttributes: {
                    class: 'comment-mark',
                },

                // Callbacks for comment actions
                onCommentActivated: (commentId) => {
                    console.log('Comment activated:', commentId);
                    commentManagerRef.current?.focusComment(commentId);
                },

                onCommentClick: (commentId) => {
                    console.log('Comment clicked:', commentId);
                    commentManagerRef.current?.focusComment(commentId);
                },
            }),
        ],
        content: '<p>Select text to add comments using the NPM package!</p>',
    });

    useEffect(() => {
        if (editor) {
            editorRef.current = editor;
        }
    }, [editor]);

    const handleAddComment = () => {
        if (!editor) return;

        const { from, to } = editor.state.selection;

        if (from === to) {
            alert('Please select some text first');
            return;
        }

        // Get selected text
        const selectedText = editor.state.doc.textBetween(from, to, ' ');

        // Generate comment ID
        const commentId = `c-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

        // Using the package's command to set a comment
        editor
            .chain()
            .focus()
            .setComment({ id: commentId })
            .run();

        // Add to our comment manager
        commentManagerRef.current?.addComment(selectedText, from);
    };

    // Handle comment removal
    const handleRemoveComment = (commentId) => {
        editor?.chain().focus().unsetComment(commentId).run();
    };

    return (
        <Box sx={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
            {/* Toolbar */}
            <Box sx={{ p: 2, borderBottom: '1px solid #ddd' }}>
                <Tooltip title="Add Comment">
                    <IconButton onClick={handleAddComment} color="primary">
                        <ChatBubbleOutline />
                    </IconButton>
                </Tooltip>
            </Box>

            {/* Editor */}
            <Box sx={{ flex: 1, p: 4, overflow: 'auto' }}>
                <EditorContent editor={editor} />
            </Box>

            {/* Comment Manager */}
            <CommentManagerEnhanced
                ref={commentManagerRef}
                editorRef={editorRef}
                onDeleteComment={handleRemoveComment}
            />

            {/* Custom styles for the package's comment marks */}
            <style jsx>{`
        :global(.comment-mark) {
          background-color: rgba(255, 215, 0, 0.3);
          border-bottom: 2px solid #ffd700;
          cursor: pointer;
          padding: 2px 0;
        }
        
        :global(.comment-mark:hover) {
          background-color: rgba(255, 215, 0, 0.5);
        }
      `}</style>
        </Box>
    );
}

export default CommentEditorWithPackage;


/**
 * COMPARISON: Custom vs NPM Package
 * 
 * Custom CommentMark Extension (our implementation):
 * ✅ Full control over styling and behavior
 * ✅ Lightweight and simple
 * ✅ Easy to customize
 * ✅ Works with our CommentManager out of the box
 * ❌ Need to maintain ourselves
 * 
 * @sereneinserenade/tiptap-comment-extension:
 * ✅ Maintained by community
 * ✅ More features (threads, mentions, etc.)
 * ✅ Regular updates
 * ❌ Need to adapt our UI to work with it
 * ❌ Less control over implementation
 * ❌ Larger bundle size
 * 
 * RECOMMENDATION:
 * - Use Custom Extension for simpler use cases
 * - Use NPM Package if you need advanced features
 * - Can switch between them easily
 */


/**
 * PACKAGE API REFERENCE
 * 
 * Available Commands:
 * - editor.chain().setComment({ id: commentId }).run()
 * - editor.chain().unsetComment(commentId).run()
 * - editor.chain().updateComment(commentId, data).run()
 * 
 * Configuration Options:
 * {
 *   HTMLAttributes: { class: 'custom-class' },
 *   onCommentActivated: (commentId) => {},
 *   onCommentClick: (commentId) => {},
 *   onCommentUpdate: (commentId, data) => {},
 * }
 * 
 * Checking Active Comments:
 * const activeCommentId = editor.getAttributes('comment').id;
 * const hasComment = editor.isActive('comment');
 */


/**
 * INTEGRATION WITH YOUR EXISTING CODE
 * 
 * To use this in your tiptap-editor.tsx:
 * 
 * 1. Import the package:
 *    import { Comment } from '@sereneinserenade/tiptap-comment-extension';
 * 
 * 2. Add to extensions:
 *    Comment.configure({
 *      onCommentClick: (commentId) => {
 *        commentManagerRef.current?.focusComment(commentId);
 *      }
 *    })
 * 
 * 3. Use in toolbar:
 *    onClick={() => {
 *      const commentId = `c-${Date.now()}`;
 *      editor.chain().setComment({ id: commentId }).run();
 *      commentManagerRef.current?.addComment(selectedText, pos);
 *    }}
 */
