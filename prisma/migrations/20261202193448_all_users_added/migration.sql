-- RenameIndex
ALTER INDEX "branches_name_center_id_active_key" RENAME TO "branches_name_center_id_key";

-- RenameIndex
ALTER INDEX "branches_phone_center_id_active_key" RENAME TO "branches_phone_center_id_key";

-- RenameIndex
ALTER INDEX "centers_name_active_key" RENAME TO "centers_name_key";

-- RenameIndex
ALTER INDEX "courses_name_center_id_active_key" RENAME TO "courses_name_center_id_key";

-- RenameIndex
ALTER INDEX "groups_name_branch_id_active_key" RENAME TO "groups_name_branch_id_key";

-- RenameIndex
ALTER INDEX "rooms_branch_id_name_active_key" RENAME TO "rooms_branch_id_name_key";
