/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                'neo-white': '#FFFFFF',
                'neo-black': '#000000',
                'neo-pink': '#FF6B6B',
                'neo-blue': '#4ECDC4',
                'neo-yellow': '#FFE66D',
            },
            boxShadow: {
                'neo': '4px 4px 0px 0px #000000',
                'neo-sm': '2px 2px 0px 0px #000000',
            },
            fontFamily: {
                sans: ['"Space Grotesk"', 'sans-serif'],
            },
            borderWidth: {
                '3': '3px',
            }
        },
    },
    plugins: [],
}
