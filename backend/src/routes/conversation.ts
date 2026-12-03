import express from "express";
import isAuth from "../middleware/auth.middleware.js";
import authValidate from "../middleware/validate.js";
import messageRoutes from "./message.js";

import {
  conversationIdValidation,
  createGroupValidation,
  directConversationValidation,
} from "../validator/conversation.js";
import {
  getAllConversations,
  getConversation,
  startDirectConversation,
} from "../controller/conversation.controller.js";
import { markReadValidation } from "../validator/message.js";
import { markConversationRead } from "../controller/message.controller.js";
import {
  addMembersValidation,
  groupIdValidation,
  memberParamsValidation,
  renameGroupValidation,
  setRoleValidation,
} from "../validator/group.js";
import {
  addGroupMembers,
  createGroupConversation,
  deleteGroupConversation,
  leaveGroupConversation,
  removeGroupMember,
  renameGroupConversation,
  setGroupMemberRole,
} from "../controller/group.controller.js";

const router = express.Router();
router.use(isAuth);

router.use("/:id/messages", messageRoutes);

// Post Direct Conversation
router.post(
  "/direct",
  directConversationValidation,
  authValidate,
  startDirectConversation,
);

// Get All Conversation
router.get("/", getAllConversations);

// Get Single Conversation
router.get("/:id", conversationIdValidation, authValidate, getConversation);

//************** Group Routes ***********/
// Post Create Group Conversation
router.post(
  "/group",
  createGroupValidation,
  authValidate,
  createGroupConversation,
);

// Post Read Message
router.post(
  "/:id/read",
  markReadValidation,
  authValidate,
  markConversationRead,
);

// Add Member To Conversation Group
router.post(
  "/:id/members",
  addMembersValidation,
  authValidate,
  addGroupMembers,
);
// Remove Member From Conversation Group
router.delete(
  "/:id/members/:userId",
  memberParamsValidation,
  authValidate,
  removeGroupMember,
);
// Leave Member To Conversation Group
router.post(
  "/:id/leave",
  groupIdValidation,
  authValidate,
  leaveGroupConversation,
);

// Set Role Member To Admin
router.patch(
  "/:id/members/:userId/role",
  setRoleValidation,
  authValidate,
  setGroupMemberRole,
);

// Rename Group Conversation
router.patch(
  "/:id",
  renameGroupValidation,
  authValidate,
  renameGroupConversation,
);

// Delete Group Conversation
router.delete("/:id", groupIdValidation, authValidate, deleteGroupConversation);

export default router;
