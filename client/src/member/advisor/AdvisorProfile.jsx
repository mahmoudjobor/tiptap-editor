import { useState, useEffect } from 'react'; 
import { PhotoIcon, UserCircleIcon } from '@heroicons/react/24/solid'


import { PencilIcon } from '@heroicons/react/24/outline'
import { ChevronDownIcon } from '@heroicons/react/16/solid'
import GeneralAdvisor from '../components/profile/GeneralAdvisor';
import { useLoading } from '../../context/LoadingContext';
import { useSocket } from '../../context/SocketContext';
import { Link,useNavigate } from 'react-router-dom';

import Card from "../../components/card";

import { TagField } from '../../components/input/tags';

import avatarholder from '../../assets/avatar-holder.png'

export default function AdvisorProfile() {
    const socket = useSocket();
    const [titles, setTitles] = useState([]);   
    const [labs, setLabs] = useState([]);   
    const { setIsLoading } = useLoading();
    const [success, setSuccess] = useState(false);
    const [message, setMessage] = useState('');
    
    const [changeAvatar, setChangeAvatar] = useState(false);
    const [newAvatar, setNewAvatar] = useState('');

    const [researchlabname, setResearchlabname] = useState('');
    const [researchlablogo, setResearchlablogo] = useState('');
    const [generalLoading, setGeneralLoading] = useState(false);

    // Add state for all fields
    const [formData, setFormData] = useState({
        id: localStorage.getItem('userid') || '',
        title: localStorage.getItem('title') || '',
        firstname: localStorage.getItem('firstname') || '',
        lastname: localStorage.getItem('lastname') || '',
        mobile: localStorage.getItem('mobile') || '',
        facultyname: localStorage.getItem('facultyname') || '',
        researchlabid: localStorage.getItem('researchlabid') || '',
        researchlabname: localStorage.getItem('researchlabname') || '',
        researchfield: localStorage.getItem('researchfield') || ''
    });

    useEffect(() => {
        if (socket) {
            
            socket.emit('getlabs');
            socket.emit('getadvisortitles');
            if(localStorage.getItem("researchlabid") !== '0'){
                // setIsLoading(true);
                setGeneralLoading(true);
                socket.emit('getResearchlabByUserId', 
                    {
                      labid: localStorage.getItem("researchlabid")
                    });
                }
            else{
                setGeneralLoading(true);
                setResearchlabname(formData.researchlabname);
                setResearchlablogo('');
                setGeneralLoading(false);
            }
        }
    }, [socket,researchlabname]);

    const handleChange = (e) => {
        if(formData.researchlabid === '0'){
            console.log('researchlabid is 0');
            
            localStorage.setItem('researchlabname' ,formData.researchlabname)
            setResearchlabname(formData.researchlabname)
            setFormData({
                ...formData,
                researchlabname: formData.researchlabname
            })
        }
        const { name, value } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    // Update form submission
    const handleSubmit = (e) => {
        console.log(formData);
        
        
        setIsLoading(true);
        e.preventDefault();
        if (socket) {
            socket.emit('updateadvisor', formData);
            
        }
        console.log(formData);
    };

    const uploadImage = () => {
        if (!newAvatar && !socket) return;
        
        // Emit the image data to the server
        socket.emit('uploadUserAvatar', {
            role: localStorage.getItem('role'),
            userId: localStorage.getItem('userid'), // Make sure to get the correct user ID
            avatar: newAvatar
        });
    
        // Set loading state
        // setLoading(true);
        setIsLoading(true);

        
    }

    useEffect(() => {
        if (socket) {
            socket.on('advisorupdated', (data) => {
                
                if (data.success) {
                    // Update local storage
                    localStorage.setItem('title', data.data.title || '');
                    localStorage.setItem('firstname', data.data.firstname || '');
                    localStorage.setItem('lastname', data.data.lastname || '');
                    localStorage.setItem('mobile', data.data.mobile || '');
                    localStorage.setItem('facultyname', data.data.facultyname || '');
                    localStorage.setItem('researchlabid', data.data.researchlabid || '');
                    localStorage.setItem('researchlabname', data.data.researchlabid==="0"?data.data.researchlabname:'');
                    localStorage.setItem('researchfield', data.data.researchfield || '');
                    
                    setSuccess(true);
                    setMessage(data.message);
                    if(data.data.researchlabid !== '0'){
                        getResearchlabByUserId();
                        // alert('3');
                    }
                    else{
                        setIsLoading(false);
                    }
                    // setIsLoading(false);
                    // navigate('/dashboard');
                } else {
                    setSuccess(false);
                    setMessage(data.message);
                }
                setIsLoading(false);
            });
            

            // Listen for the response
        socket.on('userAvatarUploaded', (response) => {
            console.log("response111111",response);
            
            // setLoading(false);
            setIsLoading(false);
            if (response.success) {
                // Update local storage with new avatar
                localStorage.setItem('avatar', response.data.avatar);
                // Reset the changeAvatar state
                setChangeAvatar(false);
                setNewAvatar('');
                // Show success message
                setSuccess(true);
                setMessage('Avatar updated successfully');
            } else {
                setSuccess(false);
                setMessage(response.message || 'Failed to upload avatar');
            }
        });

        socket.on('labslist', (data) => {
            setLabs(data);
        });
        socket.on('advisortitleslist', (data) => {
            setTitles(data);
        });

        

        }
        return () => {
            if (socket) {
                socket.off('advisorupdated');
                socket.off('userAvatarUploaded');
                socket.off('labslist');
                socket.off('advisortitleslist');
            }
        };
    }, [socket]);


    useEffect(() => {
        if (socket) {
            if(localStorage.getItem("researchlabid") !== '0'){
                getResearchlabByUserId();
                }
            else{
                setResearchlabname(formData.researchlabname);
                setResearchlablogo('');
            }

            socket.on('researchlabdetails', (response) => {
                console.log("response111111", response);
                if (response && response.fullname !== undefined) {
                    setResearchlabname(response.fullname);
                    setResearchlablogo(response.avatar);
                    setGeneralLoading(false);
                }
                // setIsLoading(false);
            });
            return () => {
                if (socket) {
                    socket.off('researchlabdetails');
                }
            };
        }
    }, [socket]);

    useEffect(() => {
        if (success) {
            // After successful update, fetch the updated research lab details
            if (socket) {
                socket.emit('getResearchlabByUserId', 
                    {
                        labid: localStorage.getItem("researchlabid")
                    }
                );
            }
        }
    }, [success, socket]);
    
    function getResearchlabByUserId() {
        if (socket) {
            socket.emit('getResearchlabByUserId', 
                {
                  labid: localStorage.getItem("researchlabid")
                });
        }
    }


    // Add these functions to AdvisorProfile.jsx:
    
    // Function to add a new tag
    const addTag = (tag) => {
        console.log(tag);
        
        setFormData(prev => ({
            ...prev,
            researchfield: (prev.researchfield ? prev.researchfield + ',' : '') + tag
        }));
        console.log(formData.researchfield);
    };

    // Function to remove a tag
    const removeTag = (tag) => {
        setFormData(prev => {
            const tags = (prev.researchfield || '').split(',').filter(t => t.trim() !== tag.trim());
            return {
                ...prev,
                researchfield: tags.join(',')
            };
        });
    };
    
  return (
    <div className="flex min-h-full flex-1 flex-col justify-center">
        <div className="w-ful mt-3 flex h-fit flex-col gap-5 lg:grid lg:grid-cols-12">
            <div className="col-span-4 lg:!mb-0">
                <Card extra={"w-full h-full p-3 shadow-lg"}>
                    {/* Header */}
                    <div className="mt-2 mb-8 w-full flex flex-col justify-center items-center gap-2">
                        <img 
                            alt="" 
                            src={localStorage.getItem("avatar")!==''?localStorage.getItem("avatar"):avatarholder} 
                            className="size-20 rounded-full hover:shadow-md"
                            onError={(e) => {
                            e.currentTarget.src = avatarholder;
                            }}
                        />
                        <h4 className="px-2 text-3xl font-bold text-navy-700 dark:text-white text-green-900">
                        {localStorage.getItem("fullname")}
                        </h4>
                    </div>
                    {/* Cards */}
                    <div className="grid grid-cols-1 gap-4 px-2">
                    <div className="flex flex-col items-start rounded-2xl bg-gray-50 border-1 border-gray-200 bg-clip-border px-3 py-4 dark:!bg-navy-700 dark:shadow-none space-x-2">
                        <p className="text-sm text-navy-900 mb-2">Institution</p>
                        <div className="flex items-center space-x-2">
                        <img 
                            alt="" 
                            src={localStorage.getItem("institutionlogo")!==''?localStorage.getItem("institutionlogo"):avatarholder} 
                            className="size-8 rounded-full hover:shadow-md"
                            onError={(e) => {
                            e.currentTarget.src = avatarholder;
                            }}
                        />
                        <p className="text-base font-medium text-green-900 dark:text-white">
                            {localStorage.getItem("institutionname")}
                        </p>
                        </div>
                        </div>

                        {researchlabname && (
                            <div className="flex flex-col items-start rounded-2xl bg-gray-50 border-1 border-gray-200 bg-clip-border px-3 py-4 dark:!bg-navy-700 dark:shadow-none space-x-2">
                            <p className="text-sm text-navy-900 mb-2">Laboratory</p>
                            <div className="flex items-center space-x-2">
                            <img 
                                alt="" 
                            src={(!researchlablogo || researchlablogo==='' || researchlablogo===null)?avatarholder:researchlablogo} 
                            className="size-8 rounded-full hover:shadow-md"
                            onError={(e) => {
                            e.currentTarget.src = avatarholder;
                            }}
                        />
                        <p className="text-base font-medium text-green-900 dark:text-white">
                            {researchlabname}
                        </p>
                        </div>
                        </div>
                        )}

                    </div>
                </Card>
            </div>
            <div className="col-span-8 lg:!mb-0">
                <form onSubmit={handleSubmit}>
                <div className="space-y-12">
                    <div className="border-b border-gray-900/10 pb-12">

                        <div className="mt-10 space-y-4">

                        <div>
                            <div className="relative mt-2 mb-8 w-full flex flex-col justify-center items-center gap-2">
                                <div className="relative">
                                    <img 
                                        alt="" 
                                        src={newAvatar!==''?newAvatar:localStorage.getItem("avatar")!==''?localStorage.getItem("avatar"):avatarholder} 
                                        style={{ objectFit: 'cover' }}
                                        className="size-25 rounded-full hover:shadow-md cursor-pointer"
                                        onClick={()=> setChangeAvatar(!changeAvatar)}
                                        onError={(e) => {
                                            e.currentTarget.src = avatarholder;
                                        }}
                                    />
                                    
                                        <label className="absolute bottom-0 right-0 flex items-center justify-center shadow-md w-7 h-7 p-1 border-2 border-gray-300 rounded-full bg-white cursor-pointer hover:bg-gray-100 hover:border-gray-400">
                                            <PencilIcon className="size-3 text-green-900" />
                                            <input
                                                type="file"
                                                accept="image/*"
                                                className="hidden"
                                                onChange={(e) => {
                                                    const file = e.target.files[0];
                                                    if (file) {
                                                        const reader = new FileReader();
                                                        reader.onloadend = () => {
                                                            setNewAvatar(reader.result);
                                                        };
                                                        reader.readAsDataURL(file);
                                                    }
                                                }}
                                            />
                                        </label>
                                        
                                </div>
                                
                            </div>
                            
                            </div>

                            {newAvatar!=='' && (
                                <div className="flex items-center justify-center gap-2">
                                <button
                                    type="button"
                                    className="flex items-center justify-center py-2 px-4 rounded-md bg-green-700 text-white cursor-pointer hover:bg-green-900 hover:shadow-md"
                                    onClick={() => {setChangeAvatar(false); setNewAvatar('')}}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    className="flex items-center justify-center py-2 px-4 rounded-md bg-green-700 text-white cursor-pointer hover:bg-green-900 hover:shadow-md"
                                    onClick={() => uploadImage()}
                                >
                                    Save
                                </button>
                                </div>
                            )}
                            <div className="col-span-full flex space-x-4">
                                <div className="col-span-full  w-1/5">
                                    <label htmlFor="title" className="text-left block text-sm/6 font-medium text-gray-900">
                                        Title
                                    </label>
                                    <div className="mt-1">
                                        <select
                                            id="title"
                                            name="title"
                                            value={formData.title}
                                            onChange={handleChange}
                                            className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:ring-1 focus:ring-inset focus:ring-green-600 sm:text-sm/6"
                                        >
                                            <option value="">Select Title</option>
                                            {titles.map((title) => (
                                                <option key={title.id} value={title.id}>
                                                    {title.title}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                                <div className="col-span-full  w-2/5">
                                    <label htmlFor="firstname" className="text-left block text-sm/6 font-medium text-gray-900">
                                        First Name
                                    </label>
                                    <div className="mt-1">
                                        <input
                                        id="firstname"
                                        name="firstname"
                                        type="text"
                                        value={formData.firstname ? formData.firstname.charAt(0).toUpperCase() + formData.firstname.slice(1) : ''}
                                        onChange={handleChange}
                                        placeholder="Enter your first name"
                                        required
                                        className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:ring-1 focus:ring-inset focus:ring-green-600 sm:text-sm/6"
                                        />
                                    </div>
                                </div>

                                <div className="col-span-full  w-2/5">
                                    <label htmlFor="lastname" className="text-left block text-sm/6 font-medium text-gray-900">
                                        Last Name
                                    </label>
                                    <div className="mt-1">
                                        <input
                                        id="lastname"
                                        name="lastname"
                                        type="text"
                                        value={formData.lastname ? formData.lastname.charAt(0).toUpperCase() + formData.lastname.slice(1) : ''}
                                        onChange={handleChange}
                                        placeholder="Enter your last name"
                                        required
                                        className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:ring-1 focus:ring-inset focus:ring-green-600 sm:text-sm/6"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="col-span-full">
                                <label htmlFor="mobile" className="text-left block text-sm/6 font-medium text-gray-900">
                                    Mobile
                                </label>
                                <div className="mt-1">
                                    <input
                                    id="mobile"
                                    name="mobile"
                                    type="text"
                                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:ring-1 focus:ring-inset focus:ring-green-600 sm:text-sm/6"
                                    value={formData.mobile}
                                    onChange={handleChange}
                                    />
                                </div>
                            </div>

                            <div className="col-span-full flex space-x-4">
                                <div className="col-span-full w-1/2">
                                    <label htmlFor="facultyname" className="text-left block text-sm/6 font-medium text-gray-900">
                                    Faculty
                                    </label>
                                    <div className="mt-1">
                                        <input
                                        id="facultyname"
                                        name="facultyname"
                                        type="text"
                                        className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:ring-1 focus:ring-inset focus:ring-green-600 sm:text-sm/6"
                                            value={formData.facultyname ? formData.facultyname.charAt(0).toUpperCase() + formData.facultyname.slice(1) : ''}
                                        onChange={handleChange}
                                        />
                                    </div>
                                </div>
                                <div className="col-span-full w-1/2">
                                    <label htmlFor="researchlabid" className="text-left block text-sm/6 font-medium text-gray-900">
                                    Laboratory
                                    </label>
                                    <div className="mt-1">
                                        <select
                                        id="researchlabid"
                                        name="researchlabid"
                                        value={formData.researchlabid}
                                        onChange={handleChange}
                                        className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:ring-1 focus:ring-inset focus:ring-green-600 sm:text-sm/6"
                                        >
                                            <option value="">Select Laboratory</option>
                                            {labs.map((lab) => (
                                                <option key={lab.userid} value={lab.userid}>
                                                    {lab.fullname}
                                                </option>
                                            ))}
                                            <option value="0">Other</option>
                                        </select>
                                    </div>
                                </div>
                            </div>
                            

                            {formData.researchlabid==='0' && (
                            <div className="text-sm">
                                <div className="flex items-center justify-between">
                                <label htmlFor="researchlabname" className="block text-sm/6 font-medium text-gray-900">
                                Laboratory Name
                                </label>
                                </div>
                                <div className="mt-1">
                                <input
                                    id="researchlabname"
                                    name="researchlabname"
                                    value={formData.researchlabname ? formData.researchlabname.charAt(0).toUpperCase() + formData.researchlabname.slice(1) : ''}
                                    type="text"
                                    onChange={handleChange}
                                    placeholder="Enter your laboratory's name"
                                    required
                                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:ring-1 focus:ring-inset focus:ring-green-600 sm:text-sm/6"
                                />
                                </div>
                            </div>
                            )}

                            <div className="col-span-full">
                                <label htmlFor="researchfield" className="text-left block text-sm/6 font-medium text-gray-900">
                                    Research Field
                                </label>
                                <div className="mt-1">
                                    <TagField
                                    tags={formData.researchfield}
                                    addTag={addTag}
                                    removeTag={removeTag}
                                    maxTags={10}
                                    />
                                </div>
                            </div>


                        </div>
                    </div>
                </div>

                <p className={`mt-2 ${success ? 'text-green-900' : 'text-red-500'}`}>{message}</p>

                <div className="mt-6 flex items-center justify-end gap-x-6">
                    <Link
                    to="/dashboard"
                    className="flex items-center justify-center rounded-md bg-green-700 px-3 py-1.5 text-sm/6 font-semibold text-white shadow-xs hover:bg-green-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 cursor-pointer"
                    >
                    My Dashboard
                    </Link>
                    <button
                    type="submit"
                    className="flex items-center justify-center rounded-md bg-green-700 px-3 py-1.5 text-sm/6 font-semibold text-white shadow-xs hover:bg-green-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 cursor-pointer"
                    >
                    Update Profile
                    </button>
                </div>
                </form>
            </div>

            
        </div>
    </div>
  )
}
