import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import { applyTheme } from "./hooks/useTheme";
import { watchKeyboard } from "./lib/keyboard";
import { startWall } from "./lib/wall";
import "./index.css";

applyTheme();
startWall();
watchKeyboard();
createRoot(document.getElementById("root")!).render(<App />);
