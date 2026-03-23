"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useRef } from "react";
import { toast } from "sonner";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { trpc } from "@/utils/trpc";

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();

  const uploadMutation = useMutation(
    trpc.documents.upload.mutationOptions({
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: [["documents", "list"]] });
        toast.success("文档上传成功");
        if (fileInputRef.current) fileInputRef.current.value = "";
        router.push("/documents");
      },
      onError: (err) => toast.error(err.message),
    }),
  );

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const buffer = await file.arrayBuffer();
    const base64 = btoa(String.fromCharCode(...new Uint8Array(buffer)));
    uploadMutation.mutate({ filename: file.name, content: base64 });
  };

  const navItems = [
    { href: "/documents", icon: "description", label: "Documents" },
    { href: "/qa", icon: "forum", label: "Agent Q&A" },
    { href: "/config", icon: "settings", label: "Settings" },
  ];

  return (
    <aside className="fixed left-0 top-0 h-full flex flex-col p-4 w-64 bg-slate-50 border-r-0 z-50">
      <div className="mb-8 px-4">
        <h1 className="text-xl font-bold tracking-tight text-indigo-900" style={{ fontFamily: "Manrope, sans-serif" }}>
          Cognitive Gallery
        </h1>
        <p className="text-xs font-medium text-slate-500 uppercase tracking-widest mt-1">AI Assistant</p>
      </div>

      <nav className="flex-1 flex flex-col gap-1">
        {navItems.map(({ href, icon, label }) => {
          const isActive = pathname === href || (href === "/documents" && pathname === "/");
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 ${
                isActive
                  ? "text-indigo-700 font-bold bg-white scale-[0.98]"
                  : "text-slate-500 hover:text-indigo-600 hover:bg-slate-200/50"
              }`}
            >
              <span className="material-symbols-outlined">{icon}</span>
              <span className="font-medium">{label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto px-2">
        <input
          ref={fileInputRef}
          type="file"
          accept=".txt,.md,.pdf,.docx"
          className="hidden"
          onChange={handleFileChange}
          disabled={uploadMutation.isPending}
        />
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={uploadMutation.isPending}
          className="w-full bg-gradient-to-r from-[#2b3896] to-[#4551af] text-white font-bold py-3 px-4 rounded-full shadow-lg flex items-center justify-center gap-2 hover:opacity-90 transition-opacity"
        >
          <span className="material-symbols-outlined text-sm">add</span>
          {uploadMutation.isPending ? "上传中..." : "Upload Document"}
        </button>

        <div className="mt-6 flex items-center gap-3 px-2 border-t border-slate-200 pt-4">
          <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-bold text-sm shrink-0">
            A
          </div>
          <div className="overflow-hidden">
            <p className="text-sm font-bold truncate text-indigo-900">Alex Rivera</p>
            <p className="text-xs text-slate-500 truncate">Premium Member</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
