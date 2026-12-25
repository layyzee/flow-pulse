'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';

const TelemetryContext = createContext(null);

export function TelemetryProvider({ children }) {
  const [squadId, setSquadId] = useState('all');
  const [days, setDays] = useState(30);
  const [dark, setDark] = useState(false);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [briefModal, setBriefModal] = useState(false);
  const [briefText, setBriefText] = useState('');

  const refresh = useCallback(async (sq = squadId, d = days) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/metrics?squadId=${encodeURIComponent(sq)}&days=${d}`);
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } finally {
      setLoading(false);
    }
  }, [squadId, days]);

  useEffect(() => {
    refresh(squadId, days);
  }, [squadId, days, refresh]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

  const openExecutiveBrief = async () => {
    const res = await fetch(`/api/summary?squadId=${encodeURIComponent(squadId)}&days=${days}&format=markdown`);
    const text = await res.text();
    setBriefText(text);
    setBriefModal(true);
  };

  return (
    <TelemetryContext.Provider
      value={{
        squadId,
        setSquadId,
        days,
        setDays,
        dark,
        setDark,
        data,
        loading,
        refresh,
        briefModal,
        setBriefModal,
        briefText,
        openExecutiveBrief,
      }}
    >
      {children}
    </TelemetryContext.Provider>
  );
}

export function useTelemetry() {
  const ctx = useContext(TelemetryContext);
  if (!ctx) throw new Error('useTelemetry must be used inside TelemetryProvider');
  return ctx;
}
