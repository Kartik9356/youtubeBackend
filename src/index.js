import express from "express";
import mongoose from "mongoose";
import "dotenv/config";

import database_connection from "./db/index.js";
database_connection();

const app = express();
const PORT = process.env.PORT || 3000;

app.get("/", (req, res) => {
  res.send("hello world");
});

app.listen(PORT);
