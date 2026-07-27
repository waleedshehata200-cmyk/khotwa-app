import { createContext, useContext, useState } from "react";

const AdminRoleContext = createContext(null);

export function AdminRoleProvider({ children, role }) {
  const [adminRole, setAdminRole] = useState(role);

  return (
    <AdminRoleContext.Provider value={{ adminRole, setAdminRole }}>
      {children}
    </AdminRoleContext.Provider>
  );
}

export function useAdminRole() {
  const context = useContext(AdminRoleContext);
  if (!context) {
    return { adminRole: null, setAdminRole: () => {} };
  }
  return context;
}

export default AdminRoleContext;
