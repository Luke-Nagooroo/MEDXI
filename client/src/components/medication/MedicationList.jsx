import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Pill, Trash2, RotateCcw, XCircle } from "lucide-react";
import { medicationAPI } from "../../api";
import { useToast } from "../../context/ToastContext";
import { cn } from "@/lib/utils";

export default function MedicationList({ onAdd, showInactiveOnly = false }) {
  const queryClient = useQueryClient();
  const toast = useToast();
  // { id, action: "deactivate" | "hardDelete" }
  const [pendingConfirm, setPendingConfirm] = useState(null);

  const { data: medications = [], isLoading } = useQuery({
    queryKey: ["medications", showInactiveOnly],
    queryFn: () =>
      medicationAPI
        .getAll({ active: showInactiveOnly ? "false" : "true" })
        .then((r) => r.data.data),
  });

  // Soft-delete (deactivate active med)
  const deactivateMutation = useMutation({
    mutationFn: (id) => medicationAPI.delete(id),
    onSuccess: () => {
      toast.success("Medication deactivated");
      queryClient.invalidateQueries({ queryKey: ["medications"] });
      queryClient.invalidateQueries({ queryKey: ["medications-today"] });
    },
    onError: () => toast.error("Failed to deactivate medication"),
  });

  // Reactivate (set isActive: true)
  const reactivateMutation = useMutation({
    mutationFn: (id) => medicationAPI.update(id, { isActive: true }),
    onSuccess: () => {
      toast.success("Medication reactivated");
      queryClient.invalidateQueries({ queryKey: ["medications"] });
      queryClient.invalidateQueries({ queryKey: ["medications-today"] });
    },
    onError: () => toast.error("Failed to reactivate medication"),
  });

  // Hard delete (permanent)
  const hardDeleteMutation = useMutation({
    mutationFn: (id) => medicationAPI.hardDelete(id),
    onSuccess: () => {
      toast.success("Medication permanently deleted");
      queryClient.invalidateQueries({ queryKey: ["medications"] });
    },
    onError: () => toast.error("Failed to delete medication"),
  });

  const confirmAction = (id, action) => setPendingConfirm({ id, action });

  const executeConfirm = () => {
    if (!pendingConfirm) return;
    const { id, action } = pendingConfirm;
    setPendingConfirm(null);
    if (action === "deactivate") deactivateMutation.mutate(id);
    else if (action === "hardDelete") hardDeleteMutation.mutate(id);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Inline Toast-style Confirmation Dialog */}
      {pendingConfirm && (
        <div className="rounded-xl border border-border bg-card p-4 flex items-center justify-between gap-4 shadow-lg">
          <p className="text-sm text-foreground">
            {pendingConfirm.action === "hardDelete"
              ? "Permanently delete this medication? This cannot be undone."
              : "Deactivate this medication? It will move to the Inactive tab."}
          </p>
          <div className="flex gap-2 shrink-0">
            <button
              onClick={() => setPendingConfirm(null)}
              className="px-3 py-1.5 text-xs rounded-lg border border-border hover:bg-muted transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={executeConfirm}
              className={cn(
                "px-3 py-1.5 text-xs rounded-lg font-medium text-white transition-colors",
                pendingConfirm.action === "hardDelete"
                  ? "bg-red-500 hover:bg-red-600"
                  : "bg-orange-500 hover:bg-orange-600"
              )}
            >
              {pendingConfirm.action === "hardDelete" ? "Delete" : "Deactivate"}
            </button>
          </div>
        </div>
      )}
      {medications.length === 0 ? (
        <div className="rounded-xl border border-border/50 bg-card/80 p-8 text-center">
          <Pill className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
          <p className="text-muted-foreground">
            {showInactiveOnly ? "No inactive medications" : "No medications found"}
          </p>
          {!showInactiveOnly && (
            <button onClick={onAdd} className="mt-3 text-sm text-primary hover:underline">
              Add your first medication
            </button>
          )}
        </div>
      ) : (
        medications.map((med) => (
          <div
            key={med._id}
            className={cn(
              "rounded-xl border border-border/50 bg-card/80 backdrop-blur-sm p-4 flex items-center justify-between",
              showInactiveOnly && "opacity-60",
            )}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <Pill className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground">{med.name}</h3>
                <p className="text-sm text-muted-foreground">
                  {med.dosage} · {med.frequency.replace(/_/g, " ")}
                  {med.times?.length > 0 && ` · ${med.times.join(", ")}`}
                </p>
                {med.notes && (
                  <p className="text-xs text-muted-foreground mt-0.5">{med.notes}</p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1">
              {showInactiveOnly ? (
                <>
                  {/* Reactivate */}
                  <button
                    onClick={() => reactivateMutation.mutate(med._id)}
                    disabled={reactivateMutation.isPending}
                    title="Reactivate medication"
                    className="p-2 rounded-lg hover:bg-green-500/10 text-muted-foreground hover:text-green-500 transition-colors"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                  {/* Permanent delete */}
                  <button
                    onClick={() => confirmAction(med._id, "hardDelete")}
                    disabled={hardDeleteMutation.isPending}
                    title="Permanently delete"
                    className="p-2 rounded-lg hover:bg-red-500/10 text-muted-foreground hover:text-red-500 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </>
              ) : (
                /* Deactivate (soft delete) */
                <button
                  onClick={() => confirmAction(med._id, "deactivate")}
                  disabled={deactivateMutation.isPending}
                  title="Deactivate medication"
                  className="p-2 rounded-lg hover:bg-red-500/10 text-muted-foreground hover:text-red-500 transition-colors"
                >
                  <XCircle className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
