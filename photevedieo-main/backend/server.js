import express from "express";
import path from "node:path";
import router from "./routes.js";
import { authRouter } from "./authRouter.js";
import { forgotRouter } from "./forgot.js";
import { heroRouter } from "./hero.js";

const app = express();
app.use(express.json());
app.use("/api/admin", authRouter);   // register and verify-otp
app.use("/api/admin", forgotRouter); // forgot and reset password
app.use("/api", heroRouter);         // slider text
app.use("/api", router);             // login and items
app.use("/api", (req, res) => res.status(404).json({ error: "Route not found" }));

// after "npm run build", this server also serves the website and /admin
const dist = path.resolve(import.meta.dirname, "../shadiedit/dist");
app.use(express.static(dist));
app.use((req, res) => res.sendFile(path.join(dist, "index.html")));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: "Server error" });
});

const port = process.env.PORT || 5000;
app.listen(port, () => console.log(`API running on http://localhost:${port}`));