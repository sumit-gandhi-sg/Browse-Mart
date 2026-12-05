import React, { useState, createContext, useContext } from "react";

const UserContext = createContext();
const useUser = () => useContext(UserContext);
const UserProvider = ({ children }) => {
  const [userDetail, setUserDetail] = useState();
  const [profileError, setProfileError] = useState(null);
  const [profileRetryCount, setProfileRetryCount] = useState(0);

  const retryProfileFetch = () => {
    setProfileError(null);
    setUserDetail(undefined);
    setProfileRetryCount((prev) => prev + 1);
  };

  return (
    <UserContext.Provider
      value={{
        userDetail,
        setUserDetail,
        profileError,
        setProfileError,
        profileRetryCount,
        retryProfileFetch,
      }}
    >
      {children}
    </UserContext.Provider>
  );
};

export { UserProvider, UserContext, useUser };
