import { useState, useEffect } from 'react';

const API_URL = 'http://localhost:3001/api';

const defaultData = {
  students: [], classes: [], sessions: [], homework: [], marking: [],
  parentComms: [], payments: [], resources: [], exams: [],
  settings: { name: '', email: '', currency: '£' }
};

export function useApiStorage() {
  const [data, setData] = useState(defaultData);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/data`);
      if (!response.ok) throw new Error('Failed to fetch');
      setData(await response.json());
    } catch (err) { setError(err.message); } finally { setLoading(false); }
  };

  const saveToServer = async (newData) => {
    try {
      await fetch(`${API_URL}/data`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newData)
      });
      return true;
    } catch (err) { setError(err.message); return false; }
  };

  // Safe Batch Update
  const updateMultiple = async (updates) => {
    const newData = { ...data };
    for (const [section, updater] of Object.entries(updates)) {
      newData[section] = typeof updater === 'function' ? updater(data[section]) : updater;
    }
    setData(newData);
    await saveToServer(newData);
  };

  const updateData = async (section, updater) => {
    await updateMultiple({ [section]: updater });
  };

  return { data, updateData, updateMultiple, loading, error, refresh: fetchData };
}
