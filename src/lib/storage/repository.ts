"use client";

import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { Car } from "@/lib/types/car";
import {
  DEFAULT_SETTINGS,
  type ChecklistProgress,
  type SavedCarEntry,
  type SavedComparison,
  type SearchHistoryEntry,
  type UserSettings,
} from "@/lib/types/needs";

/**
 * Repository interface designed so Supabase or another backend can replace IndexedDB later.
 */
export interface MotivaneRepository {
  getCustomCars(): Promise<Car[]>;
  saveCustomCar(car: Car): Promise<void>;
  deleteCustomCar(id: string): Promise<void>;

  getSavedCars(): Promise<SavedCarEntry[]>;
  saveCar(entry: SavedCarEntry): Promise<void>;
  removeSavedCar(carId: string): Promise<void>;

  getSavedComparisons(): Promise<SavedComparison[]>;
  saveComparison(entry: SavedComparison): Promise<void>;
  deleteComparison(id: string): Promise<void>;

  getHistory(): Promise<SearchHistoryEntry[]>;
  addHistory(entry: SearchHistoryEntry): Promise<void>;
  deleteHistory(id: string): Promise<void>;
  clearHistory(): Promise<void>;

  getChecklist(carId: string): Promise<ChecklistProgress | null>;
  getAllChecklists(): Promise<ChecklistProgress[]>;
  saveChecklist(progress: ChecklistProgress): Promise<void>;

  getSettings(): Promise<UserSettings>;
  saveSettings(settings: UserSettings): Promise<void>;

  exportAll(): Promise<ExportPayload>;
  importAll(payload: ExportPayload): Promise<void>;
  clearAll(): Promise<void>;
}

export interface ExportPayload {
  version: number;
  exportedAt: string;
  customCars: Car[];
  savedCars: SavedCarEntry[];
  savedComparisons: SavedComparison[];
  history: SearchHistoryEntry[];
  checklists: ChecklistProgress[];
  settings: UserSettings;
}

interface MotivaneDB extends DBSchema {
  customCars: { key: string; value: Car };
  savedCars: { key: string; value: SavedCarEntry };
  savedComparisons: { key: string; value: SavedComparison };
  history: { key: string; value: SearchHistoryEntry };
  checklists: { key: string; value: ChecklistProgress };
  settings: { key: string; value: UserSettings };
}

let dbPromise: Promise<IDBPDatabase<MotivaneDB>> | null = null;

function getDb(): Promise<IDBPDatabase<MotivaneDB>> {
  if (!dbPromise) {
    dbPromise = openDB<MotivaneDB>("motivane-db", 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains("customCars")) {
          db.createObjectStore("customCars", { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains("savedCars")) {
          db.createObjectStore("savedCars", { keyPath: "carId" });
        }
        if (!db.objectStoreNames.contains("savedComparisons")) {
          db.createObjectStore("savedComparisons", { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains("history")) {
          db.createObjectStore("history", { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains("checklists")) {
          db.createObjectStore("checklists", { keyPath: "carId" });
        }
        if (!db.objectStoreNames.contains("settings")) {
          db.createObjectStore("settings");
        }
      },
    });
  }
  return dbPromise;
}

class IndexedDbRepository implements MotivaneRepository {
  async getCustomCars(): Promise<Car[]> {
    const db = await getDb();
    return db.getAll("customCars");
  }
  async saveCustomCar(car: Car): Promise<void> {
    const db = await getDb();
    await db.put("customCars", car);
  }
  async deleteCustomCar(id: string): Promise<void> {
    const db = await getDb();
    await db.delete("customCars", id);
  }

  async getSavedCars(): Promise<SavedCarEntry[]> {
    const db = await getDb();
    const list = await db.getAll("savedCars");
    return list.sort((a, b) => b.savedAt.localeCompare(a.savedAt));
  }
  async saveCar(entry: SavedCarEntry): Promise<void> {
    const db = await getDb();
    await db.put("savedCars", entry);
  }
  async removeSavedCar(carId: string): Promise<void> {
    const db = await getDb();
    await db.delete("savedCars", carId);
  }

  async getSavedComparisons(): Promise<SavedComparison[]> {
    const db = await getDb();
    const list = await db.getAll("savedComparisons");
    return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  async saveComparison(entry: SavedComparison): Promise<void> {
    const db = await getDb();
    await db.put("savedComparisons", entry);
  }
  async deleteComparison(id: string): Promise<void> {
    const db = await getDb();
    await db.delete("savedComparisons", id);
  }

  async getHistory(): Promise<SearchHistoryEntry[]> {
    const db = await getDb();
    const list = await db.getAll("history");
    return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  async addHistory(entry: SearchHistoryEntry): Promise<void> {
    const db = await getDb();
    await db.put("history", entry);
  }
  async deleteHistory(id: string): Promise<void> {
    const db = await getDb();
    await db.delete("history", id);
  }
  async clearHistory(): Promise<void> {
    const db = await getDb();
    await db.clear("history");
  }

  async getChecklist(carId: string): Promise<ChecklistProgress | null> {
    const db = await getDb();
    return (await db.get("checklists", carId)) ?? null;
  }
  async getAllChecklists(): Promise<ChecklistProgress[]> {
    const db = await getDb();
    return db.getAll("checklists");
  }
  async saveChecklist(progress: ChecklistProgress): Promise<void> {
    const db = await getDb();
    await db.put("checklists", progress);
  }

  async getSettings(): Promise<UserSettings> {
    const db = await getDb();
    const stored = await db.get("settings", "user");
    return stored ? { ...DEFAULT_SETTINGS, ...stored } : { ...DEFAULT_SETTINGS };
  }
  async saveSettings(settings: UserSettings): Promise<void> {
    const db = await getDb();
    await db.put("settings", settings, "user");
  }

  async exportAll(): Promise<ExportPayload> {
    const [customCars, savedCars, savedComparisons, history, checklists, settings] =
      await Promise.all([
        this.getCustomCars(),
        this.getSavedCars(),
        this.getSavedComparisons(),
        this.getHistory(),
        this.getAllChecklists(),
        this.getSettings(),
      ]);
    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      customCars,
      savedCars,
      savedComparisons,
      history,
      checklists,
      settings,
    };
  }

  async importAll(payload: ExportPayload): Promise<void> {
    const db = await getDb();
    for (const c of payload.customCars ?? []) await db.put("customCars", c);
    for (const s of payload.savedCars ?? []) await db.put("savedCars", s);
    for (const comp of payload.savedComparisons ?? []) await db.put("savedComparisons", comp);
    for (const h of payload.history ?? []) await db.put("history", h);
    for (const cl of payload.checklists ?? []) await db.put("checklists", cl);
    if (payload.settings) await db.put("settings", payload.settings, "user");
  }

  async clearAll(): Promise<void> {
    const db = await getDb();
    await Promise.all([
      db.clear("customCars"),
      db.clear("savedCars"),
      db.clear("savedComparisons"),
      db.clear("history"),
      db.clear("checklists"),
      db.clear("settings"),
    ]);
  }
}

export const repository: MotivaneRepository = new IndexedDbRepository();
