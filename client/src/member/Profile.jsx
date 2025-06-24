import { useState, useEffect } from 'react'; 
import { PhotoIcon, UserCircleIcon } from '@heroicons/react/24/solid'
import { useLoading } from '../context/LoadingContext';


import StudentProfile from './student/StudentProfile';
import AdvisorProfile from './advisor/AdvisorProfile';
import LabProfile from './lab/LabProfile';
import InstitutionProfile from './institution/InstitutionProfile';

export default function Profile() {
    const { setIsLoading } = useLoading();
    const [isAuthenticated, setIsAuthenticated] = useState(() => localStorage.getItem('isAuthenticated') === 'true');
    const [role, setRole] = useState(() => localStorage.getItem('role') || '')
  
    useEffect(() => {
      setIsLoading(false);
      onComplete();
      // alert(localStorage.getItem('isAuthenticated'))
    }, []);
  
    useEffect(() => {
      const handleStorageChange = () => {
        const role1 = localStorage.getItem('role')
        setRole(role1 || '')
      }
      window.addEventListener('storage', handleStorageChange)
      return () => window.removeEventListener('storage', handleStorageChange)
    }, []);
  
    const onComplete = () => {
      // alert(localStorage.getItem('role'))
      if (isAuthenticated) {
        if (role == '1') {
          // alert("1")
          setIsLoading(false)
          // navigate('/admin');
        } else if (role == '2') {
          // alert("2")
          setIsLoading(false)
          // navigate('/office');
        }
        // alert('Authenticated');
      } else {
        // console.log("3");
        setIsLoading(false)
        // navigate('/login');
      }
    }
  
    if (role == '1') {
      return (
        <StudentProfile />
      )
    }
    else if (role == '2') {
      return (
        <AdvisorProfile />
      )
    }
    else if (role == '3') {
      return (
        <LabProfile />
      )
    }
    else if (role == '4') {
      return (
        <InstitutionProfile />
      )
    }
  
}