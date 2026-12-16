import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Mail, Search, ShieldCheck, ShieldOff } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import PaginationBar from './PaginationBar';

export default function CustomersAndMessagesTab({ token, isAdmin, onNotify }) {
  const [subTab, setSubTab] = useState('contacts');
  const [contacts, setContacts] = useState([]);
  const [contactsPage, setContactsPage] = useState(1);
  const [contactsPagination, setContactsPagination] = useState({ page: 1, pages: 1, total: 0, limit: 20 });
  const [users, setUsers] = useState([]);
  const [usersPage, setUsersPage] = useState(1);
  const [usersPagination, setUsersPagination] = useState({ page: 1, pages: 1, total: 0, limit: 20 });
  const [userSearch, setUserSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const onNotifyRef = useRef(onNotify);
  onNotifyRef.current = onNotify;

  const loadContacts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(contactsPage), limit: '20' });
      const res = await apiFetch(`/api/admin/contacts?${params.toString()}`, { token });
      const list = Array.isArray(res?.data) ? res.data : [];
      setContacts(list);
      setContactsPagination(res?.pagination || { page: contactsPage, pages: 1, total: list.length, limit: 20 });
    } catch (err) {
      onNotifyRef.current(err.message || 'Failed to load messages', 'error');
    } finally {
      setLoading(false);
    }
  }, [token, contactsPage]);

  const loadUsers = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(usersPage), limit: '20' });
      if (userSearch.trim()) params.set('search', userSearch.trim());
      const res = await apiFetch(`/api/admin/users?${params.toString()}`, { token });
      const list = Array.isArray(res?.data) ? res.data : [];
      setUsers(list);
      setUsersPagination(res?.pagination || { page: usersPage, pages: 1, total: list.length, limit: 20 });
    } catch (err) {
      onNotifyRef.current(err.message || 'Failed to load users', 'error');
    } finally {
      setLoading(false);
    }
  }, [token, isAdmin, usersPage, userSearch]);

  useEffect(() => {
    if (subTab === 'contacts') loadContacts();
    else loadUsers();
  }, [subTab, loadContacts, loadUsers]);

  const updateContactStatus = async (id, status) => {
    try {
      await apiFetch(`/api/admin/contacts/${id}`, {
        method: 'PATCH',
        token,
        body: JSON.stringify({ status }),
      });
      onNotify(`Message marked as ${status}`, 'success');
      loadContacts();
    } catch (err) {
      onNotify(err.message || 'Failed to update message', 'error');
    }
  };

  const toggleUserActive = async (user) => {
    try {
      await apiFetch(`/api/admin/users/${user._id}/status`, {
        method: 'PUT',
        token,
        body: JSON.stringify({ isActive: !user.isActive }),
      });
      onNotify(`User ${!user.isActive ? 'activated' : 'deactivated'}`, 'success');
      loadUsers();
    } catch (err) {
      onNotify(err.message || 'Failed to update user status', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setSubTab('contacts')}
          className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
            subTab === 'contacts'
              ? 'bg-[#1f4e3b] text-white'
              : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
          }`}
        >
          Contact Inquiries
        </button>
        {isAdmin && (
          <button
            type="button"
            onClick={() => setSubTab('users')}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
              subTab === 'users'
                ? 'bg-[#1f4e3b] text-white'
                : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
            }`}
          >
            Registered Customers
          </button>
        )}
      </div>

      {subTab === 'contacts' ? (
        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
          <div className="divide-y divide-gray-100">
            {loading ? (
              <div className="p-8 text-center text-sm text-gray-500">Loading messages...</div>
            ) : contacts.length === 0 ? (
              <div className="p-8 text-center text-sm text-gray-500">No contact inquiries yet.</div>
            ) : (
              contacts.map((msg) => (
                <div key={msg._id} className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-gray-800">{msg.name}</span>
                      <span className="text-xs text-gray-500 flex items-center gap-1">
                        <Mail size={12} /> {msg.email}
                      </span>
                      <span className="text-[11px] uppercase font-semibold px-2 py-0.5 rounded-full bg-[#e9f0d3] text-[#1f4e3b]">
                        {msg.status}
                      </span>
                    </div>
                    {msg.subject && <p className="text-sm font-medium text-gray-700">{msg.subject}</p>}
                    <p className="text-sm text-gray-600">{msg.message}</p>
                    <p className="text-[11px] text-gray-400">
                      {new Date(msg.createdAt).toLocaleString('en-IN')}
                    </p>
                  </div>

                  <select
                    value={msg.status}
                    onChange={(e) => updateContactStatus(msg._id, e.target.value)}
                    className="text-xs border border-gray-200 rounded-lg px-3 py-1.5 bg-white h-fit"
                  >
                    {['new', 'read', 'replied', 'archived'].map((st) => (
                      <option key={st} value={st}>
                        {st.toUpperCase()}
                      </option>
                    ))}
                  </select>
                </div>
              ))
            )}
          </div>
          <PaginationBar pagination={contactsPagination} onPageChange={setContactsPage} />
        </div>
      ) : (
        <div className="space-y-4">
          <div className="relative max-w-sm">
            <Search size={16} className="absolute left-3.5 top-3 text-gray-400" />
            <input
              type="search"
              value={userSearch}
              onChange={(e) => {
                setUserSearch(e.target.value);
                setUsersPage(1);
              }}
              placeholder="Search name, email, phone..."
              className="w-full pl-10 pr-4 py-2 text-sm border border-gray-200 rounded-full bg-white focus:outline-none focus:border-[#a7c957]"
            />
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
            {loading ? (
              <div className="p-8 text-center text-sm text-gray-500">Loading users...</div>
            ) : users.length === 0 ? (
              <div className="p-8 text-center text-sm text-gray-500">No users found.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead className="bg-[#f8faf5] border-b border-gray-100 text-xs uppercase text-gray-500">
                    <tr>
                      <th className="py-3 px-4">User</th>
                      <th className="py-3 px-4">Role</th>
                      <th className="py-3 px-4">Email Verified (OTP)</th>
                      <th className="py-3 px-4">Account Status</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {users.map((u) => (
                      <tr key={u._id} className="hover:bg-gray-50/70">
                        <td className="py-3 px-4">
                          <p className="font-semibold text-gray-800">{u.name}</p>
                          <p className="text-xs text-gray-500">{u.email}</p>
                          {u.phone && <p className="text-xs text-gray-400">{u.phone}</p>}
                        </td>
                        <td className="py-3 px-4 uppercase text-xs font-semibold text-gray-600">
                          {u.role}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                              u.emailVerified
                                ? 'bg-[#e9f0d3] text-[#1f4e3b]'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {u.emailVerified ? <ShieldCheck size={12} /> : <ShieldOff size={12} />}
                            {u.emailVerified ? 'Verified' : 'Pending OTP'}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                              u.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-red-100 text-red-700'
                            }`}
                          >
                            {u.isActive ? 'Active' : 'Suspended'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          {u.role !== 'admin' && (
                            <button
                              type="button"
                              onClick={() => toggleUserActive(u)}
                              className="px-3 py-1 rounded-lg text-xs font-medium border border-gray-200 hover:bg-gray-100"
                            >
                              {u.isActive ? 'Suspend' : 'Activate'}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <PaginationBar pagination={usersPagination} onPageChange={setUsersPage} />
          </div>
        </div>
      )}
    </div>
  );
}
