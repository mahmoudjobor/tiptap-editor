import { useEffect, useState } from 'react'
import { Dialog, DialogBackdrop, DialogPanel, DialogTitle } from '@headlessui/react'
import { PlusIcon, TrashIcon } from '@heroicons/react/24/outline'
import { useSocket } from '../../context/SocketContext';
import { useLoading } from '../../context/LoadingContext';

import avatarholder from '../../assets/avatar-holder.png'

export default function AddAdvisorAndSubAdvisor({ subprojecttype, foundAdvisors, foundSubadvisors, updatedAdvisor, updatedSubadvisors, projectid, handleCreateNewProject, isnew, setisnew, open, setOpen }) {
  const socket = useSocket();
  const { setIsLoading } = useLoading();
  const [advisors, setAdvisors] = useState([]);
  const [subadvisors, setSubAdvisors] = useState([]);
  const [errorMessages, setErrorMessages] = useState('');


// console.log("foundAdvisors and foundSubadvisors", foundAdvisors, foundSubadvisors);
  const [formData, setFormData] = useState({
    projectid: projectid || '',
    advisor: {
      id: foundAdvisors && foundAdvisors.length > 0 ? foundAdvisors[0].advisorid : '', 
      fullname: foundAdvisors && foundAdvisors.length > 0 ? foundAdvisors[0].fullname : '', 
      email: foundAdvisors && foundAdvisors.length > 0 ? foundAdvisors[0].email : '', 
      avatar: foundAdvisors && foundAdvisors.length > 0 ? foundAdvisors[0].avatar : ''
    },
    subadvisors: foundSubadvisors && foundSubadvisors.length > 0 ? foundSubadvisors.map(subadvisor => ({
      id: subadvisor.id,
      fullname: subadvisor.fullname,
      email: subadvisor.email,
      avatar: subadvisor.avatar
    })) : []
  });


  useEffect(() => {
    if (foundAdvisors && foundAdvisors.length > 0) {
      setFormData(prev => ({
        ...prev,
        advisor: {
          id: foundAdvisors[0].advisorid,
          fullname: foundAdvisors[0].fullname,
          email: foundAdvisors[0].email,
          avatar: foundAdvisors[0].avatar
        }
      }));
    }
  }, [foundAdvisors]);

  useEffect(() => {
    console.log("formData", formData);
    if (!socket) return;
    socket.emit('getadvisors', { labid: '' });
    socket.on('advisorslist', (data) => {
      console.log('advisorslist', data);
      setAdvisors(data);
      });
      return () => {
        socket.off('advisorslist');
      };
    
  }, [socket]);

  useEffect(() => {
    if (socket) {
      socket.on('createnewprojectsuccess', (data) => {
        if (data.success) {
          handleCreateNewProject(data.project);
        }
      });
      return () => {
        socket.off('createnewprojectsuccess');
      };
    }
  }, [socket]);

  const handleChange = (e) => {
    setErrorMessages('')
    const { name, value } = e.target;
    console.log("name", name, "value", value);
    console.log("advisors", advisors);
    console.log("found advisors", foundAdvisors);
    console.log("formData", formData);
    
    

    if (name === 'selectadvisor') {
      const selectedadvisor = value === '0' ? {
        id: '0',
        fullname: '',
        email: '',
        avatar: ''
      } : {
        id: value,
        fullname: advisors.find(advisor => advisor.userid.toString() === value)?.fullname,
        email: advisors.find(advisor => advisor.userid.toString() === value)?.email || '',
        avatar: advisors.find(advisor => advisor.userid.toString() === value)?.avatar || ''
      };
      setFormData(prev => ({
        ...prev,
        advisor: selectedadvisor
      }));
    } else if (name.startsWith('subadvisor_')) {
      const parts = name.split('_');
      const subadvisorIndex = parts[1];
      
      if (parts.length === 2) { // Selecting a subadvisor
        const selectedSubadvisor = value === '0' ? {
          id: '0',
          fullname: '',
          email: '',
          avatar: ''
        } : {
          id: value,
          fullname: advisors.find(advisor => advisor.userid.toString() === value)?.fullname,
          email: advisors.find(advisor => advisor.userid.toString() === value)?.email || '',
          avatar: advisors.find(advisor => advisor.userid.toString() === value)?.avatar || ''
        };
        setFormData(prev => ({
          ...prev,
          subadvisors: prev.subadvisors.map((advisor, index) => 
            index === parseInt(subadvisorIndex) ? selectedSubadvisor : advisor
          )
        }));
      } else { // Updating subadvisor name or email
        const field = parts[2];
        setFormData(prev => ({
          ...prev,
          subadvisors: prev.subadvisors.map((advisor, index) => 
            index === parseInt(subadvisorIndex) ? {
              ...advisor,
              [field === 'name' ? 'fullname' : 'email']: value
            } : advisor
          )
        }));
      }
    } else if (name.startsWith('advisor_')) {
      console.log("nam11111e", name, "valu11111e", value);
      const field = name.split('_')[1];
      setFormData(prev => ({
        ...prev,
        advisor: {
          ...prev.advisor,
          [field === 'name' ? 'fullname' : 'email']: value
        }
      }));
    }
  };

  const addSubadvisor = () => {
    if (formData.subadvisors.length >= 2) {
      setErrorMessages("You can only add up to 2 subadvisors");
      return;
    }
    setFormData(prev => ({
      ...prev,
      subadvisors: [...prev.subadvisors, { id: '', fullname: '', email: '', avatar: '' }]
    }));
  };

  const removeSubadvisor = (index) => {
    setErrorMessages('');
    setFormData(prev => ({
      ...prev,
      subadvisors: prev.subadvisors.filter((_, i) => i !== index)
    }));
  };

  const handleSubmit = (e) => {
    console.log("formData", formData);
    e.preventDefault();
    setErrorMessages('');

    if (!formData.advisor.id) {
      setErrorMessages('Please select an advisor');
      return;
    }

    // if (subprojecttype ==='2' && !formData.subadvisors.length) {
    //   setErrorMessages('Please select at least one subadvisor');
    //   return;
    // }

    const subadvisorsIds = formData.subadvisors.map(subadvisor => subadvisor.id);

    if (formData.advisor.id === '0' && (!formData.advisor.fullname || !formData.advisor.email)) {
      setErrorMessages('Please enter advisor name and email');
      return;
    }

    const otherSubadvisors = formData.subadvisors.filter(subadvisor => subadvisor.id === '0');
    for (const subadvisor of otherSubadvisors) {
      if (!subadvisor.fullname || !subadvisor.email) {
        setErrorMessages('Please enter name and email for all subadvisors');
        return;
      }
    }

    if (formData.advisor.id !== '0') {
      if (subadvisorsIds.includes(formData.advisor.id)) {
        setErrorMessages('Advisor cannot be one of the subadvisors');
        return;
      }
    }

    const subadvisorValues = subadvisorsIds.filter(id => id !== '0');
    if (new Set(subadvisorValues).size !== subadvisorValues.length) {
      setErrorMessages('Subadvisors cannot be repeated');
      return;
    }

    console.log("newwwwwww", formData);
    if (!socket) {
      return;
    }

    socket.emit('addadvisorsandsubadvisors', formData);
  };

  useEffect(() => {
    if (socket) {
      socket.on('addadvisorsandsubadvisorsSuccess', (data) => {
        if (data.success) {
          console.log("addadvisorsandsubadvisorsSuccess111", data);
          updatedAdvisor(data.advisor);
          updatedSubadvisors(data.subadvisors);
          // console.log("addadvisorsandsubadvisorsSuccess", data);
          setFormData({
            projectid: projectid || '',
            advisor: {},
            subadvisors: []
          });
          setErrorMessages('');

          setOpen(false);
        }
      });
      return () => {
        socket.off('addadvisorsandsubadvisorsSuccess');
      };
    }
  }, [socket]);

  return (
    <div className="">
      <Dialog open={open} onClose={setOpen} className="relative z-150" unmount={false}>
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
                  <div className="mx-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-green-700">
                    {localStorage.getItem('avatar') ? (
                      <img
                        alt=""
                        src={localStorage.getItem('avatar')}
                        className="size-11 rounded-full hover:shadow-md"
                        onError={(e) => {
                          e.currentTarget.src = avatarholder;
                        }}
                      />
                    ) : (
                      <div className="flex items-center justify-center w-11 h-11 bg-gray-100 rounded-full border-gray-200 border hover:shadow-md">
                        <span className="text-green-900">{localStorage.getItem('fullname').charAt(0)}</span>
                      </div>
                    )}
                  </div>
                  <div className="mt-3 w-full sm:mt-0 sm:ml-4 sm:text-left">
                    <DialogTitle as="h3" className="text-base font-semibold text-gray-900">
                      Add Advisor and Sub-Advisor
                    </DialogTitle>
                    <div className="mt-2">
                      <form onSubmit={handleSubmit}>
                        <div className="space-y-12">
                          <div className="border-b border-gray-900/10 pb-12">
                            <div className="mt-10 space-y-4">
                              <div className="col-span-full">
                                <label htmlFor="selectadvisor" className="block text-sm font-medium text-gray-900">
                                  Advisor
                                </label>
                                <div className="mt-1">
                                  <select
                                    id="selectadvisor"
                                    name="selectadvisor"
                                    disabled={foundAdvisors && foundAdvisors.length>0?true:false}
                                    value={formData.advisor.id}
                                    onChange={handleChange}
                                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:ring-1 focus:ring-inset focus:ring-green-600 sm:text-sm/6"
                                  >
                                    <option value="">Select Advisor</option>
                                    {advisors.map((advisor) => (
                                      <option key={advisor.userid} value={advisor.userid}>
                                        {advisor.fullname}
                                      </option>
                                    ))}
                                    <option value="0">Other</option>
                                  </select>
                                </div>
                                {formData.advisor.id === '0' && (
                                  <div className="mt-2 space-y-2">
                                    <div>
                                      <label htmlFor="advisor_name" className="block text-sm font-medium text-gray-900">
                                        Advisor Full Name
                                      </label>
                                      <input
                                        type="text"
                                        id="advisor_name"
                                        name="advisor_name"
                                        value={formData.advisor.fullname}
                                        onChange={handleChange}
                                        className="block w-full rounded-md border-0 p-2 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-green-600 sm:text-sm sm:leading-6"
                                      />
                                    </div>
                                    <div>
                                      <label htmlFor="advisor_email" className="block text-sm font-medium text-gray-900">
                                        Email
                                      </label>
                                      <input
                                        type="email"
                                        id="advisor_email"
                                        name="advisor_email"
                                        value={formData.advisor.email}
                                        onChange={handleChange}
                                        className="block w-full rounded-md border-0 p-2 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-green-600 sm:text-sm sm:leading-6"
                                      />
                                    </div>
                                  </div>
                                )}
                              </div>
                              <div className="col-span-full space-y-4">
                                <div className="flex items-center justify-between space-x-4">
                                  <div className="mt-3 flex items-center space-x-2">
                                    <label htmlFor="selectsubadvisor" className="block text-sm font-medium text-gray-900">
                                      Sub-Advisor
                                    </label>
                                  </div>
                                  <div className="mt-3 flex items-center space-x-2">
                                    <button type="button" onClick={addSubadvisor} className="inline-flex w-full justify-center rounded-md bg-white px-3 py-2 text-sm font-semibold text-green-500 shadow-xs ring-1 ring-green-500 ring-inset hover:shadow-lg sm:mt-0 sm:w-auto cursor-pointer">
                                      <PlusIcon className="h-5 w-5 text-green-500" />
                                    </button>
                                  </div>
                                </div>
                                {formData.subadvisors.map((subadvisor, index) => (
                                  <div key={index} className="mt-1 flex flex-col items-start space-y-0">
                                    <div className="w-full flex items-center space-x-2">
                                    <select
                                      id={`subadvisor_${index}`}
                                      name={`subadvisor_${index}`}
                                      value={subadvisor.id}
                                      onChange={handleChange}
                                      className="block w-full rounded-md bg-white px-3 p-2 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:ring-1 focus:ring-inset focus:ring-green-600 sm:text-sm/6"
                                    >
                                      <option value="">Select Sub-Advisor</option>
                                      {advisors.map((advisor) => (
                                        <option key={advisor.userid} value={advisor.userid}>
                                          {advisor.fullname}
                                        </option>
                                      ))}
                                      <option value="0">Other</option>
                                    </select>
                                    <button type="button" onClick={() => removeSubadvisor(index)} className="inline-flex w-full justify-center rounded-md bg-white px-3 py-2 text-sm font-semibold text-red-500 shadow-xs ring-1 ring-red-500 ring-inset hover:shadow-lg sm:mt-0 sm:w-auto cursor-pointer">
                                      <TrashIcon className="h-5 w-5 text-red-500" />
                                    </button>
                                  </div>
                                  <div className="w-full">
                                    {subadvisor.id === '0' && (
                                      <div className="mx-4 mt-2 space-y-2">
                                        <div className="w-full">
                                          <label htmlFor={`subadvisor_${index}_name`} className="block text-sm font-medium text-gray-900">
                                            Full Name
                                          </label>
                                          <input
                                            type="text"
                                            id={`subadvisor_${index}_name`}
                                            name={`subadvisor_${index}_name`}
                                            value={subadvisor.fullname || ''}
                                            onChange={handleChange}
                                            placeholder="Enter full name"
                                            className="block flex w-full rounded-md border-0 p-2 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-green-600 sm:text-sm sm:leading-6"
                                          />
                                        </div>
                                        <div className="w-full">
                                          <label htmlFor={`subadvisor_${index}_email`} className="block text-sm font-medium text-gray-900">
                                            Email
                                          </label>
                                          <input
                                            type="email"
                                            id={`subadvisor_${index}_email`}
                                            name={`subadvisor_${index}_email`}
                                            value={subadvisor.email || ''}
                                            onChange={handleChange}
                                            placeholder="Enter email"
                                            className="block w-full rounded-md border-0 p-2 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-green-600 sm:text-sm sm:leading-6"
                                          />
                                        </div>
                                      </div>
                                    )}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                          <div className="bg-white px-4 py-3 sm:flex sm:flex-row-reverse sm:px-6">
                            <button
                              type="submit"
                              className="inline-flex w-full justify-center rounded-md bg-green-700 px-3 py-2 text-sm font-semibold text-white shadow-xs hover:bg-green-900 sm:ml-3 sm:w-auto cursor-pointer"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              data-autofocus
                              onClick={() => setOpen(false)}
                              className="mt-3 inline-flex w-full justify-center rounded-md bg-white px-3 py-2 text-sm font-semibold text-gray-900 shadow-xs ring-1 ring-gray-300 ring-inset hover:bg-gray-50 sm:mt-0 sm:w-auto cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                          </div>
                        </form>
                        {errorMessages && (
                          <div className="text-red-500 px-4 py-3 rounded">
                            {errorMessages}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </DialogPanel>
            </div>
          </div>
        </Dialog>
      </div>
    )
}
