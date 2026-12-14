import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { notificationApi } from "../api/endpoints.js";
import { useAuth } from "./AuthContext.jsx";

const NotificationContext = createContext(null);

export function NotificationProvider({ children }) {
  const { user, token } = useAuth();
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!user) {
      setItems([]);
      setUnread(0);
      return;
    }
    setLoading(true);
    try {
      const [list, count] = await Promise.all([
        notificationApi.list().catch(() => []),
        notificationApi.unreadCount().catch(() => ({ unread: 0 })),
      ]);
      setItems(Array.isArray(list) ? list : []);
      setUnread(Number(count?.unread) || 0);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    refresh();
    if (!user) return undefined;
    const interval = setInterval(refresh, 60000);
    return () => clearInterval(interval);
  }, [refresh, user]);

  // Real-time push over a native WebSocket (JWT passed as a query parameter).
  useEffect(() => {
    if (!user || !token) return undefined;
    let socket = null;
    let reconnect = null;
    let closed = false;

    const apiBase = import.meta.env.VITE_API_URL || "http://localhost:8080/api";
    const wsBase =
      import.meta.env.VITE_WS_URL ||
      apiBase.replace(/^http/i, "ws").replace(/\/api\/?$/, "");
    const url = `${wsBase}/ws/notifications?token=${encodeURIComponent(token)}`;

    const connect = () => {
      try {
        socket = new WebSocket(url);
      } catch {
        return;
      }
      socket.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          if (payload?.type === "NOTIFICATION" && payload.notification) {
            const incoming = payload.notification;
            setItems((current) => [incoming, ...current.filter((item) => item.id !== incoming.id)]);
            if (!incoming.read) setUnread((current) => current + 1);
          }
        } catch {
          refresh();
        }
      };
      socket.onclose = () => {
        if (!closed) reconnect = setTimeout(connect, 5000);
      };
      socket.onerror = () => {
        try {
          socket.close();
        } catch {
          /* ignore */
        }
      };
    };

    connect();
    return () => {
      closed = true;
      if (reconnect) clearTimeout(reconnect);
      try {
        socket?.close();
      } catch {
        /* ignore */
      }
    };
  }, [user, token, refresh]);

  const markRead = useCallback(
    async (id) => {
      await notificationApi.markRead(id);
      setItems((current) => current.map((n) => (n.id === id ? { ...n, read: true } : n)));
      setUnread((current) => Math.max(0, current - 1));
    },
    []
  );

  const markAllRead = useCallback(async () => {
    await notificationApi.markAllRead();
    setItems((current) => current.map((n) => ({ ...n, read: true })));
    setUnread(0);
  }, []);

  const value = useMemo(
    () => ({ items, unread, loading, refresh, markRead, markAllRead }),
    [items, unread, loading, refresh, markRead, markAllRead]
  );

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}

export function useNotifications() {
  const context = useContext(NotificationContext);
  if (!context) throw new Error("useNotifications must be used inside NotificationProvider");
  return context;
}
