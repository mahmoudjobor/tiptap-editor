import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSocket } from '../context/SocketContext';
import { useLoading } from '../context/LoadingContext';
import Widget from "../components/widget/Widget";
import { TfiLayoutListThumb } from "react-icons/tfi";
import { Dialog, DialogBackdrop, DialogPanel, DialogTitle, TransitionChild } from '@headlessui/react'
import { XMarkIcon, PencilIcon, TrashIcon, PlusIcon } from '@heroicons/react/24/outline'
import DatePicker from 'react-datepicker'
import "react-datepicker/dist/react-datepicker.css";
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { Badge } from '@mui/material';

import avatarholder from '../assets/avatar-holder.png'

import { useNotification } from '../context/NotificationContext';
import Tooltip from '../components/tooltip';
import TableOfContents from './components/TableOfContents';
import ImportExportProject from './components/modals/ImportExportProject';

import TiptapEditor from "./tiptap/ui/tiptap-editor";
// Import footnote and reference components
import GlobalCommentsPanel from './tiptap/components/GlobalCommentsPanel';
import SuggestionManager from './tiptap/components/SuggestionManager';

import moment from 'moment';

import AddAdvisorAndSubAdvisor from '../components/modals/AddAdvisorAndSubAdvisor';
import AddProjectAbstract from '../components/modals/AddProjectAbstract';
import AddProjectChapter from '../components/modals/AddProjectChapter';
// import AddProjectChapterDetails from '../components/modals/AddProjectChapterDetails';

import Progress from "../components/progress";
import ChangeChapter from '../components/dialogs/ChangeChapter';
import { TagField } from '../components/input/tags';

import { Editor } from '@tiptap/core'
// import StarterKit from '@tiptap/starter-kit'
import {
    PaginationPlus,
    TablePlus,
    TableRowPlus,
    TableCellPlus,
    TableHeaderPlus
} from '../tiptap-pagination-plus'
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
    console.log('🔑 Project ID:', projectId);
    const navigate = useNavigate();
    const socket = useSocket();
    const [openRight, setOpenRight] = useState(true)
    const [openLeft, setOpenLeft] = useState(true)
    const { setIsLoading } = useLoading();
    const [projectDetails, setProjectDetails] = useState({});
    const [projectChapters, setProjectChapters] = useState([]);
    const [projectChapterDetails, setProjectChapterDetails] = useState([]);
    const [openAbstract, setOpenAbstract] = useState(false);
    const [openEditAbstract, setOpenEditAbstract] = useState(false);
    const [openEditChapter, setOpenEditChapter] = useState(false);
    const [openEditChapterDetails, setOpenEditChapterDetails] = useState({
        open: false,
        type: null
    });
    const [titleTextChapterDetails, setTitleTextChapterDetails] = useState('');
    const [success, setSuccess] = useState(false);
    const [message, setMessage] = useState('');
    const [userrole, setUserrole] = useState(() => localStorage.getItem('role') || '')
    const [permissionLevel, setPermissionLevel] = useState('')

    const [accesstoseeproject, setAccessToSeeProject] = useState(true);
    const [noAdvisorFound, setNoAdvisorFound] = useState(false);
    // const [isNewProject, setIsNewProject] = useState(false)

    const [openChangeProject, setOpenChangeProject] = useState(false);
    const [selectedChapter, setSelectedChapter] = useState({});
    const [selectedChapterDetails, setSelectedChapterDetails] = useState(null);

    const [isContentLoading, setIsContentLoading] = useState(false);

    // Add state for tables and figures to trigger re-render in sidebar
    const [sidebarTables, setSidebarTables] = useState([]);
    const [sidebarFigures, setSidebarFigures] = useState([]);

    // Scroll detection for sticky sidebars
    const sidebarTargetRef = useRef(null);
    const [isSidebarOnTop, setIsSidebarOnTop] = useState(false);

    // Section header visibility states
    const [sectionHeaderVisible, setSectionHeaderVisible] = useState(true);
    const [sectionHeaderOnTop, setSectionHeaderOnTop] = useState(false);

    // Global comments panel ref
    const globalCommentsPanelRef = useRef(null);

    // Suggestion/Adviser Mode State - Automatically determined by login role
    // Role 2 (Adviser) = 'adviser' mode (everything they write is a suggestion)
    // Role 1 (Admin) & 3+ (Student) = 'student' mode (can accept/reject suggestions)
    const [role, setRole] = useState(() => {
        const loginRole = localStorage.getItem('role');
        return loginRole === '2' ? 'adviser' : 'student';
    });

    // Suggestion mode state (for advisers only) - ON/OFF toggle
    // When ON: everything typed becomes a suggestion mark
    // When OFF: normal typing
    const [suggestionModeEnabled, setSuggestionModeEnabled] = useState(() => {
        const loginRole = localStorage.getItem('role');
        return loginRole === '2'; // Auto-enable for advisers
    });

    const [suggestionDialogOpen, setSuggestionDialogOpen] = useState(false);
    const [currentSuggestion, setCurrentSuggestion] = useState(null);
    const [selectedSuggestion, setSelectedSuggestion] = useState(null);
    const [suggestionManagerOpen, setSuggestionManagerOpen] = useState(false);
    const editorRef = useRef(null);

    // Multi-user editing state
    const [activeUsers, setActiveUsers] = useState([]);
    const [lastSaveTime, setLastSaveTime] = useState(Date.now());
    const [isAutoSaving, setIsAutoSaving] = useState(false);
    const [otherUsersTyping, setOtherUsersTyping] = useState(false);

    const { setNotification } = useNotification();

    //     const content = '<p>Hello World!</p>'
    //     const editor = useEditor({
    //         extensions: [
    //           StarterKit,
    //           Underline,
    //           TextStyle,
    //           Color,
    //           TablePlus,
    //           TableRowPlus,
    //           TableCellPlus,
    //           TableHeaderPlus,
    //           ListItem,
    //           PaginationPlus.configure({
    //             pageHeight: 842,
    //             pageGap: 20,
    //             pageBreakBackground: "#ffffff",
    //             pageHeaderHeight: 50,
    //             footerRight: "Made with ❤️ by The Coding Beats",
    //             footerLeft: "Page {page}",
    //             headerLeft: "Header Left",
    //             headerRight: "Header Right",
    //           }),
    //         ],
    //         // content: editorContentLong,
    //         content,
    //         editorProps: {
    //           attributes: {
    //             class:
    //               "prose prose-sm sm:prose lg:prose-lg xl:prose-2xl mx-auto focus:outline-none min-h-[200px] px-10",
    //           },
    //         },
    //         // onUpdate: ({ editor }) => {
    //         //   console.log(editor.getJSON());
    //         // },
    //       });

    // //   editor.on('update', () => {
    // //     console.log('Editor content:', editor.getHTML())
    //   })

    useEffect(() => {
        // console.log('socket ID:', socket);
        if (!socket || !projectId) return;

        setIsLoading(true);
        // socket.emit('joinRoom', { chapterid: 2 });

        // socket.emit('getProjectDetailsById', { projectId });
        socket.emit('getprojectdetails', { projectId: projectId });
        socket.emit('getprojectchapters', { projectId: projectId });
        socket.on('projectdetails', (data) => {
            console.log('Project details received:', data);
            const myid = localStorage.getItem('userid');
            const studentresearchlabid = data?.studentresearchlabid || '';
            const studentinstitutionid = data?.studentinstitutionid || '';
            const myrole = localStorage.getItem('role');
            const myemail = localStorage.getItem('email');
            const studentid = data?.studentid?.toString() || '';
            const advisorid = data?.advisors?.[0]?.advisorid || '';
            const advisoremail = data?.advisors?.[0]?.email || '';
            const subadvisors = data?.subadvisors || [];
            console.log('My ID:', myid);
            console.log('My Email:', myemail);
            console.log('My Role:', myrole);
            console.log('Student ID:', studentid);
            console.log('Advisor ID:', advisorid);
            console.log('Advisor Email:', advisoremail);
            console.log('Subadvisor ID:', subadvisors);
            setProjectDetails(data);

            if (myrole === '1') {
                if (myid !== studentid) {
                    // alert('You are not authorized to view this project');
                    setAccessToSeeProject(false);
                }
                else if (data?.subprojecttype === '2' && (data?.advisors && data?.advisors.length === 0 || data?.subadvisors && data?.subadvisors.length === 0)) {
                    // alert('You are not11111 authorized to view this project');
                    setNoAdvisorFound(true);
                }
                else if (data?.advisors && data?.advisors.length === 0) {
                    // alert('You are not11111 authorized to view this project');
                    setNoAdvisorFound(true);
                }
                setPermissionLevel('1');
            }
            else if (myrole === '2') {
                console.log("myid", myid);
                console.log("advisors", data.advisors);


                const advexists = data.advisors?.some(advisor => advisor.advisorid === myid);
                const subadvexists = data.subadvisors?.some(subadvisor => subadvisor.advisorid === myid);


                console.log("123123", advexists);
                console.log("456456", subadvexists);

                if (!advexists && !subadvexists) {
                    // alert('You are not authorized to view this project');
                    setAccessToSeeProject(false);
                }

                if (advexists) {
                    setPermissionLevel('2');
                }
                if (subadvexists) {
                    setPermissionLevel('3');
                }
                // else if (!subadvexists) {
                //   // alert('You are not authorized to view this project');
                //   setAccessToSeeProject(false);
                // }
            }
            else if (myrole === '3') {
                // alert('You are not authorized to view this project');
                if (myid !== studentresearchlabid) {
                    setAccessToSeeProject(false);
                }
                setPermissionLevel('4');
            }
            else if (myrole === '4') {
                // alert('You are not authorized to view this project');
                if (myid !== studentinstitutionid) {
                    setAccessToSeeProject(false);
                }
                setPermissionLevel('4');
            }
            else {
                // navigate('/');
            }
            socket.emit('joinProject', { projectid: projectId });
            setIsLoading(false);
        });

        socket.on('projectchapters', (data) => {
            // console.log("chapters received11111:", data);
            setProjectChapters(data);
            setSelectedChapter(data[0]);
            socket.emit('joinChapter', { chapterid: data[0].id });
            socket.emit('getprojectchapterdetails', { chapterid: data[0].id });
        });

        socket.on('projectchaptersafterdelete', (data) => {
            // console.log("chapters received11111:", data);
            setProjectChapters(data);
            // setSelectedChapter(data[0]);
            // socket.emit('joinChapter', { chapterid: data[0].id });
            // socket.emit('getprojectchapterdetails', { chapterid: data[0].id });
        });
        socket.on('projectchaptersafterdeleteChapterusers', (data) => {
            // console.log("chapters received11111:", data);
            setProjectChapters(data);
            setSelectedChapter(data[0]);
            socket.emit('joinChapter', { chapterid: data[0].id });
            socket.emit('getprojectchapterdetails', { chapterid: data[0].id });
        });

        socket.on('projectchaptersonadd', (data) => {
            console.log("chapters received on add:", data);
            setProjectChapters(data);
            // socket.emit('getprojectchapterdetails', { chapterid: data[0].id });
        });


        socket.on('projectchapterdetailsresult', (data) => {
            console.log("chapter details received:", data);
            console.log("First chapter content:", data[0]?.content?.substring(0, 100));

            setProjectChapterDetails(data);
            setSelectedChapterDetails(data[0]);
            socket.emit('joinChapterTitle', { chapterid: data[0].id });

            // Load the actual content from projectchapterdetailscontent table
            if (data[0]?.id) {

                console.log("📥 Loading content for first chapter details on page load:", data[0].id);
                socket.emit('getchapterdetailscontent', { detailsid: data[0].id });
                console.log('📦 Loading individual figures and tables for detailsid:', data[0].id);
                socket.emit('getchapterdetailsfigures', { detailsid: data[0].id });
                socket.emit('getchapterdetailstables', { detailsid: data[0].id });
            }

            setIsLoading(false);

        });

        socket.on('joinProjectSuccess', (data) => {
            console.log("user joined chapter:", data);
            // setProjectChapterDetails(prev => ({
            //   ...prev,
            //   users: prev.users + 1
            // }));
        })

        socket.on('joinChapterSuccess', (data) => {
            console.log("user joined chapter:", data);
            // setProjectChapterDetails(prev => ({
            //   ...prev,
            //   users: prev.users + 1
            // }));
        })

        socket.on('joinChapterTitleSuccess', (data) => {
            console.log("user joined chapter title:", data);
            // setProjectChapterDetails(prev => ({
            //   ...prev,
            //   users: prev.users + 1
            // }));
        });
        socket.on('userLeft', (data) => {
            console.log("user left:", data);
        });

        socket.on('addprojectchapterdetailsresult', (data) => {
            console.log("addprojectchapterdetailsresult", data);
            console.log("addprojectchapterdetailsresultprojectChapterDetails", projectChapterDetails);
            if (data.success) {
                const newChapterDetails = {
                    id: data.id,
                    content: '',
                    contentRef: null,
                    chapterid: data.chapterid,
                    lastUpdate: data.lastUpdate,
                    title: data.title,
                    sort: data.sort,
                    status: '0'
                };
                // handleRefreshData();
                // console.log("Project chapter details added successfully");
                setProjectChapterDetails(prev => [...prev, newChapterDetails]);
            }
        });

        socket.on('deleteprojectchapterdetailsresult', (data) => {
            console.log("deleteprojectchapterdetailsresult", data);
            if (data.success) {


            }
        });

        socket.on('updateprojectchapterdetailsresult', (data) => {
            console.log("updateprojectchapterdetailsresult", data);
            if (data.success) {
                setTimeout(() => {

                    // handleRefreshDataReload();

                    // setSelectedChapterDetails(prev => ({
                    //   ...prev,
                    //   title: titleTextChapterDetails
                    // }));

                }, 1000);
            }
        });

        socket.on('updateProjectEnrollmentDateSuccess', (data) => {
            console.log("updateProjectEnrollmentDateSuccess", data);
            if (data.success) {
                setSuccess(true);
                setProjectDetails(prevDetails => ({
                    ...prevDetails,
                    enrolldate: data.enrolldate
                }));
                setNotification({
                    title: 'Enrollment Date Updated Successfully',
                    desc: '',
                    link: '',
                    type: 'bg-green-500 dark:bg-green-600',
                    textcolor: 'text-white dark:text-gray-300',
                    setClearNotification: () => setNotification(null)
                });
            } else {
                setSuccess(false);
                setMessage('Failed to update project enrollment date');
                setTimeout(() => {
                    setSuccess(false);
                    setMessage('');
                }, 3000);
            }
        });

        socket.on('updateProjectDeliveryDateSuccess', (data) => {
            console.log("updateProjectDeliveryDateSuccess", data);
            if (data.success) {
                setSuccess(true);
                setProjectDetails(prevDetails => ({
                    ...prevDetails,
                    deliverydate: data.deliverydate
                }));
                setNotification({
                    title: 'Expected Delivery Date Updated Successfully',
                    desc: '',
                    link: '',
                    type: 'bg-green-500 dark:bg-green-600',
                    textcolor: 'text-white dark:text-gray-300',
                    setClearNotification: () => setNotification(null)
                });
            } else {
                setSuccess(false);
                setMessage('Failed to update project delivery date');
                setTimeout(() => {
                    setSuccess(false);
                    setMessage('');
                }, 3000);
            }
        });

        // New socket events for chapter details content
        socket.on('getchapterdetailscontentresult', (data) => {
            console.log("Chapter details content received:", data);
            if (data.success && data.data) {
                // Debug: Check if loaded content has suggestion marks
                const loadedContent = data.data.content || '';
                const hasSuggestions = loadedContent.includes('data-suggestion-id');
                const suggestionCount = (loadedContent.match(/data-suggestion-id/g) || []).length;
                console.log(`📥 Loaded content has ${suggestionCount} suggestion mark(s):`, hasSuggestions);
                if (hasSuggestions) {
                    const preview = loadedContent.substring(loadedContent.indexOf('data-suggestion-id') - 50, loadedContent.indexOf('data-suggestion-id') + 200);
                    console.log('Loaded suggestion preview:', preview);
                }

                // Update the selected chapter details with the loaded content
                setSelectedChapterDetails(prev => ({
                    ...prev,
                    content: loadedContent,
                    comment: data.data.comment || '',
                    footnote: data.data.footnote || '',
                    reference: data.data.reference || ''
                }));
                setIsContentLoading(false);

                // NEW: Load tables and figures using new individual structure
                if (data.detailsid) {
                    console.log('📦 NEW - Loading individual tables and figures for detailsid:', data.detailsid);
                    socket.emit('getchapterdetailstables', { detailsid: data.detailsid });
                    socket.emit('getchapterdetailsfigures', { detailsid: data.detailsid });
                }
            } else {
                // If no data, set empty values
                setSelectedChapterDetails(prev => ({
                    ...prev,
                    content: '',
                    comment: '',
                    footnote: '',
                    reference: ''
                }));
                setIsContentLoading(false);
            }
        });

        socket.on('updatechapterdetailscontentresult', (data) => {
            console.log("Chapter details content updated:", data);
            if (data.success) {
                console.log("Content updated successfully for detailsid:", data.detailsid);
            }
        });

        socket.on('updatechaptercontentonlyresult', (data) => {
            console.log("Chapter content updated:", data);
            if (data.success) {
                console.log("Content only updated successfully for detailsid:", data.detailsid);
            }
        });

        socket.on('updatechaptercommentsonlyresult', (data) => {
            console.log("Chapter comments updated:", data);
            if (data.success) {
                console.log("Comments updated successfully for detailsid:", data.detailsid);
            }
        });

        socket.on('updatechapterfootnotesonlyresult', (data) => {
            console.log("Chapter footnotes updated:", data);
            if (data.success) {
                console.log("Footnotes updated successfully for detailsid:", data.detailsid);
            }
        });

        socket.on('updatechapterreferencesonlyresult', (data) => {
            console.log("Chapter references updated:", data);
            if (data.success) {
                console.log("References updated successfully for detailsid:", data.detailsid);
            }
        });

        socket.on('updatechaptertablesonlyresult', (data) => {
            console.log("Chapter tables updated:", data);
            if (data.success) {
                console.log("Tables updated successfully for detailsid:", data.detailsid);
                // Trigger a re-render by updating a state or dispatching an event
                window.dispatchEvent(new CustomEvent('tables-updated', { detail: data }));
            }
        });

        socket.on('updatechapterfiguresonlyresult', (data) => {
            console.log("Chapter figures updated:", data);
            if (data.success) {
                console.log("Figures updated successfully for detailsid:", data.detailsid);
                // Trigger a re-render by updating a state or dispatching an event
                window.dispatchEvent(new CustomEvent('figures-updated', { detail: data }));
            }
        });

        // OLD: Keep for backward compatibility but not actively used
        // Handler for loading tables from database (DEPRECATED - use getchapterdetailstablesresult)
        socket.on('getchaptertablesresult', (data) => {
            console.log("⚠️ DEPRECATED - Old tables handler called");
            if (data.success && data.tables) {
                try {
                    const tablesArray = JSON.parse(data.tables);
                    window.dispatchEvent(new CustomEvent('tables-updated', {
                        detail: tablesArray
                    }));
                } catch (error) {
                    console.error('❌ Error parsing tables:', error);
                }
            }
        });

        // OLD: Keep for backward compatibility but not actively used
        // Handler for loading figures from database (DEPRECATED - use getchapterdetailsfiguresresult)
        socket.on('getchapterfiguresresult', (data) => {
            console.log("⚠️ DEPRECATED - Old figures handler called");
            if (data.success && data.figures) {
                try {
                    const figuresArray = JSON.parse(data.figures);
                    window.dispatchEvent(new CustomEvent('figures-updated', {
                        detail: figuresArray
                    }));
                } catch (error) {
                    console.error('❌ Error parsing figures:', error);
                }
            }
        });

        // NEW: Handler for loading individual figures from new database structure
        socket.on('getchapterdetailsfiguresresult', (data) => {
            console.log("🖼️ NEW - Individual figures loaded from database:", data);
            if (data.success && data.figures) {
                // Figures already in array format from database
                const figuresArray = data.figures.map(fig => ({
                    id: fig.figureid,
                    figureid: fig.figureid,
                    title: fig.title || '',
                    src: fig.src || '',
                    alt: fig.alt || '',
                    width: fig.width || 'auto',
                    height: fig.height || 'auto',
                    position: fig.position !== undefined ? fig.position : 0,
                    figureOrder: fig.figureOrder || 1,
                    sectionId: fig.sectionId || fig.detailsid,
                    sectionTitle: fig.sectionTitle || ''
                }));
                console.log("🖼️ Converted figures array:", figuresArray);
                // Trigger update event with figures data AND metadata for renumbering
                window.dispatchEvent(new CustomEvent('figures-updated', {
                    detail: {
                        figures: figuresArray,
                        success: true,
                        detailsid: data.detailsid
                    }
                }));
            }
        });

        // NEW: Handler for save figure result - refresh figures after save
        socket.on('savechapterdetailsfigureresult', (data) => {
            console.log("💾 Figure save result received:", data);
            if (data.success) {
                // Refresh figures from server to get updated list
                if (selectedChapterDetails?.id) {
                    console.log("🔄 Refreshing figures after save...");
                    socket.emit('getchapterdetailsfigures', { detailsid: selectedChapterDetails.id });
                }
            }
        });

        // NEW: Handler for delete figure result - refresh figures after delete
        socket.on('deletechapterdetailsfigureresult', (data) => {
            console.log("🗑️ Figure delete result received:", data);
            console.log("Delete response detailsid:", data.detailsid);

            // Use detailsid from server response directly - don't rely on component state
            if (data.success && data.detailsid) {
                console.log("✅ Success! Refreshing figures after delete...");
                socket.emit('getchapterdetailsfigures', { detailsid: data.detailsid });
            } else {
                console.log("❌ Delete result validation failed:", {
                    success: data.success,
                    hasDetailsId: !!data.detailsid
                });
            }
        });

        // NEW: Handler for loading individual tables from new database structure
        socket.on('getchapterdetailstablesresult', (data) => {
            console.log("📦 NEW - Individual tables loaded from database:", data);
            if (data.success && data.tables) {
                // Tables already in array format from database
                const tablesArray = data.tables.map(tbl => ({
                    id: tbl.tableid,
                    title: tbl.title || '',
                    content: tbl.content || '',
                    sectionId: tbl.sectionId || tbl.detailsid,
                    sectionTitle: tbl.sectionTitle || ''
                }));
                console.log("📦 Converted tables array:", tablesArray);
                // Trigger update event with tables data
                window.dispatchEvent(new CustomEvent('tables-updated', {
                    detail: tablesArray
                }));
            }
        });

        socket.on('reorderprojectchapterdetailsresult', (data) => {
            console.log("Sections reordered:", data);
            if (data.success) {
                console.log("Sections order saved to database successfully");
            } else {
                console.error("Failed to save section order");
            }
        });

        // Listen for real-time figure updates from other users
        socket.on('figureupdated', (data) => {
            console.log("📡 Figure updated by another user:", data);
            // Refresh figures list from database
            if (data.detailsid === selectedChapterDetails?.id) {
                socket.emit('getchapterdetailsfigures', { detailsid: data.detailsid });
            }
        });

        // Listen for real-time figure order updates
        socket.on('figureordersupdated', (data) => {
            console.log("📡 Figure orders updated:", data);
            // Refresh figures list from database
            if (data.detailsid === selectedChapterDetails?.id) {
                socket.emit('getchapterdetailsfigures', { detailsid: data.detailsid });
            }
        });

        // Listen for real-time table updates from other users
        socket.on('tableupdated', (data) => {
            console.log("📡 Table updated by another user:", data);
            // Refresh tables list from database
            if (data.detailsid === selectedChapterDetails?.id) {
                socket.emit('getchapterdetailstables', { detailsid: data.detailsid });
            }
        });

        // Multi-user editing socket listeners
        socket.on('userJoinedSection', (data) => {
            console.log('👥 User joined section:', data);
            setActiveUsers(prev => {
                if (!prev.find(user => user.userid === data.userid)) {
                    return [...prev, data];
                }
                return prev;
            });
        });

        socket.on('userLeftSection', (data) => {
            console.log('👋 User left section:', data);
            setActiveUsers(prev => prev.filter(user => user.userid !== data.userid));
        });

        socket.on('userTyping', (data) => {
            console.log('✍️ User typing:', data);
            if (data.detailsid === selectedChapterDetails?.id && data.userid !== localStorage.getItem('userid')) {
                setOtherUsersTyping(true);
                // Auto-save current content when someone else is typing
                if (editorRef.current?.getHTML) {
                    const currentContent = editorRef.current.getHTML();
                    if (currentContent && currentContent !== selectedChapterDetails?.content) {
                        console.log('🔄 Force saving due to other user typing');
                        saveChapterContent(selectedChapterDetails.id, currentContent);
                    }
                }
                // Clear typing indicator after 3 seconds
                setTimeout(() => setOtherUsersTyping(false), 3000);
            }
        });

        socket.on('userStoppedTyping', (data) => {
            if (data.detailsid === selectedChapterDetails?.id) {
                setOtherUsersTyping(false);
            }
        });

        socket.on('contentUpdatedByOtherUser', (data) => {
            console.log('📝 Content updated by another user:', data);
            if (data.detailsid === selectedChapterDetails?.id) {
                // Force save current changes before updating
                if (editorRef.current?.getHTML) {
                    const currentContent = editorRef.current.getHTML();
                    if (currentContent && currentContent !== selectedChapterDetails?.content) {
                        saveChapterContent(selectedChapterDetails.id, currentContent);
                    }
                }

                setNotification({
                    open: true,
                    message: `📝 ${data.username} updated this section. Your changes have been saved.`,
                    type: 'info'
                });
            }
        });

        return () => {
            socket.off('projectdetails');
            socket.off('projectchapters');
            socket.off('projectchapterdetails');
            socket.off('userJoined');
            socket.off('userLeft');
            socket.off('addprojectchapterdetailsresult');
            socket.off('deleteprojectchapterdetailsresult');
            socket.off('updateprojectchapterdetailsresult');
            socket.off('updateProjectEnrollmentDateSuccess');
            socket.off('updateProjectDeliveryDateSuccess');
            // Clean up new events
            socket.off('getchapterdetailscontentresult');
            socket.off('updatechapterdetailscontentresult');
            socket.off('updatechaptercontentonlyresult');
            socket.off('updatechaptercommentsonlyresult');
            socket.off('updatechapterfootnotesonlyresult');
            socket.off('updatechapterreferencesonlyresult');
            socket.off('updatechaptertablesonlyresult');
            socket.off('updatechapterfiguresonlyresult');
            socket.off('savechapterdetailsfigureresult');
            socket.off('deletechapterdetailsfigureresult');
            socket.off('reorderprojectchapterdetailsresult');
            socket.off('figureupdated');
            socket.off('figureordersupdated');
            socket.off('tableupdated');
            // Multi-user editing cleanup
            socket.off('userJoinedSection');
            socket.off('userLeftSection');
            socket.off('userTyping');
            socket.off('userStoppedTyping');
            socket.off('contentUpdatedByOtherUser');
        };
    }, [socket, projectId]);

    // Scroll detection for sidebars and section header
    useEffect(() => {
        const handleScroll = () => {
            if (sidebarTargetRef.current) {
                const rect = sidebarTargetRef.current.getBoundingClientRect();
                // Check if div has scrolled past the top (68px = 4 * 17px for rem conversion)
                setIsSidebarOnTop(rect.top <= 4 * 17);
            }

            // Section header scroll detection
            const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
            setSectionHeaderOnTop(scrollTop > 200); // Show after 200px scroll
        };

        window.addEventListener('scroll', handleScroll);
        handleScroll(); // Check initial position

        return () => {
            window.removeEventListener('scroll', handleScroll);
        };
    }, [sidebarTargetRef]);

    // Listen for tables and figures updates from TiptapEditor
    useEffect(() => {
        const handleTablesUpdate = (event) => {
            console.log('📡 Project-tiptap: Tables updated event received');
            console.log('📡 Event detail type:', typeof event?.detail, 'Is array?', Array.isArray(event?.detail));
            console.log('📡 Raw event detail:', event?.detail);
            try {
                // Get tables from event detail or use global state functions
                let allTables = event?.detail || [];

                // CRITICAL: Allow empty arrays to clear deleted tables from sidebar
                if (allTables.length === 0) {
                    console.log('✅ Tables array is empty - clearing sidebar (after deletion)');
                    setSidebarTables([]);
                    return;
                }

                // CRITICAL: Sort tables by position first, then by ID as fallback
                allTables = allTables.sort((a, b) => {
                    // Primary sort by position
                    const posA = a.position !== undefined ? a.position : 999;
                    const posB = b.position !== undefined ? b.position : 999;

                    if (posA !== posB) {
                        return posA - posB;
                    }

                    // Secondary sort by ID (numeric)
                    return parseInt(a.id) - parseInt(b.id);
                });

                console.log('� Updated sidebar tables (sorted by position):', allTables.map((t, index) =>
                    `Table ${index + 1} (ID: ${t.id}, pos: ${t.position}): ${t.title || 'No title'}`
                ));
                console.log('🔍 Table sectionIds:', allTables.map(t => `Table ${t.id}: sectionId=${t.sectionId}`));
                console.log('📋 SETTING sidebar tables to:', allTables.length, 'tables');

                setSidebarTables(allTables);
                console.log('📋 Sidebar tables after setState:', allTables.length);
            } catch (error) {
                console.error('Error updating sidebar tables:', error);
            }
        };

        const handleFiguresUpdate = (event) => {
            console.log('📡 Project-tiptap: Figures updated event received');
            console.log('📡 Event detail type:', typeof event?.detail, 'Is array?', Array.isArray(event?.detail));
            try {
                // Handle both new format {figures, success, detailsid} and old format (array)
                let allFigures = [];

                if (event?.detail) {
                    // New format: {figures: [...], success: true, detailsid: 2}
                    if (event.detail.figures && Array.isArray(event.detail.figures)) {
                        allFigures = event.detail.figures;
                        console.log('📡 Using NEW format - figures array from detail.figures');
                    }
                    // Old format: directly an array
                    else if (Array.isArray(event.detail)) {
                        allFigures = event.detail;
                        console.log('📡 Using OLD format - figures array from detail');
                    }
                }

                // CRITICAL: Allow empty arrays to clear deleted figures from sidebar
                if (allFigures.length === 0) {
                    console.log('✅ Figures array is empty - updating sidebar (after deletion/clear)');
                    setSidebarFigures([]);
                    return;
                }

                // CRITICAL: Sort figures by position first, then by ID as fallback
                allFigures = allFigures.sort((a, b) => {
                    // Primary sort by position
                    const posA = a.position !== undefined ? a.position : 999;
                    const posB = b.position !== undefined ? b.position : 999;

                    if (posA !== posB) {
                        return posA - posB;
                    }

                    // Secondary sort by ID (numeric)
                    return parseInt(a.id) - parseInt(b.id);
                });

                console.log('🖼️ Updated sidebar figures (sorted by position):', allFigures.map(f =>
                    `Figure ${f.figureOrder || 'N/A'} (ID: ${f.id}, pos: ${f.position !== undefined ? f.position : 'undefined'}): ${f.title || 'No title'}`
                ));
                console.log('🔍 Figure sectionIds:', allFigures.map(f => `Figure ${f.id}: sectionId=${f.sectionId}`));
                console.log('📋 Updated sidebar figures:', allFigures.length);

                setSidebarFigures(allFigures);
            } catch (error) {
                console.error('Error updating sidebar figures:', error);
            }
        };

        window.addEventListener('tables-updated', handleTablesUpdate);
        window.addEventListener('figures-updated', handleFiguresUpdate);

        // Load initial data
        handleTablesUpdate();
        handleFiguresUpdate();

        return () => {
            window.removeEventListener('tables-updated', handleTablesUpdate);
            window.removeEventListener('figures-updated', handleFiguresUpdate);
        };
    }, []);

    // Automatically enable adviser mode for advisers (role 2 only) when editor is ready
    useEffect(() => {
        if (editorRef.current && role === 'adviser') {
            console.log('🎓 Auto-enabling adviser mode for role:', userrole);

            // Enable adviser mode in the editor so everything typed becomes a suggestion
            if (editorRef.current.setAdviserMode) {
                editorRef.current.setAdviserMode(true);
                console.log('✅ Adviser mode enabled - all text will be marked as suggestions');
            }
        } else if (editorRef.current && role === 'student') {
            console.log('👨‍🎓 Student mode - can accept/reject suggestions');

            // Disable adviser mode for students
            if (editorRef.current.setAdviserMode) {
                editorRef.current.setAdviserMode(false);
            }
        }
    }, [role, editorRef.current, userrole]);

    const updateProjectEnrollmentDate = (data) => {
        console.log(data.enrollmentdate);
        if (!socket) {
            return;
        }

        socket.emit('updateProjectEnrollmentDate', {
            projectId: projectId,
            enrolldate: data.enrolldate
        });
    }

    const updateProjectDeliveryDate = (data) => {
        console.log(data.deliverydate);
        if (!socket) {
            return;
        }

        socket.emit('updateProjectDeliveryDate', {
            projectId: projectId,
            deliverydate: data.deliverydate
        });
    }


    // const handleSave = () => {
    //   if (!socket) return;
    //   setIsLoading(true);
    //   socket.emit('updateProject', {
    //     id: projectDetails.id,
    //     content: editor.getHTML()
    //   }, (response) => {
    //     if (response.success) {
    //       setSuccess(true);
    //       setMessage('Project updated successfully');
    //       setTimeout(() => {
    //         setSuccess(false);
    //         setMessage('');
    //       }, 3000);
    //     } else {
    //       setSuccess(false);
    //       setMessage('Failed to update project');
    //       setTimeout(() => {
    //         setSuccess(false);
    //         setMessage('');
    //       }, 3000);
    //     }
    //     setIsLoading(false);
    //   });
    // };


    // if (!editor) {
    //   return null;
    // }

    // const insertTable = () => {
    //   editor
    //     .chain()
    //     .focus()
    //     .insertTable({ rows: 3, cols: 4, withHeaderRow: true })
    //     .run();
    // };

    // const addColumnBefore = () => {
    //   editor.chain().focus().addColumnBefore().run();
    // };

    // const addColumnAfter = () => {
    //   editor.chain().focus().addColumnAfter().run();
    // };

    // const addRowBefore = () => {
    //   editor.chain().focus().addRowBefore().run();
    // };

    // const addRowAfter = () => {
    //   editor.chain().focus().addRowAfter().run();
    // };

    // const deleteTable = () => {
    //   editor.chain().focus().deleteTable().run();
    // };

    const handleRefreshData = (chapterid) => {
        // alert('handleRefreshData');
        // setIsLoading(true);
        if (!socket) return;
        // socket.emit('getprojectdetails', { projectId: projectId });
        socket.emit('getprojectchaptersafterdelete', { projectId: projectId, chapterid: chapterid });
    };

    const handleRefreshDataOnAdd = () => {
        // alert('handleRefreshData');
        // setIsLoading(true);
        if (!socket) return;
        socket.emit('getprojectdetails', { projectId: projectId });
        socket.emit('getprojectchaptersonadd', { projectId: projectId });

    };



    const updateAdvisors = (advisor) => {
        console.log("updateAdvisors", advisor);
        setProjectDetails(prev => ({
            ...prev,
            advisors: [{
                advisorid: advisor.id,
                fullname: advisor.fullname,
                email: advisor.email,
                avatar: advisor.avatar
            }]
        }));
    };

    const updateSubadvisors = (subadvisors) => {
        console.log("updateSubadvisors", subadvisors);
        setProjectDetails(prev => ({
            ...prev,
            subadvisors
        }));
    };

    const handleDelete = (id) => {
        console.log("handleDelete", id);
        setProjectDetails(prev => ({
            ...prev,
            advisors: prev.advisors.filter(advisorid => advisorid !== id),
            subadvisors: prev.subadvisors.filter(subadvisorid => subadvisorid !== id)
        }));
    };

    const setAbstract = (abstract) => {
        console.log("setAbstract", abstract);
        setProjectDetails(prev => ({
            ...prev,
            abstract
        }));
    };

    const loadChapterDetailsContent = (detailsid) => {
        if (!socket || !detailsid) return;
        console.log("Loading content for detailsid:", detailsid);
        socket.emit('getchapterdetailscontent', { detailsid: detailsid });

        console.log("🔄 Loading individual figures and tables for detailsid:", detailsid);
        socket.emit('getchapterdetailsfigures', { detailsid: detailsid });
        socket.emit('getchapterdetailstables', { detailsid: detailsid });
    };

    // Function to save chapter content
    const saveChapterContent = (detailsid, content) => {
        return new Promise((resolve, reject) => {
            if (!socket || !detailsid) {
                console.warn('Cannot save: no socket or detailsid');
                return reject(new Error('No socket or detailsid'));
            }

            console.log("Saving content for detailsid:", detailsid);

            // Debug: Check if suggestion marks are present in the content
            const hasSuggestions = content.includes('data-suggestion-id');
            const suggestionCount = (content.match(/data-suggestion-id/g) || []).length;
            console.log(`📝 Content has ${suggestionCount} suggestion mark(s):`, hasSuggestions);
            if (hasSuggestions) {
                // Log a preview of the first suggestion
                const preview = content.substring(content.indexOf('data-suggestion-id') - 50, content.indexOf('data-suggestion-id') + 200);
                console.log('Suggestion preview:', preview);
            }

            // Listen for save confirmation
            const handleSaveResult = (data) => {
                if (data.success) {
                    console.log('✅ Save confirmed by server');
                    resolve(data);
                } else {
                    console.error('❌ Save failed:', data.message);
                    reject(new Error(data.message));
                }
                socket.off('updatechaptercontentonlyresult', handleSaveResult);
            };

            socket.on('updatechaptercontentonlyresult', handleSaveResult);
            socket.emit('updatechaptercontentonly', { detailsid: detailsid, content: content });

            // Timeout after 5 seconds
            setTimeout(() => {
                socket.off('updatechaptercontentonlyresult', handleSaveResult);
                resolve({ success: true, message: 'Timeout but assuming success' });
            }, 5000);
        });
    };

    // Save content when component unmounts or user navigates away
    // MUST be after saveChapterContent is defined
    useEffect(() => {
        const handleBeforeUnload = (e) => {
            if (editorRef.current?.getHTML && selectedChapterDetails?.id) {
                const content = editorRef.current.getHTML();
                console.log('💾 Saving on page unload...');
                // Use synchronous save for beforeunload (browser may kill async operations)
                saveChapterContent(selectedChapterDetails.id, content).catch(err => {
                    console.error('Error saving on unload:', err);
                });
            }
        };

        window.addEventListener('beforeunload', handleBeforeUnload);

        return () => {
            // Save on cleanup
            if (editorRef.current?.getHTML && selectedChapterDetails?.id) {
                const content = editorRef.current.getHTML();
                console.log('💾 Saving on component unmount...');
                saveChapterContent(selectedChapterDetails.id, content).catch(err => {
                    console.error('Error saving on unmount:', err);
                });
            }
            window.removeEventListener('beforeunload', handleBeforeUnload);
        };
    }, [selectedChapterDetails?.id, editorRef]);

    // Handle leaving section when switching to another section
    useEffect(() => {
        const currentSectionId = selectedChapterDetails?.id;

        return () => {
            // Emit leave section when section changes or component unmounts
            if (socket && currentSectionId) {
                socket.emit('leaveSection', {
                    detailsid: currentSectionId,
                    userid: localStorage.getItem('userid'),
                    username: localStorage.getItem('username'),
                    projectId: projectId
                });
            }
        };
    }, [selectedChapterDetails?.id, socket, projectId]);

    // NEW: Save individual figure to database
    const saveChapterDetailsFigure = (detailsid, figure, position = 0, figureOrder = null) => {
        console.log("🔍 saveChapterDetailsFigure called:", {
            hasSocket: !!socket,
            detailsid,
            hasFigure: !!figure,
            figure
        });

        if (!socket || !detailsid || !figure) {
            console.error("❌ Cannot save figure - missing:", {
                socket: !!socket,
                detailsid,
                figure: !!figure
            });
            return;
        }

        const figureid = figure.figureid || figure.id; // Use figureid if available, otherwise id
        console.log("💾 Saving individual figure:", { detailsid, figureid, title: figure.title, figureOrder, position });
        socket.emit('savechapterdetailsfigure', {
            detailsid: detailsid,
            figureid: String(figureid),
            title: figure.title || '',
            src: figure.src || '',
            alt: figure.alt || '',
            width: figure.width || 'auto',
            height: figure.height || 'auto',
            position: position,
            figureOrder: figureOrder !== null ? figureOrder : position + 1,
            sectionId: figure.sectionId || detailsid,
            sectionTitle: figure.sectionTitle || ''
        });
    };

    // NEW: Save individual table to database
    const saveChapterDetailsTable = (detailsid, table, position = 0, tableOrder = null) => {
        if (!socket || !detailsid || !table) return;
        console.log("💾 Saving individual table:", { detailsid, tableid: table.id, title: table.title, tableOrder });
        socket.emit('savechapterdetailstable', {
            detailsid: detailsid,
            tableid: String(table.id),
            title: table.title || '',
            content: table.content || '',
            position: position,
            tableOrder: tableOrder !== null ? tableOrder : position + 1,
            sectionId: table.sectionId || detailsid,
            sectionTitle: table.sectionTitle || ''
        });
    };

    // NEW: Delete individual figure from database
    const deleteChapterDetailsFigure = (detailsid, figureid) => {
        if (!socket || !detailsid || !figureid) return;
        console.log("🗑️ Deleting individual figure:", { detailsid, figureid });
        socket.emit('deletechapterdetailsfigure', { detailsid: detailsid, figureid: String(figureid) });
    };

    // NEW: Delete individual table from database
    const deleteChapterDetailsTable = (detailsid, tableid) => {
        if (!socket || !detailsid || !tableid) return;
        console.log("🗑️ Deleting individual table:", { detailsid, tableid });
        socket.emit('deletechapterdetailstable', { detailsid: detailsid, tableid: String(tableid) });
    };

    // OLD: Keep for backward compatibility but will be replaced
    const saveChapterTables = (detailsid, tables) => {
        if (!socket || !detailsid) return;
        console.log("⚠️ OLD METHOD - Saving all tables:", detailsid, "Tables count:", tables?.length);

        // Save each table individually with position
        tables.forEach((table, index) => {
            saveChapterDetailsTable(detailsid, table, index);
        });
    };

    const saveChapterFigures = (detailsid, figures) => {
        if (!socket || !detailsid) return;
        console.log("⚠️ OLD METHOD - Saving all figures:", detailsid, "Figures count:", figures?.length);

        // Save each figure individually with position
        figures.forEach((figure, index) => {
            saveChapterDetailsFigure(detailsid, figure, index);
        });
    };

    const closeEditAbstract = () => {
        console.log("closeEditAbstract");
        setOpenEditAbstract(false);
    };



    const handleChapterChangeDialog = () => {
        setOpenEditChapterDetails({ open: false, type: 'edit' });
        setTitleTextChapterDetails('');
        setOpenChangeProject(true);
        // setSelectedChapter(chapterid);
        // const chapterId = event.target.value;
        // setProjectDetails(prev => ({
        //   ...prev,
        //   chapterid: chapterId
        // }));
    };

    const handleChapterChange = async (chapter) => {
        console.log("handleChapterChange", chapter);

        // ⚠️ CRITICAL: Save current section content before switching chapters
        if (editorRef.current?.getHTML && selectedChapterDetails?.id) {
            const currentContent = editorRef.current.getHTML();
            console.log('💾 Force saving current section before chapter change...');
            try {
                await saveChapterContent(selectedChapterDetails.id, currentContent);
                console.log('✅ Current section saved successfully');
            } catch (error) {
                console.error('❌ Error saving before chapter change:', error);
            }
        }

        setOpenChangeProject(false);
        setSelectedChapter(chapter);
        setIsLoading(true);
        setSelectedChapterDetails([]);
        socket.emit('joinChapter', { chapterid: chapter.id });
        socket.emit('getprojectchapterdetails', { chapterid: chapter.id });
    };

    const handleChapterDetailsTitleChange = async (chapterDetails) => {
        setOpenEditChapterDetails({ open: false, type: 'edit' });
        setTitleTextChapterDetails('');
        console.log("handleChapterDetailsTitleChange - chapterDetails:", chapterDetails);
        console.log("Content length:", chapterDetails?.content?.length);
        console.log("Content preview:", chapterDetails?.content?.substring(0, 100));

        // ⚠️ CRITICAL: Save current section content before switching
        // This ensures suggestion marks and all changes are saved to database
        if (editorRef.current?.getHTML && selectedChapterDetails?.id) {
            const currentContent = editorRef.current.getHTML();
            console.log('💾 Force saving current section before switch...');
            try {
                await saveChapterContent(selectedChapterDetails.id, currentContent);
                console.log('✅ Current section content saved successfully');

                // Also save tables and figures for current section
                console.log('💾 Force saving tables and figures before switch...');
                if (editorRef.current?.getGlobalTables && editorRef.current?.getGlobalFigures) {
                    const currentTables = editorRef.current.getGlobalTables();
                    const currentFigures = editorRef.current.getGlobalFigures();

                    if (currentTables && currentTables.length > 0) {
                        console.log('📋 Saving', currentTables.length, 'tables...');
                        saveChapterTables(selectedChapterDetails.id, currentTables);
                    }

                    if (currentFigures && currentFigures.length > 0) {
                        console.log('🖼️ Saving', currentFigures.length, 'figures...');
                        saveChapterFigures(selectedChapterDetails.id, currentFigures);
                    }

                    // Wait a bit to ensure database save completes
                    await new Promise(resolve => setTimeout(resolve, 300));
                    console.log('✅ Tables and figures saved successfully');
                }
            } catch (error) {
                console.error('❌ Error saving before section switch:', error);
            }
        }

        socket.emit('joinChapterTitle', { chapterid: chapterDetails.id });

        // Emit user joining section for multi-user editing
        socket.emit('joinSection', {
            detailsid: chapterDetails.id,
            userid: localStorage.getItem('userid'),
            username: localStorage.getItem('username'),
            projectId: projectId
        });

        setIsContentLoading(true);

        // Set initial chapter details without content (will be loaded from database)
        setSelectedChapterDetails({
            ...chapterDetails,
            content: '', // Will be loaded from database
            comment: '',
            footnote: '',
            reference: ''
        });

        // Wait for save to complete, then load new content
        // Small additional delay to ensure database transaction completes
        setTimeout(() => {
            // Load content from the new database table
            loadChapterDetailsContent(chapterDetails.id);
        }, 200);
    };

    const handleChapterTitleChanged = (chaptertitle, chapterid) => {
        setOpenEditChapterDetails({ open: false, type: 'edit' });
        setTitleTextChapterDetails('');
        console.log("handleChapterTitleChanged", chaptertitle);
        setOpenEditChapter(false);
        setSelectedChapter(prev => ({
            ...prev,
            title: chaptertitle
        }));

        // Convert chapterid to number for comparison
        const chapterIdNum = Number(chapterid);

        setProjectChapters(prev => prev.map(chapter => {
            if (chapter.id === chapterIdNum) {
                return {
                    ...chapter,
                    title: chaptertitle,
                    id: chapterIdNum,
                    projectid: chapter.projectid,
                    sort: chapter.sort,
                    date: chapter.date
                };
            }
            return chapter;
        }));

    };

    const handleChapterDetailsChanged = () => {
        console.log("kkk");

    }



    const addNewTitleDetails = () => {
        console.log("addNewTitleDetails");
        console.log("selectedChapter:", selectedChapter);
        console.log("selectedChapter.id:", selectedChapter?.id);
        console.log("socket:", !!socket);

        if (!socket) {
            console.error("No socket connection");
            return;
        }

        if (!selectedChapter?.id) {
            console.error("No selected chapter ID");
            return;
        }

        socket.emit('addprojectchapterdetails', {
            chapterid: selectedChapter.id,
            title: 'New Title',
            sort: projectChapterDetails.length + 1
        });
    }


    const handleDeleteChapterDetail = (detailid) => {
        if (!window.confirm('Are you sure you want to delete this title?')) return;
        // console.log("handleDeleteChapterDetail22222", detailid);
        // console.log("selectedChapterDetails222222", selectedChapterDetails.id);
        // console.log("selectedChapterDetails22222211111", projectChapterDetails);
        setIsLoading(true);
        if (detailid === selectedChapterDetails.id) {
            const nextChapterDetail = projectChapterDetails.find(detail => detail.id > selectedChapterDetails.id);
            const prevChapterDetail = projectChapterDetails.find(detail => detail.id < selectedChapterDetails.id);
            setSelectedChapterDetails(nextChapterDetail ? nextChapterDetail : prevChapterDetail);
            socket.emit('joinChapterTitle', { chapterid: nextChapterDetail ? nextChapterDetail.id : prevChapterDetail.id });
        }
        handleRefreshDataReload(detailid);


        if (!socket) return;
        socket.emit('deleteprojectchapterdetails', { detailid: detailid });
    }


    const handleUpdateProjectDetailTitle = () => {
        if (!socket) return;
        socket.emit('updateprojectchapterdetails', { chapterid: selectedChapter.id, detailid: selectedChapterDetails.id, title: titleTextChapterDetails });
        setSelectedChapterDetails(prev => ({
            ...prev,
            title: titleTextChapterDetails
        }));
        const chapterDetail = projectChapterDetails.find(detail => detail.id === selectedChapterDetails.id);
        if (chapterDetail) {
            setProjectChapterDetails(prev => prev.map(detail => {
                if (detail.id === chapterDetail.id) {
                    return {
                        ...detail,
                        title: titleTextChapterDetails
                    };
                }
                return detail;
            }));
        }

        setTitleTextChapterDetails('');
        setOpenEditChapterDetails({ open: false, type: 'edit' });
    }


    const handleRefreshDataReload = (dataid) => {
        console.log("handleRefreshDataReload11111", projectChapterDetails);
        // handleRefreshData();
        const updatedChapterDetails = projectChapterDetails.filter(detail => detail.id !== dataid);
        setProjectChapterDetails(updatedChapterDetails);
        console.log("handleRefreshDataReload22222", updatedChapterDetails);

        setIsLoading(false);
    }

    const handleImportComplete = () => {
        console.log('Import completed, refreshing chapter details...');
        if (!socket || !selectedChapter?.id) return;
        setIsLoading(true);
        socket.emit('getprojectchapterdetails', { chapterid: selectedChapter.id });
    };


    // Handle drag and drop reordering of sections
    const handleSectionDragEnd = (result) => {
        if (!result.destination) return;

        const items = Array.from(projectChapterDetails);
        const [reorderedItem] = items.splice(result.source.index, 1);
        items.splice(result.destination.index, 0, reorderedItem);

        // Update sort values
        const updatedItems = items.map((item, index) => ({
            ...item,
            sort: index + 1
        }));

        setProjectChapterDetails(updatedItems);

        // Send update to server
        if (socket) {
            socket.emit('reorderprojectchapterdetails', {
                chapterid: selectedChapter.id,
                sections: updatedItems.map(item => ({ id: item.id, sort: item.sort }))
            });
        }
    };


    // Function to add a new tag
    const addTag = (tag) => {
        console.log(tag);
        setProjectDetails(prev => ({
            ...prev,
            keywords: (prev.keywords ? prev.keywords + ',' : '') + tag
        }));

        if (!socket) return;
        socket.emit('updateprojectdetailskeywords', { projectid: projectId, keywords: projectDetails.keywords ? projectDetails.keywords + ',' + tag : tag });

    };

    // Function to remove a tag
    const removeTag = (tag) => {
        setProjectDetails(prev => {
            const tags = (prev.keywords || '').split(',').filter(t => t.trim() !== tag.trim());
            return {
                ...prev,
                keywords: tags.join(',')
            };
        });

        console.log(projectDetails.keywords);
        // setProjectDetails(prev => ({
        //   ...prev,
        //   keywords: (prev.keywords ? prev.keywords + ',' : '') + tag
        // }));

        if (!socket) return;
        const tags = (projectDetails.keywords || '').split(',').filter(t => t.trim() !== tag.trim());
        socket.emit('updateprojectdetailskeywords', { projectid: projectId, keywords: tags.join(',') });

    };

    // Helper function to count references for a section
    const getReferenceCount = (chapterDetail) => {
        try {
            // Check if this is a bibliography/references section
            const isBibSection = chapterDetail?.title?.toLowerCase().includes('bibliography') ||
                chapterDetail?.title?.toLowerCase().includes('references');

            if (isBibSection) {
                // Get global references from localStorage
                const stored = localStorage.getItem('global-references');
                if (stored) {
                    const refs = JSON.parse(stored);
                    return refs.length || 0;
                }
            }
            return 0;
        } catch (error) {
            console.warn('Error counting references:', error);
            return 0;
        }
    };

    // ============================================
    // SUGGESTION SYSTEM HANDLERS (from default.jsx)
    // ============================================

    // Handle suggestion clicks
    const handleSuggestionClick = useCallback((suggestionData) => {
        console.log('Suggestion clicked:', suggestionData);
        setSelectedSuggestion(suggestionData);
        setSuggestionManagerOpen(true);
    }, []);

    // Accept suggestion
    const handleAcceptSuggestion = useCallback(async (suggestionId) => {
        try {
            console.log('Accepting suggestion:', suggestionId);

            if (editorRef.current?.acceptSuggestion) {
                await editorRef.current.acceptSuggestion(suggestionId);
                setNotification({ open: true, message: 'Suggestion accepted', type: 'success' });

                // Trigger save to persist the acceptance
                if (editorRef.current?.getHTML && selectedChapterDetails?.id) {
                    const content = editorRef.current.getHTML();
                    saveChapterContent(selectedChapterDetails.id, content);
                    console.log('✅ Accepted suggestion saved to database');
                }
            }

            setSuggestionDialogOpen(false);
            setCurrentSuggestion(null);
        } catch (error) {
            console.error('Error accepting suggestion:', error);
            setNotification({ open: true, message: 'Error accepting suggestion', type: 'error' });
        }
    }, [setNotification, selectedChapterDetails, saveChapterContent]);

    // Reject suggestion
    const handleRejectSuggestion = useCallback(async (suggestionId) => {
        try {
            console.log('Rejecting suggestion:', suggestionId);

            // Get the suggestion level from selectedSuggestion
            const level = selectedSuggestion?.level || 1;
            console.log('Suggestion level:', level);

            if (level === 1) {
                // Level 1 (High Priority): Delete immediately
                console.log('Level 1 - Deleting suggestion immediately');
                if (editorRef.current?.removeSuggestion) {
                    await editorRef.current.removeSuggestion(suggestionId);
                    setNotification({ open: true, message: 'Suggestion deleted', type: 'success' });
                }
            } else {
                // Level 2 (Medium Priority): Mark as rejected, wait for adviser decision
                console.log('Level 2 - Marking as rejected, waiting for adviser');
                if (editorRef.current?.rejectSuggestion) {
                    await editorRef.current.rejectSuggestion(suggestionId);
                    setNotification({ open: true, message: 'Suggestion rejected - Waiting for adviser review', type: 'info' });
                }
            }

            // Trigger save to persist the changes
            if (editorRef.current?.getHTML && selectedChapterDetails?.id) {
                const content = editorRef.current.getHTML();
                await saveChapterContent(selectedChapterDetails.id, content);
                console.log('✅ Suggestion changes saved to database');
            }

            setSuggestionDialogOpen(false);
            setCurrentSuggestion(null);
            setSuggestionManagerOpen(false);
            setSelectedSuggestion(null);
        } catch (error) {
            console.error('Error rejecting suggestion:', error);
            setNotification({ open: true, message: 'Error rejecting suggestion', type: 'error' });
        }
    }, [setNotification, selectedChapterDetails, saveChapterContent, selectedSuggestion]);

    // Adviser: confirm rejection (delete suggestion text permanently)
    const handleAdviserConfirmRejection = useCallback(async (suggestionId) => {
        try {
            console.log('Adviser confirming rejection - deleting text:', suggestionId);

            if (editorRef.current?.removeSuggestion) {
                await editorRef.current.removeSuggestion(suggestionId);
                setNotification({ open: true, message: 'Suggestion deleted permanently', type: 'success' });

                // Trigger save to persist the removal
                if (editorRef.current?.getHTML && selectedChapterDetails?.id) {
                    const content = editorRef.current.getHTML();
                    await saveChapterContent(selectedChapterDetails.id, content);
                    console.log('✅ Removed suggestion saved to database');
                }
            }

            // Close dialogs
            setSuggestionDialogOpen(false);
            setCurrentSuggestion(null);
            setSuggestionManagerOpen(false);
            setSelectedSuggestion(null);
        } catch (error) {
            console.error('Error removing suggestion:', error);
            setNotification({ open: true, message: 'Error removing suggestion', type: 'error' });
        }
    }, [setNotification, selectedChapterDetails, saveChapterContent]);

    // Adviser: accept a suggestion that was previously rejected (override)
    const handleAdviserOverrideAccept = useCallback(async (suggestionId) => {
        try {
            console.log('Adviser overriding rejection - accepting suggestion:', suggestionId);

            if (editorRef.current?.acceptSuggestion) {
                await editorRef.current.acceptSuggestion(suggestionId);
                setNotification({ open: true, message: 'Suggestion accepted (rejection overridden)', type: 'success' });

                // Trigger save to persist the override
                if (editorRef.current?.getHTML && selectedChapterDetails?.id) {
                    const content = editorRef.current.getHTML();
                    await saveChapterContent(selectedChapterDetails.id, content);
                    console.log('✅ Override accepted suggestion saved to database');
                }
            }

            // Close dialogs
            setSuggestionDialogOpen(false);
            setCurrentSuggestion(null);
            setSuggestionManagerOpen(false);
            setSelectedSuggestion(null);
        } catch (error) {
            console.error('Error overriding rejection:', error);
            setNotification({ open: true, message: 'Error overriding rejection', type: 'error' });
        }
    }, [setNotification, selectedChapterDetails, saveChapterContent]);

    // Adviser: update suggestion review level (1, 2, or 3)
    const handleUpdateSuggestionLevel = useCallback(async (suggestionId, level) => {
        try {
            console.log('Updating suggestion level:', suggestionId, level);

            if (editorRef.current?.updateSuggestionLevel) {
                await editorRef.current.updateSuggestionLevel(suggestionId, level);
                setNotification({ open: true, message: `Level set to ${level}`, type: 'success' });

                // Update the selectedSuggestion state so dialog shows correct level
                setSelectedSuggestion(prev => prev ? { ...prev, level } : null);

                // Trigger save to persist the level change
                if (editorRef.current?.getHTML && selectedChapterDetails?.id) {
                    const content = editorRef.current.getHTML();
                    await saveChapterContent(selectedChapterDetails.id, content);
                    console.log('✅ Suggestion level saved to database');
                }
            }
        } catch (error) {
            console.error('Error updating suggestion level:', error);
            setNotification({ open: true, message: 'Error updating level', type: 'error' });
        }
    }, [setNotification, selectedChapterDetails, saveChapterContent]);

    // Toggle suggestion mode for advisers (only advisers can toggle)
    // When ON: everything typed becomes a red suggestion mark
    // When OFF: normal typing (no suggestion marks)
    // NOTE: role stays 'adviser' - only the mode changes
    const toggleSuggestionMode = useCallback(() => {
        const newMode = !suggestionModeEnabled;
        setSuggestionModeEnabled(newMode);

        // Enable/disable adviser mode in editor
        if (editorRef.current?.setAdviserMode) {
            editorRef.current.setAdviserMode(newMode);
            console.log(`${newMode ? '✅ Suggestion mode ON' : '❌ Suggestion mode OFF'}`);
        }

        setNotification({
            open: true,
            message: newMode
                ? '✍️ Suggestion Mode ON - Your text will appear as suggestions (red marks)'
                : '📝 Normal Mode - Your text will not be marked as suggestions',
            type: 'info'
        });
    }, [role, setNotification]);

    // Check if user can use adviser mode (only role 2 - adviser)
    const canUseAdviserMode = userrole === '2';

    if (accesstoseeproject === false || !projectDetails) {
        return <div>Cannot view this project</div>;
    }
    else {
        return (
            <div className="">
                <ChangeChapter permissionLevel={permissionLevel} open={openChangeProject} setOpen={setOpenChangeProject} projectid={projectId} projectChapters={projectChapters} handleChapterChange={handleChapterChange} handleRefreshData={handleRefreshData} handleRefreshDataOnAdd={handleRefreshDataOnAdd} />
                <AddAdvisorAndSubAdvisor projecttype={projectDetails?.projecttype} subprojecttype={projectDetails?.subprojecttype} foundAdvisors={projectDetails?.advisors} foundSubadvisors={projectDetails?.subadvisors} updatedAdvisor={updateAdvisors} updatedSubadvisors={updateSubadvisors} projectid={projectId} open={noAdvisorFound} setOpen={setNoAdvisorFound} />
                <AddProjectAbstract open={openEditAbstract} setOpen={setOpenEditAbstract} closeEditAbstract={closeEditAbstract} projectid={projectId} abstract={projectDetails?.abstract} setAbstract={setAbstract} />
                <AddProjectChapter userrole={userrole} open={openEditChapter} setOpen={setOpenEditChapter} type={"edit"} sort={projectChapters.length} projectid={projectId} chapterid={selectedChapter.id} chapter={selectedChapter} chapterDetails={selectedChapterDetails} handleChapterTitleChanged={handleChapterTitleChanged} />
                {/* <AddProjectChapterDetails open={openEditChapterDetails.open} setOpen={setOpenEditChapterDetails} type={openEditChapterDetails.type} sort={projectChapterDetails.length} projectid={projectId} chapterid={selectedChapter.id} chapter={selectedChapter} chapterDetails={selectedChapterDetails} handleChapterDetailsChanged={handleChapterDetailsChanged} /> */}
                <div className="mt-10 mb-5">
                    <h1 className="text-2xl font-bold text-left">{projectDetails?.subjecttitle || 'Project'}</h1>
                    <div className="flex items-center justify-between my-5">
                        {projectDetails?.abstract ? (
                            <h2 className="text-l text-left">
                                {projectDetails?.abstract && projectDetails?.abstract.length > 260 ? (
                                    <span>
                                        {openAbstract ? projectDetails?.abstract : projectDetails?.abstract.slice(0, 260)}
                                        <span className="text-green-700 text-sm font-bold cursor-pointer" onClick={() => setOpenAbstract(!openAbstract)}>
                                            {openAbstract ? ' Read Less' : '... Read More'}
                                        </span>
                                    </span>
                                ) : (
                                    projectDetails?.abstract || ''
                                )}
                                <br />
                                {(permissionLevel === '1' || permissionLevel === '2' || permissionLevel === '3') && (
                                    <button type="button" onClick={() => setOpenEditAbstract(true)} className="text-xs text-left my-2 bg-green-700 rounded-md p-2 text-white cursor-pointer hover:bg-green-800 hover:shadow-lg">Edit Abstract</button>
                                )}
                            </h2>
                        ) : (
                            <div>
                                {(permissionLevel === '1' || permissionLevel === '2' || permissionLevel === '3') && (
                                    <button type="button" onClick={() => setOpenEditAbstract(true)} className="text-xs text-left my-0 bg-green-700 rounded-md p-2 text-white cursor-pointer hover:bg-green-800 hover:shadow-lg">Add Abstract</button>
                                )}
                            </div>
                        )}
                    </div>
                </div>
                <div className="bg-white rounded-lg">
                    {/* Top Action Buttons */}
                    <div className="flex items-center justify-end gap-3 mb-3">
                        {/* Global Comments Toggle Button */}
                        <button
                            type="button"
                            onClick={() => globalCommentsPanelRef.current?.toggleVisibility()}
                            className="cursor-pointer bg-orange-500 hover:bg-orange-600 text-white rounded-md px-4 py-2 text-sm font-medium flex items-center gap-2 shadow-md transition-all"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z" />
                            </svg>
                            Global Comments
                        </button>

                        {/* Adviser Mode Toggle Button - Only visible for advisers (roles 1 & 2) */}
                        {canUseAdviserMode && (
                            <button
                                type="button"
                                onClick={toggleSuggestionMode}
                                className={`cursor-pointer rounded-md px-4 py-2 text-sm font-medium flex items-center gap-2 shadow-md transition-all ${suggestionModeEnabled
                                    ? 'bg-red-600 hover:bg-red-700 text-white'
                                    : 'bg-green-600 hover:bg-green-700 text-white'
                                    }`}
                                title={suggestionModeEnabled ? 'All text you type will be marked as suggestions. Click to disable.' : 'Click to enable suggestion mode - your text will appear as suggestions for students.'}
                            >
                                {suggestionModeEnabled ? (
                                    <>
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                        </svg>
                                        ✍️ Suggestion Mode ON
                                    </>
                                ) : (
                                    <>
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                        </svg>
                                        � Normal Mode
                                    </>
                                )}
                            </button>
                        )}
                    </div>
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

                        <div className="flex flex-col w-3/4 items-center justify-between">
                            {projectDetails && projectDetails.subprojecttype === '2' && projectChapters && projectChapters.length > 1 && (
                                <div className="relative bg-white rounded-md p-2 mb-2 cursor-pointer hover:bg-gray-50 w-full">
                                    <div className="absolute top-0 right-0">
                                        {(permissionLevel === '1' || permissionLevel === '2' || permissionLevel === '3') && (
                                            <button type="button" onClick={() => { console.log('setOpenEditChapter', selectedChapter); setOpenEditChapter(true) }} className="cursor-pointer bg-gray-50 rounded-full p-2 hover:bg-green-100">
                                                <PencilIcon className="size-4 text-green-700" />
                                            </button>
                                        )}
                                    </div>
                                    <div onClick={handleChapterChangeDialog} className="w-full flex flex-col items-start text-start">
                                        <span className="text-sm text-green-700 font-bold">Chapter {projectChapters?.findIndex(chapter => chapter.id === selectedChapter?.id) + 1}</span>
                                        <span className="text-sm">{selectedChapter?.title || ''}</span>
                                    </div>
                                </div>
                            )}
                            <div className="flex gap-2 items-center justify-between bg-white w-full">
                                {projectDetails && projectChapterDetails && projectChapterDetails.length > 1 && (
                                    <DragDropContext onDragEnd={handleSectionDragEnd}>
                                        <Droppable droppableId="sections" direction="horizontal">
                                            {(provided) => (
                                                <div
                                                    className="flex flex-wrap w-full gap-2 max-w-full"
                                                    {...provided.droppableProps}
                                                    ref={provided.innerRef}
                                                >
                                                    {projectChapterDetails.map((chapterDetailsNew, index) => (
                                                        <Draggable
                                                            key={chapterDetailsNew.id.toString()}
                                                            draggableId={chapterDetailsNew.id.toString()}
                                                            index={index}
                                                        >
                                                            {(provided, snapshot) => (
                                                                <div
                                                                    ref={provided.innerRef}
                                                                    {...provided.draggableProps}
                                                                    className={`relative cursor-pointer ${chapterDetailsNew.status === '0' && 'bg-blue-900'} ${chapterDetailsNew.status === '1' && 'bg-gray-500'} ${chapterDetailsNew.status === '2' && 'bg-green-700'} ${chapterDetailsNew.status === '3' && 'bg-red-500'} rounded-md p-2 text-white py-3 text-xs ${chapterDetailsNew.id === selectedChapterDetails.id ? 'shadow-lg ring-2 ring-white' : ''} ${snapshot.isDragging ? 'opacity-50 shadow-2xl' : ''} group min-w-[140px] max-w-[220px]`}
                                                                    onClick={() => {
                                                                        if (!snapshot.isDragging) {
                                                                            handleChapterDetailsTitleChange(chapterDetailsNew);
                                                                        }
                                                                    }}
                                                                >
                                                                    {/* Drag handle - only this part is draggable */}
                                                                    <div
                                                                        {...provided.dragHandleProps}
                                                                        className="absolute left-1 top-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200 cursor-grab active:cursor-grabbing"
                                                                        onClick={(e) => e.stopPropagation()}
                                                                    >
                                                                        <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                                                                            <path d="M7 2a2 2 0 1 0 .001 4.001A2 2 0 0 0 7 2zm0 6a2 2 0 1 0 .001 4.001A2 2 0 0 0 7 8zm0 6a2 2 0 1 0 .001 4.001A2 2 0 0 0 7 14zm6-8a2 2 0 1 0-.001-4.001A2 2 0 0 0 13 6zm0 2a2 2 0 1 0 .001 4.001A2 2 0 0 0 13 8zm0 6a2 2 0 1 0 .001 4.001A2 2 0 0 0 13 14z"></path>
                                                                        </svg>
                                                                    </div>

                                                                    <div className="flex items-center justify-between w-full">
                                                                        <span className="flex-1 pr-1 break-words overflow-wrap-anywhere min-w-0">{chapterDetailsNew.title}</span>
                                                                        {getReferenceCount(chapterDetailsNew) > 0 && (
                                                                            <Badge
                                                                                badgeContent={getReferenceCount(chapterDetailsNew)}
                                                                                color="error"
                                                                                sx={{
                                                                                    '& .MuiBadge-badge': {
                                                                                        fontSize: '0.65rem',
                                                                                        height: '16px',
                                                                                        minWidth: '16px',
                                                                                        padding: '0 4px',
                                                                                        backgroundColor: '#ef4444',
                                                                                        color: 'white',
                                                                                        fontWeight: 'bold',
                                                                                        transform: 'translate(-8px, -8px)'
                                                                                    }
                                                                                }}
                                                                            >
                                                                                <span className="w-0"></span>
                                                                            </Badge>
                                                                        )}
                                                                    </div>
                                                                    {(permissionLevel === '1' || permissionLevel === '2' || permissionLevel === '3') && (
                                                                        <span onClick={(e) => {
                                                                            e.stopPropagation();
                                                                            e.preventDefault();
                                                                            handleDeleteChapterDetail(chapterDetailsNew.id);
                                                                        }} className="absolute right-1 top-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-10 cursor-pointer">
                                                                            <TrashIcon className="size-4 text-white" />
                                                                        </span>
                                                                    )}
                                                                </div>
                                                            )}
                                                        </Draggable>
                                                    ))}
                                                    {(permissionLevel === '1' || permissionLevel === '2' || permissionLevel === '3') && (
                                                        <button
                                                            key={1000}
                                                            type="button"
                                                            className="cursor-pointer flex items-center justify-center border-2 border-blue-900 size-12 rounded-md text-white text-xs hover:shadow-md"
                                                            onClick={() => addNewTitleDetails()}
                                                        >
                                                            <PlusIcon className="size-6 text-blue-900" />
                                                        </button>
                                                    )}
                                                    {provided.placeholder}
                                                </div>
                                            )}
                                        </Droppable>
                                    </DragDropContext>
                                )}
                            </div>
                        </div>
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
                    <div ref={sidebarTargetRef} className="flex items-start my-5 bg-gray-50 justify-center">
                        {/* Left Sidebar - Fixed on scroll */}
                        <div className={`shadow-md bg-gray-100 transition-all duration-500 ease-in-out overflow-y-auto ${isSidebarOnTop
                            ? openLeft
                                ? 'fixed top-17 w-[250px] p-2 translate-x-0 opacity-100 z-30'
                                : 'w-[0%] translate-x-0 opacity-0'
                            : openLeft
                                ? 'w-[20%] p-2 mr-3 translate-x-0 opacity-100'
                                : 'w-[0%] mr-0 translate-x-0 opacity-0'
                            }`}
                            style={{
                                maxHeight: 'calc(100vh - 120px)',
                                ...(isSidebarOnTop && openLeft ? { left: 'calc(50% - 425px - 250px - 50px)' } : {})
                            }}>
                            <div className="flex w-full justify-center items-center space-x-2 py-2">
                                {!openEditChapterDetails.open ? (
                                    <div className="flex w-full justify-center items-center space-x-2 py-2">
                                        <div>
                                            {projectChapterDetails && projectChapterDetails.length > 1 && (
                                                <span className="text-green-700 font-bold">{selectedChapterDetails.title}</span>
                                            )}
                                        </div>
                                        <div className="flex gap-2">
                                            {(permissionLevel === '1' || permissionLevel === '2' || permissionLevel === '3') && (
                                                <PencilIcon className="text-blue-700 size-4 cursor-pointer" onClick={(e) => {
                                                    e.stopPropagation();
                                                    console.log('handleEditChapter', selectedChapterDetails);
                                                    // handleEditChapter(selectedChapterDetails);
                                                    setTitleTextChapterDetails(selectedChapterDetails.title);
                                                    setOpenEditChapterDetails({ open: true, type: 'edit' })
                                                }} />
                                            )}
                                        </div>
                                    </div>
                                ) : (
                                    <div>
                                        <input className="border-2 border-green-700 rounded-md p-2" type="text" value={titleTextChapterDetails} onChange={(e) => setTitleTextChapterDetails(e.target.value)} />
                                        <div className="flex justify-between gap-2 w-full my-2">
                                            <button type="button" onClick={() => { setTitleTextChapterDetails(''); setOpenEditChapterDetails({ open: false, type: 'edit' }) }} className="cursor-pointer bg-white border-2 border-green-700 rounded-md p-2 text-sm text-gray-900">Cancel</button>
                                            <button type="button" onClick={() => handleUpdateProjectDetailTitle()} className="cursor-pointer bg-green-700 rounded-md p-2 px-4 text-sm text-white">Save</button>
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="flex w-full justify-start items-start py-2 px-2">
                                <TableOfContents editorContent={selectedChapterDetails?.content || ''} />
                            </div>

                            {/* Section Tables Display in Sidebar (except Bibliography/References) */}
                            {selectedChapterDetails && (() => {
                                try {
                                    const isBibSection = selectedChapterDetails?.title?.toLowerCase().includes('bibliography') ||
                                        selectedChapterDetails?.title?.toLowerCase().includes('references');

                                    if (!isBibSection && sidebarTables.length > 0) {
                                        const sectionTables = sidebarTables.filter(table => table.sectionId === selectedChapterDetails.id);

                                        if (sectionTables.length > 0) {
                                            return (
                                                <div className="flex flex-col w-full justify-start items-start mt-4 px-2">
                                                    <label className="text-sm text-orange-700 font-bold mb-2">Tables ({sectionTables.length})</label>
                                                    <div className="flex flex-col gap-2 w-full">
                                                        {sectionTables.map((table, index) => (
                                                            <div key={table.id || index} className="bg-white p-2 rounded-md border border-orange-200 shadow-sm text-xs relative group">
                                                                <div className="pr-12">
                                                                    Table {table.tableOrder || index + 1}: {table.title || 'Add caption'}
                                                                </div>
                                                                {(permissionLevel === '1' || permissionLevel === '2' || permissionLevel === '3') && (
                                                                    <div className="absolute right-1 top-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex gap-1">
                                                                        <span className="text-blue-600 cursor-pointer hover:text-blue-800" onClick={() => window.dispatchEvent(new CustomEvent('edit-table-caption', { detail: { tableId: table.id } }))}>✏️</span>
                                                                        <span className="text-red-600 cursor-pointer hover:text-red-800" onClick={() => {
                                                                            if (window.confirm(`Are you sure you want to delete Table ${table.tableOrder || index + 1}?`)) {
                                                                                window.dispatchEvent(new CustomEvent('delete-table-caption', { detail: { tableId: table.id } }));
                                                                            }
                                                                        }}>🗑️</span>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            );
                                        }
                                    }
                                } catch (error) {
                                    console.error('Error loading tables:', error);
                                }
                                return null;
                            })()}

                            {/* Section Figures Display in Sidebar (except Bibliography/References/Appendix) */}
                            {selectedChapterDetails && (() => {
                                try {
                                    const isBibSection = selectedChapterDetails?.title?.toLowerCase().includes('bibliography') ||
                                        selectedChapterDetails?.title?.toLowerCase().includes('references');
                                    const isAppendixSection = selectedChapterDetails?.title?.toLowerCase().includes('appendix');

                                    if (!isBibSection && !isAppendixSection && sidebarFigures.length > 0) {
                                        const sectionFigures = sidebarFigures.filter(figure => figure.sectionId === selectedChapterDetails.id);
                                        console.log("🔍 Sidebar filtering - Current section ID:", selectedChapterDetails.id);
                                        console.log("🔍 All figures:", sidebarFigures);
                                        console.log("🔍 Section figures:", sectionFigures);

                                        if (sectionFigures.length > 0) {
                                            return (
                                                <div className="flex flex-col w-full justify-start items-start mt-4 px-2">
                                                    <label className="text-sm text-green-700 font-bold mb-2">Figures ({sectionFigures.length})</label>
                                                    <div className="flex flex-col gap-2 w-full">
                                                        {sectionFigures.map((figure, index) => (
                                                            <div key={figure.id || index} className="bg-white p-2 rounded-md border border-green-200 shadow-sm text-xs relative group">
                                                                <div className="pr-12">
                                                                    Figure {figure.figureOrder || index + 1}: {figure.title || 'Add caption'}
                                                                </div>
                                                                {(permissionLevel === '1' || permissionLevel === '2' || permissionLevel === '3') && (
                                                                    <div className="absolute right-1 top-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex gap-1">
                                                                        <span className="text-blue-600 cursor-pointer hover:text-blue-800" onClick={() => window.dispatchEvent(new CustomEvent('edit-figure-caption', { detail: { figureId: figure.id } }))}>✏️</span>
                                                                        <span className="text-red-600 cursor-pointer hover:text-red-800" onClick={() => {
                                                                            if (window.confirm(`Are you sure you want to delete Figure ${figure.figureOrder || index + 1}?`)) {
                                                                                window.dispatchEvent(new CustomEvent('delete-figure-caption', { detail: { figureId: figure.id } }));
                                                                            }
                                                                        }}>🗑️</span>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            );
                                        }
                                    }
                                } catch (error) {
                                    console.error('Error loading figures:', error);
                                }
                                return null;
                            })()}
                        </div>
                        <div style={{ padding: '0in' }} className={`p-1 h-full relative bg-gray-50 transition-all duration-500 ease-in-out ${openRight ? 'w-[70%] ' : 'w-[100%]'}`}>
                            {/* Sticky Section Header - shows above toolbar on scroll */}
                            {selectedChapterDetails && sectionHeaderOnTop && (
                                <div className="fixed top-0 z-20 bg-white border-b border-gray-200 shadow-md transition-all duration-300"
                                    style={{
                                        width: openRight ? '70%' : '100%',
                                        left: openLeft ? (openRight ? '30%' : '25%') : '0%'
                                    }}>
                                    <div className="px-4 py-2">
                                        {sectionHeaderVisible ? (
                                            <div className="flex flex-col gap-2">
                                                {/* Current Chapter Info */}
                                                <div className="flex items-center justify-between">
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-sm font-semibold text-green-700">
                                                            Chapter {projectChapters?.findIndex(chapter => chapter.id === selectedChapter?.id) + 1}
                                                        </span>
                                                        <span className="text-gray-400">•</span>
                                                        <h2 className="text-lg font-semibold text-gray-800">
                                                            {selectedChapter?.title}
                                                        </h2>
                                                    </div>
                                                    <button
                                                        onClick={() => setSectionHeaderVisible(!sectionHeaderVisible)}
                                                        className="p-2 rounded-full hover:bg-gray-100 transition-colors"
                                                        title="Hide Sections"
                                                    >
                                                        <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.878 9.878L8.464 8.464m1.414 1.414L18.172 18.172M9.878 9.878L12 12"></path>
                                                        </svg>
                                                    </button>
                                                </div>

                                                {/* All Sections List */}
                                                <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto">
                                                    {projectChapterDetails
                                                        ?.filter(detail => detail.chapter_id === selectedChapter?.id)
                                                        ?.map((detail, index) => (
                                                            <button
                                                                key={detail.id}
                                                                onClick={() => handleChapterDetailsTitleChange(detail)}
                                                                className={`px-3 py-1 text-xs rounded-full border transition-all duration-200 ${selectedChapterDetails?.id === detail.id
                                                                        ? 'bg-green-100 border-green-300 text-green-800 font-semibold'
                                                                        : 'bg-gray-100 border-gray-300 text-gray-700 hover:bg-gray-200'
                                                                    }`}
                                                                title={`Section ${index + 1}: ${detail.title}`}
                                                            >
                                                                {detail.title.length > 15 ? `${detail.title.substring(0, 15)}...` : detail.title}
                                                            </button>
                                                        ))
                                                    }
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-2">
                                                    <span className="text-sm font-semibold text-green-700">
                                                        Section {projectChapterDetails?.filter(detail => detail.chapter_id === selectedChapter?.id)?.findIndex(detail => detail.id === selectedChapterDetails?.id) + 1}:
                                                    </span>
                                                    <h3 className="text-sm font-semibold text-gray-800">
                                                        {selectedChapterDetails?.title}
                                                    </h3>
                                                </div>
                                                <button
                                                    onClick={() => setSectionHeaderVisible(!sectionHeaderVisible)}
                                                    className="p-2 rounded-full hover:bg-gray-100 transition-colors"
                                                    title="Show All Sections"
                                                >
                                                    <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path>
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.543 7-1.275 4.057-5.065 7-9.543 7-4.477 0-8.268-2.943-9.542-7z"></path>
                                                    </svg>
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}

                            {selectedChapterDetails && !isContentLoading ? (
                                <div className={`${sectionHeaderOnTop ? 'pt-16' : 'pt-0'} transition-all duration-300`}>
                                    <TiptapEditor
                                        permissionLevel={permissionLevel}
                                        openLeft={openLeft}
                                        openRight={openRight}
                                        projectId={projectId}
                                        selectedChapterDetailsFinal={selectedChapterDetails}
                                        isBibliography={selectedChapterDetails?.title?.toLowerCase().includes('bibliography') || selectedChapterDetails?.title?.toLowerCase().includes('references')}
                                        onContentSave={saveChapterContent}
                                        onTablesSave={saveChapterTables}
                                        onFiguresSave={saveChapterFigures}
                                        onSaveFigure={saveChapterDetailsFigure}
                                        onSaveTable={saveChapterDetailsTable}
                                        onDeleteFigure={deleteChapterDetailsFigure}
                                        onDeleteTable={deleteChapterDetailsTable}
                                        editorRef={editorRef}
                                        role={role}
                                        onSuggestionClick={handleSuggestionClick}
                                        activeUsers={activeUsers}
                                        otherUsersTyping={otherUsersTyping}
                                    />
                                </div>
                            ) : (
                                <div className="flex items-center justify-center h-full pt-5">
                                    <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-green-700"></div>
                                </div>
                            )}
                        </div>
                        {/* Right Sidebar - Fixed on scroll */}
                        <div className={`rounded-md shadow-md flex flex-col justify-start gap-2 items-start bg-green-50 transition-all duration-500 ease-in-out overflow-y-auto overflow-x-hidden ${isSidebarOnTop
                            ? openRight
                                ? 'fixed top-17 w-[320px] p-2 translate-x-0 opacity-100 z-30'
                                : 'w-[0%] translate-x-0 opacity-0'
                            : openRight
                                ? 'w-[30%] p-2 ml-3 translate-x-0 opacity-100'
                                : 'w-[0%] ml-0 translate-x-0 opacity-0'
                            }`}
                            style={{
                                maxHeight: 'calc(100vh - 120px)',
                                ...(isSidebarOnTop && openRight ? { left: 'calc(50% + 425px - 20px)' } : {})
                            }}>
                            <ImportExportProject
                                projectId={projectId}
                                chapterId={selectedChapter?.id}
                                projectChapterDetails={projectChapterDetails}
                                onImportComplete={handleImportComplete}
                            />
                            <div className="flex flex-col w-full justify-start items-start" >
                                <span className="text-sm text-green-700 font-bold">Status</span>
                                <span className="text-sm text-green-700">{projectDetails?.progressstatus || 'Not Started'}</span>
                            </div>
                            <div className="flex flex-col w-full justify-start items-start" >
                                <span className="text-sm text-green-700 font-bold">Progress</span>
                                <div className="flex w-full items-center space-x-1 mt-1">
                                    <Progress value={projectDetails?.progressvalue || 'N/A'} color="darkgreen" width="w-full border-1 border-green-500" />
                                    <div className="text-xs font-bold text-green-900 dark:text-white">{projectDetails?.progressvalue}%</div>
                                </div>
                            </div>
                            <div className="flex flex-col w-full justify-start items-start" >
                                <div className="flex flex-col w-full justify-start items-start mt-2">
                                    <label htmlFor="enrolldate" className="text-sm text-green-700 font-bold">Enrollment Date</label>

                                    <Tooltip
                                        content="Insert your official institutional enrollment date."
                                        placement="top"
                                        extra="text-green-700"
                                        trigger={<div>
                                            <DatePicker
                                                disabled={permissionLevel !== '1'}
                                                selected={projectDetails?.enrolldate ? moment(projectDetails?.enrolldate, 'YYYYMMDDHHmmss').format('MM-DD-YYYY') : null}
                                                onChange={(date) => updateProjectEnrollmentDate({ enrolldate: moment(date).format('YYYYMMDDHHmmss') })}
                                                dateFormat="dd-MM-yyyy"
                                                className="border border-green-700 rounded-md p-1 w-full text-green-700 text-sm"
                                            />
                                        </div>
                                        }
                                    >
                                    </Tooltip>



                                </div>
                            </div>
                            <div className="flex flex-col w-full justify-start items-start" >
                                <div className="flex flex-col w-full justify-start items-start mt-2">
                                    <label htmlFor="deliverydate" className="text-sm text-green-700 font-bold">Expected Delivery Date</label>
                                    <DatePicker
                                        disabled={permissionLevel !== '1' && permissionLevel !== '2'}
                                        selected={projectDetails?.deliverydate ? moment(projectDetails?.deliverydate, 'YYYYMMDDHHmmss').format('MM-DD-YYYY') : null}
                                        onChange={(date) => updateProjectDeliveryDate({ deliverydate: moment(date).format('YYYYMMDDHHmmss') })}
                                        dateFormat="dd-MM-yyyy"
                                        className="border border-green-700 rounded-md p-1 w-full text-green-700 text-sm"
                                    />
                                </div>
                            </div>


                            <div className="flex flex-col w-full justify-start items-start" >
                                <div className="flex flex-col w-full justify-start items-start mt-2">
                                    <label htmlFor="deliverydate" className="text-sm text-green-700 font-bold">Advisor</label>
                                    {projectDetails?.advisors && projectDetails?.advisors.length > 0 ? (
                                        projectDetails?.advisors.map((advisor, index) => (
                                            <div key={index} className="flex items-start justify-center gap-2 mt-2">
                                                <img src={advisor?.avatar ? advisor.avatar : avatarholder} alt={advisor?.fullname} className="w-6 h-6 rounded-full" />
                                                <span className="text-green-700 text-sm">{advisor?.fullname}</span>
                                            </div>
                                        ))
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={() => setNoAdvisorFound(true)}
                                            className="bg-green-700 text-white text-sm px-2 py-1 rounded-md cursor-pointer"
                                        >
                                            Assign Advisor
                                        </button>
                                    )
                                    }
                                </div>
                            </div>

                            <div className="flex flex-col w-full justify-start items-start" >
                                <div className="flex flex-col w-full justify-start items-start mt-2">
                                    <label htmlFor="deliverydate" className="text-sm text-green-700 font-bold">Sub-Advisor</label>
                                    {projectDetails?.subadvisors && projectDetails?.subadvisors.length > 0 ? (
                                        projectDetails?.subadvisors.map((advisor, index) => (
                                            <div key={index} className="flex items-start justify-center gap-2 mt-2">
                                                <img src={advisor?.avatar ? advisor.avatar : avatarholder} alt={advisor?.fullname} className="w-6 h-6 rounded-full" />
                                                <span className="text-green-700 text-sm">{advisor?.fullname}</span>
                                            </div>
                                        ))
                                    ) : (
                                        <div>
                                            {(permissionLevel === '1' || permissionLevel === '2') && (
                                                <button
                                                    type="button"
                                                    onClick={() => setNoAdvisorFound(true)}
                                                    className="bg-green-700 text-white text-sm px-2 py-1 rounded-md cursor-pointer"
                                                >
                                                    Assign Advisor
                                                </button>
                                            )}
                                        </div>
                                    )
                                    }
                                </div>
                            </div>


                            <div className="flex flex-col w-full justify-start items-start mt-4" >
                                <label htmlFor="keywords" className="text-sm text-green-700 font-bold">Keywords</label>
                                <div className="flex flex-col w-full justify-start items-start mt-2">
                                    <TagField
                                        disabled={permissionLevel !== '1' && permissionLevel !== '2' && permissionLevel !== '3'}
                                        tags={projectDetails.keywords || ''}
                                        addTag={addTag}
                                        removeTag={removeTag}
                                        maxTags={100}
                                        className="border border-green-700 rounded-md p-1 w-full text-green-700 text-sm"
                                    />
                                </div>
                            </div>

                            {/* Section References */}
                            {selectedChapterDetails && (() => {
                                try {
                                    const stored = localStorage.getItem('global-references');
                                    if (stored) {
                                        const allRefs = JSON.parse(stored);

                                        // Check if this is a bibliography section
                                        const isBibSection = selectedChapterDetails?.title?.toLowerCase().includes('bibliography') ||
                                            selectedChapterDetails?.title?.toLowerCase().includes('references');

                                        // For bibliography section, show all references
                                        // For other sections, filter by sectionId
                                        const sectionRefs = isBibSection
                                            ? allRefs
                                            : allRefs.filter(ref => ref.sectionId === selectedChapterDetails.id);

                                        if (sectionRefs && sectionRefs.length > 0) {
                                            return (
                                                <div className="flex flex-col w-full justify-start items-start mt-4">
                                                    <label className="text-sm text-green-700 font-bold mb-2">
                                                        {isBibSection ? 'All References' : 'Section References'} ({sectionRefs.length})
                                                    </label>
                                                    <div className="flex flex-col gap-2 w-full">
                                                        {sectionRefs.map((ref, index) => {
                                                            const formatAPA = (r) => {
                                                                let apa = '';
                                                                if (r.lastName && r.firstName) {
                                                                    const initial = r.firstName.charAt(0).toUpperCase();
                                                                    apa += `${r.lastName}, ${initial}.`;
                                                                } else if (r.author) {
                                                                    apa += r.author;
                                                                }
                                                                if (r.year) apa += ` (${r.year})`;
                                                                if (r.title) apa += `. ${r.title}`;
                                                                if (r.source) apa += `. ${r.source}`;
                                                                if (r.pages) apa += `, ${r.pages}`;
                                                                return apa || 'Incomplete reference';
                                                            };
                                                            return (
                                                                <div key={ref.id || index} className="bg-white p-2 rounded-md border border-green-200 shadow-sm">
                                                                    <div className="flex items-start gap-2">
                                                                        <span className="text-xs font-bold text-green-700 min-w-[20px]">[{index + 1}]</span>
                                                                        <p className="text-xs text-gray-700 leading-relaxed">
                                                                            {formatAPA(ref)}
                                                                        </p>
                                                                    </div>
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                </div>
                                            );
                                        } else if (!isBibSection && allRefs.length > 0) {
                                            // Show message if there are global references but none for this section
                                            return (
                                                <div className="flex flex-col w-full justify-start items-start mt-4">
                                                    <label className="text-sm text-green-700 font-bold mb-2">
                                                        Section References (0)
                                                    </label>
                                                    <p className="text-xs text-gray-500 italic">
                                                        No references added to this section yet. Add references using the editor toolbar.
                                                    </p>
                                                </div>
                                            );
                                        }
                                    }
                                } catch (error) {
                                    console.warn('Error loading references:', error);
                                }
                                return null;
                            })()}

                            {/* Tables section moved to left sidebar */}
                            {false && selectedChapterDetails && (() => {
                                try {
                                    // Get tables from database state instead of localStorage
                                    const allTables = sidebarTables;

                                    // Check if this is a bibliography section
                                    const isBibSection = selectedChapterDetails?.title?.toLowerCase().includes('bibliography') ||
                                        selectedChapterDetails?.title?.toLowerCase().includes('references');

                                    // For bibliography section, show all tables
                                    // For other sections, filter by sectionId
                                    const sectionTables = isBibSection
                                        ? allTables
                                        : allTables.filter(table => table.sectionId === selectedChapterDetails.id);

                                    if (sectionTables && sectionTables.length > 0) {
                                        return (
                                            <div className="flex flex-col w-full justify-start items-start mt-4">
                                                <label className="text-sm text-orange-700 font-bold mb-2">
                                                    {isBibSection ? 'All Tables' : 'Section Tables'} ({sectionTables.length})
                                                </label>
                                                <div className="flex flex-col gap-2 w-full">
                                                    {sectionTables.map((table, index) => (
                                                        <div key={table.id || index} className="bg-white p-2 rounded-md border border-orange-200 shadow-sm hover:shadow-md transition-shadow group">
                                                            <div className="flex items-start gap-2 justify-between">
                                                                <div className="flex items-start gap-2 flex-1">
                                                                    <span className="text-xs font-bold text-orange-700 min-w-[20px]">📊</span>
                                                                    <div className="flex-1">
                                                                        <p className="text-xs font-semibold text-gray-800">
                                                                            {table.title || `Table ${index + 1}: [Enter title here]`}
                                                                        </p>
                                                                        <p className="text-xs text-gray-500 mt-1">
                                                                            {table.rows}×{table.cols} • {table.sectionTitle || 'Section'}
                                                                        </p>
                                                                    </div>
                                                                </div>
                                                                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                                    <button
                                                                        onClick={() => {
                                                                            const newTitle = prompt('Edit table title:', table.title);
                                                                            if (newTitle !== null) {
                                                                                try {
                                                                                    // Get tables from database state instead of localStorage
                                                                                    const tables = [...sidebarTables];
                                                                                    // Find by BOTH id AND sectionId to avoid editing wrong table
                                                                                    const tableIndex = tables.findIndex(t =>
                                                                                        String(t.id) === String(table.id) &&
                                                                                        t.sectionId === table.sectionId
                                                                                    );
                                                                                    if (tableIndex !== -1) {
                                                                                        tables[tableIndex].title = newTitle;
                                                                                        // Update database state instead of localStorage
                                                                                        setSidebarTables(tables);
                                                                                        window.dispatchEvent(new CustomEvent('tables-updated', { detail: tables }));

                                                                                        // Update table input in editor without reload
                                                                                        const input = document.querySelector(`input[data-table-input="${table.id}"]`);
                                                                                        if (input) input.value = newTitle;

                                                                                        // Emit socket event for real-time sync
                                                                                        if (socket && selectedChapterDetails?.id) {
                                                                                            saveChapterTables(selectedChapterDetails.id, tables);
                                                                                        }
                                                                                    }
                                                                                } catch (e) {
                                                                                    console.error('Error updating table:', e);
                                                                                }
                                                                            }
                                                                        }}
                                                                        className="text-xs text-blue-600 hover:text-blue-800 px-2 py-1 rounded hover:bg-blue-50"
                                                                        title="Edit"
                                                                    >
                                                                        ✏️
                                                                    </button>
                                                                    <button
                                                                        onClick={() => {
                                                                            if (window.confirm('Delete this table?')) {
                                                                                try {
                                                                                    // Get tables from database state instead of localStorage
                                                                                    const tables = [...sidebarTables];
                                                                                    // Use loose comparison to handle string/number mismatch
                                                                                    const filtered = tables.filter(t => String(t.id) !== String(table.id));
                                                                                    setSidebarTables(filtered);
                                                                                    window.dispatchEvent(new CustomEvent('tables-updated', { detail: filtered }));

                                                                                    // Emit socket event for real-time sync
                                                                                    if (socket && selectedChapterDetails?.id) {
                                                                                        saveChapterTables(selectedChapterDetails.id, filtered);
                                                                                    }
                                                                                } catch (e) {
                                                                                    console.error('Error deleting table:', e);
                                                                                }
                                                                            }
                                                                        }}
                                                                        className="text-xs text-red-600 hover:text-red-800 px-2 py-1 rounded hover:bg-red-50"
                                                                        title="Delete"
                                                                    >
                                                                        🗑️
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        );
                                    } else {
                                        return (
                                            <div className="flex flex-col w-full justify-start items-start mt-4">
                                                <label className="text-sm text-orange-700 font-bold mb-2">
                                                    Section Tables (0)
                                                </label>
                                                <p className="text-xs text-gray-500 italic">
                                                    No tables added to this section yet. Add tables using the editor toolbar.
                                                </p>
                                            </div>
                                        );
                                    }
                                } catch (error) {
                                    console.warn('Error loading tables:', error);
                                }
                                return null;
                            })()}

                            {/* Figures section moved to left sidebar */}
                            {false && selectedChapterDetails && (() => {
                                try {
                                    // Get figures from database state instead of localStorage
                                    const allFigures = sidebarFigures;

                                    // Check if this is a bibliography section
                                    const isBibSection = selectedChapterDetails?.title?.toLowerCase().includes('bibliography') ||
                                        selectedChapterDetails?.title?.toLowerCase().includes('references');

                                    // For bibliography section, show all figures
                                    // For other sections, filter by sectionId
                                    const sectionFigures = isBibSection
                                        ? allFigures
                                        : allFigures.filter(figure => figure.sectionId === selectedChapterDetails.id);

                                    if (sectionFigures && sectionFigures.length > 0) {
                                        return (
                                            <div className="flex flex-col w-full justify-start items-start mt-4">
                                                <label className="text-sm text-green-700 font-bold mb-2">
                                                    {isBibSection ? 'All Figures' : 'Section Figures'} ({sectionFigures.length})
                                                </label>
                                                <div className="flex flex-col gap-2 w-full">
                                                    {sectionFigures.map((figure, index) => (
                                                        <div key={figure.id || index} className="bg-white p-2 rounded-md border border-green-200 shadow-sm hover:shadow-md transition-shadow group">
                                                            <div className="flex items-start gap-2 justify-between">
                                                                <div className="flex items-start gap-2 flex-1">
                                                                    <span className="text-xs font-bold text-green-700 min-w-[20px]">🖼️</span>
                                                                    <div className="flex-1">
                                                                        <p className="text-xs font-semibold text-gray-800">
                                                                            {figure.title || `Figure ${index + 1}: [Enter title here]`}
                                                                        </p>
                                                                        <p className="text-xs text-gray-500 mt-1">
                                                                            {figure.alt || 'Image'} • {figure.width}×{figure.height} • {figure.sectionTitle || 'Section'}
                                                                        </p>
                                                                    </div>
                                                                </div>
                                                                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                                    <button
                                                                        onClick={() => {
                                                                            const newTitle = prompt('Edit figure caption:', figure.title);
                                                                            if (newTitle !== null) {
                                                                                try {
                                                                                    // Get figures from database state instead of localStorage
                                                                                    const figures = [...sidebarFigures];
                                                                                    // Find by BOTH id AND sectionId to avoid editing wrong figure
                                                                                    const figureIndex = figures.findIndex(f =>
                                                                                        String(f.id) === String(figure.id) &&
                                                                                        f.sectionId === figure.sectionId
                                                                                    );
                                                                                    if (figureIndex !== -1) {
                                                                                        figures[figureIndex].title = newTitle;
                                                                                        // Update database state instead of localStorage
                                                                                        setSidebarFigures(figures);
                                                                                        window.dispatchEvent(new CustomEvent('figures-updated', { detail: figures }));

                                                                                        // Update figure input in editor without reload
                                                                                        const images = document.querySelectorAll('img[data-figure-id="' + figure.id + '"]');
                                                                                        images.forEach(img => {
                                                                                            const input = img.parentElement?.parentElement?.querySelector('input[type="text"]');
                                                                                            if (input) input.value = newTitle;
                                                                                        });

                                                                                        // Emit socket event for real-time sync
                                                                                        if (socket && selectedChapterDetails?.id) {
                                                                                            saveChapterFigures(selectedChapterDetails.id, figures);
                                                                                        }
                                                                                    }
                                                                                } catch (e) {
                                                                                    console.error('Error updating figure:', e);
                                                                                }
                                                                            }
                                                                        }}
                                                                        className="text-xs text-blue-600 hover:text-blue-800 px-2 py-1 rounded hover:bg-blue-50"
                                                                        title="Edit"
                                                                    >
                                                                        ✏️
                                                                    </button>
                                                                    <button
                                                                        onClick={() => {
                                                                            if (window.confirm('Delete this figure?')) {
                                                                                try {
                                                                                    // Use individual delete function instead of saving whole array
                                                                                    if (selectedChapterDetails?.id) {
                                                                                        deleteChapterDetailsFigure(selectedChapterDetails.id, figure.id);
                                                                                    }

                                                                                    // Update local sidebar state
                                                                                    const filtered = sidebarFigures.filter(f => String(f.id) !== String(figure.id));
                                                                                    setSidebarFigures(filtered);
                                                                                    window.dispatchEvent(new CustomEvent('figures-updated', { detail: filtered }));
                                                                                } catch (e) {
                                                                                    console.error('Error deleting figure:', e);
                                                                                }
                                                                            }
                                                                        }}
                                                                        className="text-xs text-red-600 hover:text-red-800 px-2 py-1 rounded hover:bg-red-50"
                                                                        title="Delete"
                                                                    >
                                                                        🗑️
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        );
                                    } else {
                                        return (
                                            <div className="flex flex-col w-full justify-start items-start mt-4">
                                                <label className="text-sm text-green-700 font-bold mb-2">
                                                    Section Figures (0)
                                                </label>
                                                <p className="text-xs text-gray-500 italic">
                                                    No figures added to this section yet. Add images using the editor toolbar.
                                                </p>
                                            </div>
                                        );
                                    }
                                } catch (error) {
                                    console.warn('Error loading figures:', error);
                                }
                                return null;
                            })()}



                        </div>
                    </div>
                </div>

                {/* Global Comments Panel - Fixed on left side */}
                <GlobalCommentsPanel
                    ref={globalCommentsPanelRef}
                    projectId={projectId}
                />

                {/* Suggestion Manager Dialog - Shows when clicking on suggestion marks */}
                <SuggestionManager
                    open={suggestionManagerOpen}
                    onClose={() => {
                        setSuggestionManagerOpen(false);
                        setSelectedSuggestion(null);
                    }}
                    suggestion={selectedSuggestion}
                    onAccept={handleAcceptSuggestion}
                    onReject={handleRejectSuggestion}
                    role={role}
                    onConfirmRejection={handleAdviserConfirmRejection}
                    onOverrideAccept={handleAdviserOverrideAccept}
                    noRejectionMode={false}
                    onUpdateLevel={handleUpdateSuggestionLevel}
                />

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
}

/**
 * The default export of this module is the `Project` component.
 * @function
 * @returns {ReactElement} The rendered component.
 */
export default Project;