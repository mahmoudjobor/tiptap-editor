import { useState, useEffect } from 'react'; 
import { PhotoIcon, UserCircleIcon } from '@heroicons/react/24/solid'
import { useLoading } from '../context/LoadingContext';
import { useSocket } from '../context/SocketContext';


import { useLocation, useNavigate } from 'react-router-dom';

import avatarholder from '../assets/avatar-holder.png'
import StudentLeftBanner from './components/profile/StudentLeftBanner';
import RightBanner from './components/profile/RightBanner';

import  ProfileStudentProjectsTable  from './components/profile/ProfileStudentProjectsTable';

export default function AdvisorProfile() {
    const { setIsLoading } = useLoading();
    const location = useLocation();
    const navigate = useNavigate();
    const socket = useSocket();
    const { profileId } = location.state;
    const [isAuthenticated, setIsAuthenticated] = useState(() => localStorage.getItem('isAuthenticated') === 'true');
    const [role, setRole] = useState(() => localStorage.getItem('role') || '')

    const [profile, setProfile] = useState(null);
    const [myProjects, setMyProjects] = useState([]);
  
    useEffect(() => {
      setIsLoading(true);
    //   onComplete();
      // alert(localStorage.getItem('isAuthenticated'))
      if(!socket) return;
      socket.emit('getprofile', { profileId });

      socket.on('profileresult', (data) => {
        console.log('profile data', data);
        setProfile(data);
        socket.emit('getadvisorProjects', { userid: profileId });
        
        
      })
      socket.on('advisorprojectslist', (data) => {
        console.log("projects", data);
        setMyProjects(data);
        setIsLoading(false);
      });
      return () => {
        socket.off('profileresult');
        socket.off('advisorprojectslist');
      };
    }, [socket]);
  
    useEffect(() => {
        
    //   const handleStorageChange = () => {
    //     // const role1 = localStorage.getItem('role')
    //     // setRole(role1 || '')
    //     setMyProjects([]);
    //   }
    //   window.addEventListener('storage', handleStorageChange)
    //   return () => window.removeEventListener('storage', handleStorageChange)
    }, []);
  
    // const onComplete = () => {
    //   // alert(localStorage.getItem('role'))
    // //   if (isAuthenticated) {
    // //     if (role == '1') {
    // //       // alert("1")
    // //       setIsLoading(false)
    // //       // navigate('/admin');
    // //     } else if (role == '2') {
    // //       // alert("2")
    // //       setIsLoading(false)
    // //       // navigate('/office');
    // //     }
    // //     // alert('Authenticated');
    // //   } else {
    // //     // console.log("3");
    // //     setIsLoading(false)
    // //     // navigate('/login');
    // //   }
    //   alert(profileId)
    // }
  
    if (!profile || !isAuthenticated) return (
        <div className="flex min-h-full flex-1 flex-col justify-center">
            <h4 className="px-2 text-3xl font-bold text-navy-700 dark:text-white text-green-900">
                No Profile Found
            </h4>
        </div>
    );
    return (
        <div className="flex min-h-full flex-1 flex-col justify-center">
                {/* <img 
                    alt="" 
                    src={profile[0].avatar?profile[0].avatar:avatarholder} 
                    className="size-20 rounded-full hover:shadow-md"
                    onError={(e) => {
                    e.currentTarget.src = avatarholder;
                    }}
                />
                <h4 className="px-2 text-3xl font-bold text-navy-700 dark:text-white text-green-900">
                  {profile[0].firstname} {profile[0].lastname} {myProjects.length}
                </h4> */}

                <div className="w-ful mt-3 flex h-fit justify-center">
                    {profile &&
                    <div className="col-span-4 lg:!mb-0">
                    <StudentLeftBanner profile={profile} />
                    </div>
                    }

                    {/* <div className="z-0 col-span-8 lg:!mb-0">
                    <RightBanner profile={profile} />
                    </div> */}
                </div>
            <div>
            <ProfileStudentProjectsTable tableData={myProjects.length>0?myProjects:[]} />
            </div>
        </div>
    )
  
}