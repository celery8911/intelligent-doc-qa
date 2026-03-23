"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef } from "react";
import { toast } from "sonner";
import { trpc } from "@/utils/trpc";

export function useDocuments() {
  const queryClient = useQueryClient();

  const { data: documents, isLoading } = useQuery(trpc.documents.list.queryOptions());

  const uploadMutation = useMutation(
    trpc.documents.upload.mutationOptions({
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: [["documents", "list"]] });
        toast.success("文档上传成功");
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

  return { documents, isLoading, uploadMutation, deleteMutation };
}

export function useUploadDocument(onSuccess?: (documentId: string) => void) {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const uploadMutation = useMutation(
    trpc.documents.upload.mutationOptions({
      onSuccess: (data) => {
        queryClient.invalidateQueries({ queryKey: [["documents", "list"]] });
        toast.success("文档上传成功");
        if (fileInputRef.current) fileInputRef.current.value = "";
        onSuccess?.(data.documentId);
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

  return { fileInputRef, handleFileChange, isPending: uploadMutation.isPending };
}
