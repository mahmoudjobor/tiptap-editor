import { useState, useEffect } from 'react';
import { Dialog, DialogBackdrop, DialogPanel, DialogTitle, DialogDescription } from '@headlessui/react';
import { XMarkIcon } from '@heroicons/react/24/outline';

import { useSocket } from '../../context/SocketContext';

export default function AddProjectChapter({ open, setOpen, projectid, chapterid, chapter, chapterDetails, handleChapterDetailsChanged, type, sort }) {
    const [newChapterDetails, setNewChapterDetails] = useState("");
    const [charatersCount, setCharatersCount] = useState(0);
    const socket = useSocket();

    console.log('chapter1111111111111111111111 projectid', projectid, "chapterid", chapterid, "chapter", chapter, "chapterDetails", chapterDetails, "type", type, "sort", sort);

    useEffect(() => {
        if(!chapterDetails) return;
        if(chapterDetails && type === 'edit'){
            setNewChapterDetails(chapterDetails.title);
            setCharatersCount(
                chapterDetails.title.split(' ').length===1?chapterDetails.title.length===0?0:1:chapterDetails.title.split(' ').length
            );
        }
        if(type === 'add'){
            setNewChapterDetails('');
            setCharatersCount(0);
        }
         
        
    }, [chapter]);
    const handleClose = () => {
        setOpen(false);
    };
    // console.log('newAbstract', abstract);

    const handleSave = () => {
        // setAbstract(newAbstract);
        // setOpen(false);
        if (!socket) return;
        if(type === 'edit'){
            // socket.emit('updateprojectchapter', { projectid, chapterid, chapter: newChapterDetails, type, sort });
            alert('edit');
        } else {
            // socket.emit('addprojectchapter', { projectid, chapter: newChapterDetails, type, sort });
            alert('add');
        }
    };

    useEffect(() => {
        if (!socket) return;
        socket.on('updateprojectchaptersuccess', (data) => {
            console.log('updateprojectchaptersuccess', data);
            if (data.success) {
                handleChapterDetailsChanged(data.chapter, data.chapterid);
                // closeEditChapter();
            }
        });
        return () => {
            if (socket) {
                socket.off('updateprojectchaptersuccess');
            }
        };
    }, [socket]);

    if (!open) return null;

    return (
        <Dialog open={open} onClose={handleClose} className="relative z-150">
            <DialogBackdrop
                transition
                className="fixed inset-0 bg-gray-500/75 transition-opacity data-closed:opacity-0 data-enter:duration-300 data-enter:ease-out data-leave:duration-200 data-leave:ease-in"
                onClick={(e) => {
                    if (e.target === e.currentTarget) {
                        setOpen(false);
                    }
                }}
            />

            <div className="fixed inset-0 z-10 w-screen overflow-y-auto">
                <div className="flex min-h-full items-end justify-center p-4 text-center sm:items-center sm:p-0">
                    <DialogPanel
                        transition
                        className="relative transform overflow-hidden rounded-lg bg-white text-left shadow-xl transition-all data-closed:translate-y-4 data-closed:opacity-0 data-enter:duration-300 data-enter:ease-out data-leave:duration-200 data-leave:ease-in sm:my-8 sm:w-full sm:max-w-lg data-closed:sm:translate-y-0 data-closed:sm:scale-95"
                    >
                        <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                            <div className="sm:flex sm:items-start">
                                <div className="mx-auto flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-green-700">
                                    <span className="text-white">📝</span>
                                </div>
                                <div className="mt-3 w-full sm:mt-0 sm:ml-4 sm:text-left">
                                    <DialogTitle as="h3" className="text-base font-semibold text-gray-900">
                                        Add/Edit Chapter
                                    </DialogTitle>
                                    <DialogDescription className="mt-5">
                                        <div className="space-y-2">
                                            <textarea
                                                value={newChapterDetails}
                                                onChange={(e) => {setNewChapterDetails(e.target.value); setCharatersCount(e.target.value.split(' ').length===1?e.target.value.length===0?0:1:e.target.value.split(' ').length)}}
                                                className="w-full h-64 p-4 rounded-md border-0 bg-gray-50 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-green-600 sm:text-sm sm:leading-6"
                                                placeholder="Enter your project chapter here..."
                                            />
                                            <div className="text-sm text-green-700 text-end">
                                                <span>{charatersCount} / Words</span>
                                            </div>
                                        </div>
                                    </DialogDescription>
                                </div>
                            </div>
                        </div>
                        <div className="bg-white px-4 py-3 sm:flex sm:flex-row-reverse sm:px-6">
                            <button
                                type="button"
                                onClick={handleSave}
                                className="inline-flex w-full justify-center rounded-md bg-green-700 px-3 py-2 text-sm font-semibold text-white shadow-xs hover:bg-green-900 sm:ml-3 sm:w-auto cursor-pointer"
                            >
                                Save
                            </button>
                            <button
                                type="button"
                                onClick={handleClose}
                                className="mt-3 inline-flex w-full justify-center rounded-md bg-white px-3 py-2 text-sm font-semibold text-gray-900 shadow-xs ring-1 ring-gray-300 ring-inset hover:bg-gray-50 sm:mt-0 sm:w-auto cursor-pointer"
                            >
                                Cancel
                            </button>
                        </div>
                    </DialogPanel>
                </div>
            </div>
        </Dialog>
    );
}
