import React, { useState } from 'react';
import {
    View,
    Text,
    FlatList,
    StyleSheet,
    RefreshControl,
    TouchableOpacity,
    SafeAreaView,
} from 'react-native';
import { CounterItem } from '../components/CounterItem';
import { useInventory, useQuickAdjust, useTodaySummary } from '../hooks/useInventory';
import { InventoryItem } from '../services/api';

export function SpeedCountScreen() {
    const [selectedCategory, setSelectedCategory] = useState<string | undefined>(undefined);
    const [loadingItemId, setLoadingItemId] = useState<string | null>(null);

    const { data: items, isLoading, refetch, isRefetching } = useInventory(selectedCategory);
    const { data: todaySummary } = useTodaySummary();
    const quickAdjust = useQuickAdjust();

    // Get unique categories from items
    const categories = items
        ? Array.from(new Set(items.map((item) => item.category)))
        : [];

    const handleAdjust = async (itemId: string, amount: number) => {
        setLoadingItemId(itemId);
        try {
            await quickAdjust.mutateAsync({ itemId, amount });
        } catch (error) {
            console.error('Failed to adjust stock:', error);
        } finally {
            setLoadingItemId(null);
        }
    };

    const renderItem = ({ item }: { item: InventoryItem }) => (
        <CounterItem
            item={item}
            onIncrement={() => handleAdjust(item.id, 1)}
            onDecrement={() => handleAdjust(item.id, -1)}
            isLoading={loadingItemId === item.id}
        />
    );

    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <View>
                    <Text style={styles.title}>Speed Count</Text>
                    {todaySummary && (
                        <Text style={styles.subtitle}>
                            {todaySummary.items_counted}/{todaySummary.total_items} items counted today
                        </Text>
                    )}
                </View>
                {todaySummary && (
                    <View style={styles.progressBadge}>
                        <Text style={styles.progressText}>
                            {todaySummary.completion_percentage}%
                        </Text>
                    </View>
                )}
            </View>

            {/* Category Filter */}
            <View style={styles.filterContainer}>
                <FlatList
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    data={['All', ...categories]}
                    keyExtractor={(item) => item}
                    renderItem={({ item }) => (
                        <TouchableOpacity
                            style={[
                                styles.filterChip,
                                (item === 'All' ? selectedCategory === undefined : selectedCategory === item) &&
                                styles.filterChipActive,
                            ]}
                            onPress={() =>
                                setSelectedCategory(item === 'All' ? undefined : item)
                            }
                        >
                            <Text
                                style={[
                                    styles.filterChipText,
                                    (item === 'All' ? selectedCategory === undefined : selectedCategory === item) &&
                                    styles.filterChipTextActive,
                                ]}
                            >
                                {item}
                            </Text>
                        </TouchableOpacity>
                    )}
                    contentContainerStyle={styles.filterList}
                />
            </View>

            {/* Item List */}
            <FlatList
                data={items}
                keyExtractor={(item) => item.id}
                renderItem={renderItem}
                refreshControl={
                    <RefreshControl
                        refreshing={isRefetching}
                        onRefresh={refetch}
                        tintColor="#6366F1"
                    />
                }
                contentContainerStyle={styles.list}
                showsVerticalScrollIndicator={false}
                ListEmptyComponent={
                    isLoading ? (
                        <Text style={styles.emptyText}>Loading items...</Text>
                    ) : (
                        <Text style={styles.emptyText}>No items found</Text>
                    )
                }
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#111827',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingTop: 16,
        paddingBottom: 12,
    },
    title: {
        color: '#F9FAFB',
        fontSize: 28,
        fontWeight: '700',
    },
    subtitle: {
        color: '#9CA3AF',
        fontSize: 13,
        marginTop: 2,
    },
    progressBadge: {
        backgroundColor: '#6366F1',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 16,
    },
    progressText: {
        color: '#FFFFFF',
        fontSize: 14,
        fontWeight: '700',
    },
    filterContainer: {
        marginBottom: 8,
    },
    filterList: {
        paddingHorizontal: 16,
        gap: 8,
    },
    filterChip: {
        backgroundColor: '#1F2937',
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
        marginRight: 8,
    },
    filterChipActive: {
        backgroundColor: '#6366F1',
    },
    filterChipText: {
        color: '#9CA3AF',
        fontSize: 13,
        fontWeight: '500',
    },
    filterChipTextActive: {
        color: '#FFFFFF',
    },
    list: {
        paddingVertical: 8,
        paddingBottom: 100,
    },
    emptyText: {
        color: '#6B7280',
        fontSize: 15,
        textAlign: 'center',
        marginTop: 40,
    },
});
