import React, { useEffect, useRef, useState } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Document from '@tiptap/extension-document';
import { Footnotes, FootnoteReference, Footnote } from 'tiptap-footnotes';
import {
    Box,
    Paper,
    Toolbar,
    IconButton,
    Typography,
    Tooltip,
    Divider,
    Button
} from '@mui/material';
import {
    FormatBold,
    FormatItalic,
    FormatUnderlined,
    FormatListBulleted,
    FormatListNumbered,
    Undo,
    Redo,
    Note
} from '@mui/icons-material';

const TipTapFootnotesEditor = ({
    initialContent = '',
    onUpdate = () => { },
    placeholder = 'Start writing...'
}) => {
    const [isFootnoteMode, setIsFootnoteMode] = useState(false);

    const editor = useEditor({
        extensions: [
            StarterKit.configure({
                document: false, // We'll use custom document
            }),
            Document.extend({
                content: "block+ footnotes?", // Allow footnotes at the end
            }),
            Footnotes.configure({
                HTMLAttributes: {
                    class: 'footnotes',
                },
            }),
            Footnote.configure({
                HTMLAttributes: {
                    class: 'footnote-item',
                },
            }),
            FootnoteReference.configure({
                HTMLAttributes: {
                    class: 'footnote-reference',
                },
            }),
        ],
        content: initialContent || `
      <h2>Document with Footnotes</h2>
      <p>This is a sample document with footnotes. You can add footnotes<sup><a class="footnote-reference" data-footnote="1">1</a></sup> anywhere in your text.</p>
      <p>Here's another paragraph with a second footnote<sup><a class="footnote-reference" data-footnote="2">2</a></sup> to demonstrate automatic numbering.</p>
      <ol class="footnotes">
        <li class="footnote-item" data-footnote="1">This is the first footnote explaining something important.</li>
        <li class="footnote-item" data-footnote="2">This is the second footnote with additional information.</li>
      </ol>
    `,
        onUpdate: ({ editor }) => {
            onUpdate(editor.getHTML());
        },
        editorProps: {
            attributes: {
                class: 'prose prose-sm sm:prose lg:prose-lg xl:prose-2xl mx-auto focus:outline-none min-h-[400px] p-4',
                'data-tiptap-editor': 'true',
            },
        },
    });

    // Expose editor globally for other components
    useEffect(() => {
        if (editor) {
            window.tiptapEditor = editor;
        }
        return () => {
            if (window.tiptapEditor === editor) {
                delete window.tiptapEditor;
            }
        };
    }, [editor]);

    // Toolbar actions
    const insertFootnote = () => {
        if (editor) {
            // Get current footnotes to determine next number
            const content = editor.getHTML();
            const footnoteMatches = content.match(/data-footnote="(\d+)"/g) || [];
            const existingNumbers = footnoteMatches.map(match =>
                parseInt(match.match(/\d+/)[0])
            );
            const nextNumber = existingNumbers.length > 0
                ? Math.max(...existingNumbers) + 1
                : 1;

            // Insert footnote reference at cursor
            editor
                .chain()
                .focus()
                .insertFootnoteReference({ footnote: nextNumber.toString() })
                .run();

            setIsFootnoteMode(true);
        }
    };

    const toggleBold = () => editor?.chain().focus().toggleBold().run();
    const toggleItalic = () => editor?.chain().focus().toggleItalic().run();
    const toggleUnderline = () => editor?.chain().focus().toggleUnderline().run();
    const toggleBulletList = () => editor?.chain().focus().toggleBulletList().run();
    const toggleOrderedList = () => editor?.chain().focus().toggleOrderedList().run();
    const undo = () => editor?.chain().focus().undo().run();
    const redo = () => editor?.chain().focus().redo().run();

    if (!editor) {
        return <div>Loading editor...</div>;
    }

    return (
        <Paper
            elevation={3}
            sx={{
                width: '100%',
                maxWidth: '900px',
                margin: '0 auto',
                overflow: 'hidden'
            }}
        >
            {/* Toolbar */}
            <Toolbar sx={{
                backgroundColor: 'grey.50',
                borderBottom: '1px solid',
                borderColor: 'divider',
                gap: 1,
                flexWrap: 'wrap',
                minHeight: 'auto !important',
                py: 1
            }}>
                {/* Undo/Redo */}
                <Tooltip title="Undo">
                    <IconButton
                        size="small"
                        onClick={undo}
                        disabled={!editor.can().undo()}
                    >
                        <Undo fontSize="small" />
                    </IconButton>
                </Tooltip>
                <Tooltip title="Redo">
                    <IconButton
                        size="small"
                        onClick={redo}
                        disabled={!editor.can().redo()}
                    >
                        <Redo fontSize="small" />
                    </IconButton>
                </Tooltip>

                <Divider orientation="vertical" flexItem sx={{ mx: 1 }} />

                {/* Text Formatting */}
                <Tooltip title="Bold">
                    <IconButton
                        size="small"
                        onClick={toggleBold}
                        color={editor.isActive('bold') ? 'primary' : 'default'}
                    >
                        <FormatBold fontSize="small" />
                    </IconButton>
                </Tooltip>
                <Tooltip title="Italic">
                    <IconButton
                        size="small"
                        onClick={toggleItalic}
                        color={editor.isActive('italic') ? 'primary' : 'default'}
                    >
                        <FormatItalic fontSize="small" />
                    </IconButton>
                </Tooltip>
                <Tooltip title="Underline">
                    <IconButton
                        size="small"
                        onClick={toggleUnderline}
                        color={editor.isActive('underline') ? 'primary' : 'default'}
                    >
                        <FormatUnderlined fontSize="small" />
                    </IconButton>
                </Tooltip>

                <Divider orientation="vertical" flexItem sx={{ mx: 1 }} />

                {/* Lists */}
                <Tooltip title="Bullet List">
                    <IconButton
                        size="small"
                        onClick={toggleBulletList}
                        color={editor.isActive('bulletList') ? 'primary' : 'default'}
                    >
                        <FormatListBulleted fontSize="small" />
                    </IconButton>
                </Tooltip>
                <Tooltip title="Numbered List">
                    <IconButton
                        size="small"
                        onClick={toggleOrderedList}
                        color={editor.isActive('orderedList') ? 'primary' : 'default'}
                    >
                        <FormatListNumbered fontSize="small" />
                    </IconButton>
                </Tooltip>

                <Divider orientation="vertical" flexItem sx={{ mx: 1 }} />

                {/* Footnotes */}
                <Tooltip title="Insert Footnote">
                    <Button
                        size="small"
                        startIcon={<Note />}
                        onClick={insertFootnote}
                        variant={isFootnoteMode ? 'contained' : 'outlined'}
                        sx={{ textTransform: 'none' }}
                    >
                        Footnote
                    </Button>
                </Tooltip>
            </Toolbar>

            {/* Editor Content */}
            <Box sx={{
                position: 'relative',
                minHeight: 400,
                '& .ProseMirror': {
                    outline: 'none',
                    padding: 3,
                    fontSize: '16px',
                    lineHeight: 1.6,
                    fontFamily: 'system-ui, -apple-system, sans-serif',
                },
                '& .ProseMirror p': {
                    margin: '0 0 1em 0',
                },
                '& .ProseMirror h1, & .ProseMirror h2, & .ProseMirror h3': {
                    margin: '1.5em 0 0.5em 0',
                    fontWeight: 'bold',
                },
                '& .ProseMirror h1': {
                    fontSize: '2em',
                },
                '& .ProseMirror h2': {
                    fontSize: '1.5em',
                },
                '& .ProseMirror h3': {
                    fontSize: '1.25em',
                },
                '& .ProseMirror ul, & .ProseMirror ol': {
                    margin: '1em 0',
                    paddingLeft: '2em',
                },
                '& .ProseMirror li': {
                    margin: '0.25em 0',
                },
                // Footnote-specific styling
                '& .footnote-reference': {
                    color: '#1976d2',
                    textDecoration: 'none',
                    fontSize: '0.875em',
                    fontWeight: 'normal',
                    cursor: 'pointer',
                    '&:hover': {
                        textDecoration: 'underline',
                    },
                },
                '& ol.footnotes': {
                    marginTop: '3em',
                    paddingTop: '2em',
                    borderTop: '1px solid #ddd',
                    listStyleType: 'decimal',
                    paddingLeft: '2em',
                    fontSize: '0.9em',
                    lineHeight: 1.5,
                    '& li': {
                        margin: '0.5em 0',
                        paddingLeft: '0.5em',
                    },
                },
                '& .footnote-item': {
                    counterIncrement: 'footnote-counter',
                    position: 'relative',
                    '&:target': {
                        backgroundColor: '#fff3cd',
                        padding: '0.5em',
                        borderRadius: '4px',
                    },
                },
            }}>
                <EditorContent editor={editor} />
            </Box>

            {/* Footer Info */}
            <Box sx={{
                p: 2,
                backgroundColor: 'grey.50',
                borderTop: '1px solid',
                borderColor: 'divider',
                fontSize: '0.875em',
                color: 'text.secondary'
            }}>
                <Typography variant="body2">
                    <strong>Tips:</strong> Use the "Footnote" button to insert footnotes.
                    Click on footnote references to jump between text and footnotes.
                    Footnotes automatically renumber when you add or remove them.
                </Typography>
            </Box>
        </Paper>
    );
};

export default TipTapFootnotesEditor;