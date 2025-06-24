import { useState, useEffect } from 'react'; 
import { PhotoIcon, UserCircleIcon } from '@heroicons/react/24/solid'
import { PencilIcon } from '@heroicons/react/24/outline'
import { ChevronDownIcon } from '@heroicons/react/16/solid'
import GeneralStudent from '../components/profile/GeneralStudent';
import { useLoading } from '../../context/LoadingContext';
import { useSocket } from '../../context/SocketContext';
import { Link,useNavigate } from 'react-router-dom';
import Card from "../../components/card";

import { TagField } from '../../components/input/tags';


import avatarholder from '../../assets/avatar-holder.png'

export default function StudentProfile() {
    const [institutions, setInstitutions] = useState([]);   
    const { setIsLoading } = useLoading();
    const [success, setSuccess] = useState(false);
    const [message, setMessage] = useState('');
    
    const [showMyDashboardBtn, setShowMyDashboardBtn] = useState(false);

    const [labs, setLabs] = useState([]);   
    
    const [changeAvatar, setChangeAvatar] = useState(false);
    const [newAvatar, setNewAvatar] = useState('');
    const socket = useSocket();

    const [formData, setFormData] = useState({
        id: localStorage.getItem('userid') || '',
        firstname: localStorage.getItem('firstname') || '',
        lastname: localStorage.getItem('lastname') || '',
        mobile: localStorage.getItem('mobile') || '',
        facultyname: localStorage.getItem('facultyname') || '',
        researchlabid: localStorage.getItem('researchlabid') || '',
        researchlabname: localStorage.getItem('researchlabname') || '',
        researchfield: localStorage.getItem('researchfield') || '',
        degree: localStorage.getItem('degree') || ''
    });


    const [researchlabname, setResearchlabname] = useState('');
    const [researchlablogo, setResearchlablogo] = useState('');
    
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
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!socket) return;

        // console.log(formData);
        setIsLoading(true);
        // if(formData.researchlabid !== '0'){
        //     getResearchlabByUserId();
        // }
        
        // Emit the update request to the server
        socket.emit('updateStudent', formData);
    };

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
                }
                setIsLoading(false);
            });

            socket.emit('getlabs');
            socket.on('labslist', (data) => {
                setLabs(data);
            });
            socket.on('studentupdated', (data) => {
                if (data.success) {
                    setShowMyDashboardBtn(true);
                    console.log("dataaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",data.data);
                    setSuccess(true);
                    setMessage(data.message);
                    localStorage.setItem('firstname', data.data.firstname);
                    localStorage.setItem('lastname', data.data.lastname);
                    localStorage.setItem('mobile', data.data.mobile);
                    localStorage.setItem('facultyname', data.data.facultyname);
                    localStorage.setItem('researchlabid', data.data.researchlabid);
                    localStorage.setItem('researchlabname', data.data.researchlabid==="0"?data.data.researchlabname:'');
                    localStorage.setItem('researchfield', data.data.researchfield);
                    localStorage.setItem('degree', data.data.degree);
                    
                    if(data.data.researchlabid !== '0'){
                        getResearchlabByUserId();
                        // alert('3');
                        setIsLoading(false);
                    }
                    else{
                        setIsLoading(false);
                    }
                    // navigate('/dashboard');
                } else {
                    setSuccess(false);
                    setMessage(data.message);
                    setIsLoading(false);
                }
            });
        }
        return () => {
            if (socket) {
                socket.off('labslist');
                socket.off('studentupdated');
            }
        };
    }, [socket]);

    function getResearchlabByUserId() {
        if (socket) {
            socket.emit('getResearchlabByUserId', 
                {
                  labid: localStorage.getItem("researchlabid")
                });
        }
    }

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

            // Listen for the response
        socket.on('userAvatarUploaded', (response) => {
            console.log("response111111",response);
            
            // setLoading(false);
            setIsLoading(false);
            if (response.success) {
                setShowMyDashboardBtn(true);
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

        }
        return () => {
            if (socket) {
                socket.off('updatelab');
                // socket.off('userAvatarUploaded');
            }
        };
    }, [socket]);

    const handleLabChange = (e) => {
        const selectedLab = labs.find((lab) => lab.id === e.target.value);
        // setFacultyName(selectedLab?.facultyname || '');
    };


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

                        <div className="col-span-full">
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
                                <div className="col-span-full  w-2/6">
                                    <label htmlFor="degree" className="text-left block text-sm/6 font-medium text-gray-900">
                                        Current Enrollment Degree
                                    </label>
                                    <div className="mt-1">
                                        <select
                                            id="degree"
                                            name="degree"
                                            value={formData.degree}
                                            onChange={handleChange}
                                            className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:ring-1 focus:ring-inset focus:ring-green-600 sm:text-sm/6"
                                        >
                                            <option value="">Select Degree</option>
                                            <option key={"1"} value={"1"}>
                                                Master
                                            </option>
                                            <option key={"2"} value={"2"}>
                                                PhD
                                            </option>
                                        </select>
                                    </div>
                                </div>
                                <div className="col-span-full w-2/6">
                                    <label htmlFor="firstname" className="text-left block text-sm/6 font-medium text-gray-900">
                                        First Name
                                    </label>
                                    <div className="mt-1">
                                        <input
                                        id="firstname"
                                        name="firstname"
                                        type="text"
                                        required
                                        placeholder="Enter First Name"
                                        className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:ring-1 focus:ring-inset focus:ring-green-600 sm:text-sm/6"
                                        value={formData.firstname}
                                        onChange={handleChange}
                                        />
                                    </div>
                                </div>

                                <div className="col-span-full w-2/6">
                                    <label htmlFor="lastname" className="text-left block text-sm/6 font-medium text-gray-900">
                                        Last Name
                                    </label>
                                    <div className="mt-1">
                                        <input
                                        id="lastname"
                                        name="lastname"
                                        type="text"
                                        required
                                        placeholder="Enter Last Name"
                                        className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:ring-1 focus:ring-inset focus:ring-green-600 sm:text-sm/6"
                                        value={formData.lastname}
                                        onChange={handleChange}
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
                                    required
                                    placeholder="Enter Mobile"
                                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:ring-1 focus:ring-inset focus:ring-green-600 sm:text-sm/6"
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
                                        className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:ring-1 focus:ring-inset focus:ring-green-600 sm:text-sm/6"
                                        value={formData.facultyname}
                                        onChange={handleChange}
                                        />
                                    </div>
                                </div>
                                <div className="col-span-full  w-1/2">
                                    <label htmlFor="researchlabid" className="text-left block text-sm/6 font-medium text-gray-900">
                                        Laboratory
                                    </label>
                                    <div className="mt-1">
                                        <select
                                        id="researchlabid"
                                        name="researchlabid"
                                        className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:ring-1 focus:ring-inset focus:ring-green-600 sm:text-sm/6"
                                        value={formData.researchlabid}
                                        onChange={handleChange}
                                        >
                                            <option value="">Select Lab</option>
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
                                <div className="mt-2">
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
                                <label className="text-left block text-sm/6 font-medium text-gray-900">
                                    My Research Field
                                </label>
                                <div className="mt-1">
                                    <TagField
                                    tags={formData.researchfield}
                                    addTag={addTag}
                                    removeTag={removeTag}
                                    maxTags={100}
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <p className={`mt-2 ${success ? 'text-green-900' : 'text-red-500'}`}>{message}</p>

                <div className="mt-6 flex items-center justify-end gap-x-6">
                    {showMyDashboardBtn && (
                        <Link
                        to="/dashboard"
                        className="flex items-center justify-center rounded-md bg-green-700 px-3 py-1.5 text-sm/6 font-semibold text-white shadow-xs hover:bg-green-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 cursor-pointer"
                        >
                        My Dashboard
                        </Link>
                    )}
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
