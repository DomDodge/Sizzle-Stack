// Brand colors that read well in both light and dark mode.
export const Colors = {
  volsOrange: '#FF8200',      // Primary CTA / Header Accent
  smokeyOrange: '#E65100',    // Secondary / Pressed States
  freshGreen: '#4CAF50',      // Success / Checkmarks
  mintGreen: '#81C784',       // Soft Badges / Highlights
  link: '#0A84FF',            // Text buttons
  danger: '#FF3B30',          // Destructive actions
  rippleOnBrand: 'rgba(255, 255, 255, 0.3)',  // Android ripple on orange buttons
  rippleNeutral: 'rgba(128, 128, 128, 0.25)', // Android ripple on surfaces, either theme
};

// Choices for a folder's color. Users only ever see the plain label.
export const FolderColors = [
  { label: 'Orange', value: Colors.smokeyOrange },
  { label: 'Green', value: '#2E9D4F' },
  { label: 'Blue', value: '#1E6FD9' },
  { label: 'Purple', value: '#7E4FD6' },
  { label: 'Pink', value: '#D6417E' },
  { label: 'Teal', value: '#14958F' },
];

// Colors that change with the theme. Read them with useColors() from context/recipe_context.
export const Palettes = {
  light: {
    background: '#FAFAFA',    // Main Canvas
    surface: '#FFFFFF',       // Card Containers
    text: '#1E1E1E',          // Primary Body & Title Text
    textMuted: '#666666',     // Subtitles / Placeholders
    border: '#E0E0E0',        // Dividers & Card Outlines
    disabled: '#E5E5EA',      // Disabled buttons
    opaque: '#fafafa0b'
  },
  dark: {
    background: '#121212',
    surface: '#1E1E1E',
    text: '#F2F2F2',
    textMuted: '#A0A0A0',
    border: '#3A3A3C',
    disabled: '#3A3A3C',
    opaque: '#12121202'
  },
};
