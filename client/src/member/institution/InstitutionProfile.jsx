import { useState, useEffect } from 'react'; 
import { PhotoIcon, UserCircleIcon } from '@heroicons/react/24/solid'
import { PencilIcon } from '@heroicons/react/24/outline'
import { ChevronDownIcon } from '@heroicons/react/16/solid'
import { useLoading } from '../../context/LoadingContext';
import { useSocket } from '../../context/SocketContext';
import { Link,useNavigate } from 'react-router-dom';
import avatarholder from '../../assets/avatar-holder.png'

export default function InstitutionProfile() {
    const socket = useSocket();
    const navigate = useNavigate();
    const [institutions, setInstitutions] = useState([]);   
    const { setIsLoading } = useLoading();
    const [success, setSuccess] = useState(false);
    const [message, setMessage] = useState('');
    const [changeAvatar, setChangeAvatar] = useState(false);
    const [newAvatar, setNewAvatar] = useState('');
    const [formData, setFormData] = useState({
        id: localStorage.getItem('userid') || '',
        firstname: localStorage.getItem('firstname') || '',
        lastname: localStorage.getItem('lastname') || '',
        email: localStorage.getItem('email') || '',
        mobile: localStorage.getItem('mobile') || '',
        fullname: localStorage.getItem('fullname') || '',
        institutiontype: localStorage.getItem('institutiontype') || '',
        website: localStorage.getItem('website') || '',
        linkedin: localStorage.getItem('linkedin') || '',
        numberofresearchlabs: localStorage.getItem('numberofresearchlabs') || '',
        fulltimeprofessors: localStorage.getItem('fulltimeprofessors') || '',
        parttimeprofessors: localStorage.getItem('parttimeprofessors') || '',
        phdstudents: localStorage.getItem('phdstudents') || '',
        mastersstudents: localStorage.getItem('mastersstudents') || '',
        bachelorstudents: localStorage.getItem('bachelorstudents') || '',
        numberoffaculty: localStorage.getItem('numberoffaculty') || '',
        countryid: localStorage.getItem('countryid') || '',
        cityid: localStorage.getItem('cityid') || '',
        address: localStorage.getItem('address') || '',
    });

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData({
            ...formData,
            [name]: value
        });
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        // Handle form submission
        console.log(formData);
        if(socket) {
            socket.emit('updateinstitution', formData);
        }
        
    };


    useEffect(() => {
        if (socket) {
            socket.on('updateinstitution', (data) => {
                if (data.success) {
                    console.log("dataaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",data.data);
                    setSuccess(true);
                    setMessage(data.message);
                    
                    localStorage.setItem('institutiontype', data.data.institutiontype);
                    localStorage.setItem('fullname', data.data.fullname);
                    localStorage.setItem('firstname', data.data.firstname);
                    localStorage.setItem('lastname', data.data.lastname);
                    localStorage.setItem('email', data.data.email);
                    localStorage.setItem('mobile', data.data.mobile);
                    localStorage.setItem('website', data.data.website);
                    localStorage.setItem('linkedin', data.data.linkedin);
                    localStorage.setItem('numberofresearchlabs', data.data.numberofresearchlabs);
                    localStorage.setItem('fulltimeprofessors', data.data.fulltimeprofessors);
                    localStorage.setItem('parttimeprofessors', data.data.parttimeprofessors);
                    localStorage.setItem('phdstudents', data.data.phdstudents);
                    localStorage.setItem('mastersstudents', data.data.mastersstudents);
                    localStorage.setItem('bachelorstudents', data.data.bachelorstudents);
                    localStorage.setItem('numberoffaculty', data.data.numberoffaculty);
                    localStorage.setItem('countryid', data.data.countryid);
                    localStorage.setItem('cityid', data.data.cityid);
                    localStorage.setItem('address', data.data.address);
                    // navigate('/dashboard');
                } else {
                    setSuccess(false);
                    setMessage(data.message);
                    // alert("nooo")
                }
            });

            // Listen for the response
        socket.on('userAvatarUploaded', (response) => {
            console.log(response.data.avatar);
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

        }
        return () => {
            if (socket) {
                socket.off('updatelab');
                socket.off('userAvatarUploaded');
            }
        };
    }, [socket]);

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
    
  return (
    <div className="flex min-h-full flex-1 flex-col justify-center">
        <div className="w-ful mt-3 flex h-fit flex-col gap-5 lg:grid lg:grid-cols-12">
            <div className="col-span-4 lg:!mb-0">
                {/* <GeneralInstitution /> */}
                {/* <h2>{localStorage.getItem('avatar')}</h2> */}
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

                            <div className="col-span-full">
                                <label htmlFor="institutiontype" className="text-left block text-sm/6 font-medium text-gray-900">
                                    Institution Type
                                </label>
                                <div className="mt-1">
                                    <select
                                    id="institutiontype"
                                    name="institutiontype"
                                    value={formData.institutiontype}
                                    onChange={handleInputChange}
                                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:ring-1 focus:ring-inset focus:ring-green-600 sm:text-sm/6"
                                    >
                                        <option value="0">Select Type</option>
                                        <option value="1">Public</option>
                                        <option value="2">Private</option>
                                    </select>
                                </div>
                            </div>

                            {/* <div className="col-span-full flex space-x-4">
                                <div className="col-span-full w-1/2">
                                    <label htmlFor="firstname" className="text-left block text-sm/6 font-medium text-gray-900">
                                        Firstname
                                    </label>
                                    <div className="mt-1">
                                        <input
                                        id="firstname"
                                        name="firstname"
                                        type="text"
                                        value={formData.firstname}
                                        onChange={handleInputChange}
                                        className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:ring-1 focus:ring-inset focus:ring-green-600 sm:text-sm/6"
                                        />
                                    </div>
                                </div>
                                <div className="col-span-full w-1/2">
                                    <label htmlFor="lastname" className="text-left block text-sm/6 font-medium text-gray-900">
                                        Lastname
                                    </label>
                                    <div className="mt-1">
                                        <input
                                        id="lastname"
                                        name="lastname"
                                        type="text"
                                        value={formData.lastname}
                                        onChange={handleInputChange}
                                        className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:ring-1 focus:ring-inset focus:ring-green-600 sm:text-sm/6"
                                        />
                                    </div>
                                </div>
                            </div> */}

                            <div className="col-span-full">
                                <label htmlFor="fullname" className="text-left block text-sm/6 font-medium text-gray-900">
                                    Institution Name
                                </label>
                                <div className="mt-1">
                                    <input
                                    id="fullname"
                                    name="fullname"
                                    type="text"
                                    required
                                    placeholder="Enter Institution Name"
                                    value={formData.fullname}
                                    onChange={handleInputChange}
                                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:ring-1 focus:ring-inset focus:ring-green-600 sm:text-sm/6"
                                    />
                                </div>
                            </div>

                            <div className="col-span-full">
                                <label htmlFor="mobile" className="text-left block text-sm/6 font-medium text-gray-900">
                                    Phone
                                </label>
                                <div className="mt-1">
                                    <input
                                    id="mobile"
                                    name="mobile"
                                    type="text"
                                    value={formData.mobile}
                                    onChange={handleInputChange}
                                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:ring-1 focus:ring-inset focus:ring-green-600 sm:text-sm/6"
                                    />
                                </div>
                            </div>

                            <div className="col-span-full">
                                <label htmlFor="website" className="text-left block text-sm/6 font-medium text-gray-900">
                                    Website
                                </label>
                                <div className="mt-1">
                                    <input
                                    id="website"
                                    name="website"
                                    type="url"
                                    value={formData.website}
                                    onChange={handleInputChange}
                                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:ring-1 focus:ring-inset focus:ring-green-600 sm:text-sm/6"
                                    />
                                </div>
                            </div>

                            <div className="col-span-full">
                                <label htmlFor="linkedin" className="text-left block text-sm/6 font-medium text-gray-900">
                                    LinkedIn
                                </label>
                                <div className="mt-1">
                                    <input
                                    id="linkedin"
                                    name="linkedin"
                                    type="url"
                                    value={formData.linkedin}
                                    onChange={handleInputChange}
                                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:ring-1 focus:ring-inset focus:ring-green-600 sm:text-sm/6"
                                    />
                                </div>
                            </div>

                            <div className="col-span-full">
                                <label htmlFor="numberofresearchlabs" className="text-left block text-sm/6 font-medium text-gray-900">
                                    Number of Research Labs
                                </label>
                                <div className="mt-1">
                                    <input
                                    id="numberofresearchlabs"
                                    name="numberofresearchlabs"
                                    type="number"
                                    value={formData.numberofresearchlabs}
                                    onChange={handleInputChange}
                                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:ring-1 focus:ring-inset focus:ring-green-600 sm:text-sm/6"
                                    />
                                </div>
                            </div>

                            <div className="col-span-full flex space-x-4">
                                <div className="col-span-full w-1/3">
                                    <label htmlFor="fulltimeprofessors" className="text-left block text-sm/6 font-medium text-gray-900">
                                        Full-time Professors
                                    </label>
                                    <div className="mt-1">
                                        <input
                                        id="fulltimeprofessors"
                                        name="fulltimeprofessors"
                                        type="number"
                                        value={formData.fulltimeprofessors}
                                        onChange={handleInputChange}
                                        className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:ring-1 focus:ring-inset focus:ring-green-600 sm:text-sm/6"
                                        />
                                    </div>
                                </div>
                                <div className="col-span-full w-1/3">
                                    <label htmlFor="parttimeprofessors" className="text-left block text-sm/6 font-medium text-gray-900">
                                        Part-time Professors
                                    </label>
                                    <div className="mt-1">
                                        <input
                                        id="parttimeprofessors"
                                        name="parttimeprofessors"
                                        type="number"
                                        value={formData.parttimeprofessors}
                                        onChange={handleInputChange}
                                        className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:ring-1 focus:ring-inset focus:ring-green-600 sm:text-sm/6"
                                        />
                                    </div>
                                </div>
                                <div className="col-span-full w-1/3">
                                    <label htmlFor="numberoffaculty" className="text-left block text-sm/6 font-medium text-gray-900">
                                        Total Faculties
                                    </label>
                                    <div className="mt-1">
                                        <input
                                        id="numberoffaculty"
                                        name="numberoffaculty"
                                        type="number"
                                        value={formData.numberoffaculty}
                                        onChange={handleInputChange}
                                        className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:ring-1 focus:ring-inset focus:ring-green-600 sm:text-sm/6"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="col-span-full flex space-x-4">
                                <div className="col-span-full w-1/3">
                                    <label htmlFor="phdstudents" className="text-left block text-sm/6 font-medium text-gray-900">
                                        PhD Students
                                    </label>
                                    <div className="mt-1">
                                        <input
                                        id="phdstudents"
                                        name="phdstudents"
                                        type="number"
                                        value={formData.phdstudents}
                                        onChange={handleInputChange}
                                        className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:ring-1 focus:ring-inset focus:ring-green-600 sm:text-sm/6"
                                        />
                                    </div>
                                </div>
                                <div className="col-span-full w-1/3">
                                    <label htmlFor="mastersstudents" className="text-left block text-sm/6 font-medium text-gray-900">
                                        Master's Students
                                    </label>
                                    <div className="mt-1">
                                        <input
                                        id="mastersstudents"
                                        name="mastersstudents"
                                        type="number"
                                        value={formData.mastersstudents}
                                        onChange={handleInputChange}
                                        className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:ring-1 focus:ring-inset focus:ring-green-600 sm:text-sm/6"
                                        />
                                    </div>
                                </div>
                                <div className="col-span-full w-1/3">
                                    <label htmlFor="bachelorstudents" className="text-left block text-sm/6 font-medium text-gray-900">
                                        Bachelor Students
                                    </label>
                                    <div className="mt-1">
                                        <input
                                        id="bachelorstudents"
                                        name="bachelorstudents"
                                        type="number"
                                        value={formData.bachelorstudents}
                                        onChange={handleInputChange}
                                        className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:ring-1 focus:ring-inset focus:ring-green-600 sm:text-sm/6"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="col-span-full flex space-x-4">
                                <div className="col-span-full w-1/2">
                                    <label htmlFor="countryid" className="text-left block text-sm/6 font-medium text-gray-900">
                                        Country
                                    </label>
                                    <div className="mt-1">
                                        <select
                                        id="countryid"
                                        name="countryid"
                                        value={formData.countryid}
                                        onChange={handleInputChange}
                                        className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:ring-1 focus:ring-inset focus:ring-green-600 sm:text-sm/6"
                                        >
                                            <option value="1">Select Country</option>
                                        </select>
                                    </div>
                                </div>
                                <div className="col-span-full w-1/2">
                                    <label htmlFor="cityid" className="text-left block text-sm/6 font-medium text-gray-900">
                                        City
                                    </label>
                                    <div className="mt-1">
                                        <select
                                        id="cityid"
                                        name="cityid"
                                        value={formData.cityid}
                                        onChange={handleInputChange}
                                        className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:ring-1 focus:ring-inset focus:ring-green-600 sm:text-sm/6"
                                        >
                                            <option value="">Select City</option>
                                        </select>
                                    </div>
                                </div>
                            </div>

                            <div className="col-span-full">
                                <label htmlFor="address" className="text-left block text-sm/6 font-medium text-gray-900">
                                    Address
                                </label>
                                <div className="mt-1">
                                    <textarea
                                    id="address"
                                    name="address"
                                    value={formData.address}
                                    onChange={handleInputChange}
                                    rows={3}
                                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:ring-1 focus:ring-inset focus:ring-green-600 sm:text-sm/6"
                                    />
                                </div>
                            </div>


                        </div>
                    </div>
                </div>

                <p className={`mt-2 ${success ? 'text-green-900' : 'text-red-500'}`}>{message}</p>

                <div className="mt-6 flex items-center justify-end gap-x-6">
                    <Link to="/dashboard">
                        <button
                        type="button"
                        className="flex items-center justify-center rounded-md bg-gray-700 px-3 py-1.5 text-sm/6 font-semibold text-white shadow-xs hover:bg-gray-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-600 cursor-pointer"
                        >
                        Cancel
                        </button>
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
