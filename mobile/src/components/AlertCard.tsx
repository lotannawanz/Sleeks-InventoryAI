import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { InventoryItem } from '../services/api';

interface AlertCardProps {
    item: InventoryItem;
    type: 'critical' | 'urgent' | 'low';
}

export function AlertCard({ item, type }: AlertCardProps) {
    const getTypeStyle = () => {
        switch (type) {
            case 'critical':
                return {
                    backgroundColor: 'rgba(239, 68, 68, 0.15)',
                    borderColor: '#EF4444',
                    statusText: 'CRITICAL',
                    statusColor: '#EF4444',
                };
            case 'urgent':
                return {
                    backgroundColor: 'rgba(245, 158, 11, 0.15)',
                    borderColor: '#F59E0B',
                    statusText: 'URGENT',
                    statusColor: '#F59E0B',
                };
            case 'low':
                return {
                    backgroundColor: 'rgba(249, 115, 22, 0.15)',
                    borderColor: '#F97316',
                    statusText: 'LOW',
                    statusColor: '#F97316',
                };
        }
    };

    const typeStyle = getTypeStyle();

    // Format weeks remaining display
    const getWeeksDisplay = () => {
        if (item.weeks_remaining === null) return null;
        if (item.weeks_remaining < 1) return '<1 week';
        return `${item.weeks_remaining.toFixed(1)} weeks`;
    };

    return (
        <View
            style={[
                styles.container,
                {
                    backgroundColor: typeStyle.backgroundColor,
                    borderLeftColor: typeStyle.borderColor,
                },
            ]}
        >
            <View style={styles.header}>
                <Text style={styles.itemName}>{item.item_name}</Text>
                <View
                    style={[styles.statusBadge, { backgroundColor: typeStyle.borderColor }]}
                >
                    <Text style={styles.statusText}>{typeStyle.statusText}</Text>
                </View>
            </View>

            <View style={styles.details}>
                <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>Stock</Text>
                    <Text style={styles.detailValue}>
                        {item.current_stock} {item.unit}
                    </Text>
                </View>

                {item.par_level !== null && (
                    <View style={styles.detailItem}>
                        <Text style={styles.detailLabel}>Par Level</Text>
                        <Text style={styles.detailValue}>
                            {item.par_level} {item.unit}
                        </Text>
                    </View>
                )}

                {item.weeks_remaining !== null && (
                    <View style={styles.detailItem}>
                        <Text style={styles.detailLabel}>Remaining</Text>
                        <Text
                            style={[
                                styles.detailValue,
                                { color: typeStyle.statusColor },
                            ]}
                        >
                            {getWeeksDisplay()}
                        </Text>
                    </View>
                )}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        borderRadius: 10,
        borderLeftWidth: 4,
        padding: 14,
        marginHorizontal: 16,
        marginVertical: 5,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 10,
    },
    itemName: {
        color: '#F9FAFB',
        fontSize: 15,
        fontWeight: '600',
        flex: 1,
    },
    statusBadge: {
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 4,
    },
    statusText: {
        color: '#FFFFFF',
        fontSize: 10,
        fontWeight: '700',
        letterSpacing: 0.5,
    },
    details: {
        flexDirection: 'row',
        gap: 20,
    },
    detailItem: {},
    detailLabel: {
        color: '#9CA3AF',
        fontSize: 11,
        marginBottom: 2,
    },
    detailValue: {
        color: '#E5E7EB',
        fontSize: 13,
        fontWeight: '500',
    },
});
