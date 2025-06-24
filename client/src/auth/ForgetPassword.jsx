import { useEffect, useState } from 'react'
import { useSocket } from '../context/SocketContext';
import { useLoading } from '../context/LoadingContext';
import headerlogo from '../assets/headerlogo.png'
import { EyeIcon, EyeSlashIcon } from '@heroicons/react/24/outline';
import { useNotification } from '../context/NotificationContext';
import { Link, useNavigate, Outlet } from 'react-router-dom'

const ForgetPassword = () => {
    const socket = useSocket();
    const navigate = useNavigate();
    const { setIsLoading } = useLoading();
    const [email, setEmail] = useState('');
    const [success, setSuccess] = useState(false);
    const [message, setMessage] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!socket) return;

        setIsLoading(true);
        socket.emit('forgetpassword', { email }, (data) => {
            setIsLoading(false);
            if (data.success) {
                setSuccess(true);
                setMessage(data.message);
                setTimeout(() => {
                    // navigate('/login');
                }, 2000);
            } else {
                setSuccess(false);
                setMessage(data.message);
            }
        });
    };

    return (
        <div className="flex min-h-full flex-1 flex-col justify-center px-6 py-12 lg:px-8">
            <div className="sm:mx-auto sm:w-full sm:max-w-sm">
            <img
              alt="My Thesis Panel"
              src={headerlogo}
              className="mx-auto h-30 w-auto"
            />
            <h2 className="mt-10 text-center text-2xl/9 font-bold tracking-tight text-green-900">
              Reset your password
            </h2>
          </div>

            <div className="mt-10 sm:mx-auto sm:w-full sm:max-w-sm">
                {success ? (
                    <p className={`mt-2 ${success ? 'text-green-900' : 'text-red-500'}`}>{message}</p>
                ) : (
                    <p className={`mt-2 ${success ? 'text-green-900' : 'text-red-500'}`}>{message}</p>
                )}

                <form className="space-y-6" onSubmit={handleSubmit}>
                    
                <div className="text-sm">
                    <div className="flex items-center justify-between">
                        <label htmlFor="email" className="block text-sm/6 font-medium text-gray-900">
                            Email
                        </label>
                    </div>
                    <div className="mt-1">
                            <input
                                id="email"
                                name="email"
                                type="email"
                                autoComplete="email"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-green-600 sm:text-sm sm:leading-6"
                            />
                        </div>
                    </div>

                    <div>
                        <button
                            type="submit"
                            className="flex w-full justify-center rounded-md bg-green-700 px-3 py-1.5 text-sm/6 font-semibold text-white shadow-xs hover:bg-green-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 cursor-pointer"
                        >
                            Send Reset Link
                        </button>
                    </div>
                </form>

                <p className="mt-10 text-center text-sm text-gray-500">
                    Remember your password?{' '}
                    <Link to="/login" className="font-semibold text-green-900 hover:text-green-700">
                        Sign in
                    </Link>
                </p>
            </div>
            
        </div>
    );
};

export default ForgetPassword;