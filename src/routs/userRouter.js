import { Router } from "express";
import { upload } from "../middlewares/multerMiddlewere.js";
import { auth } from "../middlewares/authMiddlewere.js";
import {
  loginUser,
  logoutUser,
  refreshToeknGenerator,
  registerUser,
  resetPassword,
  updateAvatar,
  updateCoverImage,
  updateUser,
} from "../controllers/userController.js";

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

router.route("/refreshToeknGenerator").post(refreshToeknGenerator);

router.route("/resetPassword").post(auth, resetPassword);

router.route("/updateUser").post(auth, updateUser);

router.route("/updateAvatar").post(auth, upload.single("avatar"), updateAvatar);

router
  .route("/updateCoverImage")
  .post(auth, upload.single("coverImage"), updateCoverImage);

export default router;
