import { createContext, useContext, useState, useEffect } from 'react';

const ThemeContext = createContext();

/**
 * Temas disponibles.
 * Los colores reales viven en src/index.css como variables CSS ([data-theme="..."]).
 * Aquí solo se describen para el selector de Configuración (swatch = muestra visual).
 */
export const themes = {
  light: {
    id: 'light',
    name: 'Papel',
    description: 'Claro, cálido, para recepción con buena luz.',
    isDark: false,
    swatch: { bg: '#f2f0eb', surface: '#fbfaf7', ink: '#1b1a17', rail: '#1b1a17', accent: '#d4461a' },
  },
  steel: {
    id: 'steel',
    name: 'Acero',
    description: 'Claro y frío, acento amarillo de seguridad.',
    isDark: false,
    swatch: { bg: '#eceef0', surface: '#ffffff', ink: '#111417', rail: '#1c2126', accent: '#e3a400' },
  },
  dark: {
    id: 'dark',
    name: 'Grafito',
    description: 'Oscuro neutro, menos fatiga en turnos de noche.',
    isDark: true,
    swatch: { bg: '#121211', surface: '#1a1a18', ink: '#ecebe5', rail: '#0b0b0a', accent: '#ff6b3d' },
  },
  slate: {
    id: 'slate',
    name: 'Pizarra',
    description: 'Verde muy oscuro con acento color gis.',
    isDark: true,
    swatch: { bg: '#121815', surface: '#18201c', ink: '#e6ece4', rail: '#0c110e', accent: '#c6ec3a' },
  },
};

export function ThemeProvider({ children }) {
  const [currentTheme, setCurrentTheme] = useState(() => {
    const saved = localStorage.getItem('appTheme');
    if (saved && themes[saved]) return saved;
    // Temas antiguos que ya no existen: respetar si eran oscuros
    const legacyDark = ['midnight', 'ocean', 'forest', 'nord', 'dracula'];
    return legacyDark.includes(saved) ? 'dark' : 'light';
  });

  const theme = themes[currentTheme];

  useEffect(() => {
    localStorage.setItem('appTheme', currentTheme);
    document.documentElement.classList.toggle('dark', theme.isDark);
    document.documentElement.setAttribute('data-theme', currentTheme);
  }, [currentTheme, theme.isDark]);

  const setTheme = (themeId) => {
    if (themes[themeId]) setCurrentTheme(themeId);
  };

  const darkMode = theme.isDark;
  const toggleDarkMode = () => {
    setCurrentTheme((prev) => (themes[prev].isDark ? 'light' : 'dark'));
  };

  return (
    <ThemeContext.Provider value={{ theme, currentTheme, setTheme, themes, darkMode, toggleDarkMode }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return context;
}

// Hook de compatibilidad
export function useDarkMode() {
  const { darkMode, toggleDarkMode } = useTheme();
  return { darkMode, toggleDarkMode };
}
