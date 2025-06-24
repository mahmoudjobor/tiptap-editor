import { useEffect, useState } from 'react'
import { useSocket } from '../context/SocketContext';
import { useLoading } from '../context/LoadingContext';
import headerlogo from '../assets/headerlogo.png'
import { EyeIcon, EyeSlashIcon } from '@heroicons/react/24/outline';
import { useNotification } from '../context/NotificationContext';

import { Link, useNavigate, Outlet } from 'react-router-dom'


export default function Login() {
    const { setIsLoading } = useLoading();
    const navigate = useNavigate();
    const socket = useSocket();
    const [formData, setFormData] = useState({
        email: '',
        password: '',
    });
    const [success, setSuccess] = useState(false);
    const [message, setMessage] = useState('');
    const [togglePassword, setTogglePassword] = useState(false);

    const { setNotification } = useNotification();
    
    useEffect(() => {
        if (socket) {
            socket.on('login', (data) => {
                if (data.success) {
                    console.log(data);
                    // setIsLoading(false);
                    setSuccess(true);
                    setMessage(data.message);
                    if(data.role == '1') {
                      localStorage.setItem('isAuthenticated', 'true');
                      localStorage.setItem('userid', data.userid);
                      localStorage.setItem('avatar', data.avatar);
                      localStorage.setItem('role', data.role);
                      localStorage.setItem('rolename', data.rolename);
                      localStorage.setItem('firstname', data.firstname || '');
                      localStorage.setItem('lastname', data.lastname || '');
                      localStorage.setItem('email', data.email || '');
                      localStorage.setItem('fullname', data.fullname || '');
                      localStorage.setItem('mobile', data.mobile || '');
                      localStorage.setItem('institutionid', data.institutionid || '');
                      localStorage.setItem('institutionname', data.institutionname || '');
                      localStorage.setItem('institutionlogo', data.institutionlogo || '');
                      localStorage.setItem('facultyid', data.facultyid || '');
                      localStorage.setItem('facultyname', data.facultyname || '');
                      localStorage.setItem('researchlabid', data.researchlabid || '');
                      localStorage.setItem('researchlabname', data.researchlabname || '');
                      localStorage.setItem('researchlablogo', data.researchlablogo || '');
                      localStorage.setItem('advisorid', data.advisorid || '');
                      localStorage.setItem('advisorname', data.advisorname || '');
                      localStorage.setItem('advisoremail', data.advisoremail || '');
                      localStorage.setItem('enrolldate', data.enrolldate || '');
                      localStorage.setItem('graduationdate', data.graduationdate || '');
                      localStorage.setItem('researchfield', data.researchfield || '');
                      localStorage.setItem('degree', data.degree || '');
                      localStorage.setItem('everify', data.everify || '0');
                      localStorage.setItem('issuspend', data.issuspend || '0');
                    }
                    else if(data.role == '2') {
                      localStorage.setItem('isAuthenticated', 'true');
                      localStorage.setItem('userid', data.userid);
                      localStorage.setItem('avatar', data.avatar);
                      localStorage.setItem('role', data.role);
                      localStorage.setItem('rolename', data.rolename);
                      localStorage.setItem('firstname', data.firstname || '');
                      localStorage.setItem('lastname', data.lastname || '');
                      localStorage.setItem('email', data.email || '');
                      localStorage.setItem('title', data.title || '');
                      localStorage.setItem('fullname', data.fullname || '');
                      localStorage.setItem('mobile', data.mobile || '');
                      localStorage.setItem('institutionid', data.institutionid || '');
                      localStorage.setItem('institutionname', data.institutionname || '');
                      localStorage.setItem('institutionlogo', data.institutionlogo || '');
                      localStorage.setItem('facultyid', data.facultyid || '');
                      localStorage.setItem('facultyname', data.facultyname || '');
                      localStorage.setItem('researchlabid', data.researchlabid || '');
                      localStorage.setItem('researchlabname', data.researchlabname || '');
                      localStorage.setItem('researchfield', data.researchfield || '');
                      localStorage.setItem('degree', data.degree || '');
                      localStorage.setItem('everify', data.everify || '0');
                      localStorage.setItem('issuspend', data.issuspend || '0');
                    }
                    else if(data.role == '3') {
                      localStorage.setItem('isAuthenticated', 'true');
                      localStorage.setItem('userid', data.userid);
                      localStorage.setItem('avatar', data.avatar);
                      localStorage.setItem('role', data.role);
                      localStorage.setItem('rolename', data.rolename);
                      localStorage.setItem('firstname', data.firstname);
                      localStorage.setItem('lastname', data.lastname);
                      localStorage.setItem('email', data.email);
                      localStorage.setItem('fullname', data.fullname || '');
                      localStorage.setItem('mobile', data.mobile || '');
                      localStorage.setItem('website', data.website || '');
                      localStorage.setItem('linkedin', data.linkedin || '');
                      localStorage.setItem('institutionid', data.institutionid || '');
                      localStorage.setItem('institutionname', data.institutionname || '');
                      localStorage.setItem('institutionlogo', data.institutionlogo || '');
                      localStorage.setItem('facultyid', data.facultyid || '');
                      localStorage.setItem('facultyname', data.facultyname || '');
                      localStorage.setItem('affiliatedmembers', data.affiliatedmembers || '');
                      localStorage.setItem('phdstudents', data.phdstudents || '');
                      localStorage.setItem('researchfield', data.researchfield || '');
                      localStorage.setItem('countryid', data.countryid || '');
                      localStorage.setItem('cityid', data.cityid || '');
                      localStorage.setItem('address', data.address || '');
                      localStorage.setItem('everify', data.everify || '0');
                      localStorage.setItem('issuspend', data.issuspend || '0');
                    }
                    else if(data.role == '4') {
                      localStorage.setItem('isAuthenticated', 'true');
                      localStorage.setItem('userid', data.userid);
                      localStorage.setItem('avatar', data.avatar);
                      localStorage.setItem('role', data.role);
                      localStorage.setItem('rolename', data.rolename);
                      localStorage.setItem('firstname', data.firstname || '');
                      localStorage.setItem('lastname', data.lastname || '');
                      localStorage.setItem('email', data.email || '');
                      localStorage.setItem('institutiontype', data.institutiontype || '0');
                      localStorage.setItem('fullname', data.fullname || '');
                      localStorage.setItem('mobile', data.mobile || '');
                      localStorage.setItem('numberofresearchlabs', data.numberofresearchlabs || '');
                      localStorage.setItem('fulltimeprofessors', data.fulltimeprofessors || '');
                      localStorage.setItem('parttimeprofessors', data.parttimeprofessors || '');
                      localStorage.setItem('phdstudents', data.phdstudents || '');
                      localStorage.setItem('mastersstudents', data.mastersstudents || '');
                      localStorage.setItem('bachelorstudents', data.bachelorstudents || '');
                      localStorage.setItem('numberoffaculty', data.numberoffaculty || '');
                      localStorage.setItem('website', data.website || '');
                      localStorage.setItem('linkedin', data.linkedin || '');
                      localStorage.setItem('countryid', data.countryid || '');
                      localStorage.setItem('cityid', data.cityid || '');
                      localStorage.setItem('address', data.address || '');
                      localStorage.setItem('everify', data.everify || '0');
                      localStorage.setItem('issuspend', data.issuspend || '0');
                    }

                    if(data.mobile == null || data.universityid == null) {
                      setNotification({
                          title: 'Incomplete Profile',
                          desc: 'Please complete your profile information',
                          link: '/profile',
                          type: 'bg-red-500 dark:bg-red-600',
                          textcolor: 'text-white dark:text-gray-300',
                          setClearNotification: () => setNotification(null)
                      });
                  }
                    // if(data.role == '1' && (data.mobile == null || data.universityid == null || data.facultyid == null || data.program == null || data.supervisorid == null || data.supervisoremail == null || data.enrolldate == null || data.graduationdate == null)) {
                    //   socket.emit('sendNotification', {token: data.token, notification: 'Please complete your profile'});
                    // }

                    
                    navigate('/dashboard');
                } else {
                    setIsLoading(false);
                    setSuccess(false);
                    setMessage(data.message);
                }
            });
            return () => {
                socket.off('login');
            };
        }
    }, [success, setIsLoading, navigate, socket]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData({
            ...formData,
            [name]: value
        });
        setMessage('');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        console.log(formData);
        if (socket) {
            socket.emit('login', formData);
        }
    };
    return (
      <>
        {/*
          This example requires updating your template:
  
          ```
          <html class="h-full bg-white">
          <body class="h-full">
          ```
        */}
        <div className="flex min-h-full flex-1 flex-col justify-center px-6 py-12 lg:px-8">
          <div className="sm:mx-auto sm:w-full sm:max-w-sm">
            <img
              alt="My Thesis Panel"
              src={headerlogo}
              className="mx-auto h-30 w-auto"
            />
            <h2 className="mt-10 text-center text-2xl/9 font-bold tracking-tight text-green-900">
              Sign in to your account
            </h2>
          </div>
  
          <div className="mt-5 sm:mx-auto sm:w-full sm:max-w-sm">
            <form onSubmit={handleSubmit} className="space-y-2">
              <div className="text-sm">
                <div className="flex items-center justify-between">
                <label htmlFor="email" className="block text-sm/6 font-medium text-gray-900">
                  Email address
                </label>
                </div>
                <div className="mt-2">
                  <input
                    id="email"
                    name="email"
                    type="email"
                    onChange={handleChange}
                    placeholder="Enter your email"
                    required
                    autoComplete="email"
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:ring-1 focus:ring-inset focus:ring-green-600 sm:text-sm/6"
                  />
                </div>
              </div>
  
              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="password" className="block text-sm/6 font-medium text-gray-900">
                    Password
                  </label>
                </div>
                <div className="mt-2 relative">
                  <div className="absolute inset-y-0 right-0 pr-3 flex items-center text-sm leading-5">
                    <button type="button" onClick={() => setTogglePassword(!togglePassword)}>
                      <span className="sr-only">Show password as text</span>
                      {togglePassword ? <EyeSlashIcon className="h-5 w-5 text-gray-400" aria-hidden="true" /> : <EyeIcon className="h-5 w-5 text-gray-400" aria-hidden="true" />}
                    </button>
                  </div>
                  <input
                    id="password"
                    name="password"
                    type={togglePassword ? 'text' : 'password'}
                    onChange={handleChange}
                    placeholder="Enter your password"
                    required
                    autoComplete="current-password"
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:ring-1 focus:ring-inset focus:ring-green-600 sm:text-sm/6"
                  />

                </div>
              </div>
              
              
            <p className="text-sm mt-2 text-red-500">{message}</p>
              <div className="mt-4">
                <button
                  type="submit"
                  className="flex w-full justify-center rounded-md bg-green-700 px-3 py-1.5 text-sm/6 font-semibold text-white shadow-xs hover:bg-green-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 cursor-pointer"
                >
                  Sign in
                </button>
              </div>
            </form>
            
            <div className="text-sm flex items-center justify-between mt-6">
              <p className="text-center text-sm/6 text-gray-500">
                Not a member?{' '}
                <Link to="/signup" className="font-semibold text-green-900 hover:text-green-700">
                  Sign up
                </Link>
            </p>
            <div className="text-sm">
                <Link to="/forgetpassword" className="font-semibold text-green-900 hover:text-green-700">
                    Forgot password?
                </Link>
            </div>
            </div>
          </div>
        </div>
      </>
    )
  }
  