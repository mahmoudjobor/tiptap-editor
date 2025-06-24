// src/renderer/src/contexts/LoadingContext.jsx
import React, { createContext, useState, useContext } from 'react';

// Create the LoadingContext
const LoadingContext = createContext({
  isLoading: false,
  setIsLoading: () => {},
});

// Provider component
export const LoadingProvider = ({ children }) => {
  const [isLoading, setIsLoading] = useState(false);

  return (
    <LoadingContext.Provider value={{ isLoading, setIsLoading }}>
      {children}
    </LoadingContext.Provider>
  );
};

// Custom hook to use the loading context
export const useLoading = () => {
  const context = useContext(LoadingContext);
  if (!context) {
    throw new Error('useLoading must be used within a LoadingProvider');
  }
  return context;
};