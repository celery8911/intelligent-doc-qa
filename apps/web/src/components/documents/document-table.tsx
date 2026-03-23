"use client";

import { getFileExt, getFileIcon, formatBytes, formatDate } from "@intelligent-doc-qa/ui/lib/format";

interface Document {
  documentId: string;
  filename: string;
  fileSize: number;
  uploadTime: string | Date;
}

interface DocumentTableProps {
  documents: Document[] | undefined;
  isLoading: boolean;
  onDelete: (documentId: string, filename: string) => void;
  isDeleting: boolean;
}

export function DocumentTable({ documents, isLoading, onDelete, isDeleting }: DocumentTableProps) {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
        <h3 className="font-bold text-lg text-indigo-950" style={{ fontFamily: "Manrope, sans-serif" }}>
          Recent Uploads
        </h3>
        <button className="p-2 hover:bg-slate-200/50 rounded-lg transition-colors text-slate-400">
          <span className="material-symbols-outlined">more_horiz</span>
        </button>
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
              [1, 2, 3].map((i) => (
                <tr key={i}>
                  <td colSpan={5} className="px-6 py-4">
                    <div className="h-8 bg-slate-100 rounded animate-pulse" />
                  </td>
                </tr>
              ))
            ) : !documents || documents.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-16 text-center text-slate-400">
                  <span className="material-symbols-outlined text-4xl block mb-2 opacity-30">description</span>
                  <p className="text-sm">No documents yet. Upload one to get started.</p>
                </td>
              </tr>
            ) : (
              documents.map((doc) => (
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
                  <td className="px-6 py-4">
                    <span className="px-2 py-1 rounded-md bg-slate-100 text-slate-600 text-[10px] font-bold">
                      {getFileExt(doc.filename)}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-500">{formatDate(doc.uploadTime)}</td>
                  <td className="px-6 py-4 text-sm text-slate-500">{formatBytes(doc.fileSize)}</td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => onDelete(doc.documentId, doc.filename)}
                        disabled={isDeleting}
                        className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                      >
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
      {documents && documents.length > 0 && (
        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50">
          <p className="text-sm text-slate-500">
            Showing <span className="font-bold text-indigo-950">{documents.length}</span> documents
          </p>
        </div>
      )}
    </div>
  );
}
