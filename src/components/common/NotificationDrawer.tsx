"use client";

import React, { useState, useEffect } from "react";
import { useNotification } from "@/context/NotificationContext";
import { Bell, CheckCheck, Users, Compass, BookOpen, ExternalLink } from "lucide-react";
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

  // Reset to compact 3-item view whenever dropdown opens
  useEffect(() => {
    if (isOpen) {
      setShowAllNotifications(false);
      setShowAllRequests(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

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

      {/* Body List (3 recent by default + View all toggle) */}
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
              onClick={() => !n.read && markAsRead(n.id)}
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

                  {n.link && (
                    <Link
                      href={n.link}
                      onClick={onClose}
                      className="inline-flex items-center gap-1 text-[11px] text-[#FF5F38] hover:text-[#E54D26] font-bold mt-1 hover:underline"
                    >
                      <span>{activeSection === "requests" ? "Open request" : "View"}</span>
                      <ExternalLink className="w-3 h-3" />
                    </Link>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Footer: View all / Show less toggle when more than 3 exist */}
      {activeList.length > 3 && (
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
            {showAll ? "Show recent 3" : `View all (${activeList.length})`}
          </button>
        </div>
      )}
    </div>
  );
}
