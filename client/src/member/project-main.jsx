import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSocket } from '../context/SocketContext';
import { useLoading } from '../context/LoadingContext';
import Widget from "../components/widget/Widget";
import { TfiLayoutListThumb } from "react-icons/tfi";
import { Dialog, DialogBackdrop, DialogPanel, DialogTitle, TransitionChild } from '@headlessui/react'
import { XMarkIcon } from '@heroicons/react/24/outline'



import { Editor } from '@tiptap/core'
// import StarterKit from '@tiptap/starter-kit'
import { 
  PaginationPlus,
  TablePlus,
  TableRowPlus,
  TableCellPlus,
  TableHeaderPlus
} from 'tiptap-pagination-plus'
// import { EditorProvider, FloatingMenu, BubbleMenu } from '@tiptap/react'
// import StarterKit from '@tiptap/starter-kit'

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
  } from "lucide-react";

import { useEditor, EditorContent, FloatingMenu, BubbleMenu } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'

import Underline from "@tiptap/extension-underline";
import TextStyle from "@tiptap/extension-text-style";
import Color from "@tiptap/extension-color";
import ListItem from "@tiptap/extension-list-item";

// define your extension array
// const extensions = [StarterKit]



function Project() {
    const { projectId } = useParams();
    // console.log('Project ID:', projectId);
    const navigate = useNavigate();
    const socket = useSocket();
    const [openRight, setOpenRight] = useState(true)
    const [openLeft, setOpenLeft] = useState(true)
    const { setIsLoading } = useLoading();
    const [projectDetails, setProjectDetails] = useState({});
    const [openAbstract, setOpenAbstract] = useState(false);

    const content = '<p>Hello World!</p>'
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
          PaginationPlus.configure({
            pageHeight: 842,
            pageGap: 20,
            pageBreakBackground: "hsl(var(--background))",
            pageHeaderHeight: 50,
            footerRight: "Made with ❤️ by The Coding Beats",
            footerLeft: "Page {page}",
            headerLeft: "Header Left",
            headerRight: "Header Right",
          }),
        ],
        // content: editorContentLong,
        content,
        editorProps: {
          attributes: {
            class:
              "prose prose-sm sm:prose lg:prose-lg xl:prose-2xl mx-auto focus:outline-none min-h-[200px] px-10",
          },
        },
        // onUpdate: ({ editor }) => {
        //   console.log(editor.getJSON());
        // },
      });

//   editor.on('update', () => {
//     console.log('Editor content:', editor.getHTML())
//   })

  const handleSave = () => {
    if (!socket) return;
    setIsLoading(true);
    socket.emit('updateProject', {
      id: projectDetails.id,
      content: editor.getHTML()
    }, (response) => {
      if (response.success) {
        setSuccess(true);
        setMessage('Project updated successfully');
        setTimeout(() => {
          setSuccess(false);
          setMessage('');
        }, 3000);
      } else {
        setSuccess(false);
        setMessage('Failed to update project');
        setTimeout(() => {
          setSuccess(false);
          setMessage('');
        }, 3000);
      }
      setIsLoading(false);
    });
  };


  if (!editor) {
    return null;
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

    useEffect(() => {
        if (!socket && !projectId) {
            return;
        }
        else{
            socket.emit('getProjectDetailsById', { projectId });
        }
    }, [socket]);

    useEffect(() => {
        socket.on('projectdetails', (data) => {
            console.log('Project details received:', data);
            setProjectDetails(data);
        });
        return () => {
            socket.off('projectdetails');
        };
    }, [socket]);

  return (
    <div className="">
        <div className="mt-10 mb-5">
            <h1 className="text-2xl font-bold text-left">{projectDetails.subjecttitle || 'Project'}</h1>
            <h2 className="text-l text-left my-5">
                {projectDetails.abstract && projectDetails.abstract.length > 260 ? (
                    <span>
                        {openAbstract ? projectDetails.abstract : projectDetails.abstract.slice(0, 260)}
                        <span className="text-green-700 text-sm font-bold cursor-pointer" onClick={() => setOpenAbstract(!openAbstract)}>
                            {openAbstract ? ' Read Less' : '... Read More'}
                        </span>
                    </span>
                ) : (
                    projectDetails.abstract || 'Abstract'
                )}
            </h2>
            
            
            
        </div>
        <div className="bg-white rounded-lg">
        <div className="flex items-center justify-between my-5">
        <button type="button" onClick={() => setOpenLeft(!openLeft)} className="cursor-pointer bg-gray-50 rounded-md p-2">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="green" viewBox="0 0 24 24" stroke="green">
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d={!openLeft ? "M4 6h16M4 12h16M4 18h16" : "M10 5l-7 7m0 0l7 7m-7-7h17"}
                        style={{
                            transition: 'all 10.2s ease-in-out'
                        }}
                    />
                </svg>
            </button>
            <div className="flex-1 bg-white">hiiii</div>
            <button type="button" onClick={() => setOpenRight(!openRight)} className="cursor-pointer bg-gray-50 rounded-md p-2">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="green" viewBox="0 0 24 24" stroke="green">
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d={!openRight ? "M4 6h16M4 12h16M4 18h16" : "M14 5l7 7m0 0l-7 7m7-7H3"}
                        style={{
                            transition: 'all 10.2s ease-in-out'
                        }}
                    />
                </svg>
            </button>
        </div>
        <div className="flex items-start my-5 py-5">
            <div className={`shadow-md h-full relative bg-gray-100 transition-all duration-500 ease-in-out ${openLeft ? 'w-[20%]  p-5 mr-3 translate-x-0 opacity-100' : 'w-[0%]  mr-0 translate-x-0 opacity-0'}`}>
                hi
            </div>
            <div className={`p-1 h-full relative bg-gray-50 transition-all duration-500 ease-in-out ${openRight ? 'w-[70%] ' : 'w-[100%]'}`}>
            <div className="border rounded-lg shadow-sm p-2 bg-muted/90 flex flex-wrap gap-1 backdrop-blur-md">
          <div className="flex flex-wrap gap-0.5">
            <button className="cursor-pointer bg-white rounded-md p-2"
              variant="ghost"
              size="sm"
              onClick={() => editor.chain().focus().undo().run()}
            >
              <Undo className="h-4 w-4" />
            </button>
            <button
              className="cursor-pointer bg-white rounded-md p-2"
              variant="ghost"
              size="sm"
              onClick={() => editor.chain().focus().redo().run()}
            >
              <Redo className="h-4 w-4" />
            </button>

            {/* Table Controls */}
            <div className="border-l mx-1" />
            <button
              variant="ghost"
              size="sm"
              onClick={() =>
                editor.chain().focus().toggleHeading({ level: 1 }).run()
              }
              className={`cursor-pointer rounded-md p-2 ${editor.isActive("heading", { level: 1 }) ? "bg-green-100" : "bg-white"}`}
            >
              <Heading1 className="h-4 w-4" />
            </button>
            <button
              variant="ghost"
              size="sm"
              onClick={() =>
                editor.chain().focus().toggleHeading({ level: 2 }).run()
              }
              className={`cursor-pointer rounded-md p-2 ${editor.isActive("heading", { level: 2 }) ? "bg-green-100" : "bg-white"}`}
            >
              <Heading2 className="h-4 w-4" />
            </button>
          </div>
          <div className="border-l mx-1" />
          <button
            variant="ghost"
            size="sm"
            onClick={() => editor.chain().focus().toggleBold().run()}
            className={`cursor-pointer bg-white rounded-md p-2 ${editor.isActive("bold") ? "bg-green-100" : ""}`}
          >
            <Bold className="h-4 w-4" />
          </button>
          <button
            variant="ghost"
            size="sm"
            onClick={() => editor.chain().focus().toggleItalic().run()}
            className={`cursor-pointer bg-white rounded-md p-2 ${editor.isActive("italic") ? "bg-green-100" : ""}`}
          >
            <Italic className="h-4 w-4" />
          </button>
          <button
            variant="ghost"
            size="sm"
            onClick={() => editor.chain().focus().toggleUnderline().run()}
            className={`cursor-pointer bg-white rounded-md p-2 ${editor.isActive("underline") ? "bg-green-100" : ""}`}
          >
            <UnderlineIcon className="h-4 w-4" />
          </button>
          <button
            variant="ghost"
            size="sm"
            onClick={() => editor.chain().focus().toggleStrike().run()}
            className={`cursor-pointer bg-white rounded-md p-2 ${editor.isActive("strike") ? "bg-green-100" : ""}`}
          >
            <Strikethrough className="h-4 w-4" />
          </button>
          <button
            variant="ghost"
            size="sm"
            onClick={() => editor.chain().focus().toggleCode().run()}
            className={`cursor-pointer bg-white rounded-md p-2 ${editor.isActive("code") ? "bg-green-100" : ""}`}
          >
            <Code className="h-4 w-4" />
          </button>
          <div className="border-l mx-1" />
          <button
            variant="ghost"
            size="sm"
            onClick={() => editor.chain().focus().toggleBulletList().run()}
            className={`cursor-pointer bg-white rounded-md p-2 ${editor.isActive("bulletList") ? "bg-green-100" : ""}`}
          >
            <List className="h-4 w-4" />
          </button>
          <button
            variant="ghost"
            size="sm"
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
            className={`cursor-pointer bg-white rounded-md p-2 ${editor.isActive("orderedList") ? "bg-green-100" : ""}`}
          >
            <ListOrdered className="h-4 w-4" />
          </button>
          <div className="border-l mx-1" />
          <button
            variant="ghost"
            size="sm"
            onClick={() => editor.chain().focus().toggleBlockquote().run()}
            className={`cursor-pointer bg-white rounded-md p-2 ${editor.isActive("blockquote") ? "bg-green-100" : ""}`}
          >
            <Quote className="h-4 w-4" />
          </button>
          <div className="border-l mx-1" />

          <button
            variant="ghost"
            size="sm"
            onClick={insertTable}
            className={`cursor-pointer bg-white rounded-md p-2 ${editor.isActive("table") ? "bg-green-100" : ""}`}
          >
            <TableIcon className="h-4 w-4" />
          </button>
          <div>
          {editor.isActive("table") && (
            <>
              <button
                variant="ghost"
                size="sm"
                onClick={addColumnBefore}
                className="text-xs cursor-pointer bg-gray-50 rounded-md p-2"
              >
                ←Col
              </button>
              <button
                variant="ghost"
                size="sm"
                onClick={addColumnAfter}
                className="text-xs cursor-pointer bg-gray-50 rounded-md p-2"
              >
                Col→
              </button>
              <button
                variant="ghost"
                size="sm"
                onClick={addRowBefore}
                className="text-xs cursor-pointer bg-gray-50 rounded-md p-2"
              >
                ↑Row
              </button>
              <button
                variant="ghost"
                size="sm"
                onClick={addRowAfter}
                className="text-xs cursor-pointer bg-gray-50 rounded-md p-2"
              >
                Row↓
              </button>
              <button
                variant="ghost"
                size="sm"
                onClick={deleteTable}
                className="text-destructive cursor-pointer bg-gray-50 rounded-md p-2"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </>
          )}
          </div>
        </div>
            <EditorContent 
                editor={editor}
                className="border p-1"
                id="editor" 
            />
            </div>
            <div className={`shadow-md h-full relative bg-gray-100 transition-all duration-500 ease-in-out ${openRight ? 'w-[30%]  p-5 ml-3 translate-x-0 opacity-100' : 'w-[0%]  ml-0 translate-x-0 opacity-0'}`}>
                hi
            </div>
        </div>
        </div>
        
        
        {/* <Dialog open={open} onClose={setOpen} className="relative z-10 w-[500px]">
        <DialogBackdrop
            className="fixe1d inset-0 bg-gray-500/75 transition-opacity duration-500 ease-in-out data-closed:opacity-0"
        />

        <div className="fixe1d inset-0 overflow-hidden">
            <div className="absol1ute inset-0 overflow-hidden">
            <div className="pointer-events-none w-screen relative inset-y-0 right-0 flex max-w-full pl-10">
                <DialogPanel
                
                className="pointer-events-auto relative w-screen max-w-md transform transition duration-500 ease-in-out data-closed:translate-x-full sm:duration-700"
                >
                <div className="flex h-full flex-col overflow-y-scroll bg-white py-6 shadow-xl">
                    <div className="px-4 sm:px-6 flex items-center justify-between">
                    <DialogTitle className="text-base font-semibold text-gray-900">Create Project</DialogTitle>
                    <button
                        type="button"
                        onClick={() => setOpen(false)}
                        className="relative rounded-md text-gray-900 hover:text-gray-600 focus:ring-2 focus:ring-white focus:outline-hidden cursor-pointer"
                    >
                        <span className="inset-2.5" />
                        <span className="sr-only">Close panel</span>
                        <XMarkIcon aria-hidden="true" className="size-6" />
                    </button>
                    </div>
                    <div className="relative mt-6 flex-1 px-4 sm:px-6">
                        sssss
                        
                    </div>
                </div>
                </DialogPanel>
            </div>
            </div>
        </div>
        </Dialog> */}
    </div>
  )
}
export default Project;