import "./configs/env.js";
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




  
// const startServer = async () => {
//   try {
//     await connectDB();

//     app.listen(port, () => {
//       console.log("Server is running on port:", port);
//     });
//   } catch (error) {
//     console.error("Database connection failed:", error.message);
//     process.exit(1);
//   }
// };

// startServer();

// import "./configs/env.js";
// import { connectDB } from "./configs/db.connection.js";
// import app from "./app.js";

// const port = process.env.PORT || 5100;

// const startServer = async () => {
//   try {
//     await connectDB();

//     app.listen(port, () => {
//       console.log("Server is running on port:", port);
//     });
//   } catch (error) {
//     console.error("Database connection failed:", error.message);
//     process.exit(1);
//   }
// };

// startServer();
