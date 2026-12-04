/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        // Colours picked from the Figma design
        frame: "#14141f",       // thin dark outline around the whole page
        page: "#8f96b8",        // periwinkle background
        panel: "#d9d9d9",       // grey header / side panel
        modebox: "#cdb2be",     // "Selected Mode" pink
        navbtn: "#fff0f0",      // very light pink buttons
        titlebox: "#f8f8f8",    // white title box
        avatar: "#bdbdbd",      // avatar circle
        userbox: "#9a97c4",     // "User-00" label
        toolbar: "#9c9cd8",     // tools bar (for next step)
        canvasbg: "#fbf1f0",    // canvas (for next step)
      },
    },
  },
  plugins: [],
};
