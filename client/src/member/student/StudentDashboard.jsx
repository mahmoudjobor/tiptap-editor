import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom';
import { useLoading } from '../../context/LoadingContext';
import  StudentProjectsTable  from './tables/StudentProjectsTable';
import Widget from "../../components/widget/Widget";
import InsInfo from "../../components/widget/InsInfo";
import { TfiLayoutListThumb } from "react-icons/tfi";
import { PlusIcon } from '@heroicons/react/24/outline';
import NewProject from '../../components/dialogs/NewProject';
import NewProjectModal from '../../components/modals/NewProject';
import { useNotification } from '../../context/NotificationContext';
import { useSocket } from '../../context/SocketContext';

import avatarholder from '../../assets/avatar-holder.png'


const projects = [
  {
    id: 1,
    title: "The Title of project 1",
    doctor: {
      name: "Dr. John Doe1",
      role: "Doctor",
      image: "https://i.pravatar.cc/80"
    },
    collaborators: [{
      name: "Dr. John Doe2",
      role: "Doctor",
      image: "https://i.pravatar.cc/80"
    },
    {
      name: "Dr. John Doe3",
      role: "Doctor1",
      image: "https://i.pravatar.cc/80"
    }],
    nature: "Thesis",
    progressstatus: "Hi alll",
    progressvalue: 10,
    date: "20250602123456"
  },
  {
    id: 2,
    title: "The Title of project 2",
    doctor: {
      name: "Dr. John Doe",
      role: "Doctor",
      image: "https://i.pravatar.cc/80"
    },
    collaborators: [{
      name: "Dr. John Doe1",
      role: "Doctor",
      image: "https://i.pravatar.cc/80"
    },
    {
      name: "Dr. John Doe2",
      role: "Doctor1",
      image: "https://i.pravatar.cc/80"
    }],
    nature: "Thesis",
    progressstatus: "Hi alll",
    progressvalue: 90,
    date: "20250602123456"
  }
]
function StudentDashboard() {
  const { setIsLoading } = useLoading();
  const navigate = useNavigate();
  const socket = useSocket();
  // console.log(socket);
  const [isAuthenticated, setIsAuthenticated] = useState(() => localStorage.getItem('isAuthenticated') === 'true');
  const [role, setRole] = useState(() => localStorage.getItem('role') || '')
  const { setNotification } = useNotification();
  
  const [tableData, setTableData] = useState(projects)
  
  const [openNewProject, setOpenNewProject] = useState(false)
  const [isNewProject, setIsNewProject] = useState(false)

  const [myProjects, setMyProjects] = useState([])
  const [institution, setInstitution] = useState([])
  const [lab, setLab] = useState([])

  useEffect(() => {
    setIsLoading(true);
  }, [])
  
  useEffect(() => {
    if (socket) {
      // Set up event listener
      socket.on('studentprojectslist', (data) => {
        console.log("projects", data);
        setMyProjects(data);
        setIsLoading(false);
      });
      socket.on('institutionByID', (data) => {
        console.log("institution", data);
        setInstitution(data);
      });
      socket.on('labslist', (data) => {
        console.log("labs", data);
        setLab(data);
      });

      // Initial fetch when socket is available
      getStudentProjects();
      if(localStorage.getItem('institutionid') !== '0') {
        getInstitution();
      }
      if(localStorage.getItem('researchlabid') !== '0') {
        getLab();
      }

      // Cleanup
      return () => {
        socket.off('studentprojectslist');
        socket.off('institutionByID');
        socket.off('labslist');
      };
    }
  }, [socket]);

  const getStudentProjects = () => {
    if (socket) {
      socket.emit('getStudentProjects', { userid: localStorage.getItem('userid') });
    }
  }
  const getInstitution = () => {
    if (socket) {
      socket.emit('institutionByID', { institutionid: localStorage.getItem('institutionid') });
    }
  }
  const getLab = () => {
    if (socket) {
      socket.emit('labByID', { labid: localStorage.getItem('researchlabid') });
    }
  }
  // useEffect(() => {
  //   setIsLoading(false);
  //   getStudentProjects();
  //   // alert(localStorage.getItem('isAuthenticated'))
  // }, []);
  // useEffect(() => {
  //   if(socket){
  //     setIsLoading(false);
  //   }
  // }, [socket]);

  useEffect(() => {
    const handleStorageChange = () => {
      const role1 = localStorage.getItem('role')
      setRole(role1 || '')
    }
    window.addEventListener('storage', handleStorageChange)
    return () => window.removeEventListener('storage', handleStorageChange)
  }, []);





  const handleCreateNewProject = (project) => {
    console.log("project", project);
    // console.log("projecttypename", projecttypenameNew);
    // setMyProjects((prev) => [project,  ...prev]);
    // project.projecttypename = projecttypenameNew;
    setMyProjects((prev) => [project,  ...prev]);
    setOpenNewProject(false);
    setIsNewProject(false);
    setIsLoading(false);


    console.log('project added', myProjects);
  }


  // console.log('project addedddddddddddddddddddddddddddd', myProjects);

if(role == '1') {
  return (
    <div className="w-full h-full mt-5 relative">
      {localStorage.getItem('degree') != '' && (
        <NewProjectModal handleCreateNewProject={handleCreateNewProject} isnew={isNewProject} setisnew={setIsNewProject} open={openNewProject} setOpen={setOpenNewProject} />
      )}
      {/* <NewProject open={open} setOpen={setOpen} /> */}
      <div className="flex items-center justify-between mb-8 mx-auto px-4 sm:px-4 lg:px-4">
      <h2 className="text-2xl/7 font-bold text-gray-900 sm:truncate sm:text-3xl sm:tracking-tight">
          Dashboard
        </h2>
        <button className="inline-flex items-center bg-green-700 text-white px-3 py-2 rounded-md cursor-pointer hover:shadow-lg text-sm" type="button" onClick={() => 
          {
          if(
            localStorage.getItem('degree')==="" || 
            localStorage.getItem('facultyname') === "" || 
            localStorage.getItem('researchlabid') === "") {
            setNotification({
              title: 'Incomplete Profile',
              desc: 'Please complete your profile information',
              link: '/profile',
              type: 'bg-red-500 dark:bg-red-600',
              textcolor: 'text-white dark:text-gray-300',
              setClearNotification: () => setNotification(null)
          });
            return
          }
          setIsNewProject(true)
          setOpenNewProject(true)
          }}>
          <PlusIcon aria-hidden="true" className="mr-1.5 -ml-0.5 size-5" />
          Create Project
        </button>
        
      </div>
      <div className="mt-3 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-4 3xl:grid-cols-8">
        {/* <InsInfo
          icon={institution.length===0?avatarholder:(institution[0].avatar!==null)?institution[0].avatar:avatarholder}
          iconbg={"bg-white"}
          title={"Institution"}
          titlecolor={"text-green-900"}
          subtitle={institution.length===0?localStorage.getItem('institutionname'):institution[0].fullname}
        />

        <InsInfo
          icon={lab.length===0?avatarholder:(lab[0].avatar!==null)?lab[0].avatar:avatarholder}
          iconbg={"bg-white"}
          title={"Laboratory"}
          titlecolor={"text-green-900"}
          subtitle={lab.length===0?localStorage.getItem('researchlabname'):lab[0].fullname}
        /> */}

        <Widget
          icon={<TfiLayoutListThumb className="h-6 w-6 text-green-900" />}
          iconbg={"bg-green-100"}
          title={"Total Projects"}
          titlecolor={"text-green-900"}
          subtitle={myProjects.length}
        />

      </div>
      <StudentProjectsTable tableData={myProjects} />
    </div>
  )
}
}
export default StudentDashboard
