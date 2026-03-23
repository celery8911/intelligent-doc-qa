"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { trpc } from "@/utils/trpc";

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(date: string | Date) {
  return new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function getFileExt(filename: string) {
  return filename.split(".").pop()?.toUpperCase() ?? "FILE";
}

function getFileIcon(filename: string) {
  const ext = filename.split(".").pop()?.toLowerCase();
  if (ext === "md") return "markdown";
  return "article";
}

export default function DocumentsPage() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [filterExt, setFilterExt] = useState<string | null>(null);
  const [showFilter, setShowFilter] = useState(false);

  const { data: documents, isLoading } = useQuery(trpc.documents.list.queryOptions());

  const uploadMutation = useMutation(
    trpc.documents.upload.mutationOptions({
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: [["documents", "list"]] });
        toast.success("文档上传成功");
        if (fileInputRef.current) fileInputRef.current.value = "";
      },
      onError: (err) => toast.error(err.message),
    }),
  );

  const deleteMutation = useMutation(
    trpc.documents.delete.mutationOptions({
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: [["documents", "list"]] });
        toast.success("文档已删除");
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

  const handleDelete = (documentId: string, filename: string) => {
    if (!window.confirm(`确认删除文档「${filename}」？`)) return;
    deleteMutation.mutate({ documentId });
  };

  const totalDocs = documents?.length ?? 0;
  const totalBytes = documents?.reduce((sum, d) => sum + d.fileSize, 0) ?? 0;
  const allExts = documents ? [...new Set(documents.map((d) => getFileExt(d.filename)))] : [];

  const filtered = (documents ?? []).filter((d) => {
    const matchSearch = d.filename.toLowerCase().includes(search.toLowerCase());
    const matchExt = filterExt ? getFileExt(d.filename) === filterExt : true;
    return matchSearch && matchExt;
  });

  return (
    <>
      <header className="w-full h-16 sticky top-0 z-40 bg-white/70 backdrop-blur-xl border-b border-slate-100/50 flex items-center justify-between px-8">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-slate-400">Library /</span>
          <span className="text-sm font-bold text-indigo-900">Documents</span>
        </div>
        <div className="relative w-80">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-lg">search</span>
          <input
            className="w-full bg-slate-100/50 border-none rounded-xl py-2 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 placeholder:text-slate-400"
            placeholder="Search your knowledge base..."
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </header>

      <main className="p-8 flex-1">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-end justify-between mb-10">
            <div>
              <h2 className="text-4xl font-extrabold text-indigo-950 tracking-tight" style={{ fontFamily: "Manrope, sans-serif" }}>Knowledge Repository</h2>
              <p className="text-slate-500 mt-2 text-lg">Manage and index your intelligent data layers.</p>
            </div>
            <div className="flex gap-3 relative">
              <button
                onClick={() => setShowFilter((v) => !v)}
                className={"px-6 py-2.5 bg-white border text-indigo-900 font-bold rounded-full hover:bg-slate-50 transition-colors flex items-center gap-2 " + (filterExt ? "border-[#2b3896]" : "border-slate-200")}
              >
                <span className="material-symbols-outlined text-xl">filter_list</span>
                {filterExt ?? "Filter"}
              </button>
              {showFilter && (
                <div className="absolute top-12 left-0 z-50 bg-white border border-slate-200 rounded-xl shadow-lg p-2 min-w-[130px]">
                  <button
                    onClick={() => { setFilterExt(null); setShowFilter(false); }}
                    className={"w-full text-left px-3 py-2 text-sm rounded-lg hover:bg-slate-50 " + (!filterExt ? "font-bold text-[#2b3896]" : "text-slate-600")}
                  >
                    All types
                  </button>
                  {allExts.length === 0 && (
                    <p className="px-3 py-2 text-xs text-slate-400">No documents yet</p>
                  )}
                  {allExts.map((ext) => (
                    <button
                      key={ext}
                      onClick={() => { setFilterExt(ext); setShowFilter(false); }}
                      className={"w-full text-left px-3 py-2 text-sm rounded-lg hover:bg-slate-50 " + (filterExt === ext ? "font-bold text-[#2b3896]" : "text-slate-600")}
                    >
                      {ext}
                    </button>
                  ))}
                </div>
              )}
              <input ref={fileInputRef} type="file" accept=".txt,.md,.pdf,.docx" className="hidden" onChange={handleFileChange} disabled={uploadMutation.isPending} />
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadMutation.isPending}
                className="px-8 py-2.5 bg-gradient-to-r from-[#2b3896] to-indigo-600 text-white font-bold rounded-full shadow-lg hover:scale-[1.02] transition-transform flex items-center gap-2 disabled:opacity-60"
              >
                <span className="material-symbols-outlined text-xl">cloud_upload</span>
                {uploadMutation.isPending ? "Uploading..." : "Upload Document"}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
            <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
              <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg w-fit mb-4">
                <span className="material-symbols-outlined">description</span>
              </div>
              <p className="text-sm font-medium text-slate-500">Total Documents</p>
              <p className="text-3xl font-bold mt-1 text-indigo-950" style={{ fontFamily: "Manrope, sans-serif" }}>
                {isLoading ? "—" : totalDocs.toLocaleString()}
              </p>
            </div>
            <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
              <div className="p-2 bg-orange-50 text-orange-600 rounded-lg w-fit mb-4">
                <span className="material-symbols-outlined">storage</span>
              </div>
              <p className="text-sm font-medium text-slate-500">Storage Used</p>
              <p className="text-3xl font-bold mt-1 text-indigo-950" style={{ fontFamily: "Manrope, sans-serif" }}>
                {isLoading ? "—" : formatBytes(totalBytes)}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <h3 className="font-bold text-lg text-indigo-950" style={{ fontFamily: "Manrope, sans-serif" }}>Recent Uploads</h3>
              {(search || filterExt) && (
                <span className="text-xs text-slate-400">{filtered.length} of {totalDocs} shown</span>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="text-slate-500 border-b border-slate-100 bg-slate-50/30">
                    <th className="px-6 py-4 font-bold text-xs uppercase tracking-wider">Name</th>
                    <th className="px-6 py-4 font-bold text-xs uppercase tracking-wider">Type</th>
                    <th className="px-6 py-4 font-bold text-xs uppercase tracking-wider">Upload Date</th>
                    <th className="px-6 py-4 font-bold text-xs uppercase tracking-wider">Size</th>
                    <th className="px-6 py-4 font-bold text-xs uppercase tracking-wider text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {isLoading ? (
                    [1,2,3].map((i) => (
                      <tr key={i}><td colSpan={5} className="px-6 py-4"><div className="h-8 bg-slate-100 rounded animate-pulse" /></td></tr>
                    ))
                  ) : filtered.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-16 text-center text-slate-400">
                        <span className="material-symbols-outlined text-4xl block mb-2 opacity-30">description</span>
                        <p className="text-sm">{search || filterExt ? "No documents match your filter." : "No documents yet. Upload one to get started."}</p>
                      </td>
                    </tr>
                  ) : (
                    filtered.map((doc) => (
                      <tr key={doc.documentId} className="hover:bg-slate-50/50 transition-colors group">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center text-slate-500 group-hover:bg-indigo-50 group-hover:text-indigo-600 transition-colors">
                              <span className="material-symbols-outlined">{getFileIcon(doc.filename)}</span>
                            </div>
                            <div>
                              <p className="font-semibold text-indigo-950">{doc.filename}</p>
                              <p className="text-xs text-slate-400">Document</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4"><span className="px-2 py-1 rounded-md bg-slate-100 text-slate-600 text-[10px] font-bold">{getFileExt(doc.filename)}</span></td>
                        <td className="px-6 py-4 text-sm text-slate-500">{formatDate(doc.uploadTime)}</td>
                        <td className="px-6 py-4 text-sm text-slate-500">{formatBytes(doc.fileSize)}</td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button onClick={() => handleDelete(doc.documentId, doc.filename)} disabled={deleteMutation.isPending} className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                              <span className="material-symbols-outlined text-xl">delete</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            {filtered.length > 0 && (
              <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50">
                <p className="text-sm text-slate-500">Showing <span className="font-bold text-indigo-950">{filtered.length}</span> documents</p>
              </div>
            )}
          </div>

          <div className="mt-12 p-8 bg-indigo-50/50 rounded-3xl border border-indigo-100 flex items-center gap-6 relative overflow-hidden group">
            <div className="absolute -right-12 -top-12 w-48 h-48 bg-white/40 rounded-full blur-3xl group-hover:scale-110 transition-transform duration-700" />
            <div className="w-16 h-16 rounded-2xl bg-white flex items-center justify-center shadow-sm relative z-10">
              <span className="material-symbols-outlined text-3xl text-indigo-600">lightbulb</span>
            </div>
            <div className="relative z-10">
              <h4 className="font-bold text-indigo-900 text-lg" style={{ fontFamily: "Manrope, sans-serif" }}>AI Intelligence Layer Insight</h4>
              <p className="text-indigo-900/70 leading-relaxed mt-1">
                Organize your documents into clusters to improve AI response accuracy.{" "}
                <button
                  onClick={() => toast.info("Auto-tagging is not yet available in this version.")}
                  className="font-bold underline hover:text-indigo-600 transition-colors"
                >
                  Auto-tag now
                </button>
              </p>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
