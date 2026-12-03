"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  FileText,
  Filter,
  RefreshCw,
  Clock,
  ShieldCheck,
  ShieldAlert,
  CreditCard,
  Edit,
  UserCheck,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Terminal,
} from "lucide-react";

interface AdminLog {
  id: number;
  action: string;
  target_type?: string | null;
  target_id?: string | null;
  detail?: any;
  ip?: string | null;
  created_at: string;
}

const ACTION_OPTIONS = [
  { label: "전체 활동", value: "" },
  { label: "로그인 성공", value: "login_success" },
  { label: "로그인 실패", value: "login_failed" },
  { label: "결제 취소", value: "payment_cancelled" },
  { label: "회원 정지", value: "user_blocked" },
  { label: "회원 정지 해제", value: "user_unblocked" },
  { label: "가격/정원 수정", value: "course_updated" },
];

export default function AdminLogsClient() {
  const [logs, setLogs] = useState<AdminLog[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedAction, setSelectedAction] = useState<string>("");
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalCount, setTotalCount] = useState<number>(0);

  const fetchLogs = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams({
        page: page.toString(),
        limit: "30",
        action: selectedAction,
      });

      const res = await fetch(`/api/admin/logs?${params.toString()}`);
      if (!res.ok) {
        throw new Error("활동 로그를 불러오지 못했습니다.");
      }
      const data = await res.json();
      setLogs(data.logs || []);
      setTotalPages(data.pagination?.totalPages || 1);
      setTotalCount(data.pagination?.totalCount || 0);
    } catch (err: any) {
      console.error(err);
      setError(err?.message || "활동 로그 조회 중 오류가 발생했습니다.");
    } finally {
      setLoading(false);
    }
  }, [page, selectedAction]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const formatDate = (isoString?: string | null) => {
    if (!isoString) return "-";
    const d = new Date(isoString);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    const hh = String(d.getHours()).padStart(2, "0");
    const min = String(d.getMinutes()).padStart(2, "0");
    const ss = String(d.getSeconds()).padStart(2, "0");
    return `${yyyy}.${mm}.${dd} ${hh}:${min}:${ss}`;
  };

  const renderActionBadge = (action: string) => {
    switch (action) {
      case "login_success":
        return (
          <span className="inline-flex items-center gap-1 font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full text-[11px]">
            <ShieldCheck className="w-3 h-3 text-emerald-600" />
            <span>로그인 성공</span>
          </span>
        );
      case "login_failed":
        return (
          <span className="inline-flex items-center gap-1 font-bold text-red-700 bg-red-50 border border-red-200 px-2.5 py-0.5 rounded-full text-[11px]">
            <ShieldAlert className="w-3 h-3 text-red-600" />
            <span>로그인 실패</span>
          </span>
        );
      case "payment_cancelled":
        return (
          <span className="inline-flex items-center gap-1 font-bold text-zinc-700 bg-zinc-100 border border-zinc-200 px-2.5 py-0.5 rounded-full text-[11px]">
            <CreditCard className="w-3 h-3 text-zinc-600" />
            <span>결제 취소</span>
          </span>
        );
      case "user_blocked":
        return (
          <span className="inline-flex items-center gap-1 font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2.5 py-0.5 rounded-full text-[11px]">
            <ShieldAlert className="w-3 h-3 text-rose-600" />
            <span>회원 정지</span>
          </span>
        );
      case "user_unblocked":
        return (
          <span className="inline-flex items-center gap-1 font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full text-[11px]">
            <UserCheck className="w-3 h-3 text-blue-600" />
            <span>회원 정지 해제</span>
          </span>
        );
      case "course_updated":
        return (
          <span className="inline-flex items-center gap-1 font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 rounded-full text-[11px]">
            <Edit className="w-3 h-3 text-indigo-600" />
            <span>과목 가격/정원 수정</span>
          </span>
        );
      default:
        return (
          <span className="font-semibold text-zinc-600 bg-zinc-100 px-2 py-0.5 rounded-full text-[11px]">
            {action}
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. 상단 타이틀 & 설명 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-zinc-900 tracking-tight flex items-center gap-2.5">
            <span>활동 로그</span>
            <span className="text-xs font-semibold px-2.5 py-1 bg-zinc-100 text-zinc-600 rounded-full">
              총 {totalCount}건
            </span>
          </h1>
          <p className="text-sm text-zinc-500 mt-1">
            관리자 로그인, 결제 취소, 회원 정지/해제, 교과목 가격 및 정원 수정 등 시스템 주요 활동 기록을 모니터링합니다.
          </p>
        </div>

        <button
          onClick={fetchLogs}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-zinc-700 bg-white border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-colors shadow-xs self-start sm:self-auto cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>새로고침</span>
        </button>
      </div>

      {/* 2. 필터 바 (Action 필터 셀렉트) */}
      <div className="bg-white rounded-2xl p-4 border border-zinc-200/80 shadow-xs flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 bg-zinc-50 px-3 py-1.5 rounded-xl border border-zinc-200 text-xs">
            <Filter className="w-3.5 h-3.5 text-zinc-400" />
            <select
              value={selectedAction}
              onChange={(e) => {
                setSelectedAction(e.target.value);
                setPage(1);
              }}
              className="bg-transparent font-medium text-zinc-700 focus:outline-hidden cursor-pointer"
            >
              {ACTION_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {selectedAction && (
            <button
              onClick={() => {
                setSelectedAction("");
                setPage(1);
              }}
              className="text-xs text-zinc-400 hover:text-zinc-600 px-2 py-1 cursor-pointer"
            >
              필터 해제
            </button>
          )}
        </div>

        <div className="text-xs text-zinc-400 flex items-center gap-1">
          <Clock className="w-3.5 h-3.5" />
          <span>최신순 정렬</span>
        </div>
      </div>

      {/* 3. 활동 로그 표 (Table) */}
      <div className="bg-white rounded-3xl border border-zinc-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-zinc-50/80 border-b border-zinc-200/80 text-[11px] font-bold text-zinc-500 uppercase tracking-wider">
                <th className="py-3.5 px-4 pl-6 w-20">ID</th>
                <th className="py-3.5 px-4 w-40">활동 유형</th>
                <th className="py-3.5 px-4 w-32">대상 구분</th>
                <th className="py-3.5 px-4">상세 내용 (Detail)</th>
                <th className="py-3.5 px-4 w-36">IP 주소</th>
                <th className="py-3.5 px-4 pr-6 w-44">발생 시각</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 text-xs text-zinc-700 font-medium">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-20 text-center text-zinc-400">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Loader2 className="w-6 h-6 animate-spin text-[#1d5cff]" />
                      <span className="text-xs">활동 로그를 불러오는 중...</span>
                    </div>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center text-red-500">
                    <span>{error}</span>
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-20 text-center text-zinc-400">
                    <Terminal className="w-8 h-8 mx-auto mb-2 text-zinc-300" />
                    <p className="font-semibold text-sm">기록된 활동 로그가 없습니다.</p>
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr
                    key={log.id}
                    className="hover:bg-zinc-50/60 transition-colors"
                  >
                    {/* ID */}
                    <td className="py-3.5 px-4 pl-6 text-zinc-400 font-mono text-[11px]">
                      #{log.id}
                    </td>

                    {/* 활동 유형 */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {renderActionBadge(log.action)}
                    </td>

                    {/* 대상 구분 */}
                    <td className="py-3.5 px-4 text-zinc-600 whitespace-nowrap text-[11px]">
                      {log.target_type ? (
                        <span className="font-semibold text-zinc-700 bg-zinc-100 px-2 py-0.5 rounded-md">
                          {log.target_type} {log.target_id ? `(${log.target_id})` : ""}
                        </span>
                      ) : (
                        <span className="text-zinc-400">-</span>
                      )}
                    </td>

                    {/* 상세 내용 (JSON/Detail) */}
                    <td className="py-3.5 px-4 max-w-md">
                      <div className="bg-zinc-50 border border-zinc-200/60 rounded-xl p-2 font-mono text-[11px] text-zinc-700 overflow-x-auto max-h-20 leading-relaxed">
                        {log.detail ? (
                          typeof log.detail === "object" ? (
                            <pre className="whitespace-pre-wrap font-sans">
                              {Object.entries(log.detail)
                                .map(([k, v]) => `${k}: ${typeof v === "object" ? JSON.stringify(v) : v}`)
                                .join(" | ")}
                            </pre>
                          ) : (
                            String(log.detail)
                          )
                        ) : (
                          <span className="text-zinc-400 font-sans">-</span>
                        )}
                      </div>
                    </td>

                    {/* IP 주소 */}
                    <td className="py-3.5 px-4 whitespace-nowrap font-mono text-[11px] text-zinc-500">
                      {log.ip || "127.0.0.1"}
                    </td>

                    {/* 발생 시각 */}
                    <td className="py-3.5 px-4 pr-6 whitespace-nowrap text-zinc-600 text-[11px]">
                      {formatDate(log.created_at)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* 4. 페이지네이션 (30개 단위) */}
        {!loading && totalPages > 1 && (
          <div className="py-4 px-6 border-t border-zinc-100 flex items-center justify-between text-xs text-zinc-500">
            <div>
              <span>페이지 {page} / {totalPages} (총 {totalCount}건)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="p-1.5 rounded-lg border border-zinc-200 text-zinc-600 hover:bg-zinc-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              {Array.from({ length: Math.min(7, totalPages) }).map((_, i) => {
                let pageNum = page - 3 + i;
                if (pageNum < 1) pageNum = i + 1;
                if (pageNum > totalPages) return null;

                return (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => setPage(pageNum)}
                    className={`w-7 h-7 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      page === pageNum
                        ? "bg-[#1d5cff] text-white shadow-xs"
                        : "text-zinc-600 hover:bg-zinc-100"
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="p-1.5 rounded-lg border border-zinc-200 text-zinc-600 hover:bg-zinc-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
