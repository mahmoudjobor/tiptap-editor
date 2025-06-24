/*eslint-disable*/
import React from "react";
import { Link } from "react-router-dom";
export default function Footer() {
  return (
    <div className="bg-green-900 z-[5] flex w-full mx-auto items-center justify-between px-[20px] py-4">
      <p className="text-center text-sm text-white">
        ©{1900 + new Date().getYear()} My Thesis Panel
      </p>
      <p className="text-center font-bold text-sm text-white">
      Guiding Minds, Building Futures
      </p>
      <ul className="flex flex-wrap items-center sm:flex-nowrap">
        <li className="mr-12">
          <Link
            target="blank"
            to="/support"
            className="text-sm text-white hover:text-gray-300 md:text-sm"
          >
            Support
          </Link>
        </li>
        <li className="mr-12">
          <Link
            target="blank"
            to="/terms"
            className="text-sm text-white hover:text-gray-300 md:text-sm"
          >
            Terms of Use
          </Link>
        </li>
      </ul>
    </div>
  );
}
