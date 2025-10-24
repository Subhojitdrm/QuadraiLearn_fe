import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const UserContext = createContext(null);

export const TOKEN_PACKS = [
  { id: 'starter', name: 'Starter Pack', tokens: 50, priceLabel: '₹49', price: 49, audience: 'First-time user' },
  { id: 'learner', name: 'Learner Pack', tokens: 120, priceLabel: '₹99', price: 99, audience: 'Regular student' },
  { id: 'champion', name: 'Champion Pack', tokens: 500, priceLabel: '₹299', price: 299, audience: 'Heavy user' },
  { id: 'institute', name: 'Institute Pack', tokens: 2500, priceLabel: '₹999', price: 999, audience: 'Schools & coaching' },
];

export const UserProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const storedUser = localStorage.getItem('user');
      return storedUser ? JSON.parse(storedUser) : null;
    } catch {
      return null;
    }
  });

  // Function to update user in state and localStorage
  const updateUser = useCallback((newUserData) => {
    if (newUserData) {
      localStorage.setItem('user', JSON.stringify(newUserData));
      setUser(newUserData);
    } else {
      localStorage.removeItem('user');
      localStorage.removeItem('token');
      localStorage.removeItem('remember_token');
      setUser(null);
    }
  }, []);

  // Function to update only tokens
  const updateUserTokens = useCallback((newTokens) => {
    if (user) {
      const updatedUser = { ...user, tokens: newTokens };
      updateUser(updatedUser);
    }
  }, [user, updateUser]);

  // Function to fetch token balance from API and update context
  const fetchAndUpdateTokenBalance = useCallback(async () => {
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      const response = await fetch('https://quadrailearn.quadravise.com/api/tokens/get.php', {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      const result = await response.json();
      if (response.ok && result.ok) {
        // Update user in context with the new balance from API
        const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
        console.log('User tokens from UserContext:', result.balance);
        // Always update to ensure sync, even if balance is the same
        updateUser({ ...currentUser, ...result.user, tokens: result.balance });
      } else {
        console.error('Failed to fetch token balance:', result.message);
      }
    } catch (error) {
      console.error('Error fetching token balance:', error);
    }
  }, [updateUser]);

  // Listen for logout event to clear user
  useEffect(() => {
    const handleLogout = () => updateUser(null);
    window.addEventListener('logout', handleLogout);
    return () => window.removeEventListener('logout', handleLogout);
  }, [updateUser]);

  return (
    <UserContext.Provider value={{ user, updateUser, updateUserTokens, fetchAndUpdateTokenBalance, packs: TOKEN_PACKS }}>
      {children}
    </UserContext.Provider>
  );
};

export const useUser = () => {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
};
