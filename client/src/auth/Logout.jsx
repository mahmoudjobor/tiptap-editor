import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom';
import { useLoading } from '../context/LoadingContext';
export default function Logout() {
    const navigate = useNavigate();
    const { setIsLoading } = useLoading();
    useEffect(() => {
        setIsLoading(true);
        localStorage.clear();
        setIsLoading(false);
        navigate('/', { replace: true });
    }, []);
    return (
        <div>
        </div>
    );
}