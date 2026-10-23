import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export function useAccessPoints(propertyId: string | undefined) {
  return useQuery({
    queryKey: ["access_points", propertyId],
    enabled: !!propertyId,
    queryFn: async () => {
      const { data, error } = await supabase.from("access_points").select("*").eq("property_id", propertyId!).order("name");
      if (error) throw error;
      return data;
    },
  });
}

export function useUnits(propertyId: string | undefined) {
  return useQuery({
    queryKey: ["units", propertyId],
    enabled: !!propertyId,
    queryFn: async () => {
      const { data, error } = await supabase.from("units").select("*").eq("property_id", propertyId!).order("unit_number");
      if (error) throw error;
      return data;
    },
  });
}

export function useProperty(propertyId: string | undefined) {
  return useQuery({
    queryKey: ["property", propertyId],
    enabled: !!propertyId,
    queryFn: async () => {
      const { data, error } = await supabase.from("properties").select("*").eq("id", propertyId!).single();
      if (error) throw error;
      return data;
    },
  });
}

export function toCsv(rows: Record<string, unknown>[]) {
  if (!rows.length) return "";
  const keys = Object.keys(rows[0]!);
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  return [keys.join(","), ...rows.map((r) => keys.map((k) => esc(r[k])).join(","))].join("\n");
}

export function downloadCsv(name: string, rows: Record<string, unknown>[]) {
  const blob = new Blob([toCsv(rows)], { type: "text/csv" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}
