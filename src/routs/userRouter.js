import { Router } from "express";
import { upload } from "../middlewares/multerMiddlewere.js";
import { auth } from "../middlewares/authMiddlewere.js";
import { loginUser, logoutUser, registerUser } from "../controllers/userController.js";

const router = Router();

router.route("/register").post(
  upload.fields([
    { name: "avatar", maxCount: 1 },
    { name: "coverImage", maxCount: 1 },
  ]),
  registerUser
);

router.route("/login").post(loginUser);

router.route("/logout").post(auth, logoutUser);

export default router;
