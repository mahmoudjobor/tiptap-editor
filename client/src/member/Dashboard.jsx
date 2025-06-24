import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom';
import { useLoading } from '../context/LoadingContext';
import StudentDashboard from './student/StudentDashboard';
import AdvisorDashboard from './advisor/AdvisorDashboard';
import LabDashboard from './lab/LabDashboard';
import InstitutionDashboard from './institution/InstitutionDashboard';
// import { useSocket } from '../context/SocketContext';

function Dashboard() {
  const { setIsLoading } = useLoading();
  const navigate = useNavigate();
  const [isAuthenticated, setIsAuthenticated] = useState(() => localStorage.getItem('isAuthenticated') === 'true');
  const [role, setRole] = useState(() => localStorage.getItem('role') || '')
  // const { socket } = useSocket();
  
  
  // useEffect(() => {
  //   // setIsLoading(false);
  //   // onComplete();
  //   // alert(localStorage.getItem('isAuthenticated'))
  //   console.log("role",socket);
  // }, [socket]);

  useEffect(() => {
    const handleStorageChange = () => {
      const role1 = localStorage.getItem('role')
      setRole(role1 || '')
    }
    window.addEventListener('storage', handleStorageChange)
    return () => window.removeEventListener('storage', handleStorageChange)
  }, []);

  // const onComplete = () => {
  //   // alert(localStorage.getItem('role'))
  //   if (isAuthenticated) {
  //     if (role == '1') {
  //       // alert("1")
  //       setIsLoading(false)
  //       // navigate('/admin');
  //     } else if (role == '2') {
  //       // alert("2")
  //       setIsLoading(false)
  //       // navigate('/office');
  //     }
  //     // alert('Authenticated');
  //   } else {
  //     // console.log("3");
  //     setIsLoading(false)
  //     // navigate('/login');
  //   }
  // }


  if(role == '1') {
    return (
      <div className="w-full h-full mt-5 relative">
        <StudentDashboard />
      </div>
    )
  }
  else if (role == '2') {
    return (
      <div className="w-full h-full mt-5 relative">
        <AdvisorDashboard />
      </div>
    )
  }
  else if (role == '3') {
    return (
      <div className="w-full h-full mt-5 relative">
        <LabDashboard />
      </div>
    )
  }
  else if (role == '4') {
    return (
      <div className="w-full h-full mt-5 relative">
        <InstitutionDashboard />
      </div>
    )
  }
}
export default Dashboard
