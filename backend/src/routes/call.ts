import express from "express";
import isAuth from "../middleware/auth.middleware.js";
import { iceServers } from "../controller/call.controller.js";

const router = express.Router();
router.use(isAuth);
router.get("/ice-servers", iceServers);
export default router;
