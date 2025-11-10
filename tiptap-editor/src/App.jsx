import React, { useState, useEffect } from 'react'
import './App.css'
import { Route, Routes, Navigate, Outlet } from 'react-router-dom';
import { SocketProvider } from './context/SocketContext';
import { LoadingProvider } from './context/LoadingContext';
import GlobalLoading from './components/GlobalLoading';
import { NotificationProvider } from './context/NotificationContext';

import Layout from './Layout';
import HomeScreen from './pages/Home';
import MemberDashboard from './member/Dashboard';
import SplashScreen from './components/SplashScreen';
import Project from './member/Project-tiptap';
import StudentProfile from './member/StudentProfile';
import AdvisorProfile from './member/AdvisorProfile';
import LabProfile from './member/LabProfile';
import MyProfile from './member/MyProfile';
import Login from './auth/Login';
import Signup from './auth/Signup';
import Logout from './auth/Logout';
import ForgetPassword from './auth/ForgetPassword';


class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true };
    }

    componentDidCatch(error, errorInfo) {
        console.error('Error caught:', error, errorInfo);
    }

    render() {
        if (this.state.hasError) {
            return (
                <div style={{
                    width: '100%',
                    height: '100vh',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: '#fff'
                }}>
                    <div style={{ textAlign: 'center' }}>
                        <h1>Something went wrong</h1>
                        <button onClick={() => window.location.reload()}>Reload</button>
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}


// Protected Route Component
const ProtectedRoute = () => {
    const [isAuthenticated, setIsAuthenticated] = useState(() =>
        localStorage.getItem('isAuthenticated') === 'true'
    );
    // const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        // Initial check
        const checkAuth = () => {
            const authStatus = localStorage.getItem('isAuthenticated') === 'true';
            setIsAuthenticated(authStatus);
            // setIsLoading(false);
        };

        checkAuth();

        // Listen for authentication changes
        const handleStorageChange = (event) => {
            if (event.key === 'isAuthenticated') {
                const authStatus = localStorage.getItem('isAuthenticated') === 'true';
                setIsAuthenticated(authStatus);
            }
        };

        window.addEventListener('storage', handleStorageChange);

        return () => {
            window.removeEventListener('storage', handleStorageChange);
        };
    }, []);

    // if (isLoading) {
    //   return <></>;
    // }

    return isAuthenticated ? <Outlet /> : <Navigate to="/login" replace />;
};

function App() {
    const [count, setCount] = useState(0)

    return (
        <LoadingProvider>
            <NotificationProvider>
                <ErrorBoundary>
                    <SocketProvider>
                        <GlobalLoading />
                        <Routes>

                            <Route path="/splash" element={<SplashScreen />} />
                            <Route path="/login" element={<Login />} />
                            <Route path="/signup" element={<Signup />} />
                            <Route path="/logout" element={<Logout />} />
                            <Route path="/forgetpassword" element={<ForgetPassword />} />
                            <Route path="*" element={<Navigate to="/" replace />} />
                            <Route element={<Layout />}>
                                <Route path="/" element={<HomeScreen />} />
                                <Route element={<ProtectedRoute />}>
                                    <Route index path="/dashboard" element={<MemberDashboard />} />
                                    <Route path="/project/:projectId" element={<Project />} />
                                    <Route path="/myprofile" element={<MyProfile />} />
                                    <Route path="/student" element={<StudentProfile />} />
                                    <Route path="/advisor" element={<AdvisorProfile />} />
                                    <Route path="/lab" element={<LabProfile />} />
                                </Route>
                            </Route>
                        </Routes>
                    </SocketProvider>
                </ErrorBoundary>
            </NotificationProvider>
        </LoadingProvider>
    );
}

export default App;
