import { useContext } from "react";
import { AdminRoleContext } from "./adminRoleContext.js";

export function useAdminRole() {
  const context = useContext(AdminRoleContext);
  if (!context) {
    return { adminRole: null, setAdminRole: () => {} };
  }
  return context;
}
