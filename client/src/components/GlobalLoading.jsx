// src/renderer/src/components/GlobalLoading.jsx
import React from 'react';
import { useLoading } from '../context/LoadingContext';

const GlobalLoading = () => {
  const { isLoading } = useLoading();

  if (!isLoading) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-white">
      <div className="flex flex-col items-center">
        <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-[#1fa04e]"></div>
      </div>
    </div>
  );
};

export default GlobalLoading;