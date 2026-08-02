import { useState } from "react";
import { AdminRoleContext } from "./adminRoleContext.js";

export function AdminRoleProvider({ children, role }) {
  const [adminRole, setAdminRole] = useState(role);

  return (
    <AdminRoleContext.Provider value={{ adminRole, setAdminRole }}>
      {children}
    </AdminRoleContext.Provider>
  );
}

export default AdminRoleContext;
