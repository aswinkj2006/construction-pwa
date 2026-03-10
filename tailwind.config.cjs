/** @type {import('tailwindcss').Config} */
module.exports = {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                primary: {
                    DEFAULT: '#2563eb', // Blue 600
                    foreground: '#ffffff',
                },
                secondary: {
                    DEFAULT: '#64748b', // Slate 500
                    foreground: '#ffffff',
                },
                accent: {
                    DEFAULT: '#f59e0b', // Amber 500
                    foreground: '#ffffff',
                },
                background: '#f8fafc', // Slate 50
                surface: '#ffffff',
            },
        },
    },
    plugins: [],
}
