import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSocket } from '../context/SocketContext';
import { useLoading } from '../context/LoadingContext';
import Widget from "../components/widget/Widget";
import { TfiLayoutListThumb } from "react-icons/tfi";
import { Dialog, DialogBackdrop, DialogPanel, DialogTitle, TransitionChild } from '@headlessui/react'
import { XMarkIcon, PencilIcon, TrashIcon, PlusIcon } from '@heroicons/react/24/outline'
import DatePicker from 'react-datepicker'
import "react-datepicker/dist/react-datepicker.css";

import avatarholder from '../assets/avatar-holder.png'

import { useNotification } from '../context/NotificationContext';

import TiptapEditor from "./tiptap/ui/tiptap-editor";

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
    // console.log('Project ID:', projectId);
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
  if(!socket || !projectId) return;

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

        if (myrole==='1') {
          if(myid !== studentid) {
            // alert('You are not authorized to view this project');
            setAccessToSeeProject(false);
          }
          else if(data?.subprojecttype === '2' && (data?.advisors && data?.advisors.length === 0 || data?.subadvisors && data?.subadvisors.length === 0)) {
            // alert('You are not11111 authorized to view this project');
            setNoAdvisorFound(true);
          }
          else if(data?.advisors && data?.advisors.length === 0) {
            // alert('You are not11111 authorized to view this project');
            setNoAdvisorFound(true);
          }
          setPermissionLevel('1');
        }
        else if (myrole==='2') {
          console.log("myid",myid);
          console.log("advisors",data.advisors);
          

          const advexists = data.advisors?.some(advisor => advisor.advisorid === myid);
          const subadvexists = data.subadvisors?.some(subadvisor => subadvisor.advisorid === myid);

          
          console.log("123123",advexists);
          console.log("456456",subadvexists);
          
          if(!advexists && !subadvexists) {
            // alert('You are not authorized to view this project');
            setAccessToSeeProject(false);
          }

          if(advexists) {
            setPermissionLevel('2');
          }
          if(subadvexists) {
            setPermissionLevel('3');
          }
          // else if (!subadvexists) {
          //   // alert('You are not authorized to view this project');
          //   setAccessToSeeProject(false);
          // }
        }
        else if (myrole==='3') {
            // alert('You are not authorized to view this project');
            if(myid !== studentresearchlabid) {
              setAccessToSeeProject(false);
            }
            setPermissionLevel('4');
        }
        else if (myrole==='4') {
            // alert('You are not authorized to view this project');
            if(myid !== studentinstitutionid) {
              setAccessToSeeProject(false);
            }
            setPermissionLevel('4');
        }
        else{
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
      
      setProjectChapterDetails(data);
      setSelectedChapterDetails(data[0]);
      socket.emit('joinChapterTitle', { chapterid: data[0].id });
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
    if(data.success) {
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
    if(data.success) {
      

    }
  });

  socket.on('updateprojectchapterdetailsresult', (data) => {
    console.log("updateprojectchapterdetailsresult", data);
    if(data.success) {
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
    };
}, [socket, projectId]);



const updateProjectEnrollmentDate = (data) => {
  console.log(data.enrollmentdate);
  if (!socket){
    return;
  }

  socket.emit('updateProjectEnrollmentDate', { 
    projectId: projectId, 
    enrolldate: data.enrolldate 
  });
}

const updateProjectDeliveryDate = (data) => {
  console.log(data.deliverydate);
  if (!socket){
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

    const handleChapterChange = (chapter) => {
      console.log("handleChapterChange", chapter);
      setOpenChangeProject(false);
      setSelectedChapter(chapter);
      setIsLoading(true);
      setSelectedChapterDetails([]);
      socket.emit('joinChapter', { chapterid: chapter.id });
      socket.emit('getprojectchapterdetails', { chapterid: chapter.id });
    };

    const handleChapterDetailsTitleChange = (chapterDetails) => {
      setOpenEditChapterDetails({ open: false, type: 'edit' });
      setTitleTextChapterDetails('');
      console.log("handleChapterDetailsTitleChange11111", chapterDetails);
      socket.emit('joinChapterTitle', { chapterid: chapterDetails.id });
      setIsContentLoading(true);
      setSelectedChapterDetails(chapterDetails);
      
      // Update the content after a short delay to ensure the editor is ready
      setTimeout(() => {
        setIsContentLoading(false);
      }, 100);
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
      if(!socket) return;
      socket.emit('addprojectchapterdetails', { chapterid: selectedChapter.id, title: 'New Title', sort: projectChapterDetails.length+1 });
      
    }


    const handleDeleteChapterDetail = (detailid) => {
      if(!window.confirm('Are you sure you want to delete this title?')) return;
      // console.log("handleDeleteChapterDetail22222", detailid);
      // console.log("selectedChapterDetails222222", selectedChapterDetails.id);
      // console.log("selectedChapterDetails22222211111", projectChapterDetails);
      setIsLoading(true);
      if(detailid === selectedChapterDetails.id) {
        const nextChapterDetail = projectChapterDetails.find(detail => detail.id > selectedChapterDetails.id);
        const prevChapterDetail = projectChapterDetails.find(detail => detail.id < selectedChapterDetails.id);
        setSelectedChapterDetails(nextChapterDetail ? nextChapterDetail : prevChapterDetail);
        socket.emit('joinChapterTitle', { chapterid: nextChapterDetail ? nextChapterDetail.id : prevChapterDetail.id });
      }
      handleRefreshDataReload(detailid);
      
      
      if(!socket) return;
      socket.emit('deleteprojectchapterdetails', { detailid: detailid });
    }


    const handleUpdateProjectDetailTitle = () => {
      if(!socket) return;
      socket.emit('updateprojectchapterdetails', { chapterid: selectedChapter.id, detailid: selectedChapterDetails.id, title: titleTextChapterDetails });
      setSelectedChapterDetails(prev => ({
        ...prev,
        title: titleTextChapterDetails
      }));
      const chapterDetail = projectChapterDetails.find(detail => detail.id === selectedChapterDetails.id);
      if(chapterDetail) {
        setProjectChapterDetails(prev => prev.map(detail => {
          if(detail.id === chapterDetail.id) {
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
      console.log("handleRefreshDataReload11111",projectChapterDetails);
      // handleRefreshData();
      const updatedChapterDetails = projectChapterDetails.filter(detail => detail.id !== dataid);
          setProjectChapterDetails(updatedChapterDetails);
          console.log("handleRefreshDataReload22222",updatedChapterDetails);
          
      setIsLoading(false);
    }




    // Function to add a new tag
    const addTag = (tag) => {
      console.log(tag);
      setProjectDetails(prev => ({
        ...prev,
        keywords: (prev.keywords ? prev.keywords + ',' : '') + tag
      }));

      if(!socket) return;
      socket.emit('updateprojectdetailskeywords', { projectid: projectId, keywords: projectDetails.keywords?projectDetails.keywords + ',' + tag : tag });
      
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

      if(!socket) return;
      const tags = (projectDetails.keywords || '').split(',').filter(t => t.trim() !== tag.trim());
      socket.emit('updateprojectdetailskeywords', { projectid: projectId, keywords: tags.join(',') });
      
  };

    if (accesstoseeproject===false || !projectDetails) {
        return <div>Cannot view this project</div>;
    }
    else{
        return (
            <div className="">
              <ChangeChapter permissionLevel={permissionLevel} open={openChangeProject} setOpen={setOpenChangeProject} projectid={projectId} projectChapters={projectChapters} handleChapterChange={handleChapterChange} handleRefreshData={handleRefreshData} handleRefreshDataOnAdd={handleRefreshDataOnAdd}/>
              <AddAdvisorAndSubAdvisor subprojecttype={projectDetails?.subprojecttype} foundAdvisors={projectDetails?.advisors} foundSubadvisors={projectDetails?.subadvisors} updatedAdvisor={updateAdvisors} updatedSubadvisors={updateSubadvisors} projectid={projectId} open={noAdvisorFound} setOpen={setNoAdvisorFound} />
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
                        {(userrole === '1' || permissionLevel === '2' || permissionLevel === '3') && (
                            <button type="button" onClick={() => setOpenEditAbstract(true)} className="text-xs text-left my-2 bg-green-700 rounded-md p-2 text-white cursor-pointer hover:bg-green-800 hover:shadow-lg">Edit Abstract</button>
                        )}
                    </h2>
                    ) : (
                      <div>
                        {(userrole === '1' || permissionLevel === '2' || permissionLevel === '3') && (
                            <button type="button" onClick={() => setOpenEditAbstract(true)} className="text-xs text-left my-0 bg-green-700 rounded-md p-2 text-white cursor-pointer hover:bg-green-800 hover:shadow-lg">Add Abstract</button>
                        )}
                      </div>
                    )}
                    </div>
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

            <div className="flex flex-col w-3/4 items-center justify-between">
              {projectDetails && projectDetails.subprojecttype === '2' && projectChapters && projectChapters.length > 1 && (
                <div className="relative bg-white rounded-md p-2 mb-2 cursor-pointer hover:bg-gray-50 w-full">
                  <div className="absolute top-0 right-0">
                    {(userrole === '1' || permissionLevel === '2' || permissionLevel === '3') && (
                      <button type="button" onClick={() => {console.log('setOpenEditChapter',selectedChapter); setOpenEditChapter(true)}} className="cursor-pointer bg-gray-50 rounded-full p-2 hover:bg-green-100">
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
                  <div className="grid grid-flow-row grid-cols-7 w-full overflow-x-auto">
                  {projectChapterDetails.map((chapterDetailsNew) => (
                    <button
                      key={chapterDetailsNew.id}
                      type="button"
                      className={`relative  mr-2 mb-2 cursor-pointer ${chapterDetailsNew.status === '0' && 'bg-blue-900'} ${chapterDetailsNew.status === '1' && 'bg-gray-500'} ${chapterDetailsNew.status === '2' && 'bg-green-700'} ${chapterDetailsNew.status === '3' && 'bg-red-500'} rounded-md p-2 text-white py-4 text-xs ${chapterDetailsNew.id === selectedChapterDetails.id ? 'shadow-lg' : ''}  group`}
                      onClick={(e) => {if (e.target === e.currentTarget) {
                        handleChapterDetailsTitleChange(chapterDetailsNew);
                      }}}
                    >
                      {chapterDetailsNew.title}
                      {(userrole === '1' || permissionLevel === '2' || permissionLevel === '3') && (
                        <span onClick={(e) => {
                          e.stopPropagation(); // This stops the event from bubbling up
                          e.preventDefault(); // Extra precaution for good measure
                          handleDeleteChapterDetail(chapterDetailsNew.id);
                         }} className="absolute right-1 top-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-10 cursor-pointer">
                        <TrashIcon className="size-4 text-white" />
                      </span>
                      )}
                    </button>
                  ))}
                  {(userrole === '1' || permissionLevel ==='2' || permissionLevel === '3') && (
                    <button
                      key={1000}
                      type="button"
                      className="cursor-pointer flex items-center justify-center border-2 border-blue-900 size-12 rounded-md text-white text-xs mb-2 mr-2 hover:shadow-md"
                      onClick={() => addNewTitleDetails()}
                    >
                      <PlusIcon className="size-6 text-blue-900" />
                    </button>
                  )}
                  </div>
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
        <div className="flex items-start my-5 bg-gray-50">
            <div className={`shadow-md h-full relative bg-gray-100 transition-all duration-500 ease-in-out ${openLeft ? 'w-[20%]  p-2 mr-3 translate-x-0 opacity-100' : 'w-[0%]  mr-0 translate-x-0 opacity-0'}`}>
                <div className="flex w-full justify-center items-center space-x-2 py-2">
                {!openEditChapterDetails.open ? (
                  <div className="flex w-full justify-center items-center space-x-2 py-2">
                    <div>
                      {projectChapterDetails && projectChapterDetails.length > 1 && (
                        <span className="text-green-700 font-bold">{selectedChapterDetails.title}</span>
                      )}
                    </div>
                    <div className="flex gap-2">
                      {(userrole === '1' || permissionLevel === '2' || permissionLevel === '3') && (
                        <PencilIcon className="text-blue-700 size-4 cursor-pointer" onClick={(e) => {
                          e.stopPropagation();
                          console.log('handleEditChapter',selectedChapterDetails);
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
                      <button type="button" onClick={() => {setTitleTextChapterDetails('');setOpenEditChapterDetails({ open: false, type: 'edit' })}} className="cursor-pointer bg-white border-2 border-green-700 rounded-md p-2 text-sm text-gray-900">Cancel</button>
                        <button type="button" onClick={() => handleUpdateProjectDetailTitle()} className="cursor-pointer bg-green-700 rounded-md p-2 px-4 text-sm text-white">Save</button>
                      </div>
                    </div>
                  )}
                </div>
                <div className="flex w-full justify-center items-start space-x-2 py-2">
                  Hiiii
                </div>
            </div>
            <div style={{padding: '0in'}} className={`p-1 h-full relative bg-gray-50 transition-all duration-500 ease-in-out ${openRight ? 'w-[70%] ' : 'w-[100%]'}`}>
              {selectedChapterDetails && !isContentLoading ? (
                <TiptapEditor permissionLevel={permissionLevel} openLeft={openLeft} openRight={openRight} projectId={projectId} selectedChapterDetailsFinal={selectedChapterDetails} />
              ) : (
                <div className="flex items-center justify-center h-full pt-5">
                  <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-green-700"></div>
                </div>
              )}
            </div>
            <div className={`rounded-md shadow-md flex flex-col justify-start gap-2 items-start h-full relative bg-green-50 transition-all duration-500 ease-in-out ${openRight ? 'w-[30%]  p-2 ml-3 translate-x-0 opacity-100' : 'w-[0%]  ml-0 translate-x-0 opacity-0'}`}>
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
                    <DatePicker
                      disabled={permissionLevel!=='1'}
                      selected={projectDetails?.enrolldate ? moment(projectDetails?.enrolldate, 'YYYYMMDDHHmmss').format('MM-DD-YYYY') : null}
                      onChange={(date) => updateProjectEnrollmentDate({ enrolldate: moment(date).format('YYYYMMDDHHmmss') })}
                      dateFormat="dd-MM-yyyy"
                      className="border border-green-700 rounded-md p-1 w-full text-green-700 text-sm"
                    />
                  </div>
                </div>
                <div className="flex flex-col w-full justify-start items-start" >
                  <div className="flex flex-col w-full justify-start items-start mt-2">
                    <label htmlFor="deliverydate" className="text-sm text-green-700 font-bold">Expected Delivery Date</label>
                    <DatePicker
                      disabled={permissionLevel!=='1' && permissionLevel!=='2'}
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
                          <img src={advisor?.avatar?advisor.avatar:avatarholder} alt={advisor?.fullname} className="w-6 h-6 rounded-full" />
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
                          <img src={advisor?.avatar?advisor.avatar:avatarholder} alt={advisor?.fullname} className="w-6 h-6 rounded-full" />
                          <span className="text-green-700 text-sm">{advisor?.fullname}</span>
                        </div>
                      ))
                    ) : (
                      <div>
                        {permissionLevel==='1' || permissionLevel==='2' && (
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
                      disabled={permissionLevel!=='1' && permissionLevel!=='2' && permissionLevel!=='3'}
                      tags={projectDetails.keywords ||''}
                      addTag={addTag}
                      removeTag={removeTag}
                      maxTags={100}
                      className="border border-green-700 rounded-md p-1 w-full text-green-700 text-sm"
                    />
                  </div>
                </div>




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
}}

/**
 * The default export of this module is the `Project` component.
 * @function
 * @returns {ReactElement} The rendered component.
 */
export default Project;