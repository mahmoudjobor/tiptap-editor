'use client'

import { useState } from 'react'
import { Dialog, DialogBackdrop, DialogPanel, DialogTitle, TransitionChild } from '@headlessui/react'
import { XMarkIcon } from '@heroicons/react/24/outline'

export default function Example({ open, setOpen }) {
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
        </Dialog>
  )
}
