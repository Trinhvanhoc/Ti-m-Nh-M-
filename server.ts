import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import fs from "fs";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '50mb' }));

  // API to handle source code restoration
  app.post("/api/restore/source", (req, res) => {
    const { files } = req.body; // Array of { path: string, content: string }
    
    if (!files || !Array.isArray(files)) {
      return res.status(400).json({ error: "Invalid files format" });
    }

    try {
      console.log(`Starting restoration of ${files.length} files...`);
      
      for (const file of files) {
        const filePath = path.join(process.cwd(), (file as { path: string }).path);
        const fileDir = path.dirname(filePath);
        
        if (!fs.existsSync(fileDir)) {
          fs.mkdirSync(fileDir, { recursive: true });
        }
        
        fs.writeFileSync(filePath, (file as { content: string }).content);
      }

      res.json({ success: true, message: "Source code restored. Please restart the dev server manually if changes are not reflected." });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Restoration failed";
      console.error("Restoration failed:", error);
      res.status(500).json({ error: errorMessage });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*all', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
