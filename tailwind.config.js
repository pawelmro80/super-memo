/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                background: '#16161a',
                primary: '#7F5AF0',
                secondary: '#2CB67D',
                accent: '#FF0080',
                card: 'rgba(255, 255, 255, 0.05)',
            },
            borderRadius: {
                'xl': '1.5rem',
                '2xl': '2rem',
                '3xl': '3rem',
            },
            boxShadow: {
                'neon': '0 0 10px rgba(127, 90, 240, 0.5), 0 0 20px rgba(127, 90, 240, 0.3)',
                'neon-secondary': '0 0 10px rgba(44, 182, 125, 0.5), 0 0 20px rgba(44, 182, 125, 0.3)',
            }
        },
    },
    plugins: [
        require('@tailwindcss/typography'),
    ],
}
