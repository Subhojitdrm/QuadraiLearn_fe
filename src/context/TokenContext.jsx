import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const STORAGE_KEYS = {
  balance: 'token_count',
  transactions: 'token_transactions',
  bonusClaimed: 'token_signup_bonus_claimed',
};

export const TOKEN_PACKS = [
  { id: 'starter', name: 'Starter Pack', tokens: 10, priceLabel: '₹49', price: 49, audience: 'First-time user' },
  { id: 'learner', name: 'Learner Pack', tokens: 25, priceLabel: '₹99', price: 99, audience: 'Regular student' },
  { id: 'champion', name: 'Champion Pack', tokens: 100, priceLabel: '₹299', price: 299, audience: 'Heavy user' },
  { id: 'institute', name: 'Institute Pack', tokens: 500, priceLabel: '₹999', price: 999, audience: 'Schools & coaching' },
];

export const TOKEN_COSTS = {
  book: { label: 'Generate 1 book', amount: 2 },
  mockTest: { label: 'Generate 1 mock test', amount: 1 },
  translation: { label: 'Translate a chapter', amount: 1 },
  examBundle: { label: 'Generate full exam bundle', amount: 5 },
};

const defaultTransactions = [];

const readStorageJson = (key, fallback) => {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (error) {
    console.error(`Failed to parse localStorage entry for ${key}`, error);
    return fallback;
  }
};

const writeStorageJson = (key, value) => {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error(`Failed to set localStorage entry for ${key}`, error);
  }
};

const getStoredBalance = () => {
  const raw = window.localStorage.getItem(STORAGE_KEYS.balance);
  return raw ? Number.parseInt(raw, 10) : 0;
};

const TokenContext = createContext(null);

export const TokenProvider = ({ children }) => {
  const [balance, setBalance] = useState(() => {
    if (typeof window === 'undefined') return 0;
    return getStoredBalance();
  });

  const [transactions, setTransactions] = useState(() => {
    if (typeof window === 'undefined') return defaultTransactions;
    return readStorageJson(STORAGE_KEYS.transactions, defaultTransactions);
  });

  const syncBalance = useCallback((nextBalance) => {
    setBalance(nextBalance);
    window.localStorage.setItem(STORAGE_KEYS.balance, String(nextBalance));
    window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEYS.balance, newValue: String(nextBalance) }));
  }, []);

  const addTransaction = useCallback((entry) => {
    setTransactions((prev) => {
      const next = [entry, ...prev].slice(0, 100);
      writeStorageJson(STORAGE_KEYS.transactions, next);
      return next;
    });
  }, []);

  const ensureSignupBonus = useCallback(() => {
    const hasBonus = window.localStorage.getItem(STORAGE_KEYS.bonusClaimed);
    if (hasBonus) {
      return;
    }
    const existingBalance = getStoredBalance();
    const nextBalance = existingBalance + 2;
    syncBalance(nextBalance);
    const bonusTxn = {
      id: `bonus-${Date.now()}`,
      type: 'credit',
      amount: 2,
      label: 'Signup bonus',
      createdAt: new Date().toISOString(),
    };
    addTransaction(bonusTxn);
    window.localStorage.setItem(STORAGE_KEYS.bonusClaimed, 'true');
  }, [addTransaction, syncBalance]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    ensureSignupBonus();

    const handleStorage = (event) => {
      if (event.key === STORAGE_KEYS.balance && typeof event.newValue === 'string') {
        setBalance(Number.parseInt(event.newValue, 10) || 0);
      }
      if (event.key === STORAGE_KEYS.transactions && typeof event.newValue === 'string') {
        try {
          const parsed = JSON.parse(event.newValue);
          setTransactions(Array.isArray(parsed) ? parsed : defaultTransactions);
        } catch (error) {
          console.error('Failed to sync transactions from storage event', error);
        }
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [ensureSignupBonus]);

  const spendTokens = useCallback(
    (cost, { label, metadata } = {}) => {
      if (cost <= 0) return { ok: true, balance };
      if (balance < cost) {
        return { ok: false, reason: 'insufficient_balance', balance };
      }
      const nextBalance = balance - cost;
      syncBalance(nextBalance);
      addTransaction({
        id: `debit-${Date.now()}`,
        type: 'debit',
        amount: cost,
        label: label || 'Token spent',
        metadata,
        createdAt: new Date().toISOString(),
      });
      return { ok: true, balance: nextBalance };
    },
    [balance, addTransaction, syncBalance],
  );

  const addTokens = useCallback(
    ({ packId, customTokens, label = 'Token recharge' }) => {
      const pack = TOKEN_PACKS.find((item) => item.id === packId);
      const tokensToAdd = customTokens ?? pack?.tokens ?? 0;
      if (!tokensToAdd) {
        return { ok: false, reason: 'invalid_pack', balance };
      }
      const nextBalance = balance + tokensToAdd;
      syncBalance(nextBalance);
      addTransaction({
        id: `credit-${Date.now()}`,
        type: 'credit',
        amount: tokensToAdd,
        label: label || pack?.name || 'Token recharge',
        metadata: pack ? { packId: pack.id } : undefined,
        createdAt: new Date().toISOString(),
      });
      return { ok: true, balance: nextBalance };
    },
    [addTransaction, balance, syncBalance],
  );

  const resetTokens = useCallback(() => {
    syncBalance(0);
    setTransactions(defaultTransactions);
    writeStorageJson(STORAGE_KEYS.transactions, defaultTransactions);
    window.localStorage.removeItem(STORAGE_KEYS.bonusClaimed);
  }, [syncBalance]);

  const contextValue = useMemo(
    () => ({
      balance,
      transactions,
      packs: TOKEN_PACKS,
      costs: TOKEN_COSTS,
      spendTokens,
      addTokens,
      resetTokens,
    }),
    [addTokens, balance, packs, transactions, spendTokens],
  );

  return <TokenContext.Provider value={contextValue}>{children}</TokenContext.Provider>;
};

export const useTokens = () => {
  const context = useContext(TokenContext);
  if (!context) {
    throw new Error('useTokens must be used within a TokenProvider');
  }
  return context;
};
