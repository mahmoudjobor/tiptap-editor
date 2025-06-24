import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom';
import { useLoading } from '../context/LoadingContext';

function SplashScreen() {
  const { setIsLoading } = useLoading();
  const navigate = useNavigate();
  const [isAuthenticated, setIsAuthenticated] = useState(() => 
      localStorage.getItem('isAuthenticated') === 'true'
    );
  const [role, setRole] = useState(() => localStorage.getItem('role') || '')

  useEffect(() => {
    setIsLoading(true);
    onComplete();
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
    if (isAuthenticated) {
      if (role === '1') {
        // alert("1")
        // navigate('/admin');
        setIsLoading(false)
      } else if (role === '2') {
        // alert("2")
        // navigate('/office');
        setIsLoading(false)
      }
      // alert('Authenticated');
    } else {
      // console.log("3");
    setIsLoading(false)
      // navigate('/login');
    }
  }



  return (
    <>
      
    </>
  )
}
export default SplashScreen
