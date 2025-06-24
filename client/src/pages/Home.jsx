import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom';
import { useLoading } from '../context/LoadingContext';


import headerlogo from '../assets/mtplogonew.png'

function HomeScreen() {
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
      console.log("3");
    setIsLoading(false)
      // navigate('/login');
    }
  }



  return (
    <div className="flex min-h-full flex-1 flex-col justify-center px-6 py-12 lg:px-8">
            <div className="sm:mx-auto sm:w-full sm:max-w-sm">
            <img
              alt="My Thesis Panel"
              src={headerlogo}
              className="mx-auto h-60 w-auto"
            />
            <h2 className="mt-10 text-center text-2xl/9 font-bold tracking-tight text-green-900">
              Coming Soon...
            </h2>
          </div>
    </div>
  )
}
export default HomeScreen
