'use client'

import { useEffect, useState } from 'react'
import { Dialog, DialogBackdrop, DialogPanel, DialogTitle, TransitionChild } from '@headlessui/react'
import { XMarkIcon } from '@heroicons/react/24/outline';

import { useSocket } from '../../context/SocketContext';

export default function Example({ open, setOpen, projectid, projectChapters, handleChapterChange }) {
    const [addNewChapter, setAddNewChapter] = useState(false);
    const [newChapter, setNewChapter] = useState('');
    const [charatersCount, setCharatersCount] = useState(0);
    const socket = useSocket();
    const handleAddChapter = () => {
        if (newChapter.trim() === '') return;
        // handleChapterChange({ id: 4, title: newChapter });
        setAddNewChapter(false);
        setNewChapter('');
        setCharatersCount(0);
        if(!socket) return;
        socket.emit('addprojectchapter', { projectid, chapter: newChapter, type: 'add', sort: projectChapters.length + 1 });
        
    };
    useEffect(() => {
        if (!socket) return;
        socket.on('addprojectchaptersuccess', (data) => {
            console.log('addprojectchaptersuccess11111111111111111111', data);
            alert('Chapter added successfull1111111111y');
            if (data.success) {
                // handleChapterChange(data.chapter, data.chapterid);
                // closeEditChapter();
                alert('Chapter added successfully');
                projectChapters.push({ id: data.chapterid, title: data.chapter, projectid: projectid, sort: data.sort, content: '' });
            }
        });
        return () => {
            if (socket) {
                socket.off('addprojectchaptersuccess');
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
                    <div className="relative mt-6 flex-1 px-4 sm:px-6">
                        {projectChapters.map((chapter, index) => (
                            <div key={chapter.id} className="border-b border-gray-200 dark:border-gray-700 pb-2 cursor-pointer hover:bg-gray-50 p-2">
                                <label onClick={() => handleChapterChange(chapter)} className="block text-sm font-medium text-gray-700 dark:text-gray-300 cursor-pointer flex flex-col items-start text-start">
                                    <span className="text-sm text-green-700 font-bold">Chapter {index + 1}</span>
                                    <span className="text-sm">{chapter.title}</span>
                                </label>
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
                        {!addNewChapter && (
                            <button type="button" onClick={() => setAddNewChapter(true)} className="relative rounded-md text-white bg-green-700 hover:bg-green-900 focus:ring-2 focus:ring-white focus:outline-hidden cursor-pointer py-2 w-full">
                                Add New Chapter
                            </button>
                        )}
                    </div>
                </div>
                </DialogPanel>
            </div>
            </div>
        </div>
        </Dialog>
  )
}
