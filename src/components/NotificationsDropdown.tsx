"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  Check,
  CheckCheck,
  FileCheck,
  Loader2,
  MessageSquare,
  Sparkles,
  Star,
} from "lucide-react";
import {
  getNotificationsAction,
  markAllNotificationsReadAction,
  markNotificationReadAction,
  type NotificationItem,
} from "@/actions/notifications";

function timeAgo(dateStr: string) {
  const diffMs = Date.now() - new Date(dateStr).getTime();
  const diffSec = Math.floor(diffMs / 1000);
  if (diffSec < 60) return "agora";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `há ${diffMin} min`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `há ${diffHour}h`;
  const diffDays = Math.floor(diffHour / 24);
  if (diffDays === 1) return "ontem";
  return `há ${diffDays} dias`;
}

export function NotificationsDropdown() {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isPending, startTransition] = useTransition();
  const containerRef = useRef<HTMLDivElement>(null);

  const fetchNotifications = async (showLoading = false) => {
    if (showLoading) setIsLoading(true);
    try {
      const res = await getNotificationsAction();
      if (res.ok && res.items) {
        setItems(res.items);
        setUnreadCount(res.unreadCount);
      }
    } catch (e) {
      console.error("[Notifications] Erro ao carregar:", e);
    } finally {
      if (showLoading) setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(() => {
      fetchNotifications();
    }, 25000); // Polling a cada 25s para pegar aprovações de clientes em tempo real

    return () => clearInterval(interval);
  }, []);

  // Fechar ao clicar fora
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  const handleToggle = () => {
    const nextState = !isOpen;
    setIsOpen(nextState);
    if (nextState) {
      fetchNotifications();
    }
  };

  const handleItemClick = (item: NotificationItem) => {
    setIsOpen(false);
    if (!item.read) {
      startTransition(async () => {
        await markNotificationReadAction(item.id);
        setItems((prev) =>
          prev.map((n) => (n.id === item.id ? { ...n, read: true } : n)),
        );
        setUnreadCount((c) => Math.max(0, c - 1));
      });
    }
    if (item.link) {
      router.push(item.link);
    }
  };

  const handleMarkAllRead = () => {
    startTransition(async () => {
      await markAllNotificationsReadAction();
      setItems((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
    });
  };

  const getIcon = (type: string) => {
    switch (type) {
      case "quote_approved":
        return <FileCheck className="size-4 text-emerald-600" />;
      case "feedback_received":
        return <Star className="size-4 text-amber-500 fill-amber-400" />;
      case "order_signed":
        return <Check className="size-4 text-sky-600" />;
      default:
        return <MessageSquare className="size-4 text-indigo-600" />;
    }
  };

  return (
    <div className="relative shrink-0" ref={containerRef}>
      {/* Botão do Sino */}
      <button
        type="button"
        onClick={handleToggle}
        className={`relative grid size-8.5 sm:size-10 place-items-center rounded-full bg-white border border-stone-200/80 text-stone-600 hover:text-ink hover:border-stone-300 shadow-[0_2px_8px_rgba(20,21,27,0.03)] transition-colors focus:outline-none focus:ring-2 focus:ring-[#cbf348]/60 ${
          isOpen ? "border-stone-400 text-ink bg-stone-50" : ""
        }`}
        title="Notificações e Avisos"
        aria-label="Abrir notificações"
      >
        <Bell className="size-4 sm:size-4.5" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex size-4.5 sm:size-5 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white shadow-sm ring-2 ring-white animate-in zoom-in-50 duration-200">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown Popover */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-[340px] sm:w-[380px] rounded-2xl border border-stone-200/90 bg-white shadow-2xl z-50 overflow-hidden animate-in fade-in-0 zoom-in-95 duration-150">
          {/* Header do Dropdown */}
          <div className="flex items-center justify-between border-b border-stone-100 bg-stone-50/80 px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-sm text-ink">Notificações</span>
              {unreadCount > 0 && (
                <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
                  {unreadCount} nova{unreadCount > 1 ? "s" : ""}
                </span>
              )}
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                disabled={isPending}
                className="text-xs text-stone-500 hover:text-stone-800 font-medium flex items-center gap-1 transition-colors disabled:opacity-50"
              >
                <CheckCheck className="size-3.5" />
                Marcar como lidas
              </button>
            )}
          </div>

          {/* Lista de Notificações */}
          <div className="max-h-[380px] overflow-y-auto divide-y divide-stone-100 overscroll-contain">
            {isLoading ? (
              <div className="py-10 flex flex-col items-center justify-center text-stone-400 gap-2">
                <Loader2 className="size-5 animate-spin" />
                <span className="text-xs">Carregando avisos...</span>
              </div>
            ) : items.length === 0 ? (
              <div className="py-12 px-6 flex flex-col items-center justify-center text-center">
                <div className="size-11 rounded-full bg-stone-100 grid place-items-center mb-2.5 text-stone-400">
                  <Sparkles className="size-5" />
                </div>
                <p className="text-sm font-semibold text-stone-700">Tudo em dia!</p>
                <p className="text-xs text-stone-400 mt-1 max-w-[240px]">
                  Quando um cliente aprovar um orçamento ou avaliar um serviço, você será avisado aqui em tempo real.
                </p>
              </div>
            ) : (
              items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleItemClick(item)}
                  className={`w-full text-left p-3.5 transition-colors flex items-start gap-3 hover:bg-stone-50 ${
                    !item.read ? "bg-emerald-50/30" : "bg-white"
                  }`}
                >
                  {/* Ícone */}
                  <div
                    className={`size-8 rounded-xl grid place-items-center shrink-0 border ${
                      item.type === "quote_approved"
                        ? "bg-emerald-50 border-emerald-200/80"
                        : item.type === "feedback_received"
                          ? "bg-amber-50 border-amber-200/80"
                          : "bg-sky-50 border-sky-200/80"
                    }`}
                  >
                    {getIcon(item.type)}
                  </div>

                  {/* Conteúdo */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <p
                        className={`text-xs truncate ${
                          !item.read
                            ? "font-bold text-ink"
                            : "font-semibold text-stone-700"
                        }`}
                      >
                        {item.title}
                      </p>
                      <span className="text-[10px] text-stone-400 shrink-0">
                        {timeAgo(item.createdAt)}
                      </span>
                    </div>
                    <p className="text-xs text-stone-500 mt-0.5 line-clamp-2 leading-relaxed">
                      {item.description}
                    </p>
                  </div>

                  {/* Ponto indicador de não lida */}
                  {!item.read && (
                    <span className="size-2 rounded-full bg-emerald-500 shrink-0 mt-1.5 shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
                  )}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
