import { useEffect, useState } from 'react'
import { Dialog, DialogBackdrop, DialogPanel, DialogTitle } from '@headlessui/react'
import { PlusIcon } from '@heroicons/react/24/outline'
import { useSocket } from '../../context/SocketContext';
import { useLoading } from '../../context/LoadingContext';
import { Link, useNavigate } from 'react-router-dom';
import headerlogo from '../../assets/headerlogo.png'
export default function NewProject({ handleCreateNewProject, isnew, setisnew, open, setOpen }) {
    const socket = useSocket();
    const { setIsLoading } = useLoading();
    const [degree, setDegree] = useState(localStorage.getItem('degree') || '');
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [nature, setNature] = useState('');
    const [progressstatus, setProgressstatus] = useState('');
    const [progressvalue, setProgressvalue] = useState('');
    const [date, setDate] = useState('');
    const [projecttypes, setProjectTypes] = useState([]);
    const [projecttypenameNew, setProjectTypeNameNew] = useState('');
    const [subprojecttypes, setSubProjectTypes] = useState([]);

    const [chapterTitles, setChapterTitles] = useState([]);
    const [formData, setFormData] = useState({
      userid: localStorage.getItem('userid') || '',
      subjecttitle: '',
      progressstatus: 'Beginning',
      progressvalue: '0',
      projecttype: '',
      projecttypename: '',
      subprojecttype: '',
      numberofarticles: '1',
      degree: localStorage.getItem('degree') || '',
      advisorname: '',
      advisorimage: '',
      subadvisors: [],
      chapters: []
    });


    const degrees = [
      { id: 1, name: "Master's" },
      { id: 2, name: 'PhD' },
      { id: 3, name: 'Bachelor' },
    ];

    useEffect(() => {
        // alert('useEffect');
      if (socket && isnew && degree != '') {
        socket.emit('getProjectTypes', { degree: degree });
        socket.on('projecttypeslist', (data) => {
          console.log('projecttypeslist',data);
        setProjectTypes(data);
        });
        socket.on('projectsubtypeslist', (data) => {
          setSubProjectTypes(data);
        });
       
        return () => {
          socket.off('projecttypeslist');
          socket.off('projectsubtypeslist');
        };
      }
    }, [isnew]);

    useEffect(() => {
      if (!socket) return;
      socket.on('projecttypename', (data) => {
        console.log('projecttypename111112',data[0].name);
        if(data[0].name) {
          setProjectTypeNameNew(data[0].name);
          // setFormData({...formData, projecttypename: data[0].name});
        }
      });
      return () => {
        socket.off('projecttypename');
      };
    }, [socket, projecttypenameNew]);

    useEffect(() => {
      if (socket) {
        socket.on('createnewprojectsuccess', (data) => {
          console.log('createnewprojectsuccessssssssssssssss',data);
          if(data.success) {
            // console.log('Project created successfully11112',projecttypenameNew);
            handleCreateNewProject(data.project);
          }
          // setProjectTypeNameNew('');
        });
        return () => {
          socket.off('createnewprojectsuccess');
        };
      }
    }, [socket]);

    const handleDegreeChange = (e) => {
      setDegree(e.target.value);
    };

    const handleChange = (e) => {
      const { name, value } = e.target;
      setFormData({
        ...formData,
        [name]: value
      });
      
    };

    const handleProjectTypeChange = (e) => {
      const { name, value } = e.target;
      console.log(name);
      console.log(value);
      // setProjectTypeNameNew('');
      if(!socket) return;
      
      // Emit project type name request
      socket.emit('getProjectTypeName', { projecttype: value });
      
      // Update formData with projecttype and clear subprojecttype
      setFormData(prev => ({
        ...prev,
        [name]: value,
        subprojecttype: '',
        projecttypename: '' // Will be updated by the socket response
      }));

      // Only get subproject types if projecttype is 4
      if(name === 'projecttype' && value === '4') {
        socket.emit('getSubProjectTypes', { projecttype: value });
      } else {
        setSubProjectTypes([]);
      }
    };
    
    const handleSubmit = (e) => {
      e.preventDefault();
      // Add your form submission logic here
      // setOpen(false);e.preventDefault();
      // setIsLoading(true);
      // alert(projecttypenameNew)
        // console.log(formData);
      // setFormData(prev => ({
      //   ...prev,
      //   projecttypename: projecttypenameNew
      // }));


      if (socket) {
        socket.emit('createnewproject', formData, projecttypenameNew);
      }
      setFormData({
        userid: localStorage.getItem('userid') || '',
        subjecttitle: '',
        progressstatus: 'Beginning',
        progressvalue: '0',
        projecttype: '',
        projecttypename: '',
        subprojecttype: '',
        numberofarticles: '1',
        degree: localStorage.getItem('degree') || '',
        chapters: [],
        advisorname: '',
        advisorimage: '',
        subadvisors: []
      });
    };




    // Add this useEffect to initialize chapter titles when number of articles changes
    useEffect(() => {
    if (formData.subprojecttype === '2' && formData.numberofarticles) {
      const newChapters = Array(parseInt(formData.numberofarticles))
        .fill('')
        .map((_, index) => ({
          id: index + 1,
          title: ''
        }));
        console.log("newChapters", newChapters);
        
      setChapterTitles(newChapters);
      setFormData({
        ...formData,
        chapters: newChapters
      });
    } else {
      setChapterTitles([]);
    }
  }, [formData.numberofarticles, formData.subprojecttype]);
  
  // Add this handleChangeChapterTitle function
  const handleChangeChapterTitle = (index, title) => {
    setChapterTitles(prev => {
      const updated = [...prev];
      updated[index].title = title;
      console.log(title);
      
      return updated;
    });
  };
  return (
    <div className="">
      <Dialog open={open} onClose={setOpen} className="relative z-150">
        <DialogBackdrop
          transition
          className="fixed inset-0 bg-gray-500/75 transition-opacity data-closed:opacity-0 data-enter:duration-300 data-enter:ease-out data-leave:duration-200 data-leave:ease-in"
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
                      Create New {degrees?.find(d => d.id.toString() === degree)?.name} Project
                    </DialogTitle>
                    <div className="mt-2">
                      <form onSubmit={handleSubmit}>
                        <div className="space-y-12">
                            <div className="border-b border-gray-900/10 pb-12">
                                <div className="mt-10 space-y-4">
                                    
                                    <div className="col-span-full">
                                        <label htmlFor="projecttype" className="block text-sm font-medium text-gray-900">
                                          Project Type
                                        </label>
                                        <div className="mt-1">
                                        <select
                                            id="projecttype"
                                            name="projecttype"
                                            value={formData.projecttype}
                                            onChange={handleProjectTypeChange}
                                            required
                                            className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:ring-1 focus:ring-inset focus:ring-green-600 sm:text-sm/6"
                                            >
                                            <option value="">Select Project Type</option>
                                            {projecttypes.map((projecttype) => (
                                                <option key={projecttype.id} value={projecttype.id}>
                                                    {projecttype.name}
                                                </option>
                                            ))}
                                        </select>
                                        </div>
                                    </div>
                                    {formData.projecttype === '4' && (
                                        <div className="col-span-full">
                                            <label htmlFor="subprojecttype" className="block text-sm font-medium text-gray-900">
                                              Sub-Project Type
                                            </label>
                                            <div className="mt-1">
                                            <select
                                                id="subprojecttype"
                                                name="subprojecttype"
                                                value={formData.subprojecttype}
                                                onChange={handleChange}
                                                required
                                                className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:ring-1 focus:ring-inset focus:ring-green-600 sm:text-sm/6"
                                                >
                                                <option value="">Select Project Type</option>
                                                {subprojecttypes.map((projecttype) => (
                                                    <option key={projecttype.id} value={projecttype.id}>
                                                        {projecttype.name}
                                                    </option>
                                                ))}
                                            </select>
                                            </div>
                                        </div>
                                    )}
                                
                                    
                                    {formData.projecttype !== '' && (
                                    <div className="col-span-full">
                                        <label htmlFor="subjecttitle" className="block text-sm font-medium text-gray-900">
                                        {projecttypes.find(p => p.id.toString() === formData.projecttype)?.shortname} Title
                                        </label>
                                        <div className="mt-1">
                                        <input
                                            id="subjecttitle"
                                            name="subjecttitle"
                                            type="text"
                                            required
                                            onChange={handleChange}
                                            placeholder={`Enter Your ${projecttypes.find(p => p.id.toString() === formData.projecttype)?.shortname} Subject (It Could Be Adjusted Later)`}
                                            className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:ring-1 focus:ring-inset focus:ring-green-600 sm:text-sm/6"
                                            />
                                        </div>
                                    </div>
                                    )}

                                    {formData.projecttype !== '' &&
                                    <div className='space-y-4'>
                                        {formData.subprojecttype === '2' && (
                                            <div className="col-span-full">
                                                <label htmlFor="numberofarticles" className="block text-sm font-medium text-gray-900">
                                                Number of Articles <span className='text-gray-400 font-normal text-xs'>(It Could Be Adjusted Later)</span>
                                                </label>
                                                <div className="mt-1">
                                                    <select
                                                        id="numberofarticles"
                                                        name="numberofarticles"
                                                        value={formData.numberofarticles}
                                                        onChange={handleChange}
                                                        required
                                                        className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:ring-1 focus:ring-inset focus:ring-green-600 sm:text-sm/6"
                                                        >
                                                        <option value="">Select Number of Articles</option>
                                                        <option value="1">1</option>
                                                        <option value="2">2</option>
                                                        <option value="3">3</option>
                                                        <option value="4">4</option>
                                                        <option value="5">5</option>
                                                    </select>
                                                    </div>
                                                </div>
                                        )}


                                        


                                        {formData.subprojecttype === '2' && formData.numberofarticles && (
                                        <div className="col-span-full space-y-4 bg-gray-100 p-3 rounded-md">
                                            {chapterTitles.map((chapter, index) => (
                                            <div key={chapter.id} className="col-span-full">
                                                <label htmlFor={`chapter-${chapter.id}`} className="block text-sm font-medium text-gray-900">
                                                Chapter {chapter.id}
                                                </label>
                                                <div className="mt-1">
                                                <input
                                                    id={`chapter-${chapter.id}`}
                                                    name={`chapter-${chapter.id}`}
                                                    type="text"
                                                    value={chapter.title}
                                                    onChange={(e) => handleChangeChapterTitle(index, e.target.value)}
                                                    required
                                                    placeholder={`Enter Chapter's ${chapter.id} Title (It Could Be Adjusted Later)`}
                                                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:ring-1 focus:ring-inset focus:ring-green-600 sm:text-sm/6"
                                                />
                                                </div>
                                            </div>
                                            ))}
                                        </div>
                                        )}

                                        {/* <div className="col-span-full">
                                            <label htmlFor="title" className="block text-sm font-medium text-gray-900">
                                            Title
                                            </label>
                                            <div className="mt-1">
                                            <input
                                                id="title"
                                                name="title"
                                                type="text"
                                                required
                                                placeholder="Enter Title"
                                                className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:ring-1 focus:ring-inset focus:ring-green-600 sm:text-sm/6"
                                                />
                                            </div>
                                        </div> */}
                                    </div>
                                    }
                                    




                                </div>
                            </div>  
                        </div>
                        
                        <div className="bg-white px-4 py-3 sm:flex sm:flex-row-reverse sm:px-6">
                          <button
                            type="submit"
                            className="inline-flex w-full justify-center rounded-md bg-green-700 px-3 py-2 text-sm font-semibold text-white shadow-xs hover:bg-green-900 sm:ml-3 sm:w-auto cursor-pointer"
                          >
                            Create
                          </button>
                          <button
                            type="button"
                            data-autofocus
                            onClick={() => {setOpen(false); setisnew(false)}}
                            className="mt-3 inline-flex w-full justify-center rounded-md bg-white px-3 py-2 text-sm font-semibold text-gray-900 shadow-xs ring-1 ring-gray-300 ring-inset hover:bg-gray-50 sm:mt-0 sm:w-auto cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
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
