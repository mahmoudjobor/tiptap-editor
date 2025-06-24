import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom';
import { useLoading } from '../../context/LoadingContext';
import  LabProjectsTable  from './tables/LabProjectsTable';
import Widget from "../../components/widget/Widget";
import { TfiLayoutListThumb } from "react-icons/tfi";
import { PlusIcon } from '@heroicons/react/24/outline';
import NewProjectModal from '../../components/modals/NewProject';
import { useNotification } from '../../context/NotificationContext';
import { useSocket } from '../../context/SocketContext';
import InsInfo from "../../components/widget/InsInfo";
import avatarholder from '../../assets/avatar-holder.png'


// Lab KPIs -> key performance indicators
// total Projects:
  // Project in Progress
  // Project Delivered
// Total Advisor
// Total Students


// count by project types
// classical thesis
// thesis by articles
// Articles
// Communication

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
function LabDashboard() {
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
  const [labStats, setLabStats] = useState([])

  useEffect(() => {
    setIsLoading(true);
  }, [])
  
  useEffect(() => {
    if (socket) {
      // Set up event listener
      socket.on('labprojectslist', (data) => {
        console.log("projects", data);
        setMyProjects(data);
        setIsLoading(false);
      });

      socket.on('institutionByID', (data) => {
        console.log("institution", data);
        setInstitution(data);
      });

      // Initial fetch when socket is available
      getStudentProjects();

      if(localStorage.getItem('institutionid') !== '0') {
        getInstitution();
      }
      GetLabStats();

      socket.on('labStatsByID', (data) => {
        console.log("labStatsByID", data);
        setLabStats(data);
      });

      // Cleanup
      return () => {
        socket.off('labprojectslist');
        socket.off('institutionByID');
        socket.off('labStatsByID');
      };
    }
  }, [socket]);

  const getStudentProjects = () => {
    if (socket) {
      socket.emit('getlabProjects', { myid: localStorage.getItem('userid') });
    }
  }

  const GetLabStats = () => {
    if (socket) {
      socket.emit('getlabStats', { labid: localStorage.getItem('userid') });
    }
  }

  const getInstitution = () => {
    if (socket) {
      socket.emit('institutionByID', { institutionid: localStorage.getItem('institutionid') });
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

if(role == '3') {
  return (
    <div className="w-full h-full mt-5 relative">
      <div className="flex flex-col items-start justify-between mb-8 mx-auto px-4 sm:px-4 lg:px-4 space-y-4">
        <h2 className="text-2xl/7 font-bold text-gray-900 sm:truncate sm:text-3xl sm:tracking-tight">
          Dashboard
        </h2>
        <h2 className="text-lg font-bold text-green-900">
          Key Performance Indicators
        </h2>
        
      </div>
      <div className="mt-3 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-4 3xl:grid-cols-8">
        {/* <InsInfo
          icon={institution.length===0?avatarholder:(institution[0].avatar!==null)?institution[0].avatar:avatarholder}
          iconbg={"bg-white"}
          title={"Institution"}
          titlecolor={"text-green-900"}
          subtitle={institution.length===0?localStorage.getItem('institutionname'):institution[0].fullname}
        /> */}
        <Widget
            icon={<TfiLayoutListThumb className="h-6 w-6 text-green-900" />}
            iconbg={"bg-green-100"}
            title={"Total Advisors"}
            titlecolor={"text-green-900"}
            subtitle={labStats.length>0?labStats[0].countAdvisors:0}
          />
          <Widget
            icon={<TfiLayoutListThumb className="h-6 w-6 text-green-900" />}
            iconbg={"bg-green-100"}
            title={"Total Students"}
            titlecolor={"text-green-900"}
            subtitle={labStats.length>0?labStats[0].countStudents:0}
          />

        <Widget
          icon={<TfiLayoutListThumb className="h-6 w-6 text-green-900" />}
          iconbg={"bg-green-100"}
          title={"Total Projects"}
          titlecolor={"text-green-900"}
          subtitle={myProjects.length}
        />

        
          
      </div>

      <h2 className="text-lg font-bold text-green-900 mt-10 text-left px-4">
        Masters' Degree
      </h2>
      <div className="mt-3 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-4 3xl:grid-cols-8">
          <Widget
            icon={<TfiLayoutListThumb className="h-6 w-6 text-green-900" />}
            iconbg={"bg-green-100"}
            title={"Master Thesis"}
            titlecolor={"text-green-900"}
            subtitle={myProjects.length>0?myProjects.filter(project => project.projecttype === '1').length:0}
          />
          <Widget
            icon={<TfiLayoutListThumb className="h-6 w-6 text-green-900" />}
            iconbg={"bg-green-100"}
            title={"Research Article"}
            titlecolor={"text-green-900"}
            subtitle={myProjects.length>0?myProjects.filter(project => project.projecttype === '2').length:0}
          />
          <Widget
            icon={<TfiLayoutListThumb className="h-6 w-6 text-green-900" />}
            iconbg={"bg-green-100"}
            title={"Research Dissemination"}
            titlecolor={"text-green-900"}
            subtitle={myProjects.length>0?myProjects.filter(project => project.projecttype === '3').length:0}
          />
      </div>


      <h2 className="text-lg font-bold text-green-900 mt-10 text-left px-4">
        PhD Degree
      </h2>
      <div className="mt-3 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-4 3xl:grid-cols-8">
          <Widget
            icon={<TfiLayoutListThumb className="h-6 w-6 text-green-900" />}
            iconbg={"bg-green-100"}
            title={"Classical Thesis"}
            titlecolor={"text-green-900"}
            subtitle={myProjects.length>0?myProjects.filter(project => project.projecttype === '4' && project.subprojecttype === '1').length:0}
          />
          <Widget
            icon={<TfiLayoutListThumb className="h-6 w-6 text-green-900" />}
            iconbg={"bg-green-100"}
            title={"Thesis By Articles"}
            titlecolor={"text-green-900"}
            subtitle={myProjects.length>0?myProjects.filter(project => project.projecttype === '4' && project.subprojecttype === '2').length:0}
          />
          
          <Widget
            icon={<TfiLayoutListThumb className="h-6 w-6 text-green-900" />}
            iconbg={"bg-green-100"}
            title={"Research Article"}
            titlecolor={"text-green-900"}
            subtitle={myProjects.length>0?myProjects.filter(project => project.projecttype === '5').length:0}
          />
          <Widget
            icon={<TfiLayoutListThumb className="h-6 w-6 text-green-900" />}
            iconbg={"bg-green-100"}
            title={"Research Dissemination"}
            titlecolor={"text-green-900"}
            subtitle={myProjects.length>0?myProjects.filter(project => project.projecttype === '6').length:0}
          />
      </div>



      <LabProjectsTable tableData={myProjects} />
    </div>
  )
}
}
export default LabDashboard
