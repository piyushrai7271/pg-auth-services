import "./configs/env.js"; // dotenv confige handled
import { connectDB } from "./configs/db.connection.js";
import app from "./app.js";

const port = process.env.PORT || 5100;

connectDB()
  .then(() => {
    app.listen(port, () => {
      console.log("Server is running on port :", port);
    });
  })
  .catch((error) => {
    console.error("Database connection failed :", error.message);
    process.exit(1);
  });