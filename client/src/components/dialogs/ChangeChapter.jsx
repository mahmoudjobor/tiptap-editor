'use client'

import { useEffect, useState } from 'react'
import { Dialog, DialogBackdrop, DialogPanel, DialogTitle, TransitionChild } from '@headlessui/react'
import { XMarkIcon, PencilIcon, TrashIcon } from '@heroicons/react/24/outline';

import { useSocket } from '../../context/SocketContext';

export default function ChangeChapter({ open, setOpen, permissionLevel, projectid, projectChapters, handleChapterChange, handleRefreshData, handleRefreshDataOnAdd }) {
    const [addNewChapter, setAddNewChapter] = useState(false);
    const [newChapter, setNewChapter] = useState('');
    const [charatersCount, setCharatersCount] = useState(0);
    const [chaptersLoading, setChaptersLoading] = useState(false);
    const socket = useSocket();
    const handleAddChapter = () => {
        if (newChapter.trim() === '') return;
        // handleChapterChange({ id: 4, title: newChapter });
        setAddNewChapter(false);
        setNewChapter('');
        setCharatersCount(0);
        if(!socket) return;
        socket.emit('addprojectchapter', { projectid, chapter: newChapter, type: 'add', sort: projectChapters.length + 1 });
        // projectChapters.push({ id: projectChapters.length + 1, title: newChapter, sort: (projectChapters.length + 1).toString(), projectid: projectid, content: '' });
    };
    useEffect(() => {
        if (!socket) return;
        socket.on('addprojectchaptersuccess', (data) => {
            console.log('addprojectchaptersuccess', data.chapterid, data.chapter, data.sort, data.success);
            if (data.success) {
                // handleRefreshData();
                const newChapterData = { id: data.chapterid, title: data.chapter, sort: data.sort, projectid: projectid, content: '' };
                pushNewChapter(newChapterData);
                // projectChapters.push({ id: data.chapterid, title: data.chapter, projectid: projectid, sort: data.sort, content: '' });
                
                // console.log('projectChapters', projectChapters);
                // handleChapterChange(data.chapter, data.chapterid);
                // closeEditChapter();
                // projectChapters.push({ id: projectChapters.length + 1, title: newChapter, sort: projectChapters.length + 1, chapterid: data.chapterid, content: '' });
            }
        });
        return () => {
            if (socket) {
                socket.off('addprojectchaptersuccess');
            }
        };
    }, [socket]);

    const pushNewChapter = (newChapterData) => {
        console.log('newChapterData', newChapterData);
        setChaptersLoading(true);
        
        // Use handleChapterChange to update the parent component's state
        // handleChapterChange(newChapterData);
        handleRefreshDataOnAdd();
        
        setTimeout(() => {
            setChaptersLoading(false);
        }, 100);
    };
    console.log('permissionLevel', permissionLevel)

    const deleteChapter = (chapterid) => {
        if(!socket) return;
        // socket.emit('deleteprojectchapter', { projectid, chapterid });
        if (!window.confirm('Are you sure you want to delete this chapter?')) return;
        socket.emit('deleteprojectchapter', { projectid, chapterid });
        // projectChapters.splice(projectChapters.findIndex(chapter => chapter.id.toString() === chapterid), 1);
    };
    useEffect(() => {
        if (!socket) return;
        socket.on('deleteprojectchaptersuccess', (data) => {
            console.log('deleteprojectchaptersuccess', data);
            if (data.success) {
                handleRefreshData(data.chapterid);
                // handleChapterChange(data.chapter, data.chapterid);
                // closeEditChapter();
                // projectChapters.splice(projectChapters.findIndex(chapter => chapter.id.toString() === data.chapterid), 1);
            }
        });
        return () => {
            if (socket) {
                socket.off('deleteprojectchaptersuccess');
            }
        };
    }, [socket]);

    
  return (
    <Dialog open={open} onClose={setOpen} className="relative z-100">
        <DialogBackdrop
            transition
            className="fixed inset-0 bg-gray-500/75 transition-opacity duration-500 ease-in-out data-closed:opacity-0"
        />

        <div className="fixed inset-0 overflow-hidden">
            <div className="absolute inset-0 overflow-hidden">
            <div className="pointer-events-none fixed inset-y-0 right-0 flex max-w-full pl-10">
                <DialogPanel
                transition
                className="pointer-events-auto relative w-screen max-w-md transform transition duration-500 ease-in-out data-closed:translate-x-full sm:duration-700"
                >
                <div className="flex h-full flex-col overflow-y-scroll bg-white pt-6 shadow-xl">
                    <div className="px-4 sm:px-6 flex items-center justify-between">
                    <DialogTitle className="text-base font-semibold text-gray-900">My Chapters</DialogTitle>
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
                    {chaptersLoading ? (
                        <div className="flex items-center justify-center h-full">
                            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-green-700"></div>
                        </div>
                    ) : (
                        <div>
                            <div className="relative mt-6 flex-1 px-4 sm:px-6">
                                {projectChapters.map((chapter, index) => (
                                    <div key={chapter.id}>
                                    
                                    <button type="button" onClick={(e) => {
                                        if (e.target === e.currentTarget) {
                                        setAddNewChapter(false);
                                        setNewChapter('');
                                        setCharatersCount(0);
                                        handleChapterChange(chapter)
                                        }
                                        }} className="relative text-start flex flex-col border-b w-full border-gray-200 dark:border-gray-700 pb-2 cursor-pointer hover:bg-gray-50 group p-2">
                                            <span key={chapter.id} className="text-start text-sm text-green-700 font-bold w-full">Chapter {index + 1}</span>
                                           {chapter.title}
                                           {(permissionLevel === '1' || permissionLevel === '2' || permissionLevel === '3') && (
                                            <span onClick={(e) => {
                                                    e.stopPropagation(); // This stops the event from bubbling up
                                                    e.preventDefault();
                                                    deleteChapter(chapter.id)
                                                }} className="absolute right-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-10 rounded-md text-gray-900 hover:text-gray-600 focus:ring-2 focus:ring-white focus:outline-hidden cursor-pointer">
                                            
                                                <TrashIcon aria-hidden="true" className="size-4 text-red-700" />
                                            </span>
                                            )}
                                    </button>
                                    </div>
                                ))}
                            </div>
                            <div className="m-6">
                                {addNewChapter && (
                                    <div className="flex flex-col mb-2 space-y-2">
                                        <textarea
                                        value={newChapter}
                                        onChange={(e) => {setNewChapter(e.target.value); setCharatersCount(e.target.value.split(' ').length===1?e.target.value.length===0?0:1:e.target.value.split(' ').length)}}
                                        className="w-full h-32 p-4 rounded-md border-0 bg-gray-50 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-green-600 sm:text-sm sm:leading-6"
                                        placeholder="Enter your project chapter here..."
                                        />
                                        <div className="mt-0 w-full">
                                            <span className="flex justify-end text-sm text-green-700 text-end w-full">{charatersCount} / Words</span>
                                        </div>

                                        <div className="flex justify-between space-x-2">
                                            <button type="button" onClick={() => {setAddNewChapter(false); setNewChapter(''); setCharatersCount(0)}} className="relative rounded-md text-white bg-green-700 hover:bg-green-900 focus:ring-2 focus:ring-white focus:outline-hidden cursor-pointer py-2 w-full">
                                                Cancel
                                            </button>
                                            <button type="button" onClick={() => handleAddChapter()} className="relative rounded-md text-white bg-green-700 hover:bg-green-900 focus:ring-2 focus:ring-white focus:outline-hidden cursor-pointer py-2 w-full">
                                                Save
                                            </button>
                                        </div>
                                    </div>
                                    
                                )}
                                {!addNewChapter && (permissionLevel === '1' || permissionLevel === '2' || permissionLevel === '3') && (
                                    <button 
                                    type="button" 
                                    disabled={projectChapters.length >= 5 || newChapter.length === 1}
                                    onClick={() => setAddNewChapter(true)} 
                                    className={`relative rounded-md text-white bg-green-700 hover:bg-green-900 focus:ring-2 focus:ring-white focus:outline-hidden py-2 w-full ${(projectChapters.length >= 5 || newChapter.length === 1) ? 'opacity-50 cursor-not-allowed' : 'opacity-100 cursor-pointer'}`}>
                                        Add New Chapter
                                    </button>
                                )}
                            </div>
                        </div>
                    )}
                </div>
                </DialogPanel>
            </div>
            </div>
        </div>
        </Dialog>
  )
}
