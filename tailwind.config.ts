import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eefdfa",
          100: "#d4f7f0",
          500: "#0f766e",
          600: "#0b5f58",
          700: "#0a4d47"
        },
        ink: "#1f2420",
        paper: "#fbfaf7"
      },
      boxShadow: {
        soft: "0 18px 45px rgba(45, 41, 32, 0.10)"
      },
      borderRadius: {
        xl: "0.5rem",
        "2xl": "0.5rem"
      }
    }
  },
  plugins: []
};

export default config;
