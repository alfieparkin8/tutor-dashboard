import { useState, useEffect } from 'react';

const STORAGE_KEY = 'tutorManagerData';

const defaultData = {
  students: [],
  classes: [],
  sessions: [],
  homework: [],
  marking: [],
  parentComms: [],
  payments: [],
  resources: [],
  exams: [],
  settings: {
    name: '',
    email: '',
    currency: '£'
  }
};

export function useLocalStorage() {
  const [data, setData] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : defaultData;
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }, [data]);

  const updateData = (section, updater) => {
    setData(prev => ({
      ...prev,
      [section]: typeof updater === 'function' ? updater(prev[section]) : updater
    }));
  };

  return { data, updateData };
}
