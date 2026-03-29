import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Pill, Edit3, Trash2, MoreVertical } from "lucide-react";
import { medicationAPI } from "../../api";
import { cn } from "@/lib/utils";

export default function MedicationList({ onAdd }) {
  const [showInactive, setShowInactive] = useState(false);
  const queryClient = useQueryClient();

  const { data: medications = [], isLoading } = useQuery({
    queryKey: ["medications", showInactive],
    queryFn: () =>
      medicationAPI
        .getAll({ active: showInactive ? undefined : "true" })
        .then((r) => r.data.data),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => medicationAPI.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["medications"] });
      queryClient.invalidateQueries({ queryKey: ["medications-today"] });
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          <input
            type="checkbox"
            checked={showInactive}
            onChange={(e) => setShowInactive(e.target.checked)}
            className="rounded border-border"
          />
          Show inactive
        </label>
      </div>

      {medications.length === 0 ? (
        <div className="rounded-xl border border-border/50 bg-card/80 p-8 text-center">
          <Pill className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
          <p className="text-muted-foreground">No medications found</p>
          <button onClick={onAdd} className="mt-3 text-sm text-primary hover:underline">
            Add your first medication
          </button>
        </div>
      ) : (
        medications.map((med) => (
          <div
            key={med._id}
            className={cn(
              "rounded-xl border border-border/50 bg-card/80 backdrop-blur-sm p-4 flex items-center justify-between",
              !med.isActive && "opacity-50",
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
            <button
              onClick={() => {
                if (confirm("Deactivate this medication?")) {
                  deleteMutation.mutate(med._id);
                }
              }}
              className="p-2 rounded-lg hover:bg-red-500/10 text-muted-foreground hover:text-red-500 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))
      )}
    </div>
  );
}
