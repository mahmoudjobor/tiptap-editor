import Card from "../../../components/card";
import React from "react";

import avatarholder from '../../../assets/avatar-holder.png'

const GeneralInstitution = () => {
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
          {localStorage.getItem("fullname")}
        </h4>
      </div>
      {/* Cards */}
      <div className="grid grid-cols-1 gap-4 px-2">
        <div className="flex flex-col items-start justify-center rounded-2xl bg-gray-50 border-1 border-gray-200 bg-clip-border px-3 py-4 dark:!bg-navy-700 dark:shadow-none">
          <p className="text-sm text-navy-900">Institution</p>
          <p className="text-base font-medium text-green-900 dark:text-white">
            Stanford University
          </p>
        </div>

        <div className="flex flex-col items-start justify-center rounded-2xl bg-gray-50 border-1 border-gray-200 bg-clip-border px-3 py-4 dark:!bg-navy-700 dark:shadow-none">
          <p className="text-sm text-navy-900">Lab</p>
          <p className="text-base font-medium text-green-900 dark:text-white">
            Product Design
          </p>
        </div>

        <div className="flex flex-col items-start justify-center rounded-2xl bg-gray-50 border-1 border-gray-200 bg-clip-border px-3 py-4 dark:!bg-navy-700 dark:shadow-none">
          <p className="text-sm text-navy-900">Supervisor</p>
          <p className="text-base font-medium text-green-900 dark:text-white">
            Wissam Samia
          </p>
        </div>

      </div>
    </Card>
  );
};

export default GeneralInstitution;
