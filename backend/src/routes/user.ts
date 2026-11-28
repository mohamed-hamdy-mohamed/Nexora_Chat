import express from "express";
import isAuth from "../middleware/auth.middleware.js";
import authValidate from "../middleware/validate.js";
import { search } from "../controller/user.controller.js";
import { searchUserValidation } from "../validator/user.js";

const router = express.Router();

router.use(isAuth);
router.get("/search", searchUserValidation, authValidate, search);

export default router;
