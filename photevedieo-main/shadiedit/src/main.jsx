import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import "./index.css";
import Admin from "./admin/Admin.jsx";
import { loadItems } from "./data/videos";

const isAdmin = window.location.pathname.startsWith("/admin");

const root = ReactDOM.createRoot(
  document.getElementById("root")
);

async function startApp() {
  if (!isAdmin) {
    try {
      await loadItems();
    } catch (error) {
      console.error("Failed to load items:", error);
    }
  }

  root.render(
    <React.StrictMode>
      {isAdmin ? <Admin /> : <App />}
    </React.StrictMode>
  );
}

startApp();