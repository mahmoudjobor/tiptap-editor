import { Dialog, DialogBackdrop, DialogPanel, DialogTitle, TransitionChild } from '@headlessui/react'
import { XMarkIcon } from '@heroicons/react/24/outline'
import { useNavigate } from 'react-router-dom';

export default function Notification({ title,desc, link,type, textcolor, setClearNotification }) {
    const navigate = useNavigate();
    return (
        <div className={`absolute top-20 right-5 w-80 p-5 text-sm ${textcolor} rounded-lg ${type} dark:bg-gray-800 dark:text-gray-300 shadow-lg transition-all duration-300 ease-in-out transform translate-y-0 opacity-100`} role="notification">
            <div className="space-y-2">
                <div className="flex items-center justify-between">
                <span onClick={() => {link ? navigate(link) : null; setClearNotification();}} className="font-medium cursor-pointer transition-colors duration-200 w-full text-left">{title}</span>
                <button
                    type="button"
                    onClick={() => setClearNotification()}
                    className={`z-100 rounded-md ${textcolor} cursor-pointer transition-colors duration-200`}
                >
                    <span className="sr-only">Close notification</span>
                    <XMarkIcon aria-hidden="true" className="size-4" />
                </button>
                </div>
                <div onClick={() => {navigate(link); setClearNotification();}} className="font-regular cursor-pointer transition-colors duration-200 text-left">
                    <span className="font-regular">{desc}</span>
                </div>
            </div>
        </div>
    )
}