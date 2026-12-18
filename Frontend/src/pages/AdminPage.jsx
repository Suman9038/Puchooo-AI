import React, { useEffect, useState } from "react";
import { useAdminStore } from "../store/useAdminStore";
import { motion, AnimatePresence } from "framer-motion";
import { getBlobatar } from "../lib/avatar";
import ConfirmDeleteModal from "../components/ConfirmDeleteModal";
import ConfirmReprocessModal from "../components/ConfirmReprocessModal";
import HoldButton from "../components/ui/HoldButton";
import { 
  Users, 
  Video, 
  MessageSquare, 
  ShieldAlert, 
  Trash2, 
  RefreshCw, 
  Loader2, 
  TrendingUp, 
  Lock,
  CheckCircle,
  AlertTriangle
} from "lucide-react";

export default function AdminPage() {
  const { 
    stats, 
    users, 
    videos, 
    isLoading, 
    error, 
    fetchStats, 
    fetchUsers, 
    fetchVideos, 
    changeUserRole, 
    deleteUser, 
    deleteVideo, 
    reprocessVideo 
  } = useAdminStore();

  const [activeTab, setActiveTab] = useState("stats");
  const [processingId, setProcessingId] = useState(null);

  // Accessible Confirmation Modal state for deletions
  const [deleteModal, setDeleteModal] = useState({
    isOpen: false,
    type: null, // "user" | "video"
    id: null,
    title: "",
    itemName: "",
    description: "",
    confirmLabel: "Delete"
  });

  // Accessible Confirmation Modal state for reprocessing
  const [reprocessModal, setReprocessModal] = useState({
    isOpen: false,
    id: null,
    title: "",
    itemName: "",
  });

  // Toast banner for non-blocking notifications (replaces native browser alert)
  const [toast, setToast] = useState(null);

  useEffect(() => {
    fetchStats();
    fetchUsers();
    fetchVideos();
  }, [fetchStats, fetchUsers, fetchVideos]);

  // Auto-poll videos while any video is PENDING or PROCESSING (eliminates need to refresh)
  useEffect(() => {
    const hasActiveTask = Array.isArray(videos) && videos.some(
      (v) => v.status === "PENDING" || v.status === "PROCESSING"
    );
    if (!hasActiveTask) return;

    const interval = setInterval(() => {
      fetchVideos();
    }, 3000);

    return () => clearInterval(interval);
  }, [videos, fetchVideos]);

  // Auto-dismiss toast
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleRoleChange = async (userId, newRole) => {
    if (window.confirm(`Are you sure you want to change this user's role to ${newRole}?`)) {
      setProcessingId(userId);
      try {
        await changeUserRole(userId, newRole);
        setToast({ message: `Role updated to ${newRole}!`, type: "success" });
      } catch (err) {
        setToast({ message: "Failed to change user role.", type: "error" });
      } finally {
        setProcessingId(null);
      }
    }
  };

  const requestDeleteUser = (u) => {
    const fullName = [u.first_name, u.last_name].filter(Boolean).join(" ") || u.username || "User";
    setDeleteModal({
      isOpen: true,
      type: "user",
      id: u.id,
      title: "Delete User Account?",
      itemName: `${fullName} (${u.email})`,
      description: "All conversations, study logs, and associated user records will be permanently erased. This cannot be undone.",
      confirmLabel: "Permanently Delete"
    });
  };

  const requestDeleteVideo = (vid) => {
    setDeleteModal({
      isOpen: true,
      type: "video",
      id: vid.id,
      title: "Purge Video Index?",
      itemName: vid.title || vid.youtube_video_id,
      description: "This will remove the video record and completely purge its vector store embeddings from Qdrant.",
      confirmLabel: "Purge Video"
    });
  };

  const handleConfirmDelete = async () => {
    const { type, id } = deleteModal;
    setProcessingId(id);
    try {
      if (type === "user") {
        await deleteUser(id);
      } else if (type === "video") {
        await deleteVideo(id);
      }
      setDeleteModal((prev) => ({ ...prev, isOpen: false }));
      setToast({ message: `${type === "user" ? "User" : "Video"} deleted successfully!`, type: "success" });
    } catch (err) {
      setToast({ message: `Failed to delete ${type}: ${err.message || "Unknown error"}`, type: "error" });
    } finally {
      setProcessingId(null);
    }
  };

  const requestReprocessVideo = (vid) => {
    setReprocessModal({
      isOpen: true,
      id: vid.id,
      title: "Reprocess Video Index?",
      itemName: vid.title || vid.youtube_video_id,
    });
  };

  const handleConfirmReprocess = async () => {
    const { id } = reprocessModal;
    setProcessingId(id);
    try {
      await reprocessVideo(id);
      setReprocessModal((prev) => ({ ...prev, isOpen: false }));
      setToast({ 
        message: "Reprocessing queued! Celery worker is indexing in the background.", 
        type: "success" 
      });
      // Immediately refresh video list to reflect PENDING status
      fetchVideos();
    } catch (err) {
      setToast({ 
        message: err.response?.data?.detail || "Failed to dispatch reprocessing task.", 
        type: "error" 
      });
    } finally {
      setProcessingId(null);
    }
  };

  if (isLoading && !stats) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="animate-spin text-purple-600" size={48} />
          <p className="text-xl font-bold text-slate-600">Gathering system intelligence...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-7xl mx-auto flex flex-col gap-8 pt-20 sm:pt-24 px-4 sm:px-8 pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-pastel-yellow border-cartoon shadow-neubrutalism-sm text-slate-900 text-xs font-black mb-4 uppercase tracking-wider rounded-full transform -rotate-2">
            <Lock size={14} strokeWidth={3} /> System Admin
          </div>
          <h1 className="text-5xl font-heading font-black text-slate-900 dark:text-white tracking-tight mb-2">Admin Console</h1>
          <p className="text-slate-800 dark:text-slate-200 font-bold bg-white dark:bg-slate-800 p-3 rounded-2xl border-cartoon shadow-neubrutalism-sm inline-block">Monitor system activity, moderate content, and manage user roles.</p>
        </div>
        {error && (
          <div className="p-3 bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-300 rounded-2xl text-sm font-semibold flex items-center gap-2 shadow-sm">
            <ShieldAlert size={18} /> {error}
          </div>
        )}
      </div>

      {/* Tabs Switcher */}
      <div className="flex gap-3 p-2 bg-pastel-peach dark:bg-slate-800 border-cartoon shadow-neubrutalism-sm rounded-3xl self-start">
        {[
          { id: "stats", label: "Overview", icon: <TrendingUp size={20} strokeWidth={3} /> },
          { id: "users", label: "Users", icon: <Users size={20} strokeWidth={3} /> },
          { id: "videos", label: "Videos", icon: <Video size={20} strokeWidth={3} /> },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-6 py-3 rounded-2xl font-black text-sm transition-all border-cartoon cursor-pointer ${
              activeTab === tab.id
                ? "bg-pastel-yellow dark:bg-yellow-400 text-slate-900 shadow-neubrutalism-sm transform -translate-y-1"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:-translate-y-0.5"
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tabs Content */}
      <div className="w-full">
        {activeTab === "stats" && stats && (
          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="grid grid-cols-1 md:grid-cols-3 gap-6"
          >
            {/* Users Stat Card */}
            <div className="card-cartoon p-6 bg-pastel-lavender dark:bg-[#1f1633] dark:border-purple-400/50 flex items-center justify-between">
              <div className="flex flex-col gap-1">
                <span className="text-sm font-black text-slate-900 dark:text-purple-200 uppercase tracking-wider">Total Users</span>
                <span className="text-5xl font-heading font-black text-slate-900 dark:text-purple-50">{stats.total_users}</span>
              </div>
              <div className="w-16 h-16 bg-white dark:bg-purple-900/60 rounded-full border-cartoon shadow-neubrutalism-sm flex items-center justify-center text-slate-900 dark:text-purple-200">
                <Users size={32} strokeWidth={3} />
              </div>
            </div>

            {/* Videos Stat Card */}
            <div className="card-cartoon p-6 bg-pastel-mint dark:bg-[#0d281e] dark:border-emerald-400/50 flex items-center justify-between">
              <div className="flex flex-col gap-1">
                <span className="text-sm font-black text-slate-900 dark:text-emerald-200 uppercase tracking-wider">Indexed Videos</span>
                <span className="text-5xl font-heading font-black text-slate-900 dark:text-emerald-50">{stats.total_videos}</span>
              </div>
              <div className="w-16 h-16 bg-white dark:bg-emerald-900/60 rounded-full border-cartoon shadow-neubrutalism-sm flex items-center justify-center text-slate-900 dark:text-emerald-200">
                <Video size={32} strokeWidth={3} />
              </div>
            </div>

            {/* Chats Stat Card */}
            <div className="card-cartoon p-6 bg-pastel-yellow dark:bg-[#2b2007] dark:border-amber-400/50 flex items-center justify-between">
              <div className="flex flex-col gap-1">
                <span className="text-sm font-black text-slate-900 dark:text-amber-200 uppercase tracking-wider">Study Chats</span>
                <span className="text-5xl font-heading font-black text-slate-900 dark:text-amber-50">{stats.total_chats}</span>
              </div>
              <div className="w-16 h-16 bg-white dark:bg-amber-900/60 rounded-full border-cartoon shadow-neubrutalism-sm flex items-center justify-center text-slate-900 dark:text-amber-200">
                <MessageSquare size={32} strokeWidth={3} />
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === "users" && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="w-full bg-white dark:bg-slate-900 rounded-3xl border-cartoon overflow-hidden shadow-neubrutalism"
          >
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700">
                    <th className="p-4 text-xs font-bold uppercase text-slate-500 dark:text-slate-400 tracking-wider">User Details</th>
                    <th className="p-4 text-xs font-bold uppercase text-slate-500 dark:text-slate-400 tracking-wider">Permissions (Role)</th>
                    <th className="p-4 text-xs font-bold uppercase text-slate-500 dark:text-slate-400 tracking-wider">Verified</th>
                    <th className="p-4 text-xs font-bold uppercase text-slate-500 dark:text-slate-400 tracking-wider">Joined Date</th>
                    <th className="p-4 text-xs font-bold uppercase text-slate-500 dark:text-slate-400 tracking-wider text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {users.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="p-8 text-center text-slate-500 dark:text-slate-400 font-medium">No users found.</td>
                    </tr>
                  ) : (
                    users.map((user) => (
                      <tr key={`user-${user.id}`} className="admin-table-row hover:bg-pastel-mint/20 dark:hover:bg-slate-800/50 transition-all">
                        <td className="p-4">
                          <div className="flex items-center gap-3.5">
                            <img
                              src={getBlobatar(user.email, 120)}
                              alt={user.first_name || user.email}
                              onError={(e) => {
                                e.target.onerror = null;
                                e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent((user.first_name || user.email || "U").charAt(0))}&background=4ade80&color=000&size=100`;
                              }}
                              className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl border-[2.5px] border-slate-900 shadow-neubrutalism-sm object-cover bg-pastel-yellow/30 p-0.5 shrink-0 hover:scale-105 transition-transform"
                            />
                            <div className="flex flex-col min-w-0">
                              <span className="font-bold text-slate-800 dark:text-slate-100 text-sm sm:text-base truncate">
                                {user.first_name || user.last_name ? `${user.first_name || ""} ${user.last_name || ""}`.trim() : "Unnamed User"}
                              </span>
                              <span className="text-xs font-mono text-slate-400 dark:text-slate-500 truncate">{user.email}</span>
                            </div>
                          </div>
                        </td>
                        <td className="p-4">
                          <select 
                            disabled={processingId === user.id}
                            value={user.role}
                            onChange={(e) => handleRoleChange(user.id, e.target.value)}
                            className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-sm font-bold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                          >
                            <option value="user">User</option>
                            <option value="admin">Admin</option>
                          </select>
                        </td>
                        <td className="p-4">
                          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                            user.is_verified 
                              ? "bg-green-50 dark:bg-green-950/40 text-green-700 dark:text-green-300 border border-green-200 dark:border-green-800" 
                              : "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800"
                          }`}>
                            {user.is_verified ? "Yes" : "No"}
                          </span>
                        </td>
                        <td className="p-4 text-sm font-medium text-slate-500 dark:text-slate-400">
                          {new Date(user.created_at).toLocaleDateString()}
                        </td>
                        <td className="p-4 text-right">
                          <div className="flex items-center justify-end">
                            <HoldButton
                              onHoldComplete={() => requestDeleteUser(user)}
                              holdDuration={1000}
                              isLoading={processingId === user.id}
                              disabled={processingId !== null}
                              holdingLabel="Hold to delete..."
                              completeLabel="Deleting..."
                              className="py-1 px-2.5 text-xs font-bold"
                            >
                              Hold to Delete
                            </HoldButton>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}

        {activeTab === "videos" && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="w-full bg-white dark:bg-slate-900 rounded-3xl border-cartoon overflow-hidden shadow-neubrutalism"
          >
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700">
                    <th className="p-4 text-xs font-bold uppercase text-slate-500 dark:text-slate-400 tracking-wider">Video Details</th>
                    <th className="p-4 text-xs font-bold uppercase text-slate-500 dark:text-slate-400 tracking-wider">YouTube ID</th>
                    <th className="p-4 text-xs font-bold uppercase text-slate-500 dark:text-slate-400 tracking-wider">Processing Status</th>
                    <th className="p-4 text-xs font-bold uppercase text-slate-500 dark:text-slate-400 tracking-wider">Indexed At</th>
                    <th className="p-4 text-xs font-bold uppercase text-slate-500 dark:text-slate-400 tracking-wider text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {videos.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="p-8 text-center text-slate-500 dark:text-slate-400 font-medium">No videos indexed yet.</td>
                    </tr>
                  ) : (
                    videos.map((vid) => (
                      <tr key={`video-${vid.id}`} className="admin-table-row hover:bg-pastel-mint/20 dark:hover:bg-slate-800/50 transition-all">
                        <td className="p-4">
                          <div className="flex items-center gap-3 max-w-sm">
                            <img 
                              src={`https://img.youtube.com/vi/${vid.youtube_video_id}/mqdefault.jpg`}
                              alt="Thumbnail"
                              className="w-16 h-10 object-cover rounded-lg border border-slate-200 dark:border-slate-700"
                            />
                            <div className="flex flex-col min-w-0">
                              <span className="font-bold text-slate-800 dark:text-slate-100 truncate" title={vid.title}>
                                {vid.title || "Untitled Video"}
                              </span>
                              <a 
                                href={vid.youtube_url} 
                                target="_blank" 
                                rel="noreferrer" 
                                className="text-xs font-medium text-purple-600 dark:text-purple-400 hover:underline truncate"
                              >
                                View on YouTube
                              </a>
                            </div>
                          </div>
                        </td>
                        <td className="p-4 text-sm font-mono font-medium text-slate-500 dark:text-slate-400">
                          {vid.youtube_video_id}
                        </td>
                        <td className="p-4">
                          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black tracking-wide uppercase ${
                            vid.status === "READY"
                              ? "bg-green-50 dark:bg-green-950/40 text-green-700 dark:text-green-300 border border-green-200 dark:border-green-800"
                              : vid.status === "FAILED"
                              ? "bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800"
                              : "bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800"
                          }`}>
                            {vid.status === "READY" && <CheckCircle size={12} />}
                            {vid.status === "FAILED" && <AlertTriangle size={12} />}
                            {vid.status !== "READY" && vid.status !== "FAILED" && <Loader2 className="animate-spin" size={12} />}
                            {vid.status}
                          </span>
                        </td>
                        <td className="p-4 text-sm font-medium text-slate-500 dark:text-slate-400">
                          {new Date(vid.created_at).toLocaleDateString()}
                        </td>
                        <td className="p-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              disabled={processingId === vid.id}
                              onClick={() => requestReprocessVideo(vid)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-slate-800 dark:text-slate-200 bg-pastel-mint/40 hover:bg-pastel-mint dark:bg-emerald-950/50 dark:hover:bg-emerald-900 border-2 border-slate-900 rounded-xl shadow-neubrutalism-sm hover:-translate-y-0.5 active:translate-y-0 transition-all cursor-pointer font-bold text-xs"
                              title="Reprocess/Re-index Video"
                            >
                              {processingId === vid.id ? <Loader2 className="animate-spin" size={14} /> : <RefreshCw size={14} strokeWidth={2.5} />}
                              <span className="hidden sm:inline">Reindex</span>
                            </button>
                            <HoldButton
                              onHoldComplete={() => requestDeleteVideo(vid)}
                              holdDuration={1000}
                              isLoading={processingId === vid.id}
                              disabled={processingId !== null}
                              holdingLabel="Hold to purge..."
                              completeLabel="Purging..."
                              className="py-1 px-2.5 text-xs font-bold"
                            >
                              Hold to Purge
                            </HoldButton>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}
      </div>

      {/* Accessible Confirmation Modal for Delete Operations */}
      <ConfirmDeleteModal
        isOpen={deleteModal.isOpen}
        title={deleteModal.title}
        itemName={deleteModal.itemName}
        description={deleteModal.description}
        confirmLabel={deleteModal.confirmLabel}
        isDeleting={processingId !== null}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteModal((prev) => ({ ...prev, isOpen: false }))}
      />

      {/* Accessible Confirmation Modal for Reprocess / Re-index Operations */}
      <ConfirmReprocessModal
        isOpen={reprocessModal.isOpen}
        title={reprocessModal.title}
        videoTitle={reprocessModal.itemName}
        isProcessing={processingId !== null}
        onConfirm={handleConfirmReprocess}
        onCancel={() => setReprocessModal((prev) => ({ ...prev, isOpen: false }))}
      />

      {/* Neubrutalist In-App Toast Notification Banner */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className={`fixed bottom-6 right-6 z-50 px-5 py-3.5 rounded-2xl border-cartoon shadow-neubrutalism font-heading font-black text-sm flex items-center gap-3 cursor-pointer ${
              toast.type === "error"
                ? "bg-red-400 text-slate-900 border-slate-900"
                : "bg-pastel-mint text-slate-900 border-slate-900"
            }`}
            onClick={() => setToast(null)}
          >
            {toast.type === "error" ? <AlertTriangle size={18} /> : <CheckCircle size={18} />}
            <span>{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
