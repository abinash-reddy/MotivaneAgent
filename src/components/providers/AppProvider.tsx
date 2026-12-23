"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { CATALOGUE_CARS } from "@/data/cars";
import { repository } from "@/lib/storage/repository";
import type { Car } from "@/lib/types/car";
import {
  DEFAULT_SETTINGS,
  type ChecklistProgress,
  type SavedCarEntry,
  type SavedComparison,
  type SearchHistoryEntry,
  type UserSettings,
} from "@/lib/types/needs";

interface AppContextValue {
  hydrated: boolean;
  allCars: Car[];
  customCars: Car[];
  savedCars: SavedCarEntry[];
  savedComparisons: SavedComparison[];
  history: SearchHistoryEntry[];
  checklists: Record<string, ChecklistProgress>;
  settings: UserSettings;
  aiConfigured: boolean | null;
  addCustomCar: (car: Car) => Promise<void>;
  deleteCustomCar: (id: string) => Promise<void>;
  toggleSaveCar: (carId: string, note?: string) => Promise<void>;
  updateSavedCarNote: (carId: string, note: string) => Promise<void>;
  isCarSaved: (carId: string) => boolean;
  saveComparison: (entry: SavedComparison) => Promise<void>;
  deleteComparison: (id: string) => Promise<void>;
  addHistory: (entry: SearchHistoryEntry) => Promise<void>;
  deleteHistory: (id: string) => Promise<void>;
  restoreHistory: (entry: SearchHistoryEntry) => Promise<void>;
  clearHistory: () => Promise<void>;
  updateChecklist: (progress: ChecklistProgress) => Promise<void>;
  updateSettings: (next: UserSettings) => Promise<void>;
  refreshAll: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [customCars, setCustomCars] = useState<Car[]>([]);
  const [savedCars, setSavedCars] = useState<SavedCarEntry[]>([]);
  const [savedComparisons, setSavedComparisons] = useState<SavedComparison[]>([]);
  const [history, setHistory] = useState<SearchHistoryEntry[]>([]);
  const [checklists, setChecklists] = useState<Record<string, ChecklistProgress>>({});
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);

  const refreshAll = useCallback(async () => {
    try {
      const [cCars, sCars, sComps, hist, cls, sett] = await Promise.all([
        repository.getCustomCars(),
        repository.getSavedCars(),
        repository.getSavedComparisons(),
        repository.getHistory(),
        repository.getAllChecklists(),
        repository.getSettings(),
      ]);
      setCustomCars(cCars);
      setSavedCars(sCars);
      setSavedComparisons(sComps);
      setHistory(hist);
      const map: Record<string, ChecklistProgress> = {};
      for (const item of cls) map[item.carId] = item;
      setChecklists(map);
      setSettings(sett);
    } catch {
      // IndexedDB unavailable in restricted mode; keep defaults
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void refreshAll();
    }, 0);
    fetch("/api/ai/status")
      .then((r) => (r.ok ? r.json() : { configured: false }))
      .then((d) => setAiConfigured(Boolean(d.configured)))
      .catch(() => setAiConfigured(false));
    return () => window.clearTimeout(timer);
  }, [refreshAll]);

  const allCars = useMemo(() => [...CATALOGUE_CARS, ...customCars], [customCars]);

  const addCustomCar = useCallback(async (car: Car) => {
    await repository.saveCustomCar(car);
    setCustomCars((prev) => [...prev.filter((c) => c.id !== car.id), car]);
  }, []);

  const deleteCustomCar = useCallback(async (id: string) => {
    await repository.deleteCustomCar(id);
    setCustomCars((prev) => prev.filter((c) => c.id !== id));
  }, []);

  const isCarSaved = useCallback(
    (carId: string) => savedCars.some((s) => s.carId === carId),
    [savedCars]
  );

  const toggleSaveCar = useCallback(
    async (carId: string, note = "") => {
      const exists = savedCars.some((s) => s.carId === carId);
      if (exists) {
        await repository.removeSavedCar(carId);
        setSavedCars((prev) => prev.filter((s) => s.carId !== carId));
      } else {
        const entry: SavedCarEntry = {
          carId,
          note,
          savedAt: new Date().toISOString(),
        };
        await repository.saveCar(entry);
        setSavedCars((prev) => [entry, ...prev]);
      }
    },
    [savedCars]
  );

  const updateSavedCarNote = useCallback(
    async (carId: string, note: string) => {
      const existing = savedCars.find((s) => s.carId === carId);
      const entry: SavedCarEntry = {
        carId,
        note,
        savedAt: existing?.savedAt ?? new Date().toISOString(),
      };
      await repository.saveCar(entry);
      setSavedCars((prev) => [entry, ...prev.filter((s) => s.carId !== carId)]);
    },
    [savedCars]
  );

  const saveComparison = useCallback(async (entry: SavedComparison) => {
    await repository.saveComparison(entry);
    setSavedComparisons((prev) => [entry, ...prev.filter((c) => c.id !== entry.id)]);
  }, []);

  const deleteComparison = useCallback(async (id: string) => {
    await repository.deleteComparison(id);
    setSavedComparisons((prev) => prev.filter((c) => c.id !== id));
  }, []);

  const addHistory = useCallback(async (entry: SearchHistoryEntry) => {
    await repository.addHistory(entry);
    setHistory((prev) => [entry, ...prev.filter((h) => h.id !== entry.id)]);
  }, []);

  const deleteHistory = useCallback(async (id: string) => {
    await repository.deleteHistory(id);
    setHistory((prev) => prev.filter((h) => h.id !== id));
  }, []);

  const restoreHistory = useCallback(async (entry: SearchHistoryEntry) => {
    await repository.addHistory(entry);
    setHistory((prev) => [entry, ...prev.filter((h) => h.id !== entry.id)].sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
  }, []);

  const clearHistory = useCallback(async () => {
    await repository.clearHistory();
    setHistory([]);
  }, []);

  const updateChecklist = useCallback(async (progress: ChecklistProgress) => {
    await repository.saveChecklist(progress);
    setChecklists((prev) => ({ ...prev, [progress.carId]: progress }));
  }, []);

  const updateSettings = useCallback(async (next: UserSettings) => {
    await repository.saveSettings(next);
    setSettings(next);
  }, []);

  const value = useMemo(
    () => ({
      hydrated,
      allCars,
      customCars,
      savedCars,
      savedComparisons,
      history,
      checklists,
      settings,
      aiConfigured,
      addCustomCar,
      deleteCustomCar,
      toggleSaveCar,
      updateSavedCarNote,
      isCarSaved,
      saveComparison,
      deleteComparison,
      addHistory,
      deleteHistory,
      restoreHistory,
      clearHistory,
      updateChecklist,
      updateSettings,
      refreshAll,
    }),
    [
      hydrated,
      allCars,
      customCars,
      savedCars,
      savedComparisons,
      history,
      checklists,
      settings,
      aiConfigured,
      addCustomCar,
      deleteCustomCar,
      toggleSaveCar,
      updateSavedCarNote,
      isCarSaved,
      saveComparison,
      deleteComparison,
      addHistory,
      deleteHistory,
      restoreHistory,
      clearHistory,
      updateChecklist,
      updateSettings,
      refreshAll,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
