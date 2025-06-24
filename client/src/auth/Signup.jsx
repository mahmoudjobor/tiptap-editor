import { useEffect, useState } from 'react'

import { Link, useNavigate } from 'react-router-dom'

import { useSocket } from '../context/SocketContext';
import { useLoading } from '../context/LoadingContext';
import headerlogo from '../assets/headerlogo.png'
import { EyeIcon, EyeSlashIcon } from '@heroicons/react/24/outline';
export default function Signup() {
    const { setIsLoading } = useLoading();
    const navigate = useNavigate();
    const socket = useSocket();
    const [formData, setFormData] = useState({
        role: '',
        firstname: '',
        lastname: '',
        email: '',
        password: '',
        institutionid: '',
        institutionname: '',
        labname: '',
    });

    const [institutions, setInstitutions] = useState([]);
    
    const [success, setSuccess] = useState(false);
    const [message, setMessage] = useState('');
    const [togglePassword, setTogglePassword] = useState(false);

    useEffect(() => {
        if(socket){
            socket.emit('institutions');
        }
    }, [socket]);
    
    useEffect(() => {
        if(socket){
            socket.on('institutions', (data) => {
                setInstitutions(data);
                // console.log("institutions",data);
            });
        }
        return () => {
            if(socket){
                socket.off('institutions');
            }
        };
    }, [socket]);

    useEffect(() => {
        if(socket){
            socket.on('signup', (data) => {
                if (data.success) {
                    console.log('User registered successfully:', data);
                    // setIsLoading(false);
                    setSuccess(true);
                    setMessage(data.message);

                    if(data.role == '1') {
                      localStorage.setItem('isAuthenticated', 'true');
                      localStorage.setItem('userid', data.userid);
                      localStorage.setItem('avatar', data.avatar);
                      localStorage.setItem('role', data.role);
                      localStorage.setItem('rolename', data.rolename);
                      localStorage.setItem('firstname', data.firstname);
                      localStorage.setItem('lastname', data.lastname);
                      localStorage.setItem('email', data.email);
                      localStorage.setItem('fullname', data.fullname);
                      localStorage.setItem('mobile', '');
                      localStorage.setItem('institutionid', data.institutionid);
                      localStorage.setItem('institutionname', data.institutionname);
                      localStorage.setItem('institutionlogo', data.institutionlogo);
                      localStorage.setItem('facultyid', '');
                      localStorage.setItem('facultyname', '');
                      localStorage.setItem('researchlabid', '');
                      localStorage.setItem('researchlabname', '');
                      localStorage.setItem('advisorid', '');
                      localStorage.setItem('advisorname', '');
                      localStorage.setItem('advisoremail', '');
                      localStorage.setItem('enrolldate', '');
                      localStorage.setItem('graduationdate', '');
                      localStorage.setItem('researchfield', '');
                      localStorage.setItem('degree', '');
                      localStorage.setItem('everify', '0');
                      localStorage.setItem('issuspend', '0');
                    }
                    else if(data.role == '2') {
                      localStorage.setItem('isAuthenticated', 'true');
                      localStorage.setItem('userid', data.userid);
                      localStorage.setItem('avatar', data.avatar);
                      localStorage.setItem('role', data.role);
                      localStorage.setItem('rolename', data.rolename);
                      localStorage.setItem('firstname', data.firstname);
                      localStorage.setItem('lastname', data.lastname);
                      localStorage.setItem('email', data.email);
                      localStorage.setItem('title', data.title);
                      localStorage.setItem('fullname', data.fullname);
                      localStorage.setItem('mobile', '');
                      localStorage.setItem('institutionid', data.institutionid);
                      localStorage.setItem('institutionname', data.institutionname);
                      localStorage.setItem('institutionlogo', data.institutionlogo);
                      localStorage.setItem('facultyid', '');
                      localStorage.setItem('facultyname', '');
                      localStorage.setItem('researchlabid', '');
                      localStorage.setItem('researchlabname', '');
                      localStorage.setItem('researchfield', '');
                      localStorage.setItem('degree', '');
                      localStorage.setItem('everify', '0');
                      localStorage.setItem('issuspend', '0');
                    }
                    else if(data.role == '3') {
                      localStorage.setItem('isAuthenticated', 'true');
                      localStorage.setItem('userid', data.userid);
                      localStorage.setItem('avatar', data.avatar);
                      localStorage.setItem('role', data.role);
                      localStorage.setItem('rolename', data.rolename);
                      localStorage.setItem('email', data.email);
                      localStorage.setItem('fullname', data.fullname);
                      localStorage.setItem('mobile', '');
                      localStorage.setItem('website', '');
                      localStorage.setItem('linkedin', '');
                      localStorage.setItem('institutionid', data.institutionid);
                      localStorage.setItem('institutionname', data.institutionname);
                      localStorage.setItem('institutionlogo', data.institutionlogo);
                      localStorage.setItem('facultyid', '');
                      localStorage.setItem('facultyname', '');
                      localStorage.setItem('affiliatedmembers', '');
                      localStorage.setItem('phdstudents', '');
                      localStorage.setItem('researchfield', '');
                      localStorage.setItem('countryid', '');
                      localStorage.setItem('cityid', '');
                      localStorage.setItem('address', '');
                      localStorage.setItem('everify', '0');
                      localStorage.setItem('issuspend', '0');
                    }
                    else if(data.role == '4') {
                      localStorage.setItem('isAuthenticated', 'true');
                      localStorage.setItem('userid', data.userid);
                      localStorage.setItem('avatar', data.avatar);
                      localStorage.setItem('role', data.role);
                      localStorage.setItem('rolename', data.rolename);
                      localStorage.setItem('email', data.email);
                      localStorage.setItem('institutiontype', '');
                      localStorage.setItem('fullname', data.fullname);
                      localStorage.setItem('mobile', '');
                      localStorage.setItem('numberofresearchlabs', '');
                      localStorage.setItem('fulltimeprofessors', '');
                      localStorage.setItem('parttimeprofessors', '');
                      localStorage.setItem('phdstudents', '');
                      localStorage.setItem('mastersstudents', '');
                      localStorage.setItem('bachelorstudents', '');
                      localStorage.setItem('numberoffaculty', '');
                      localStorage.setItem('website', '');
                      localStorage.setItem('linkedin', '');
                      localStorage.setItem('countryid', '');
                      localStorage.setItem('cityid', '');
                      localStorage.setItem('address', '');
                      localStorage.setItem('everify', '0');
                      localStorage.setItem('issuspend', '0');
                    }
                    
                    navigate('/profile');
                } else {
                    setIsLoading(false);
                    setSuccess(false);
                    setMessage(data.message);
                }
            });
            return () => {
                socket.off('signup');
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
        console.log("formData",formData);
        if(socket){
            socket.emit('signup', formData);
        }
    };
    return (
      <>
        <div className="flex min-h-full flex-1 flex-col justify-center px-6 py-12 lg:px-8">
          <div className="sm:mx-auto sm:w-full sm:max-w-sm">
            <img
              alt="My Thesis Panel"
              src={headerlogo}
              className="mx-auto h-30 w-auto"
            />
            <h2 className="mt-10 text-center text-2xl/9 font-bold tracking-tight text-green-900">
              Create new account
            </h2>
          </div>
  
          <div className="mt-5 sm:mx-auto sm:w-full sm:max-w-sm">
            <form onSubmit={handleSubmit} className="space-y-2">

            <div className="text-sm flex items-center justify-between border-b border-gray-300 my-3 py-3">
                <div className="flex items-center justify-between">
                  <label htmlFor="role" className="block text-sm/6 font-medium text-gray-900">
                    Account Type
                  </label>
                </div>
                <div className="w-1/2">
                  <select
                    id="role"
                    name="role"
                    onChange={handleChange}
                    required
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:ring-1 focus:ring-inset focus:ring-green-600 sm:text-sm/6"
                  >
                    <option value="">Select</option>
                    <option value="1">Student</option>
                    <option value="2">Advisor</option>
                    <option value="3">Research Lab</option>
                    <option value="4">Institution</option>
                  </select>
                </div>
              </div>
              
              {formData.role !== '4' && formData.role !== '3' && (
                
                <div className="text-sm">
                <div className="flex items-center justify-between">
                <label htmlFor="email" className="block text-sm/6 font-medium text-gray-900">
                  First name
                </label>
                </div>
                <div className="mt-2">
                  <input
                    id="firstname"
                    name="firstname"
                    value={formData.firstname ? formData.firstname.charAt(0).toUpperCase() + formData.firstname.slice(1) : ''}
                    type="text"
                    onChange={handleChange}
                    placeholder="Enter your first name"
                    required
                    autoComplete="firstname"
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:ring-1 focus:ring-inset focus:ring-green-600 sm:text-sm/6"
                  />
                </div>
              </div>
              )}
              {formData.role !== '4' && formData.role !== '3' && (
              <div className="text-sm">
                <div className="flex items-center justify-between">
                <label htmlFor="email" className="block text-sm/6 font-medium text-gray-900">
                  Last name
                </label>
                </div>
                <div className="mt-2">
                  <input
                    id="lastname"
                    name="lastname"
                    value={formData.lastname ? formData.lastname.charAt(0).toUpperCase() + formData.lastname.slice(1) : ''}
                    type="text"
                    onChange={handleChange}
                    placeholder="Enter your last name"
                    required
                    autoComplete="lastname"
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:ring-1 focus:ring-inset focus:ring-green-600 sm:text-sm/6"
                  />
                </div>
              </div>
              )}
              {formData.role !== '4' && (
              <div className="text-sm">
                <div className="flex items-center justify-between">
                <label htmlFor="institutionid" className="block text-sm/6 font-medium text-gray-900">
                  Institution
                </label>
                </div>
                <div className="mt-2">
                  <select
                    id="institutionid"
                    name="institutionid"
                    onChange={handleChange}
                    required
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:ring-1 focus:ring-inset focus:ring-green-600 sm:text-sm/6"
                  >
                    <option value="">Select</option>
                    {institutions.map((institution) => (
                      <option key={institution.userid} value={institution.userid}>
                        {institution.fullname}
                      </option>
                    ))}
                    <option value="0">Others</option>
                  </select>
                </div>
              </div>
              )}
              {formData.role !== '4' && formData.institutionid==='0' && (
                <div className="text-sm">
                <div className="flex items-center justify-between">
                <label htmlFor="institutionname" className="block text-sm/6 font-medium text-gray-900">
                  Institution's Name
                </label>
                </div>
                <div className="mt-2">
                  <input
                    id="institutionname"
                    name="institutionname"
                    value={formData.institutionname ? formData.institutionname.charAt(0).toUpperCase() + formData.institutionname.slice(1) : ''}
                    type="text"
                    onChange={handleChange}
                    placeholder="Enter your institution's name"
                    required
                    autoComplete="institutionname"
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:ring-1 focus:ring-inset focus:ring-green-600 sm:text-sm/6"
                  />
                </div>
              </div>
              )}

              {formData.role === '3' && (
                <div className="text-sm">
                <div className="flex items-center justify-between">
                <label htmlFor="labname" className="block text-sm/6 font-medium text-gray-900">
                  Lab's Name
                </label>
                </div>
                <div className="mt-2">
                  <input
                    id="labname"
                    name="labname"
                    value={formData.labname ? formData.labname.charAt(0).toUpperCase() + formData.labname.slice(1) : ''}
                    type="text"
                    onChange={handleChange}
                    placeholder="Enter your lab's name"
                    required
                    autoComplete="institutionname"
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:ring-1 focus:ring-inset focus:ring-green-600 sm:text-sm/6"
                  />
                </div>
              </div>
              )}    

               {formData.role === '4' && (
                <div className="text-sm">
                <div className="flex items-center justify-between">
                <label htmlFor="institutionname" className="block text-sm/6 font-medium text-gray-900">
                  Institution's Name
                </label>
                </div>
                <div className="mt-2">
                  <input
                    id="institutionname"
                    name="institutionname"
                    value={formData.institutionname ? formData.institutionname.charAt(0).toUpperCase() + formData.institutionname.slice(1) : ''}
                    type="text"
                    onChange={handleChange}
                    placeholder="Enter your institution's name"
                    required
                    autoComplete="institutionname"
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:ring-1 focus:ring-inset focus:ring-green-600 sm:text-sm/6"
                  />
                </div>
              </div>
              )}
              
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
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:ring-1 focus:ring-inset focus:ring-green-600 sm:text-sm/6"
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
              <p className="text-sm/6 text-red-500">{message}</p>
              <div className="mt-4">
                <button
                  type="submit"
                  className="flex w-full justify-center rounded-md bg-green-700 px-3 py-1.5 text-sm/6 font-semibold text-white shadow-xs hover:bg-green-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 cursor-pointer"
                >
                  Sign up
                </button>
              </div>
            </form>
            
            <div className="text-sm flex items-center justify-between mt-6">
              <p className="text-center text-sm/6 text-gray-500">
                Already a member?{' '}
                <Link to="/login" className="font-semibold text-green-900 hover:text-green-700">
                  Login
                </Link>
              </p>
            </div>
          </div>
        </div>
      </>
    )
  }
  