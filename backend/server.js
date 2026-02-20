require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { MongoClient, ObjectId } = require("mongodb");
const path = require("path");

const app = express();
app.use(cors());
app.use(express.json());

const client = new MongoClient(process.env.MONGO_URI);
let filmerCollection;

async function start() {
   try {
      await client.connect();
      console.log("Uppkopplad mot MongoDB Atlas");

      const db = client.db("filmer_db");
      filmerCollection = db.collection("filmer_collection");

      // API routes
      app.get("/filmer", async (req, res) => {
         try {
            const filmer = await filmerCollection.find().toArray();
            res.json(filmer);
         } catch {
            res.status(500).json({ error: "Filmerna kunde inte hämtas" });
         }
      });

      app.post("/filmer", async (req, res) => {
         try {
            const nyFilm = req.body;
            const result = await filmerCollection.insertOne(nyFilm);
            const sparadFilm = await filmerCollection.findOne({ _id: result.insertedId });
            res.status(201).json(sparadFilm);
         } catch {
            res.status(500).json({ error: "Kunde inte lägga till film" });
         }
      });

      app.delete("/filmer/:id", async (req, res) => {
         try {
            const id = req.params.id;
            await filmerCollection.deleteOne({ _id: new ObjectId(id) });
            res.json({ message: "Filmen är borttagen" });
         } catch {
            res.status(500).json({ error: "Kunde inte ta bort filmen" });
         }
      });

      // Serve vite build.
      const reactDistPath = path.join(__dirname, "../react-pwa/dist");
      app.use(express.static(reactDistPath));

      // Single page application och PWA fallback. Express 5-säker.
      app.use((req, res, next) => {
         if (req.method !== "GET") return next();
         if (req.path.startsWith("/filmer")) return next();
         if (req.path.includes(".")) return next(); // assets, icons, js, css

         res.sendFile(path.join(reactDistPath, "index.html"));
      });

      // Render port.
      const PORT = process.env.PORT || 4000;
      app.listen(PORT, () => {
         console.log(`Server körs på port ${PORT}`);
      });
   } catch (err) {
      console.error("Fel vid uppstart:", err);
   }
}

start();
