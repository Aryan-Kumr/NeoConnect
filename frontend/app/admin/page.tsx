"use client";

import { useEffect, useState } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { usersApi, authApi } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { UserPlus, UserX } from "lucide-react";
import { formatDate } from "@/lib/utils";
import toast from "react-hot-toast";

const ROLES = ["staff", "secretariat", "casemanager", "admin"];
const DEPTS = ["Engineering", "Sales", "Operations", "Marketing", "Finance", "HR", "IT", "Management", "Legal"];
const ROLE_LABELS: Record<string, string> = { staff: "Staff", secretariat: "Secretariat", casemanager: "Case Manager", admin: "Admin" };
const ROLE_COLORS: Record<string, string> = { staff: "badge-pending", secretariat: "badge-assigned", casemanager: "badge-inprogress", admin: "badge-new" };

export default function AdminPage() {
  const { isRole } = useAuth();
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [newUser, setNewUser] = useState({ name: "", email: "", password: "Password123!", role: "staff", department: "Engineering" });
  const [saving, setSaving] = useState(false);

  const fetchUsers = async () => {
    try {
      const res = await usersApi.list();
      setUsers(res.data);
    } catch {
      toast.error("Failed to load users");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchUsers(); }, []);

  const createUser = async () => {
    setSaving(true);
    try {
      await authApi.register(newUser);
      toast.success("User created!");
      setCreating(false);
      setNewUser({ name: "", email: "", password: "Password123!", role: "staff", department: "Engineering" });
      fetchUsers();
    } catch (err: any) {
      toast.error(err.response?.data?.error || "Failed to create user");
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (u: any) => {
    try {
      await usersApi.update(u._id, { isActive: !u.isActive });
      toast.success(u.isActive ? "User deactivated" : "User activated");
      fetchUsers();
    } catch {
      toast.error("Failed to update user");
    }
  };

  if (!isRole("admin")) return (
    <AppLayout>
      <div className="card text-center py-16 text-danger">Access denied — Admin only</div>
    </AppLayout>
  );

  return (
    <AppLayout>
      <div className="flex items-center justify-between mb-5">
        <div className="text-[13px] text-text-muted">{users.length} users registered</div>
        <button className="btn-primary" onClick={() => setCreating(true)}>
          <UserPlus size={14} /> Add User
        </button>
      </div>

      {/* Create user modal */}
      {creating && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setCreating(false)}>
          <div className="card w-full max-w-md animate-slide-up" onClick={(e) => e.stopPropagation()}>
            <div className="text-[16px] font-bold mb-5">Create New User</div>
            <div className="space-y-3">
              {[["Full Name", "name", "text", "Jane Smith"], ["Email", "email", "email", "jane@company.com"], ["Password", "password", "password", ""]].map(([label, key, type, placeholder]) => (
                <div key={key}>
                  <label className="label">{label}</label>
                  <input className="input" type={type as any} placeholder={placeholder} value={(newUser as any)[key]} onChange={(e) => setNewUser((u) => ({ ...u, [key]: e.target.value }))} />
                </div>
              ))}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Role</label>
                  <select className="select" value={newUser.role} onChange={(e) => setNewUser((u) => ({ ...u, role: e.target.value }))}>
                    {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Department</label>
                  <select className="select" value={newUser.department} onChange={(e) => setNewUser((u) => ({ ...u, department: e.target.value }))}>
                    {DEPTS.map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
              </div>
            </div>
            <div className="flex gap-2 mt-5 justify-end">
              <button className="btn-ghost" onClick={() => setCreating(false)}>Cancel</button>
              <button className="btn-primary" onClick={createUser} disabled={saving}>
                {saving ? "Creating…" : "Create User"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Users table */}
      <div className="card p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="neo-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Department</th>
                <th>Status</th>
                <th>Last Login</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} className="text-center text-text-faint py-12">Loading…</td></tr>
              ) : users.map((u: any) => (
                <tr key={u._id}>
                  <td className="font-semibold">{u.name}</td>
                  <td className="font-mono text-[11px] text-text-muted">{u.email}</td>
                  <td><span className={`badge ${ROLE_COLORS[u.role]}`}>{ROLE_LABELS[u.role]}</span></td>
                  <td className="text-text-muted">{u.department}</td>
                  <td>
                    <span className={`badge ${u.isActive ? "badge-inprogress" : "badge-pending"}`}>
                      {u.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="text-text-faint text-[12px]">{u.lastLogin ? formatDate(u.lastLogin) : "Never"}</td>
                  <td>
                    <button
                      className={u.isActive ? "btn-ghost btn-sm" : "btn-primary btn-sm"}
                      onClick={() => toggleActive(u)}
                    >
                      {u.isActive ? <><UserX size={12} /> Deactivate</> : "Activate"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AppLayout>
  );
}
