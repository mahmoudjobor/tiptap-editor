import { useState, useEffect } from 'react'
import {
  Dialog,
  DialogPanel,
  Disclosure,
  DisclosureButton,
  DisclosurePanel,
  Popover,
  PopoverButton,
  PopoverGroup,
  PopoverPanel,
} from '@headlessui/react'
import { Link, useNavigate, Outlet } from 'react-router-dom'
import {
  ArrowPathIcon,
  Bars3Icon,
  ChartPieIcon,
  CursorArrowRaysIcon,
  FingerPrintIcon,
  SquaresPlusIcon,
  XMarkIcon,
  BellIcon
} from '@heroicons/react/24/outline'
import { ChevronDownIcon, PhoneIcon, PlayCircleIcon } from '@heroicons/react/20/solid'

import headerlogo from '../../assets/headerlogo.png'
import avatarholder from '../../assets/avatar-holder.png'
import { useLoading } from '../../context/LoadingContext';

import { useSocket } from '../../context/SocketContext';


import { useNotification } from '../../context/NotificationContext';
import Notification from '../../components/notifications/notification';




const userNavigation = [
  { name: 'My Profile', href: '/profile' },
  { name: 'Settings', href: '#' },
  { name: 'Sign out', href: '/logout' },
]
const products = [
  { name: 'Services', description: 'Get a better understanding of your traffic', href: '#', icon: ChartPieIcon },
  { name: 'Bla', description: 'Speak directly to your customers', href: '#', icon: CursorArrowRaysIcon },
  { name: 'Bla', description: 'Your customers’ data will be safe and secure', href: '#', icon: FingerPrintIcon },
  { name: 'Bla', description: 'Connect with third-party tools', href: '#', icon: SquaresPlusIcon },
  { name: 'Bla', description: 'Build strategic funnels that will convert', href: '#', icon: ArrowPathIcon },
]
const callsToAction = [
  { name: 'Watch demo', href: '#', icon: PlayCircleIcon },
  { name: 'Contact sales', href: '#', icon: PhoneIcon },
]

export default function MemberNavbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [userinfo, setUserInfo] = useState({
    name: localStorage.getItem('fullname') || 'User',
    email: localStorage.getItem('email') || '',
    imageUrl: localStorage.getItem('avatar') || '',
    role: localStorage.getItem('role') || '',
    rolename: localStorage.getItem('rolename') || ''
  })

  const { setIsLoading } = useLoading();
  const socket = useSocket();

  const { notification } = useNotification();
   
  
  useEffect(() => {
    if (socket) {
      socket.on('notification', (data) => {
        notification({
          title: data.title,
          message: data.message,
          type: data.type
        })
      })
      socket.on('userHeaderAvatarUploaded', (response) => {
        // setLoading(false);
        // setIsLoading(false);
        console.log("response111111",response);
        if (response.success) {
            // Update local storage with new avatar
            setUserInfo({
                ...userinfo,
                imageUrl: response.data.avatar
            });
            // localStorage.setItem('avatar', response.data.avatar);
        } else {
            // setSuccess(false);
            // setMessage(response.message || 'Failed to upload avatar');
        }
    });

      return () => {
        if (socket) {
          socket.off('notification');
          socket.off('userHeaderAvatarUploaded');
        }
      };
    }
  }, [socket])

  useEffect(() => {
    // Update user object when localStorage changes
const handleStorageChange = () => {
  setUserInfo({
    name: localStorage.getItem('fullname') || 'User',
    email: localStorage.getItem('email') || '',
    imageUrl: localStorage.getItem('avatar') || '',
    role: localStorage.getItem('role') || '',
    rolename: localStorage.getItem('rolename') || ''
  });
};

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  return (
    <header className="z-50 w-full bg-white fixed top-0 shadow-lg h-16">
      <nav aria-label="" className=" mx-auto flex items-center justify-between px-3 py-2">
        
      <div className="flex lg:hidden">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="-m-2.5 inline-flex items-center justify-center rounded-md p-2.5 text-gray-700"
          >
            <span className="sr-only">Open main menu</span>
            <Bars3Icon aria-hidden="true" className="size-6" />
          </button>
        </div>
        <div className="flex lg:flex-1">
          <Link to="/" className="-m-1.5 p-1.5">
            <span className="sr-only">MTP</span>
            <img
              alt=""
              src={headerlogo}
              className="h-12 w-auto"
            />
          </Link>
        </div>
        <div className="flex lg:hidden items-center space-x-2">
        <Popover className="relative">
            <PopoverButton className="flex items-center gap-x-1 text-sm/6 font-semibold text-gray-900 cursor-pointer">
              <BellIcon aria-hidden="true" className="size-5 flex-none text-gray-400" />
            </PopoverButton>

            <PopoverPanel
              transition
              className="absolute top-full right-0 z-10 mt-3 w-[200px] max-w-sm overflow-hidden rounded-2xl bg-white shadow-lg ring-1 ring-gray-900/5 transition data-closed:translate-y-1 data-closed:opacity-0 data-enter:duration-200 data-enter:ease-out data-leave:duration-150 data-leave:ease-in"
            >
              <div className="p-2">
                {userNavigation.map((item) => (
                  <div
                    key={item.name}
                    className="group relative flex items-start gap-x-6 rounded-lg p-2 text-sm/6 hover:bg-gray-50"
                  >
                    <div className="flex-auto">
                      <Link to={item.href} className="block font-semibold text-gray-900 text-left text-sm">
                        {item.name}
                        <span className="absolute inset-0" />
                        <p className="text-gray-600 text-left text-xs">{item.name}</p>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </PopoverPanel>
          </Popover>

          <Popover className="relative">
            <PopoverButton className="flex items-center gap-x-1 text-sm/6 font-semibold text-gray-900 cursor-pointer">
            {userinfo.imageUrl ? (
                <img 
                  alt="" 
                  src={userinfo.imageUrl} 
                  className="size-8 rounded-full hover:shadow-md"
                  onError={(e) => {
                    e.currentTarget.src = avatarholder;
                  }}
                />
              ) : (
                <div className="flex items-center justify-center w-8 h-8 bg-gray-100 rounded-full border-gray-200 border hover:shadow-md">
                  <span className="text-green-900">{userinfo.name.charAt(0)}</span>
                </div>
              )}
            </PopoverButton>
            <PopoverPanel
              transition
              className="absolute top-full right-0 z-10 mt-3 w-[200px] max-w-sm overflow-hidden rounded-2xl bg-white shadow-lg ring-1 ring-gray-900/5 transition data-closed:translate-y-1 data-closed:opacity-0 data-enter:duration-200 data-enter:ease-out data-leave:duration-150 data-leave:ease-in"
            >
              <div className="p-2">
              <p className="text-green-900 text-sm/6 font-semibold">{userinfo.name} ({userinfo.rolename})</p>
                {userNavigation.map((item) => (
                  <div
                    key={item.name}
                    className="group relative flex items-start gap-x-6 rounded-lg p-2 text-sm/6 hover:bg-gray-50"
                  >
                    <div className="flex-auto">
                      <Link to={item.href} className="block font-semibold text-gray-900 text-left text-xs">
                        {item.name}
                        <span className="absolute inset-0" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </PopoverPanel>
          </Popover>
        </div>
        <PopoverGroup className="hidden lg:flex lg:gap-x-12">
          {/* <Popover className="relative">
            <PopoverButton className="flex items-center gap-x-1 text-sm/6 font-semibold text-gray-900 cursor-pointer">
              MTP
              <ChevronDownIcon aria-hidden="true" className="size-5 flex-none text-gray-400" />
            </PopoverButton>

            <PopoverPanel
              transition
              className="absolute top-full -left-8 z-10 mt-3 w-screen max-w-md overflow-hidden rounded-3xl bg-white shadow-lg ring-1 ring-gray-900/5 transition data-closed:translate-y-1 data-closed:opacity-0 data-enter:duration-200 data-enter:ease-out data-leave:duration-150 data-leave:ease-in"
            >
              <div className="p-4">
                {products.map((item) => (
                  <div
                    key={item.name}
                    className="group relative flex items-start gap-x-6 rounded-lg p-4 text-sm/6 hover:bg-gray-50"
                  >
                    <div className="flex size-11 flex-none items-center justify-center rounded-lg bg-gray-50 group-hover:bg-white">
                      <item.icon aria-hidden="true" className="size-6 text-gray-600 group-hover:text-indigo-600" />
                    </div>
                    <div className="flex-auto">
                      <Link to={item.href} className="block font-semibold text-gray-900 text-left">
                        {item.name}
                        <span className="absolute inset-0" />
                      </Link>
                      <p className="mt-1 text-gray-600 text-left">{item.description}</p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-2 divide-x divide-gray-900/5 bg-gray-50">
                {callsToAction.map((item) => (
                  <Link
                    key={item.name}
                    to={item.href}
                    className="flex items-center justify-center gap-x-2.5 p-3 text-sm/6 font-semibold text-gray-900 hover:bg-gray-100"
                  >
                    <item.icon aria-hidden="true" className="size-5 flex-none text-gray-400" />
                    {item.name}
                  </Link>
                ))}
              </div>
            </PopoverPanel>
          </Popover> */}

          <Link to="/dashboard" className="text-sm/6 font-semibold text-gray-900">
            Dashboard
          </Link>
          <Link to="/profile" className="text-sm/6 font-semibold text-gray-900">
            Profile
          </Link>
        </PopoverGroup>
        <div className="hidden lg:flex lg:flex-1 lg:justify-end items-center space-x-4">
          <Popover className="relative">
            <PopoverButton className="flex items-center gap-x-1 text-sm/6 font-semibold text-gray-900 cursor-pointer">
              <BellIcon aria-hidden="true" className="size-5 flex-none text-gray-400" />
            </PopoverButton>

            <PopoverPanel
              transition
              className="absolute top-full right-0 z-10 mt-3 w-[250px] max-w-sm overflow-hidden rounded-2xl bg-white shadow-lg ring-1 ring-gray-900/5 transition data-closed:translate-y-1 data-closed:opacity-0 data-enter:duration-200 data-enter:ease-out data-leave:duration-150 data-leave:ease-in"
            >
              <div className="p-2">
                {userNavigation.map((item) => (
                  <div
                    key={item.name}
                    className="group relative flex items-start gap-x-6 rounded-lg p-2 text-sm/6 hover:bg-gray-50"
                  >
                    <div className="flex-auto">
                      <Link to={item.href} className="block font-semibold text-gray-900 text-left text-sm">
                        {item.name}
                        <span className="absolute inset-0" />
                        <p className="text-gray-600 text-left text-xs">{item.name}</p>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </PopoverPanel>
          </Popover>
        
          <Popover className="relative">
            <PopoverButton className="flex items-center gap-x-1 text-sm/6 font-semibold text-gray-900 cursor-pointer">
            {userinfo.imageUrl ? (
                <img 
                  alt="" 
                  src={userinfo.imageUrl} 
                  className="size-8 rounded-full hover:shadow-md"
                  onError={(e) => {
                    e.currentTarget.src = avatarholder;
                  }}
                />
              ) : (
                <div className="flex items-center justify-center w-8 h-8 bg-gray-100 rounded-full border-gray-200 border hover:shadow-md">
                  <span className="text-green-900">{userinfo.name.charAt(0)}</span>
                </div>
              )}
            </PopoverButton>

            <PopoverPanel
              transition
              className="absolute top-full right-0 z-10 mt-3 w-[200px] max-w-sm overflow-hidden rounded-2xl bg-white shadow-lg ring-1 ring-gray-900/5 transition data-closed:translate-y-1 data-closed:opacity-0 data-enter:duration-200 data-enter:ease-out data-leave:duration-150 data-leave:ease-in"
            >
              <div className="p-2">
              <p className="text-green-900 text-sm/6 font-semibold">{userinfo.name} <span className="text-gray-600 text-xs">| {userinfo.rolename}</span></p>
                {userNavigation.map((item) => (
                  <div
                    key={item.name}
                    className="group relative flex items-start gap-x-6 rounded-lg p-2 text-sm/6 hover:bg-gray-50"
                  >
                    <div className="flex-auto">
                      <Link to={item.href} className="block font-semibold text-gray-900 text-left text-xs">
                        {item.name}
                        <span className="absolute inset-0" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </PopoverPanel>
          </Popover>
        </div>
      </nav>
      <Dialog open={mobileMenuOpen} onClose={setMobileMenuOpen} className="lg:hidden">
        <div className="fixed inset-0 z-10" />
        <DialogPanel className="fixed inset-y-0 right-0 z-10 w-full overflow-y-auto bg-white px-6 py-6 sm:max-w-sm sm:ring-1 sm:ring-gray-900/10">
          <div className="flex items-center justify-between">
            
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="-m-2.5 rounded-md p-2.5 text-gray-700"
            >
              <span className="sr-only">Close menu</span>
              <XMarkIcon aria-hidden="true" className="size-6" />
            </button>
            
          </div>
          <div className="mt-6 flow-root">
            <div className="-my-6 divide-y divide-gray-500/10">
              <div className="space-y-2 py-6">
                <Disclosure as="div" className="-mx-3">
                  <DisclosureButton className="group flex w-full items-center justify-between rounded-lg py-2 pr-3.5 pl-3 text-base/7 font-semibold text-gray-900 hover:bg-gray-50">
                    Product
                    <ChevronDownIcon aria-hidden="true" className="size-5 flex-none group-data-open:rotate-180" />
                  </DisclosureButton>
                  <DisclosurePanel className="mt-2 space-y-2">
                    {[...products, ...callsToAction].map((item) => (
                      <DisclosureButton
                        key={item.name}
                        as={Link}
                        to={item.href}
                        className="block rounded-lg py-2 pr-3 pl-6 text-sm/7 font-semibold text-gray-900 hover:bg-gray-50"
                      >
                        {item.name}
                      </DisclosureButton>
                    ))}
                  </DisclosurePanel>
                </Disclosure>
                <Link
                  to="#"
                  className="-mx-3 block rounded-lg px-3 py-2 text-base/7 font-semibold text-gray-900 hover:bg-gray-50"
                >
                  Features
                </Link>
                <Link
                  to="#"
                  className="-mx-3 block rounded-lg px-3 py-2 text-base/7 font-semibold text-gray-900 hover:bg-gray-50"
                >
                  Marketplace
                </Link>
                <Link
                  to="#"
                  className="-mx-3 block rounded-lg px-3 py-2 text-base/7 font-semibold text-gray-900 hover:bg-gray-50"
                >
                  Company
                </Link>
              </div>
            </div>
          </div>
        </DialogPanel>
      </Dialog>
      {notification && (
                <Notification
                    title={notification.title}
                    desc={notification.desc}
                    link={notification.link}
                    type={notification.type}
                    textcolor={notification.textcolor}
                    setClearNotification={notification.setClearNotification}
                />
            )}
    </header>
  )
}
