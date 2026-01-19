import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { inventoryApi, logsApi, suppliersApi, InventoryItem } from '../services/api';

// Query keys for cache management
export const queryKeys = {
    inventory: ['inventory'] as const,
    alerts: ['alerts'] as const,
    categories: ['categories'] as const,
    todaySummary: ['todaySummary'] as const,
    suppliers: ['suppliers'] as const,
};

// Inventory hooks
export function useInventory(category?: string) {
    return useQuery({
        queryKey: [...queryKeys.inventory, category],
        queryFn: () => inventoryApi.getAll(category),
        staleTime: 30000, // 30 seconds
    });
}

export function useAlerts() {
    return useQuery({
        queryKey: queryKeys.alerts,
        queryFn: () => inventoryApi.getAlerts(),
        staleTime: 10000, // 10 seconds - refresh more often for alerts
    });
}

export function useCategories() {
    return useQuery({
        queryKey: queryKeys.categories,
        queryFn: () => inventoryApi.getCategories(),
        staleTime: 60000, // 1 minute
    });
}

export function useUpdateInventory() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ id, data }: { id: string; data: Partial<InventoryItem> }) =>
            inventoryApi.update(id, data),
        onSuccess: () => {
            // Invalidate related queries to refresh data
            queryClient.invalidateQueries({ queryKey: queryKeys.inventory });
            queryClient.invalidateQueries({ queryKey: queryKeys.alerts });
        },
    });
}

// Daily logs hooks
export function useQuickAdjust() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ itemId, amount }: { itemId: string; amount: number }) =>
            logsApi.quickAdjust(itemId, amount),
        onSuccess: () => {
            // Refresh inventory and alerts after adjustment
            queryClient.invalidateQueries({ queryKey: queryKeys.inventory });
            queryClient.invalidateQueries({ queryKey: queryKeys.alerts });
            queryClient.invalidateQueries({ queryKey: queryKeys.todaySummary });
        },
    });
}

export function useTodaySummary() {
    return useQuery({
        queryKey: queryKeys.todaySummary,
        queryFn: () => logsApi.getTodaySummary(),
        staleTime: 30000,
    });
}

// Suppliers hooks
export function useSuppliers() {
    return useQuery({
        queryKey: queryKeys.suppliers,
        queryFn: () => suppliersApi.getAll(),
        staleTime: 60000,
    });
}

export function useCreateSupplier() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: suppliersApi.create,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: queryKeys.suppliers });
        },
    });
}

export function useDeleteSupplier() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: suppliersApi.delete,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: queryKeys.suppliers });
        },
    });
}
