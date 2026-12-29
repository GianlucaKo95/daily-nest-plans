import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import { applyTheme } from "./hooks/useTheme";
import { watchKeyboard } from "./lib/keyboard";
import "./index.css";

applyTheme();
watchKeyboard();
createRoot(document.getElementById("root")!).render(<App />);
