import Card from "../../../components/card";
import React, { useEffect, useState } from "react";
import { useSocket } from "../../../context/SocketContext";


import avatarholder from '../../../assets/avatar-holder.png'


const GeneralAdvisor = ({researchlabname, researchlablogo, loading}) => {
  const socket = useSocket();

  
  useEffect(() => {
    if (socket) {
      socket.on('userGeneralAvatarUploaded', (response) => {
        // setLoading(false);
        // setIsLoading(false);
        console.log("response111111",response);
        if (response.success) {
            // Update local storage with new avatar
            // setUserInfo({
            //     ...userinfo,
            //     imageUrl: response.data.avatar
            // });
        } else {
            // setSuccess(false);
            // setMessage(response.message || 'Failed to upload avatar');
        }
      });

      return () => {
        if (socket) {
            socket.off('userGeneralAvatarUploaded');
        }
      };
    }
  }, [socket])
  return (
    <Card extra={"w-full h-full p-3 shadow-lg"}>
      {/* Header */}
      <div className="mt-2 mb-8 w-full flex flex-col justify-center items-center gap-2">
        <img 
            alt="" 
            src={localStorage.getItem("avatar")!==''?localStorage.getItem("avatar"):avatarholder} 
            className="size-20 rounded-full hover:shadow-md"
            onError={(e) => {
            e.currentTarget.src = avatarholder;
            }}
        />
        <h4 className="px-2 text-3xl font-bold text-navy-700 dark:text-white text-green-900">
          {localStorage.getItem("fullname")} {loading?"...":""}
        </h4>
      </div>
      {/* Cards */}
      <div className="grid grid-cols-1 gap-4 px-2">
      <div className="flex flex-col items-start rounded-2xl bg-gray-50 border-1 border-gray-200 bg-clip-border px-3 py-4 dark:!bg-navy-700 dark:shadow-none space-x-2">
        <p className="text-sm text-navy-900 mb-2">Institution</p>
          <div className="flex items-center space-x-2">
          <img 
              alt="" 
              src={localStorage.getItem("institutionlogo")!==''?localStorage.getItem("institutionlogo"):avatarholder} 
              className="size-8 rounded-full hover:shadow-md"
              onError={(e) => {
              e.currentTarget.src = avatarholder;
              }}
          />
          <p className="text-base font-medium text-green-900 dark:text-white">
            {localStorage.getItem("institutionname")}
          </p>
          </div>
        </div>

        {researchlabname && (
            <div className="flex flex-col items-start rounded-2xl bg-gray-50 border-1 border-gray-200 bg-clip-border px-3 py-4 dark:!bg-navy-700 dark:shadow-none space-x-2">
              <p className="text-sm text-navy-900 mb-2">Laboratory</p>
              <div className="flex items-center space-x-2">
              <img 
                  alt="" 
              src={(!researchlablogo || researchlablogo==='' || researchlablogo===null)?avatarholder:researchlablogo} 
              className="size-8 rounded-full hover:shadow-md"
              onError={(e) => {
              e.currentTarget.src = avatarholder;
              }}
          />
          <p className="text-base font-medium text-green-900 dark:text-white">
            {researchlabname}
          </p>
          </div>
        </div>
        )}

      </div>
    </Card>
  );
};

export default GeneralAdvisor;
