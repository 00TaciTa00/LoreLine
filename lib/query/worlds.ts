import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { fetchJson } from "@/lib/api/client";
import type { World, WorldListItem } from "@/lib/api/types";

export function useWorlds() {
  return useQuery({
    queryKey: ["worlds"],
    queryFn: () => fetchJson<{ worlds: WorldListItem[] }>("/api/worlds"),
    select: (data) => data.worlds,
    // 목록에는 세계관마다 사건·인물·공간·기간 수가 들어 있다. 그 수는 다른
    // 화면에서 사건을 더하거나 지울 때 바뀌는데, 그쪽 변경은 이 조회를
    // 무효화하지 않는다. 기본값(60초)대로 두면 사건을 더하고 바로 목록으로
    // 돌아왔을 때 옛 수가 보인다. 그래서 화면에 들어올 때마다 다시 받는다.
    // 받는 동안에는 가진 값을 그대로 보여 주므로 깜빡이지 않는다.
    staleTime: 0,
  });
}

export function useWorld(worldId: number) {
  return useQuery({
    queryKey: ["worlds", worldId],
    queryFn: () => fetchJson<{ world: World }>(`/api/worlds/${worldId}`),
    select: (data) => data.world,
    enabled: Number.isFinite(worldId),
  });
}

export function useCreateWorld() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { name: string; description?: string }) =>
      fetchJson<{ world: World }>("/api/worlds", {
        method: "POST",
        body: JSON.stringify(input),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["worlds"] });
    },
  });
}

export function useUpdateWorld(worldId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { name?: string; description?: string }) =>
      fetchJson<{ world: World }>(`/api/worlds/${worldId}`, {
        method: "PATCH",
        body: JSON.stringify(input),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["worlds"] });
      queryClient.invalidateQueries({ queryKey: ["worlds", worldId] });
    },
  });
}

export function useDeleteWorld() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (worldId: number) =>
      fetchJson<{ world: World }>(`/api/worlds/${worldId}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["worlds"] });
    },
  });
}
