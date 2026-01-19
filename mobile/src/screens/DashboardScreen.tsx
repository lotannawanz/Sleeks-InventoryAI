import React from 'react';
import {
    View,
    Text,
    FlatList,
    StyleSheet,
    RefreshControl,
    SafeAreaView,
    ScrollView,
} from 'react-native';
import { AlertCard } from '../components/AlertCard';
import { useAlerts } from '../hooks/useInventory';

export function DashboardScreen() {
    const { data: alerts, isLoading, refetch, isRefetching } = useAlerts();

    const hasCritical = alerts && alerts.critical.length > 0;
    const hasUrgent = alerts && alerts.urgent.length > 0;
    const hasLow = alerts && alerts.low.length > 0;
    const hasNoAlerts = !hasCritical && !hasUrgent && !hasLow;

    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.title}>Dashboard</Text>
                {alerts && (
                    <Text style={styles.subtitle}>
                        {alerts.total_items} items tracked
                    </Text>
                )}
            </View>

            <ScrollView
                refreshControl={
                    <RefreshControl
                        refreshing={isRefetching}
                        onRefresh={refetch}
                        tintColor="#6366F1"
                    />
                }
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                {/* Summary Cards */}
                {alerts && (
                    <View style={styles.summaryRow}>
                        <View style={[styles.summaryCard, styles.criticalCard]}>
                            <Text style={styles.summaryNumber}>{alerts.critical.length}</Text>
                            <Text style={styles.summaryLabel}>Critical</Text>
                        </View>
                        <View style={[styles.summaryCard, styles.urgentCard]}>
                            <Text style={styles.summaryNumber}>{alerts.urgent.length}</Text>
                            <Text style={styles.summaryLabel}>Urgent</Text>
                        </View>
                        <View style={[styles.summaryCard, styles.lowCard]}>
                            <Text style={styles.summaryNumber}>{alerts.low.length}</Text>
                            <Text style={styles.summaryLabel}>Low</Text>
                        </View>
                        <View style={[styles.summaryCard, styles.okCard]}>
                            <Text style={styles.summaryNumber}>{alerts.ok_count}</Text>
                            <Text style={styles.summaryLabel}>OK</Text>
                        </View>
                    </View>
                )}

                {/* All Clear Message */}
                {hasNoAlerts && !isLoading && (
                    <View style={styles.allClearContainer}>
                        <Text style={styles.allClearEmoji}>✓</Text>
                        <Text style={styles.allClearText}>All Stock Levels OK</Text>
                        <Text style={styles.allClearSubtext}>
                            No items require immediate attention
                        </Text>
                    </View>
                )}

                {/* Critical Items */}
                {hasCritical && (
                    <View style={styles.section}>
                        <View style={styles.sectionHeader}>
                            <View style={[styles.sectionDot, { backgroundColor: '#EF4444' }]} />
                            <Text style={styles.sectionTitle}>Critical</Text>
                            <Text style={styles.sectionCount}>
                                {alerts.critical.length} items
                            </Text>
                        </View>
                        {alerts.critical.map((item) => (
                            <AlertCard key={item.id} item={item} type="critical" />
                        ))}
                    </View>
                )}

                {/* Urgent Items */}
                {hasUrgent && (
                    <View style={styles.section}>
                        <View style={styles.sectionHeader}>
                            <View style={[styles.sectionDot, { backgroundColor: '#F59E0B' }]} />
                            <Text style={styles.sectionTitle}>Urgent Reorder</Text>
                            <Text style={styles.sectionCount}>
                                {alerts.urgent.length} items
                            </Text>
                        </View>
                        {alerts.urgent.map((item) => (
                            <AlertCard key={item.id} item={item} type="urgent" />
                        ))}
                    </View>
                )}

                {/* Low Stock Items */}
                {hasLow && (
                    <View style={styles.section}>
                        <View style={styles.sectionHeader}>
                            <View style={[styles.sectionDot, { backgroundColor: '#F97316' }]} />
                            <Text style={styles.sectionTitle}>Low Stock</Text>
                            <Text style={styles.sectionCount}>
                                {alerts.low.length} items
                            </Text>
                        </View>
                        {alerts.low.map((item) => (
                            <AlertCard key={item.id} item={item} type="low" />
                        ))}
                    </View>
                )}

                {/* Loading State */}
                {isLoading && (
                    <Text style={styles.loadingText}>Loading alerts...</Text>
                )}
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#111827',
    },
    header: {
        paddingHorizontal: 20,
        paddingTop: 16,
        paddingBottom: 16,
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
    scrollContent: {
        paddingBottom: 100,
    },
    summaryRow: {
        flexDirection: 'row',
        paddingHorizontal: 16,
        gap: 10,
        marginBottom: 24,
    },
    summaryCard: {
        flex: 1,
        paddingVertical: 16,
        borderRadius: 12,
        alignItems: 'center',
    },
    criticalCard: {
        backgroundColor: 'rgba(239, 68, 68, 0.2)',
    },
    urgentCard: {
        backgroundColor: 'rgba(245, 158, 11, 0.2)',
    },
    lowCard: {
        backgroundColor: 'rgba(249, 115, 22, 0.2)',
    },
    okCard: {
        backgroundColor: 'rgba(16, 185, 129, 0.2)',
    },
    summaryNumber: {
        color: '#F9FAFB',
        fontSize: 24,
        fontWeight: '700',
    },
    summaryLabel: {
        color: '#9CA3AF',
        fontSize: 11,
        marginTop: 4,
        fontWeight: '500',
    },
    allClearContainer: {
        alignItems: 'center',
        paddingVertical: 48,
        paddingHorizontal: 24,
    },
    allClearEmoji: {
        fontSize: 48,
        marginBottom: 16,
        color: '#10B981',
    },
    allClearText: {
        color: '#10B981',
        fontSize: 20,
        fontWeight: '600',
        marginBottom: 8,
    },
    allClearSubtext: {
        color: '#6B7280',
        fontSize: 14,
        textAlign: 'center',
    },
    section: {
        marginBottom: 24,
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        marginBottom: 12,
    },
    sectionDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        marginRight: 8,
    },
    sectionTitle: {
        color: '#F9FAFB',
        fontSize: 16,
        fontWeight: '600',
        flex: 1,
    },
    sectionCount: {
        color: '#6B7280',
        fontSize: 13,
    },
    loadingText: {
        color: '#6B7280',
        fontSize: 15,
        textAlign: 'center',
        marginTop: 40,
    },
});
