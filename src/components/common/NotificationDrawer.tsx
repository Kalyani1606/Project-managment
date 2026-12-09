"use client";

import React, { useState, useEffect } from "react";
import { useNotification } from "@/context/NotificationContext";
import { Bell, CheckCheck, Users, Compass, BookOpen, ExternalLink, FileText, Download, X } from "lucide-react";
import Link from "next/link";

interface NotificationDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onRespondInvite?: (inviteId: string, action: "ACCEPT" | "REJECT") => void;
}

const REQUEST_NOTIFICATION_TYPES = new Set(["TEAM_INVITE", "GUIDE_REQUEST"]);

export function NotificationDrawer({ isOpen, onClose, onRespondInvite }: NotificationDrawerProps) {
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotification();
  const [activeSection, setActiveSection] = useState<"notifications" | "requests">("notifications");
  const [showAllNotifications, setShowAllNotifications] = useState(false);
  const [showAllRequests, setShowAllRequests] = useState(false);
  const [selectedNotification, setSelectedNotification] = useState<any | null>(null);
  const [previewAttachment, setPreviewAttachment] = useState<{ name: string; url: string; isPdf: boolean; isImage: boolean } | null>(null);

  // Reset to compact 3-item view whenever dropdown opens
  useEffect(() => {
    if (isOpen) {
      setShowAllNotifications(false);
      setShowAllRequests(false);
    }
  }, [isOpen]);

  if (!isOpen && !selectedNotification) return null;

  const closeDetailModal = () => {
    setPreviewAttachment((prev) => {
      if (prev?.url?.startsWith("blob:")) {
        try {
          URL.revokeObjectURL(prev.url);
        } catch {
          // Ignore
        }
      }
      return null;
    });
    setSelectedNotification(null);
  };

  const getAttachedFiles = (n: any): any[] => {
    if (!n?.metadata) return [];
    let meta = n.metadata;
    if (typeof meta === "string") {
      try {
        meta = JSON.parse(meta);
      } catch {
        return [];
      }
    }
    return Array.isArray(meta?.files) ? meta.files : [];
  };

  const openAttachmentPreview = (file: any) => {
    if (!file?.dataUrl) return;
    const name = file.name || "document";
    const lower = name.toLowerCase();
    const mimeMatch = file.dataUrl.match(/^data:([^;]+);base64,/i);
    const mime = mimeMatch ? mimeMatch[1].toLowerCase() : "";
    const isPdf = mime === "application/pdf" || lower.endsWith(".pdf");
    const isImage = mime.startsWith("image/") || /\.(png|jpe?g|gif|webp|svg)$/i.test(lower);

    if (isPdf || isImage) {
      try {
        const [header, base64] = file.dataUrl.split(",");
        const binary = window.atob(base64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
        const blob = new Blob([bytes], { type: mime || (isPdf ? "application/pdf" : "image/png") });
        const blobUrl = URL.createObjectURL(blob);
        setPreviewAttachment({ name, url: blobUrl, isPdf, isImage });
        return;
      } catch {
        // Fall through to direct download
      }
    }

    const link = document.createElement("a");
    link.href = file.dataUrl;
    link.download = name;
    link.click();
  };

  const isRequestNotification = (n: any) =>
    REQUEST_NOTIFICATION_TYPES.has(n.type) ||
    Boolean(n.metadata?.invitationId) ||
    Boolean(n.metadata?.requestId);

  const requestNotifications = notifications.filter(isRequestNotification);
  const generalNotifications = notifications.filter((n) => !isRequestNotification(n));
  const unreadRequestsCount = requestNotifications.filter((n) => !n.read).length;

  const activeList = activeSection === "requests" ? requestNotifications : generalNotifications;
  const showAll = activeSection === "requests" ? showAllRequests : showAllNotifications;
  const visibleItems = showAll ? activeList : activeList.slice(0, 3);

  const getIcon = (type: string) => {
    switch (type) {
      case "TEAM_INVITE":
      case "INVITE_ACCEPTED":
      case "INVITE_REJECTED":
        return <Users className="w-4 h-4 text-blue-600" />;
      case "GUIDE_REQUEST":
        return <Compass className="w-4 h-4 text-purple-600" />;
      case "PROJECT_CREATED":
        return <BookOpen className="w-4 h-4 text-emerald-600" />;
      default:
        return <Bell className="w-4 h-4 text-[#FF5F38]" />;
    }
  };

  return (
    <>
      {isOpen && (
        <div className="absolute right-0 top-12 w-80 sm:w-96 bg-white border border-[#EADBD0] rounded-2xl shadow-2xl z-50 overflow-hidden animate-fadeIn">
      {/* Header */}
      <div className="px-4 py-3 bg-[#FAF2EC] border-b border-[#EADBD0] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-[#FF5F38]" />
          <h4 className="text-sm font-extrabold text-[#111827]">Notifications</h4>
          {unreadCount > 0 && (
            <span className="px-2 py-0.5 text-[10px] font-extrabold bg-[#FF5F38] text-white rounded-full font-mono">
              {unreadCount} new
            </span>
          )}
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={markAllAsRead}
            className="text-[11px] text-[#FF5F38] hover:text-[#E54D26] font-bold flex items-center gap-1 cursor-pointer transition"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            Mark all read
          </button>
        )}
      </div>

      {/* Simple 2-Section Switcher: Notifications vs Requests */}
      <div className="p-2 bg-[#FAF2EC]/50 border-b border-[#EADBD0] flex gap-1.5">
        <button
          type="button"
          onClick={() => setActiveSection("notifications")}
          className={`flex-1 py-1.5 px-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
            activeSection === "notifications"
              ? "bg-white text-[#111827] shadow-xs border border-[#EADBD0]"
              : "text-slate-500 hover:text-[#111827]"
          }`}
        >
          <span>Recent</span>
          <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-slate-100 text-slate-600 font-bold">
            {generalNotifications.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSection("requests")}
          className={`flex-1 py-1.5 px-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
            activeSection === "requests"
              ? "bg-white text-[#111827] shadow-xs border border-[#EADBD0]"
              : "text-slate-500 hover:text-[#111827]"
          }`}
        >
          <span>Requests</span>
          <span
            className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
              unreadRequestsCount > 0
                ? "bg-[#FF5F38] text-white"
                : "bg-slate-100 text-slate-600"
            }`}
          >
            {requestNotifications.length}
          </span>
        </button>
      </div>

      {/* Body: List View */}
      <div className="max-h-[360px] overflow-y-auto p-2 space-y-1.5">
        {visibleItems.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400 font-medium">
            <Bell className="w-7 h-7 mx-auto mb-2 opacity-30 text-slate-400" />
            {activeSection === "requests" ? "No pending requests" : "No recent notifications"}
          </div>
        ) : (
          visibleItems.map((n) => (
            <div
              key={n.id}
              onClick={() => {
                if (!n.read) markAsRead(n.id);
                setSelectedNotification(n);
                onClose();
              }}
              className={`p-3 rounded-xl transition cursor-pointer ${
                n.read
                  ? "bg-white hover:bg-[#FAF2EC]/60 border border-[#EADBD0]/40"
                  : "bg-[#FAF2EC] border-l-4 border-[#FF5F38] hover:bg-[#F5E6DC]"
              }`}
            >
              <div className="flex items-start gap-2.5">
                <div className="p-1.5 rounded-lg bg-white border border-[#EADBD0] shrink-0 mt-0.5">
                  {getIcon(n.type)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-0.5">
                    <h5 className={`text-xs font-bold truncate ${n.read ? "text-slate-700" : "text-[#111827]"}`}>
                      {n.title}
                    </h5>
                    <span className="text-[10px] text-slate-400 font-mono shrink-0">
                      {new Date(n.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 line-clamp-2 leading-snug">
                    {n.message}
                  </p>

                  {/* Quick Accept / Reject for team invitations */}
                  {n.type === "TEAM_INVITE" && n.metadata?.invitationId && onRespondInvite && (
                    <div className="flex items-center gap-2 mt-2 pt-1.5 border-t border-[#EADBD0]/70">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onRespondInvite(n.metadata.invitationId, "ACCEPT");
                          markAsRead(n.id);
                        }}
                        className="px-2.5 py-1 text-[11px] font-bold bg-[#0B2E26] hover:bg-[#071f1a] text-white rounded-lg transition cursor-pointer"
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onRespondInvite(n.metadata.invitationId, "REJECT");
                          markAsRead(n.id);
                        }}
                        className="px-2.5 py-1 text-[11px] font-bold bg-white hover:bg-rose-50 text-rose-600 rounded-lg border border-rose-200 transition cursor-pointer"
                      >
                        Reject
                      </button>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!n.read) markAsRead(n.id);
                      setSelectedNotification(n);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1 text-[11px] text-[#FF5F38] hover:text-[#E54D26] font-bold mt-1 hover:underline cursor-pointer"
                  >
                    <span>{activeSection === "requests" ? "Open request" : "View"}</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Footer: Always show View all button at the bottom */}
      {activeList.length > 0 && (
        <div className="px-3 py-2.5 bg-[#FAF2EC]/70 border-t border-[#EADBD0] flex items-center justify-between">
          <span className="text-[11px] text-slate-500 font-medium">
            Showing {visibleItems.length} of {activeList.length}
          </span>
          <button
            type="button"
            onClick={() =>
              activeSection === "requests"
                ? setShowAllRequests((prev) => !prev)
                : setShowAllNotifications((prev) => !prev)
            }
            className="text-xs font-extrabold text-[#FF5F38] hover:text-[#E54D26] cursor-pointer hover:underline"
          >
            {activeList.length > 3
              ? showAll
                ? "Show recent 3"
                : `View all (${activeList.length})`
              : `View all (${activeList.length})`}
          </button>
        </div>
      )}
    </div>
      )}

      {/* Centered Big Card Modal for Notification / Announcement Details */}
      {selectedNotification && (() => {
        const attachedFiles = getAttachedFiles(selectedNotification);
        return (
          <div
            className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={closeDetailModal}
          >
            <div
              className="bg-white border border-[#EADBD0] rounded-3xl max-w-2xl w-full shadow-2xl overflow-hidden max-h-[88vh] flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="px-6 py-4 bg-[#FAF2EC] border-b border-[#EADBD0] flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="p-2.5 rounded-2xl bg-white border border-[#EADBD0] shrink-0 mt-0.5">
                    {getIcon(selectedNotification.type)}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base sm:text-lg font-black text-[#111827] leading-snug break-words">
                      {selectedNotification.title}
                    </h3>
                    <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                      {new Date(selectedNotification.createdAt).toLocaleString([], {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={closeDetailModal}
                  className="p-2 rounded-xl bg-white hover:bg-slate-100 border border-[#EADBD0] text-slate-500 cursor-pointer shrink-0 transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-6 overflow-y-auto space-y-5">
                {previewAttachment ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setPreviewAttachment(null)}
                        className="text-xs font-bold text-[#FF5F38] hover:underline cursor-pointer"
                      >
                        ← Back to message
                      </button>
                      <a
                        href={previewAttachment.url}
                        download={previewAttachment.name}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FAF2EC] hover:bg-[#F3E5DA] border border-[#EADBD0] text-xs font-bold text-[#111827]"
                      >
                        <Download className="w-3.5 h-3.5 text-[#FF5F38]" />
                        Download
                      </a>
                    </div>
                    {previewAttachment.isPdf ? (
                      <iframe
                        src={previewAttachment.url}
                        title={previewAttachment.name}
                        className="w-full h-[55vh] rounded-2xl border border-[#EADBD0]"
                      />
                    ) : (
                      <div className="flex justify-center bg-[#FAF2EC]/60 p-4 rounded-2xl border border-[#EADBD0]">
                        <img
                          src={previewAttachment.url}
                          alt={previewAttachment.name}
                          className="max-h-[55vh] rounded-xl object-contain"
                        />
                      </div>
                    )}
                  </div>
                ) : (
                  <>
                    {/* Full Message */}
                    <div className="p-4 rounded-2xl bg-[#FAF2EC]/60 border border-[#EADBD0]">
                      <p className="text-sm text-[#111827] leading-relaxed whitespace-pre-wrap break-words">
                        {selectedNotification.message}
                      </p>
                    </div>

                    {/* Attached Documents */}
                    {attachedFiles.length > 0 && (
                      <div className="space-y-2.5">
                        <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                          Attached Documents ({attachedFiles.length})
                        </h4>
                        <div className="space-y-2">
                          {attachedFiles.map((file: any, idx: number) => (
                            <div
                              key={file.id || idx}
                              className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-white border border-[#EADBD0]"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="w-9 h-9 rounded-xl bg-[#FAF2EC] border border-[#EADBD0] flex items-center justify-center text-[#FF5F38] shrink-0">
                                  <FileText className="w-4 h-4" />
                                </div>
                                <div className="min-w-0">
                                  <p className="text-xs font-bold text-[#111827] truncate">{file.name}</p>
                                  {file.sizeFormatted && (
                                    <p className="text-[11px] text-slate-400 font-mono">{file.sizeFormatted}</p>
                                  )}
                                </div>
                              </div>
                              {file.dataUrl && (
                                <div className="flex items-center gap-2 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => openAttachmentPreview(file)}
                                    className="px-3 py-1.5 rounded-xl bg-[#FF5F38] hover:bg-[#E54D26] text-white text-xs font-bold transition cursor-pointer"
                                  >
                                    View
                                  </button>
                                  <a
                                    href={file.dataUrl}
                                    download={file.name || "document"}
                                    className="p-1.5 rounded-xl bg-[#FAF2EC] hover:bg-[#F3E5DA] border border-[#EADBD0] text-[#111827] transition"
                                    title="Download"
                                  >
                                    <Download className="w-4 h-4" />
                                  </a>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Modal Footer */}
              <div className="px-6 py-3.5 bg-[#FAF2EC] border-t border-[#EADBD0] flex items-center justify-end gap-2">
                {selectedNotification.link && (
                  <Link
                    href={selectedNotification.link}
                    onClick={closeDetailModal}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF5F38] hover:bg-[#E54D26] text-white text-xs font-bold transition"
                  >
                    <span>Open Page</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                )}
                <button
                  type="button"
                  onClick={closeDetailModal}
                  className="px-4 py-2 rounded-xl bg-white hover:bg-slate-100 border border-[#EADBD0] text-slate-700 text-xs font-bold cursor-pointer transition"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </>
  );
}
