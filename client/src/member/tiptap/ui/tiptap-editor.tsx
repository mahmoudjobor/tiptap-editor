"use client";
import React, { useState, useEffect, useRef } from 'react';

import { useEditor, EditorContent, ReactNode, BubbleMenu } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import TextStyle from "@tiptap/extension-text-style";
import Color from "@tiptap/extension-color";
import {
  Bold,
  Italic,
  Strikethrough,
  Underline as UnderlineIcon,
  List,
  ListOrdered,
  Quote,
  Undo,
  Redo,
  Code,
  Table as TableIcon,
  Trash2,
  Heading1,
  Heading2,
  Github,
} from "lucide-react";
import ListItem from "@tiptap/extension-list-item";
import {
  PaginationPlus,
  TableCellPlus,
  TableHeaderPlus,
  TablePlus,
  TableRowPlus,
} from "../../../tiptap-pagination-plus";
import { Button } from "./button";
import { editorContent } from "../lib/editor-content";
import TextAlign from '@tiptap/extension-text-align';
import Link from '@tiptap/extension-link';

interface TiptapEditorProps {
  children?: ReactNode;
}

const TiptapEditor: React.FC<TiptapEditorProps> = ({ permissionLevel, openLeft, openRight, selectedChapterDetailsFinal }) => {
  // console.log("selectedChapter11111111", selectedChapterDetailsFinal);
  
  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      TextStyle,
      Color,
      TablePlus,
      TableRowPlus,
      TableCellPlus,
      TableHeaderPlus,
      ListItem,
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
      Link.configure({
        openOnClick: false,
      }),
      PaginationPlus.configure({
        pageHeight: 1056,
        pageGap: 20,
        pageBreakBackground: "bg-gray-50",
        pageHeaderHeight: 96,
        footerRight: "Made with ❤️ by The Coding Beats",
        footerLeft: "Pg. {page}",
        headerLeft: "",
        headerRight: "",
      }),
    ],
    content: selectedChapterDetailsFinal?.content || '',
    editable: (permissionLevel === '1' || permissionLevel === '2' || permissionLevel === '3') ? true : false,
    editorProps: {
      attributes: {
        class:
          "prose prose-sm sm:prose lg:prose-lg xl:prose-2xl mx-auto focus:outline-none min-h-[200px] px-10",
      },
    },
    onUpdate: ({ editor }) => {
      // console.log(editor.getJSON());
    },
  });

  // useEffect(() => {
  //   if (editor && selectedChapterDetails?.content) {
  //     editor.commands.setContent(selectedChapterDetails.content);
  //   }
  // }, [selectedChapterDetails?.content, editor]);

  if (!editor) {
    return null;
  }

  const targetDivRef = useRef(null);
  const [isOnTop, setIsOnTop] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      // console.log("handleScroll");
      if (targetDivRef.current) {
        // console.log("targetDivRef", targetDivRef.current.getBoundingClientRect());
        
        const rect = targetDivRef.current.getBoundingClientRect();
        if(rect.top <= 4*17) {
          setIsOnTop(true);
        } else {
          setIsOnTop(false);
        }
        // console.log(rect);
        // setIsOnTop(rect.top === 0);
        // if (rect.top === 0) {
        //   // editor.commands.setNodeSelection()
        //   alert("isOnTop");
        // }
      }
      // if (isOnTop) {
      //   // editor.commands.setNodeSelection()
      //   alert("isOnTop");
      // }
    };

    window.addEventListener('scroll', handleScroll);
    handleScroll(); // Initial check

    return () => window.removeEventListener('scroll', handleScroll);
  }, [targetDivRef]);

  // console.log("isOnTop", isOnTop);
  const setLink = () => {
    const previousUrl = editor.getAttributes('link').href
    const url = window.prompt('URL', previousUrl)

    if (url === null) {
      return
    }

    if (url === '') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run()
      return
    }

    editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run()
  }

  const insertTable = () => {
    editor
      .chain()
      .focus()
      .insertTable({ rows: 3, cols: 4, withHeaderRow: true })
      .run();
  };

  const addColumnBefore = () => {
    editor.chain().focus().addColumnBefore().run();
  };

  const addColumnAfter = () => {
    editor.chain().focus().addColumnAfter().run();
  };

  const addRowBefore = () => {
    editor.chain().focus().addRowBefore().run();
  };

  const addRowAfter = () => {
    editor.chain().focus().addRowAfter().run();
  };

  const deleteTable = () => {
    editor.chain().focus().deleteTable().run();
  };

  return (
    <div ref={targetDivRef} id="myDiv" className="relative mx-auto w-full max-w-screen-2xl">
      
      <div className="w-[8.5in] min-h-[11in] bg-white box-border mx-auto">
      <div className={`z-[10] pt-0 mb-2 ${isOnTop ? openLeft ? 'fixed top-17 bg-white w-[8.5in]' : 'fixed top-17 bg-white mx-auto w-[8.5in]' : openLeft ? 'w-[100%]' : 'w-[100%]' }`}>
        <div className="rounded-lg shadow-sm p-2 bg-muted/90 flex flex-wrap gap-1 backdrop-blur-md">
          <div className="flex flex-wrap gap-0.5">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => editor.chain().focus().undo().run()}
            >
              <Undo className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => editor.chain().focus().redo().run()}
            >
              <Redo className="h-4 w-4" />
            </Button>

            {/* Table Controls */}
            <div className="border-l mx-1" />
            <Button
              variant="ghost"
              size="sm"
              onClick={() =>
                editor.chain().focus().toggleHeading({ level: 1 }).run()
              }
              className={
                editor.isActive("heading", { level: 1 })
                  ? "bg-green-100"
                  : "bg-white"
              }
            >
              <Heading1 className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() =>
                editor.chain().focus().toggleHeading({ level: 2 }).run()
              }
              className={
                editor.isActive("heading", { level: 2 })
                  ? "bg-green-100"
                  : "bg-white"
              }
            >
              <Heading2 className="h-4 w-4" />
            </Button>
          </div>
          <div className="border-l mx-1" />
          <Button
            variant="ghost"
            size="sm"
            onClick={() => editor.chain().focus().toggleBold().run()}
            className={
              editor.isActive("bold") ? "bg-green-100" : "bg-white"
            }
          >
            <Bold className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => editor.chain().focus().toggleItalic().run()}
            className={
              editor.isActive("italic") ? "bg-green-100" : "bg-white"
            }
          >
            <Italic className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => editor.chain().focus().toggleUnderline().run()}
            className={
              editor.isActive("underline") ? "bg-green-100" : "bg-white"
            }
          >
            <UnderlineIcon className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => editor.chain().focus().toggleStrike().run()}
            className={
              editor.isActive("strike") ? "bg-green-100" : "bg-white"
            }
          >
            <Strikethrough className="h-4 w-4" />
          </Button>

          {/* Text alignment */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => editor.chain().focus().setTextAlign('left').run()}
            className={`p-2 rounded ${editor.isActive({ textAlign: 'left' }) ? 'bg-green-100' : 'hover:bg-white'}`}
            title="Align left"
          >≡ </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => editor.chain().focus().setTextAlign('center').run()}
            className={`p-2 rounded ${editor.isActive({ textAlign: 'center' }) ? 'bg-green-100' : 'hover:bg-white'}`}
            title="Align center"
          > ≡ </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => editor.chain().focus().setTextAlign('right').run()}
            className={`p-2 rounded ${editor.isActive({ textAlign: 'right' }) ? 'bg-green-100' : 'hover:bg-white'}`}
            title="Align right"
          > ≡</Button>

          <div className="border-l mx-1" />
          <Button
            variant="ghost"
            size="sm"
            onClick={() => editor.chain().focus().toggleCode().run()}
            className={
              editor.isActive("code") ? "bg-green-100" : "bg-white"
            }
          >
            <Code className="h-4 w-4" />
          </Button>
          <div className="border-l mx-1" />
          <Button
            variant="ghost"
            size="sm"
            onClick={() => editor.chain().focus().toggleBulletList().run()}
            className={
              editor.isActive("bulletList") ? "bg-green-100" : "bg-white"
            }
          >
            <List className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
            className={
              editor.isActive("orderedList") ? "bg-green-100" : "bg-white"
            }
          >
            <ListOrdered className="h-4 w-4" />
          </Button>
          <div className="border-l mx-1" />
          <Button
            variant="ghost"
            size="sm"
            onClick={() => editor.chain().focus().toggleBlockquote().run()}
            className={
              editor.isActive("blockquote") ? "bg-green-100" : "bg-white"
            }
          >
            <Quote className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={setLink}
            className={`p-2 rounded ${editor.isActive('link') ? 'bg-green-100 text-green-600' : 'hover:bg-white'}`}
            title="Link"
          >
            Link
          </Button>
          <div className="border-l mx-1" />

          <Button
            variant="ghost"
            size="sm"
            onClick={insertTable}
            className={`bg-white rounded-md p-2 ${
              editor.isActive("table") ? "bg-green-100" : ""
            }`}
          >
            <TableIcon className="h-4 w-4" />
          </Button>
          {editor.isActive("table") && (
            <>
              <Button
                variant="ghost"
                size="sm"
                onClick={addColumnBefore}
                className="text-xs"
              >
                ←Col
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={addColumnAfter}
                className="text-xs"
              >
                Col→
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={addRowBefore}
                className="text-xs"
              >
                ↑Row
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={addRowAfter}
                className="text-xs"
              >
                Row↓
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={deleteTable}
                className="text-destructive"
              >
                <Trash2 className="h-4 w-4" />
              </Button>

              
            </>
          )}
        </div>
      </div>
        <EditorContent
          editor={editor}
          className="h-full focus:outline-none text-[12pt] max-w-none bg-white font-[Times New Roman]"
          id="editor"
        />
        {/* <TiptapPageWrapper>
        </TiptapPageWrapper> */}

        {/* Bubble menu */}
        {editor && (
            <BubbleMenu editor={editor} className="flex gap-1 bg-white p-1 shadow-lg rounded border border-gray-200">
              <button
                onClick={() => editor.chain().focus().toggleBold().run()}
                className={`p-1 rounded ${editor.isActive('bold') ? 'bg-blue-100 text-blue-600' : 'hover:bg-gray-100'}`}
              >
                B
              </button>
              <button
                onClick={() => editor.chain().focus().toggleItalic().run()}
                className={`p-1 rounded ${editor.isActive('italic') ? 'bg-blue-100 text-blue-600' : 'hover:bg-gray-100'}`}
              >
                I
              </button>
              <button
                onClick={() => editor.chain().focus().toggleUnderline().run()}
                className={`p-1 rounded ${editor.isActive('underline') ? 'bg-blue-100 text-blue-600' : 'hover:bg-gray-100'}`}
              >
                U
              </button>
              <button
                onClick={setLink}
                className={`p-1 rounded ${editor.isActive('link') ? 'bg-blue-100 text-blue-600' : 'hover:bg-gray-100'}`}
              >
                Link
              </button>
            </BubbleMenu>
          )}

      </div>
    </div>
  );
};

export default TiptapEditor;
