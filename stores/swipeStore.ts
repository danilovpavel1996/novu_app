import { create } from 'zustand';
import { Profile } from '../types';

interface SwipeState {
  profiles: Profile[];
  currentIndex: number;
  dailyCount: number;
  setProfiles: (profiles: Profile[]) => void;
  nextProfile: () => void;
  incrementCount: () => void;
  resetDaily: () => void;
}

export const useSwipeStore = create<SwipeState>((set) => ({
  profiles: [],
  currentIndex: 0,
  dailyCount: 0,
  setProfiles: (profiles) => set({ profiles, currentIndex: 0 }),
  nextProfile: () => set((s) => ({ currentIndex: s.currentIndex + 1 })),
  incrementCount: () => set((s) => ({ dailyCount: s.dailyCount + 1 })),
  resetDaily: () => set({ dailyCount: 0 }),
}));
