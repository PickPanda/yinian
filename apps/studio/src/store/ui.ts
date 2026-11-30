import { create } from "zustand";

type Theme = "dark" | "light";

type UiState = {
  consoleOpen: boolean;
  theme: Theme;
  toggleConsole: () => void;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
};

export const useUiStore = create<UiState>((set) => ({
  consoleOpen: true,
  theme: "dark",
  toggleConsole: () => set((state) => ({ consoleOpen: !state.consoleOpen })),
  setTheme: (theme) => {
    document.documentElement.dataset.theme = theme;
    set({ theme });
  },
  toggleTheme: () => set((state) => {
    const newTheme = state.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = newTheme;
    return { theme: newTheme };
  }),
}));
