import React, { useState, useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
// import TopBar from './components/TopBar.jsx'
import Footer from './components/footer/Footer.jsx'
import MemberNavbar from './components/navbar/MemberNavbar.jsx'
import GuestNavbar from './components/navbar/GuestNavbar.jsx'
// import { useSocket } from './context/SocketContext.jsx';

const Layout = () => {
  const [role, setRole] = useState('')
  const [companytype, setCompanytype] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(() => 
    localStorage.getItem('isAuthenticated') === 'true'
  );
  // const socket = useSocket();





  useEffect(() => {
    // const handleResize = () => {
    //   window.innerWidth < 1200 ? setOpen(false) : setOpen(true)
    // }

    // window.addEventListener("resize", handleResize)
    // return () => window.removeEventListener("resize", handleResize)
  // alert(isAuthenticated)
    const role1 = localStorage.getItem('role')
    setRole(role1||'1')

  }, [])

//   useEffect(() => {
//     // You can add logic to set current route based on location.pathname
//     // For now, it's a placeholder
//     const pathToRouteMap: { [key: string]: string } = {
//       '/': 'Main Dashboard',
//       '/admin': 'Admin Dashboard',
//       // Add more routes as needed
//     }
    
//     // setCurrentRoute(pathToRouteMap[location.pathname] || 'Unknown Route')
//   }, [])

  // useEffect(() => {
  //   if (socket) {
  //   //   socket.emit('get_company_banks', {
  //   //     companyid: localStorage.getItem('companyid'),
  //   //     branchid: localStorage.getItem('branch'),
  //   //     officeid: localStorage.getItem('office'),
  //   //   });
  //   //   socket.on('company_banks_response', (companybanks) => {
  //   //     console.log("NAVBAR BANKSSSS", companybanks);
  //   //     setCompanyBanks1(companybanks);
  //   //   });
  //   }
  // }, [socket])

  return (
    <div className="flex h-full w-full">
      {/* Navbar & Main Content */}
      <div className="h-full w-full bg-lightPrimary dark:!bg-navy-900">
        {!isAuthenticated ? (
          <GuestNavbar/>
        ) : (
          <MemberNavbar/>
        )}
      {/* {companytype === '1' && (
        <AdminNavbar 
          handleOpenInvoice={handleOpenInvoice}
          companyBanks1={companyBanks1}
        />
      )}
      {companytype === '2' && (
        <OfficeNavbar/>
      )} */}
        <div className="mx-auto w-full max-w-screen-2xl p-4 md:p-6 2xl:p-10 min-h-[calc(90vh-62px)] mt-16">
          <Outlet />
        </div>

        <div className="mt-3">
          <Footer />
        </div>
      </div>
    </div>
  )
}

export default Layout