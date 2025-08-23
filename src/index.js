import database_connection from "./db/index.js";

import "dotenv/config";
import { app } from "./app.js";

database_connection()
  .then(() => {
    app.listen(process.env.PORT || 8000);
  })
  .catch((err) => {
    console.error(err);
  });

// app.get("/", (req, res) => {
//   res.send("hello world");
// });
